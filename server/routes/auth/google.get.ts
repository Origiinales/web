import { sendRedirect, useRuntimeConfig } from 'nuxt/server'
import { parseAdminEmails } from '../../lib/admin-access'

export default defineOAuthGoogleEventHandler({
  async onSuccess(event, { user }) {
    const email = typeof user.email === 'string' ? user.email.toLowerCase() : ''
    const allowed = parseAdminEmails(useRuntimeConfig().adminEmails)
    if (user.email_verified !== true || !allowed.includes(email)) {
      return sendRedirect(event, '/admin/login?error=1')
    }
    await setUserSession(event, { user: { email, name: String(user.name ?? email) } })
    return sendRedirect(event, '/admin')
  },
  onError(event) {
    return sendRedirect(event, '/admin/login?error=1')
  },
})
