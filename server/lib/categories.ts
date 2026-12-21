import { z } from 'zod'
import { eq, like, max } from 'drizzle-orm'
import type { Db } from '../db/client'
import { categories } from '../db/schema'

export const settingsInputSchema = z.object({
  shippingCents: z.number().int().min(0),
  freeShippingThresholdCents: z.number().int().min(0),
  whatsappNumber: z.string().regex(/^\d*$/),
  notifyEmail: z.email(),
})

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function createCategory(db: Db, name: string) {
  const base = slugify(name) || 'categoria'
  const taken = new Set((await db.select({ slug: categories.slug }).from(categories).where(like(categories.slug, `${base}%`))).map(r => r.slug))
  let slug = base
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`
  const [{ last }] = await db.select({ last: max(categories.position) }).from(categories) as [{ last: number | null }]
  const [row] = await db.insert(categories).values({ name, slug, position: (last ?? -1) + 1 }).returning()
  return row!
}

export async function renameCategory(db: Db, id: number, name: string) {
  await db.update(categories).set({ name }).where(eq(categories.id, id))
}

export async function deleteCategory(db: Db, id: number) {
  await db.delete(categories).where(eq(categories.id, id))
}

export async function reorderCategories(db: Db, ids: number[]) {
  await db.transaction(async (tx) => {
    for (const [position, id] of ids.entries()) {
      await tx.update(categories).set({ position }).where(eq(categories.id, id))
    }
  })
}
