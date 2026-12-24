import { beforeEach, describe, expect, it } from 'vitest'
import { createTestDb } from '../helpers/db'
import type { Db } from '../../server/db/client'
import { categories, productCategories, productImages, products } from '../../server/db/schema'
import { getVisibleProduct, listVisibleProducts } from '../../server/lib/catalog'
import { getSettings, updateSettings } from '../../server/lib/settings'

let db: Db

beforeEach(async () => {
  db = await createTestDb()
})

async function addProduct(slug: string, visible = true) {
  const [p] = await db.insert(products).values({ title: slug, slug, priceCents: 1000, visible }).returning()
  return p!
}

describe('catalog', () => {
  it('hides invisible products from the list and the detail', async () => {
    await addProduct('shown')
    await addProduct('hidden', false)
    expect((await listVisibleProducts(db)).map(p => p.slug)).toEqual(['shown'])
    expect(await getVisibleProduct(db, 'hidden')).toBeNull()
    expect((await getVisibleProduct(db, 'shown'))?.slug).toBe('shown')
  })

  it('returns every category of a product and images in position order', async () => {
    const p = await addProduct('a')
    const cats = await db.insert(categories).values([
      { name: 'Bodas', slug: 'bodas', position: 0 },
      { name: 'Bautizos', slug: 'bautizos', position: 1 },
    ]).returning()
    await db.insert(productCategories).values(cats.map(c => ({ productId: p.id, categoryId: c.id })))
    await db.insert(productImages).values([
      { productId: p.id, blobKey: 'k1', position: 1 },
      { productId: p.id, blobKey: 'k0', position: 0 },
    ])
    const result = await getVisibleProduct(db, 'a')
    expect(result?.categories.map(c => c.slug)).toEqual(['bodas', 'bautizos'])
    expect(result?.images).toEqual(['k0', 'k1'])
  })

  it('returns an empty category list for a product without categories', async () => {
    await addProduct('plain')
    const result = await getVisibleProduct(db, 'plain')
    expect(result?.categories).toEqual([])
    expect(result?.images).toEqual([])
  })
})

describe('settings', () => {
  it('reads and updates the settings row', async () => {
    expect((await getSettings(db)).id).toBe(1)
    const updated = await updateSettings(db, { whatsappNumber: '34600000000' })
    expect(updated.whatsappNumber).toBe('34600000000')
    expect((await getSettings(db)).whatsappNumber).toBe('34600000000')
  })
})
