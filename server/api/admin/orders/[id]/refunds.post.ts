import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { refunds } from '../../../../db/schema'
import { getOrder } from '../../../../lib/orders'
import { refundableCents, validateRefund } from '../../../../lib/refunds'

const paramsSchema = z.object({ id: z.coerce.number().int().positive() })
const bodySchema = z.object({
  amountCents: z.number().int(),
  reason: z.string().trim().max(500).default(''),
  requestId: z.uuid(),
})

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  const { amountCents, reason, requestId } = await readValidatedBody(event, bodySchema.parse)
  const db = useDb()
  const order = await getOrder(db, id)
  if (!order) throw createError({ statusCode: 404, statusMessage: 'Pedido no encontrado.' })
  if (!order.stripePaymentIntentId) {
    throw createError({ statusCode: 400, statusMessage: 'Este pedido no tuvo pago, no hay nada que devolver.' })
  }
  const done = await db.select({ amountCents: refunds.amountCents }).from(refunds).where(eq(refunds.orderId, id))
  const invalid = validateRefund(amountCents, refundableCents(order.totalCents, done))
  if (invalid) throw createError({ statusCode: 400, statusMessage: invalid })

  let stripeRefundId: string
  try {
    const refund = await useStripe().refunds.create(
      { payment_intent: order.stripePaymentIntentId, amount: amountCents },
      { idempotencyKey: `refund-${id}-${requestId}` },
    )
    stripeRefundId = refund.id
  } catch (e) {
    throw createError({ statusCode: 502, statusMessage: (e as Error).message || 'Stripe no ha podido hacer la devolución.' })
  }
  await db.insert(refunds).values({ orderId: id, amountCents, reason, stripeRefundId }).onConflictDoNothing({ target: refunds.stripeRefundId })
  return { ok: true }
})
