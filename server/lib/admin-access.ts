export type AdminAccess = 'public' | 'allow' | 'unauthorized' | 'forbidden'

export function parseAdminEmails(raw: string): string[] {
  return raw.split(',').map(e => e.trim().toLowerCase()).filter(Boolean)
}

export function adminAccess(path: string, email: string | null, allowed: string[]): AdminAccess {
  if (path !== '/api/admin' && !path.startsWith('/api/admin/')) return 'public'
  if (!email) return 'unauthorized'
  return allowed.includes(email.toLowerCase()) ? 'allow' : 'forbidden'
}
