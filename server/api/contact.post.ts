import { contactBodySchema, contactEmail } from '../lib/emails'
import { getSettings } from '../lib/settings'

export default defineEventHandler(async (event) => {
  const { botField, ...msg } = await readValidatedBody(event, contactBodySchema.parse)
  if (botField) return { ok: true }

  const { notifyEmail } = await getSettings(useDb())
  try {
    await sendMail({ to: notifyEmail, replyTo: msg.email, ...contactEmail(msg) })
  }
  catch (error) {
    console.error('Contact email failed', error)
    throw createError({ statusCode: 502, statusMessage: 'No hemos podido enviar tu mensaje. Inténtalo de nuevo o escríbenos por WhatsApp.' })
  }
  return { ok: true }
})
