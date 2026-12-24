import { z } from 'zod'
import type { Db } from '../db/client'
import { withdrawals } from '../db/schema'
import { getOrder, orderReference, type OrderWithLines } from './orders'
import { withinRateLimit } from './rate-limit'
import { formatOrderNumber, parseOrderReference } from '../../shared/utils/orders'

export type Withdrawal = typeof withdrawals.$inferSelect

export const withdrawalBodySchema = z.object({
  orderNumber: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  details: z.string().trim().max(1000).default(''),
})

export async function createWithdrawal(
  db: Db,
  input: z.infer<typeof withdrawalBodySchema>,
): Promise<{ order: OrderWithLines, withdrawal: Withdrawal } | 'limited' | null> {
  const reference = parseOrderReference(input.orderNumber)
  const order = reference && await getOrder(db, reference.id)
  if (!order || orderReference(order) !== `${formatOrderNumber(reference.id)}-${reference.code}`) return null
  if (order.customerEmail.toLowerCase() !== input.email.toLowerCase()) return null
  if (!await withinRateLimit(db, `withdrawal-order:${order.id}`, 3, 86400)) return 'limited'
  const [withdrawal] = await db.insert(withdrawals)
    .values({ orderId: order.id, name: input.name, details: input.details })
    .returning()
  return { order, withdrawal: withdrawal! }
}
