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

export class CategoryError extends Error {
  constructor(public statusCode: 400 | 404 | 409, message: string) {
    super(message)
  }
}

function isUniqueViolation(e: unknown): boolean {
  const err = e as { code?: string, cause?: { code?: string } }
  return err.code === '23505' || err.cause?.code === '23505'
}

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
  try {
    const [row] = await db.insert(categories).values({ name, slug, position: (last ?? -1) + 1 }).returning()
    return row!
  } catch (e) {
    if (isUniqueViolation(e)) throw new CategoryError(409, 'Ya existe una categoría con ese nombre. Inténtalo de nuevo.')
    throw e
  }
}

export async function renameCategory(db: Db, id: number, name: string) {
  const rows = await db.update(categories).set({ name }).where(eq(categories.id, id)).returning({ id: categories.id })
  if (!rows.length) throw new CategoryError(404, 'Categoría no encontrada')
}

export async function deleteCategory(db: Db, id: number) {
  const rows = await db.delete(categories).where(eq(categories.id, id)).returning({ id: categories.id })
  if (!rows.length) throw new CategoryError(404, 'Categoría no encontrada')
}

export async function reorderCategories(db: Db, ids: number[]) {
  await db.transaction(async (tx) => {
    const existing = (await tx.select({ id: categories.id }).from(categories)).map(r => r.id)
    if (new Set(ids).size !== ids.length || ids.length !== existing.length || !existing.every(id => ids.includes(id))) {
      throw new CategoryError(400, 'La lista de categorías no está al día. Recarga la página.')
    }
    for (const [position, id] of ids.entries()) {
      await tx.update(categories).set({ position }).where(eq(categories.id, id))
    }
  })
}
