import { parseAdminEmails } from '../../lib/admin-access'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  if (!import.meta.dev || !config.public.devLogin) throw createError({ statusCode: 404 })
  const email = parseAdminEmails(config.adminEmails)[0]
  if (!email) throw createError({ statusCode: 500, statusMessage: 'NUXT_ADMIN_EMAILS is empty' })
  await setUserSession(event, { user: { email, name: email } })
  return sendRedirect(event, '/admin')
})
