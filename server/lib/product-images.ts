import { and, eq, max } from 'drizzle-orm'
import type { Db } from '../db/client'
import { productImages } from '../db/schema'
import { ProductError } from './products'

export async function addProductImage(db: Db, productId: number, blobKey: string) {
  const [{ last }] = await db.select({ last: max(productImages.position) }).from(productImages).where(eq(productImages.productId, productId)) as [{ last: number | null }]
  const [row] = await db.insert(productImages).values({ productId, blobKey, position: (last ?? -1) + 1 }).returning()
  return row!
}

export async function deleteProductImage(db: Db, productId: number, imageId: number): Promise<string> {
  const rows = await db.delete(productImages)
    .where(and(eq(productImages.id, imageId), eq(productImages.productId, productId)))
    .returning({ blobKey: productImages.blobKey })
  if (!rows.length) throw new ProductError(404, 'Foto no encontrada')
  return rows[0]!.blobKey
}

export async function replaceProductImage(db: Db, productId: number, imageId: number, blobKey: string): Promise<string> {
  const where = and(eq(productImages.id, imageId), eq(productImages.productId, productId))
  const [old] = await db.select({ blobKey: productImages.blobKey }).from(productImages).where(where)
  if (!old) throw new ProductError(404, 'Foto no encontrada')
  await db.update(productImages).set({ blobKey }).where(where)
  return old.blobKey
}

export async function reorderProductImages(db: Db, productId: number, ids: number[]) {
  await db.transaction(async (tx) => {
    const existing = (await tx.select({ id: productImages.id }).from(productImages).where(eq(productImages.productId, productId))).map(r => r.id)
    if (new Set(ids).size !== ids.length || ids.length !== existing.length || !existing.every(id => ids.includes(id))) {
      throw new ProductError(400, 'La lista de fotos no está al día. Recarga la página.')
    }
    for (const [position, id] of ids.entries()) {
      await tx.update(productImages).set({ position }).where(eq(productImages.id, id))
    }
  })
}
