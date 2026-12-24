import { lt, sql } from 'drizzle-orm'
import type { Db } from '../db/client'
import { rateLimits } from '../db/schema'

export async function withinRateLimit(db: Db, key: string, max: number, windowSeconds: number): Promise<boolean> {
  const now = Date.now()
  await db.delete(rateLimits).where(lt(rateLimits.resetAt, new Date(now)))
  const [row] = await db.insert(rateLimits)
    .values({ key, resetAt: new Date(now + windowSeconds * 1000) })
    .onConflictDoUpdate({ target: rateLimits.key, set: { hits: sql`${rateLimits.hits} + 1` } })
    .returning({ hits: rateLimits.hits })
  return row!.hits <= max
}
