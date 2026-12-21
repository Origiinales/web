import { eq } from 'drizzle-orm'
import type { Db } from '../db/client'
import { settings } from '../db/schema'

export type Settings = typeof settings.$inferSelect

const defaults: Settings = {
  id: 1,
  shippingCents: 495,
  freeShippingThresholdCents: 5000,
  whatsappNumber: '',
  notifyEmail: 'origiinalcreaciones@gmail.com',
}

export async function getSettings(db: Db): Promise<Settings> {
  const [row] = await db.select().from(settings).where(eq(settings.id, 1))
  return row ?? defaults
}

export async function updateSettings(db: Db, patch: Partial<Omit<Settings, 'id'>>): Promise<Settings> {
  if (!Object.keys(patch).length) return getSettings(db)
  const [row] = await db.insert(settings)
    .values({ ...defaults, ...patch, id: 1 })
    .onConflictDoUpdate({ target: settings.id, set: patch })
    .returning()
  return row!
}
