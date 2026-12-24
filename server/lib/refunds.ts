import { eq } from 'drizzle-orm'
import type { Db } from '../db/client'
import { refunds } from '../db/schema'
import { getOrder } from './orders'
import { formatPrice } from '../../shared/utils/money'

export function refundableCents(totalCents: number, refunds: { amountCents: number }[]): number {
  return totalCents - refunds.reduce((sum, r) => sum + r.amountCents, 0)
}

export function validateRefund(amountCents: number, refundable: number): string | null {
  if (amountCents <= 0) return 'El importe tiene que ser mayor que 0.'
  if (amountCents > refundable) return `No se puede devolver más de ${formatPrice(refundable)}.`
  return null
}

export class RefundError extends Error {
  constructor(public statusCode: 400 | 404 | 500 | 502, message: string) {
    super(message)
  }
}

export type RefundGateway = {
  refunds: { create(params: { payment_intent: string, amount: number }, options: { idempotencyKey: string }): Promise<{ id: string }> }
}

export async function createRefund(
  db: Db,
  stripe: RefundGateway,
  orderId: number,
  input: { amountCents: number, reason: string, requestId: string },
): Promise<void> {
  const order = await getOrder(db, orderId)
  if (!order) throw new RefundError(404, 'Pedido no encontrado.')
  if (!order.stripePaymentIntentId) throw new RefundError(400, 'Este pedido no tuvo pago, no hay nada que devolver.')
  const done = await db.select({ amountCents: refunds.amountCents }).from(refunds).where(eq(refunds.orderId, orderId))
  const invalid = validateRefund(input.amountCents, refundableCents(order.totalCents, done))
  if (invalid) throw new RefundError(400, invalid)

  let stripeRefundId: string
  try {
    const refund = await stripe.refunds.create(
      { payment_intent: order.stripePaymentIntentId, amount: input.amountCents },
      { idempotencyKey: `refund-${orderId}-${input.requestId}` },
    )
    stripeRefundId = refund.id
  } catch (e) {
    console.error('Stripe refund failed', e)
    if ((e as { type?: string }).type === 'StripeConnectionError') {
      throw new RefundError(500, 'No se ha podido conectar con Stripe. Inténtalo de nuevo.')
    }
    throw new RefundError(502, 'Stripe no ha podido hacer la devolución. Revisa el pedido en Stripe e inténtalo de nuevo.')
  }
  try {
    await db.insert(refunds).values({ orderId, amountCents: input.amountCents, reason: input.reason, stripeRefundId })
      .onConflictDoNothing({ target: refunds.stripeRefundId })
  } catch (e) {
    console.error('Refund done in Stripe but not saved', stripeRefundId, e)
    throw new RefundError(500, 'La devolución se ha hecho en Stripe pero no se ha guardado. Pulsa «Devolver» otra vez con el mismo importe, sin recargar la página.')
  }
}
