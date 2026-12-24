import { z } from 'zod'
import { cancelOrderEmail } from '../../../../../lib/order-emails'

const paramsSchema = z.object({ id: z.coerce.number().int().positive(), emailId: z.coerce.number().int().positive() })

export default defineEventHandler(async (event) => {
  const { id, emailId } = await getValidatedRouterParams(event, paramsSchema.parse)
  if (!await cancelOrderEmail(useDb(), id, emailId)) throw createError({ statusCode: 404, statusMessage: 'Ese email ya no está pendiente.' })
  return { ok: true }
})
