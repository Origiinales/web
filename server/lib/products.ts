import { z } from 'zod'
import { asc, eq, inArray, like } from 'drizzle-orm'
import sanitizeHtml from 'sanitize-html'
import type { Db } from '../db/client'
import { categories, productCategories, productImages, products } from '../db/schema'
import { isUniqueViolation } from './db-errors'
import { slugify } from './categories'

export class ProductError extends Error {
  constructor(public statusCode: 400 | 404 | 409, message: string) {
    super(message)
  }
}

export function sanitizeDescription(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'a'],
    allowedAttributes: { a: ['href', 'target', 'rel'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesAppliedToAttributes: ['href'],
    allowProtocolRelative: false,
    transformTags: { a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer' }) },
  })
}

export const productInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().optional(),
  priceCents: z.number().int().min(1),
  descriptionHtml: z.string(),
  isCustomizable: z.boolean(),
  customizationHint: z.string().trim().max(300).optional(),
  minQuantity: z.number().int().min(1),
  maxQuantity: z.number().int().nullable(),
  visible: z.boolean(),
  categoryIds: z.array(z.number().int().positive()),
}).refine(v => v.maxQuantity === null || v.maxQuantity >= v.minQuantity, { path: ['maxQuantity'], message: 'El máximo no puede ser menor que el mínimo' })

export type ProductInput = z.infer<typeof productInputSchema>

function columns(input: ProductInput) {
  return {
    title: input.title,
    slug: slugify(input.slug || '') || slugify(input.title) || 'producto',
    priceCents: input.priceCents,
    descriptionHtml: sanitizeDescription(input.descriptionHtml),
    isCustomizable: input.isCustomizable,
    customizationHint: input.customizationHint || null,
    minQuantity: input.minQuantity,
    maxQuantity: input.maxQuantity,
    visible: input.visible,
  }
}

async function checkCategories(tx: Db, ids: number[]) {
  const unique = [...new Set(ids)]
  if (!unique.length) return unique
  const found = await tx.select({ id: categories.id }).from(categories).where(inArray(categories.id, unique))
  if (found.length !== unique.length) throw new ProductError(400, 'Alguna categoría ya no existe. Recarga la página.')
  return unique
}

async function setCategories(tx: Db, productId: number, ids: number[]) {
  await tx.delete(productCategories).where(eq(productCategories.productId, productId))
  if (ids.length) await tx.insert(productCategories).values(ids.map(categoryId => ({ productId, categoryId })))
}

function mapUnique(e: unknown): never {
  if (isUniqueViolation(e)) throw new ProductError(409, 'Ya hay otro producto con ese título. Cambia el título.')
  throw e
}

export async function createProduct(db: Db, input: ProductInput) {
  try {
    return await db.transaction(async (tx) => {
      const ids = await checkCategories(tx, input.categoryIds)
      const cols = columns(input)
      const taken = new Set((await tx.select({ slug: products.slug }).from(products).where(like(products.slug, `${cols.slug}%`))).map(r => r.slug))
      const base = cols.slug
      for (let n = 2; taken.has(cols.slug); n++) cols.slug = `${base}-${n}`
      const [row] = await tx.insert(products).values(cols).returning()
      await setCategories(tx, row!.id, ids)
      return row!
    })
  } catch (e) {
    return mapUnique(e)
  }
}

export async function updateProduct(db: Db, id: number, input: ProductInput) {
  try {
    await db.transaction(async (tx) => {
      const ids = await checkCategories(tx, input.categoryIds)
      const rows = await tx.update(products).set({ ...columns(input), updatedAt: new Date() }).where(eq(products.id, id)).returning({ id: products.id })
      if (!rows.length) throw new ProductError(404, 'Producto no encontrado')
      await setCategories(tx, id, ids)
    })
  } catch (e) {
    if (e instanceof ProductError) throw e
    mapUnique(e)
  }
}

export async function deleteProduct(db: Db, id: number): Promise<string[]> {
  return db.transaction(async (tx) => {
    const keys = (await tx.select({ blobKey: productImages.blobKey }).from(productImages).where(eq(productImages.productId, id))).map(r => r.blobKey)
    const rows = await tx.delete(products).where(eq(products.id, id)).returning({ id: products.id })
    if (!rows.length) throw new ProductError(404, 'Producto no encontrado')
    return keys
  })
}

export async function listAllProducts(db: Db) {
  const rows = await db.select().from(products).orderBy(asc(products.title), asc(products.id))
  const ids = rows.map(r => r.id)
  if (!ids.length) return []
  const [images, cats] = await Promise.all([
    db.select({ productId: productImages.productId, blobKey: productImages.blobKey }).from(productImages)
      .where(inArray(productImages.productId, ids)).orderBy(asc(productImages.position), asc(productImages.id)),
    db.select({ productId: productCategories.productId, name: categories.name }).from(productCategories)
      .innerJoin(categories, eq(categories.id, productCategories.categoryId))
      .where(inArray(productCategories.productId, ids)).orderBy(asc(categories.position), asc(categories.name)),
  ])
  return rows.map(r => ({
    id: r.id,
    title: r.title,
    priceCents: r.priceCents,
    visible: r.visible,
    image: images.find(i => i.productId === r.id)?.blobKey ?? null,
    categories: cats.filter(c => c.productId === r.id).map(c => c.name),
  }))
}

export async function getProductForAdmin(db: Db, id: number) {
  const [row] = await db.select().from(products).where(eq(products.id, id))
  if (!row) return null
  const [cats, images] = await Promise.all([
    db.select({ id: productCategories.categoryId }).from(productCategories).where(eq(productCategories.productId, id)).orderBy(asc(productCategories.categoryId)),
    db.select({ id: productImages.id, blobKey: productImages.blobKey }).from(productImages)
      .where(eq(productImages.productId, id)).orderBy(asc(productImages.position), asc(productImages.id)),
  ])
  return { ...row, categoryIds: cats.map(c => c.id), images }
}
