import { createWithdrawal, withdrawalBodySchema } from '../lib/withdrawals'
import { withdrawalAdminEmail, withdrawalReceivedEmail } from '../lib/emails'
import { sendOrderEmail } from '../lib/order-emails'
import { getSettings } from '../lib/settings'

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, withdrawalBodySchema.parse)
  await limitByIp(event, 'withdrawal', 10)
  const db = useDb()
  const result = await createWithdrawal(db, input)
  if (!result) {
    throw createError({ statusCode: 422, statusMessage: 'No encontramos ningún pedido con ese número y ese email. Copia el número completo del email de confirmación, incluidos los 8 caracteres del final.' })
  }
  if (result === 'limited') {
    throw createError({ statusCode: 429, statusMessage: 'Hoy ya hemos registrado varios desistimientos de este pedido. Si necesitas cambiar algo, escríbenos por email.' })
  }

  const { order, withdrawal } = result
  const adminUrl = `${useRuntimeConfig().siteUrl}/admin/pedidos/${order.id}`
  const [receipt, notice] = await Promise.allSettled([
    sendOrderEmail(db, sendMail, order.id, { to: order.customerEmail, ...withdrawalReceivedEmail(order, withdrawal) }),
    getSettings(db).then(({ notifyEmail }) => sendOrderEmail(db, sendMail, order.id, { to: notifyEmail, replyTo: order.customerEmail, ...withdrawalAdminEmail(order, withdrawal, adminUrl) })),
  ])
  for (const r of [receipt, notice]) {
    if (r.status === 'rejected') console.error('Withdrawal email failed', r.reason)
  }
  return { createdAt: withdrawal.createdAt, emailError: receipt.status === 'rejected' }
})
