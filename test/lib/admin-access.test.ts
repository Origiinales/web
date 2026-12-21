import { describe, expect, it } from 'vitest'
import { adminAccess, parseAdminEmails } from '../../server/lib/admin-access'

describe('admin access', () => {
  const allowed = parseAdminEmails(' Origiinalcreaciones@gmail.com , ')

  it('parses the allowlist', () => {
    expect(allowed).toEqual(['origiinalcreaciones@gmail.com'])
  })

  it('decides access per path and email', () => {
    expect(adminAccess('/api/products', null, allowed)).toBe('public')
    expect(adminAccess('/api/admin/orders', null, allowed)).toBe('unauthorized')
    expect(adminAccess('/api/admin/orders', 'otra@gmail.com', allowed)).toBe('forbidden')
    expect(adminAccess('/api/admin/orders', 'OrigiinalCreaciones@gmail.com', allowed)).toBe('allow')
    expect(adminAccess('/api/administrar', null, allowed)).toBe('public')
  })

  it('grants nobody access when the allowlist is empty', () => {
    expect(parseAdminEmails('')).toEqual([])
    expect(adminAccess('/api/admin/x', 'a@b.c', [])).toBe('forbidden')
  })
})
