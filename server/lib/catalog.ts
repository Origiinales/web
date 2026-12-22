import { and, asc, eq, inArray } from 'drizzle-orm'
import type { Db } from '../db/client'
import { categories, productCategories, productImages, products } from '../db/schema'
import type { PublicCategory, PublicProduct } from '../../shared/types/store'

export async function listCategories(db: Db): Promise<PublicCategory[]> {
  return db.select({ id: categories.id, name: categories.name, slug: categories.slug })
    .from(categories)
    .orderBy(asc(categories.position), asc(categories.name))
}

async function hydrate(db: Db, rows: (typeof products.$inferSelect)[]): Promise<PublicProduct[]> {
  if (!rows.length) return []
  const ids = rows.map(r => r.id)
  const [images, cats] = await Promise.all([
    db.select({ productId: productImages.productId, blobKey: productImages.blobKey })
      .from(productImages)
      .where(inArray(productImages.productId, ids))
      .orderBy(asc(productImages.position), asc(productImages.id)),
    db.select({ productId: productCategories.productId, name: categories.name, slug: categories.slug })
      .from(productCategories)
      .innerJoin(categories, eq(categories.id, productCategories.categoryId))
      .where(inArray(productCategories.productId, ids))
      .orderBy(asc(categories.position), asc(categories.name)),
  ])
  return rows.map(r => ({
    id: r.id,
    title: r.title,
    slug: r.slug,
    priceCents: r.priceCents,
    descriptionHtml: r.descriptionHtml,
    isCustomizable: r.isCustomizable,
    customizationHint: r.customizationHint,
    minQuantity: r.minQuantity,
    maxQuantity: r.maxQuantity,
    categories: cats.filter(c => c.productId === r.id).map(c => ({ name: c.name, slug: c.slug })),
    images: images.filter(i => i.productId === r.id).map(i => i.blobKey),
  }))
}

export async function listVisibleProducts(db: Db): Promise<PublicProduct[]> {
  const rows = await db.select().from(products).where(eq(products.visible, true)).orderBy(asc(products.id))
  return hydrate(db, rows)
}

export async function getVisibleProduct(db: Db, slug: string): Promise<PublicProduct | null> {
  const rows = await db.select().from(products).where(and(eq(products.slug, slug), eq(products.visible, true)))
  return (await hydrate(db, rows))[0] ?? null
}
