import { eq, inArray } from 'drizzle-orm'
import type Stripe from 'stripe'
import type { Db } from '../db/client'
import { orderLines, orders, products } from '../db/schema'

export type NewOrderWithLines = {
  order: typeof orders.$inferInsert
  lines: Omit<typeof orderLines.$inferInsert, 'orderId'>[]
}

export type OrderWithLines = typeof orders.$inferSelect & { lines: (typeof orderLines.$inferSelect)[] }

function productMetadata(item: Stripe.LineItem): Stripe.Metadata {
  const product = item.price?.product
  return product && typeof product === 'object' && !product.deleted ? product.metadata : {}
}

function parseProductId(value: string | undefined): number | null {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

export function orderFromSession(session: Stripe.Checkout.Session): NewOrderWithLines | null {
  if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') return null

  const email = session.customer_details?.email
  const paymentIntentId = (typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id) ?? null
  const shipping = session.collected_information?.shipping_details
  const items = session.line_items
  const missingPaymentIntent = session.payment_status === 'paid' && !paymentIntentId
  if (!email || missingPaymentIntent || !shipping || !items || items.has_more) {
    throw new Error(`Paid checkout session ${session.id} is missing order data`)
  }

  const promotionCode = session.discounts?.[0]?.promotion_code
  const a = shipping.address

  return {
    order: {
      customerName: session.customer_details?.name ?? shipping.name,
      customerEmail: email,
      customerPhone: session.customer_details?.phone ?? null,
      shippingAddress: {
        line1: a.line1 ?? '',
        line2: a.line2 ?? undefined,
        city: a.city ?? '',
        postalCode: a.postal_code ?? '',
        state: a.state ?? undefined,
        country: a.country ?? '',
      },
      subtotalCents: session.amount_subtotal ?? 0,
      shippingCents: session.shipping_cost?.amount_total ?? 0,
      discountCents: session.total_details?.amount_discount ?? 0,
      discountCode: promotionCode && typeof promotionCode === 'object' ? promotionCode.code : null,
      totalCents: session.amount_total ?? 0,
      stripeSessionId: session.id,
      stripePaymentIntentId: paymentIntentId,
    },
    lines: items.data.map((item) => {
      const metadata = productMetadata(item)
      return {
        productId: parseProductId(metadata.productId),
        title: item.description ?? '',
        unitPriceCents: item.price?.unit_amount ?? 0,
        quantity: item.quantity ?? 1,
        customization: metadata.customization || null,
      }
    }),
  }
}

export async function createOrder(db: Db, data: NewOrderWithLines): Promise<OrderWithLines | null> {
  return db.transaction(async (tx) => {
    const [order] = await tx.insert(orders).values(data.order)
      .onConflictDoNothing({ target: orders.stripeSessionId })
      .returning()
    if (!order) return null
    if (!data.lines.length) return { ...order, lines: [] }
    const ids = data.lines.flatMap(l => (l.productId ? [l.productId] : []))
    const existing = new Set(ids.length
      ? (await tx.select({ id: products.id }).from(products).where(inArray(products.id, ids))).map(r => r.id)
      : [])
    const lines = await tx.insert(orderLines).values(data.lines.map(l => ({
      ...l,
      orderId: order.id,
      productId: l.productId && existing.has(l.productId) ? l.productId : null,
    }))).returning()
    return { ...order, lines }
  })
}

export async function getOrder(db: Db, id: number): Promise<OrderWithLines | null> {
  const [order] = await db.select().from(orders).where(eq(orders.id, id))
  if (!order) return null
  const lines = await db.select().from(orderLines).where(eq(orderLines.orderId, id)).orderBy(orderLines.id)
  return { ...order, lines }
}
