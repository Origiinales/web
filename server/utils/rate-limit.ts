import type { H3Event } from 'h3'
import { withinRateLimit } from '../lib/rate-limit'

export async function limitByIp(event: H3Event, name: string, max: number, windowSeconds = 3600): Promise<void> {
  // Set by Netlify; x-forwarded-for can be forged by the client
  const ip = getRequestHeader(event, 'x-nf-client-connection-ip') ?? getRequestIP(event)
  if (!ip) {
    // One shared counter for everybody would block real buyers
    console.error('Rate limit skipped: no client IP')
    return
  }
  if (!await withinRateLimit(useDb(), `${name}:${clientKey(ip)}`, max, windowSeconds)) {
    throw createError({ statusCode: 429, statusMessage: 'Has hecho demasiados intentos. Inténtalo de nuevo más tarde.' })
  }
}

// An IPv6 client usually owns a whole /64
function clientKey(ip: string): string {
  const address = ip.replace(/^::ffff:(?=\d+\.)/i, '')
  if (!address.includes(':')) return address
  const [head = [], tail = []] = address.split('::').map(part => part.split(':').filter(Boolean))
  const zeros = Array<string>(Math.max(0, 8 - head.length - tail.length)).fill('0')
  return [...head, ...zeros, ...tail].slice(0, 4).join(':')
}
