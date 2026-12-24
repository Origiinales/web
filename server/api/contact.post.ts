import { contactBodySchema, contactEmail } from '../lib/emails'
import { withinRateLimit } from '../lib/rate-limit'
import { getSettings } from '../lib/settings'

export default defineEventHandler(async (event) => {
  const { botField, ...msg } = await readValidatedBody(event, contactBodySchema.parse)
  if (botField) return { ok: true }

  await limitByIp(event, 'contact', 5, 86400)
  const db = useDb()
  // Gmail sends about 500 emails a day, shared with the order emails
  if (!await withinRateLimit(db, 'contact', 100, 86400)) {
    throw createError({ statusCode: 429, statusMessage: 'Ahora mismo no podemos recibir más mensajes por aquí. Escríbenos por email o por WhatsApp.' })
  }

  const { notifyEmail } = await getSettings(db)
  try {
    await sendMail({ to: notifyEmail, replyTo: msg.email, ...contactEmail(msg) })
  }
  catch (error) {
    console.error('Contact email failed', error)
    throw createError({ statusCode: 502, statusMessage: 'No hemos podido enviar tu mensaje. Inténtalo de nuevo o escríbenos por WhatsApp.' })
  }
  return { ok: true }
})
