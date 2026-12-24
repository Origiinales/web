import { z } from 'zod'
import { retryOrderEmail } from '../../../../../lib/order-emails'

const paramsSchema = z.object({ id: z.coerce.number().int().positive(), emailId: z.coerce.number().int().positive() })

export default defineEventHandler(async (event) => {
  const { id, emailId } = await getValidatedRouterParams(event, paramsSchema.parse)
  let sent: boolean
  try {
    sent = await retryOrderEmail(useDb(), sendMail, id, emailId)
  }
  catch (e) {
    console.error('Order email retry failed', e)
    throw createError({ statusCode: 502, statusMessage: 'El email sigue sin poder enviarse. Inténtalo más tarde.' })
  }
  if (!sent) throw createError({ statusCode: 404, statusMessage: 'Ese email ya no está pendiente.' })
  return { ok: true }
})
