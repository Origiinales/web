import { z } from 'zod'
import { asc, eq } from 'drizzle-orm'
import { refunds, withdrawals } from '../../../db/schema'
import { getOrder } from '../../../lib/orders'
import { refundableCents } from '../../../lib/refunds'

const paramsSchema = z.object({ id: z.coerce.number().int().positive() })

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  const db = useDb()
  const order = await getOrder(db, id)
  if (!order) throw createError({ statusCode: 404, statusMessage: 'Pedido no encontrado.' })
  const orderRefunds = await db.select().from(refunds).where(eq(refunds.orderId, id)).orderBy(asc(refunds.id))
  const orderWithdrawals = await db.select().from(withdrawals).where(eq(withdrawals.orderId, id)).orderBy(asc(withdrawals.id))
  return { ...order, withdrawals: orderWithdrawals, refunds: orderRefunds, refundableCents: refundableCents(order.totalCents, orderRefunds) }
})
