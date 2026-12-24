import { z } from 'zod'
import { ORDER_STATUSES } from '../../../../shared/utils/orders'
import { updateOrder } from '../../../lib/orders'
import { orderShippedEmail } from '../../../lib/emails'
import { sendOrderEmail } from '../../../lib/order-emails'

const paramsSchema = z.object({ id: z.coerce.number().int().positive() })
const bodySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  trackingNumber: z.string().trim().max(100).nullable().optional().transform(v => v || (v === undefined ? undefined : null)),
  internalNotes: z.string().max(5000).optional(),
})

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  const patch = await readValidatedBody(event, bodySchema.parse)
  const db = useDb()
  const result = await updateOrder(db, id, patch)
  if (!result) throw createError({ statusCode: 404, statusMessage: 'Pedido no encontrado.' })
  let emailError = false
  if (result.becameShipped) {
    try {
      await sendOrderEmail(db, sendMail, id, { to: result.order.customerEmail, ...orderShippedEmail(result.order) })
    } catch (e) {
      console.error('Shipped email failed', e)
      emailError = true
    }
  }
  return { ok: true, emailError }
})
