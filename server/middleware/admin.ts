import { adminAccess, parseAdminEmails } from '../lib/admin-access'

export default defineEventHandler(async (event) => {
  const path = event.path.split('?')[0]!
  if (adminAccess(path, null, []) === 'public') return
  const { user } = await getUserSession(event)
  const allowed = parseAdminEmails(useRuntimeConfig(event).adminEmails)
  const access = adminAccess(path, user?.email ?? null, allowed)
  if (access === 'unauthorized') throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  if (access === 'forbidden') throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
})
