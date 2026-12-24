import type { H3Event } from 'h3'
import { withinRateLimit } from '../lib/rate-limit'

export async function limitByIp(event: H3Event, name: string, maxPerHour: number): Promise<void> {
  // Set by Netlify; x-forwarded-for can be forged by the client
  const ip = getRequestHeader(event, 'x-nf-client-connection-ip') ?? getRequestIP(event)
  if (!ip) {
    // One shared counter for everybody would block real buyers
    console.error('Rate limit skipped: no client IP')
    return
  }
  // An IPv6 client usually owns a whole /64
  const client = ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip
  if (!await withinRateLimit(useDb(), `${name}:${client}`, maxPerHour, 3600)) {
    throw createError({ statusCode: 429, statusMessage: 'Has hecho demasiados intentos. Espera una hora e inténtalo de nuevo.' })
  }
}
