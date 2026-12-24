import { z } from 'zod'
import { ORDER_STATUSES } from '../../../../shared/utils/orders'
import { updateOrder } from '../../../lib/orders'
import { orderShippedEmail } from '../../../lib/emails'

const paramsSchema = z.object({ id: z.coerce.number().int().positive() })
const bodySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  trackingNumber: z.string().trim().max(100).nullable().optional().transform(v => v || (v === undefined ? undefined : null)),
  internalNotes: z.string().max(5000).optional(),
})

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  const patch = await readValidatedBody(event, bodySchema.parse)
  const result = await updateOrder(useDb(), id, patch)
  if (!result) throw createError({ statusCode: 404, statusMessage: 'Pedido no encontrado.' })
  let emailError = false
  if (result.becameShipped) {
    try {
      await sendMail({ to: result.order.customerEmail, ...orderShippedEmail(result.order) })
    } catch (e) {
      console.error('Shipped email failed', e)
      emailError = true
    }
  }
  return { ok: true, emailError }
})
