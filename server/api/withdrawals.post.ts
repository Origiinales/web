import { createWithdrawal, withdrawalBodySchema } from '../lib/withdrawals'
import { withdrawalAdminEmail, withdrawalReceivedEmail } from '../lib/emails'
import { getSettings } from '../lib/settings'

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, withdrawalBodySchema.parse)
  const db = useDb()
  const result = await createWithdrawal(db, input)
  if (!result) {
    throw createError({ statusCode: 422, statusMessage: 'No encontramos ningún pedido con ese número y ese email. Los tienes en el email de confirmación del pedido.' })
  }

  const { order, withdrawal } = result
  const adminUrl = `${useRuntimeConfig().siteUrl}/admin/pedidos/${order.id}`
  const [receipt, notice] = await Promise.allSettled([
    sendMail({ to: order.customerEmail, ...withdrawalReceivedEmail(order, withdrawal) }),
    getSettings(db).then(({ notifyEmail }) => sendMail({ to: notifyEmail, replyTo: order.customerEmail, ...withdrawalAdminEmail(order, withdrawal, adminUrl) })),
  ])
  for (const r of [receipt, notice]) {
    if (r.status === 'rejected') console.error('Withdrawal email failed', r.reason)
  }
  return { createdAt: withdrawal.createdAt, emailError: receipt.status === 'rejected' }
})
