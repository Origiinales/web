import { beforeEach, describe, expect, it } from 'vitest'
import { createTestDb } from '../helpers/db'
import type { Db } from '../../server/db/client'
import { productCategories, products } from '../../server/db/schema'
import { listCategories } from '../../server/lib/catalog'
import { CategoryError, createCategory, deleteCategory, renameCategory, reorderCategories, settingsInputSchema, slugify } from '../../server/lib/categories'
import { getSettings, updateSettings } from '../../server/lib/settings'

let db: Db

beforeEach(async () => {
  db = await createTestDb()
})

describe('slugify', () => {
  it('normalises text', () => {
    expect(slugify('Bodas y Comuniones')).toBe('bodas-y-comuniones')
    expect(slugify('  Año ñoño!! ')).toBe('ano-nono')
  })
})

describe('categories', () => {
  it('makes slugs unique and appends at the end', async () => {
    const a = await createCategory(db, 'Bodas')
    const b = await createCategory(db, 'Bodas')
    expect([a.slug, b.slug]).toEqual(['bodas', 'bodas-2'])
    expect(b.position).toBeGreaterThan(a.position)
  })

  it('renames without changing the slug', async () => {
    const a = await createCategory(db, 'Bodas')
    await renameCategory(db, a.id, 'Bodas y más')
    expect((await listCategories(db))[0]).toMatchObject({ name: 'Bodas y más', slug: 'bodas' })
  })

  it('deletes a category without deleting its products', async () => {
    const c = await createCategory(db, 'Bodas')
    const [p] = await db.insert(products).values({ title: 'a', slug: 'a', priceCents: 100 }).returning()
    await db.insert(productCategories).values({ productId: p!.id, categoryId: c.id })
    await deleteCategory(db, c.id)
    expect(await listCategories(db)).toEqual([])
    expect(await db.select().from(products)).toHaveLength(1)
    expect(await db.select().from(productCategories)).toHaveLength(0)
  })

  it('reorders categories', async () => {
    const a = await createCategory(db, 'A')
    const b = await createCategory(db, 'B')
    const c = await createCategory(db, 'C')
    await reorderCategories(db, [c.id, a.id, b.id])
    expect((await listCategories(db)).map(x => x.name)).toEqual(['C', 'A', 'B'])
  })

  it('rejects invalid reorder lists', async () => {
    const a = await createCategory(db, 'A')
    const b = await createCategory(db, 'B')
    for (const ids of [[a.id, a.id], [a.id], [a.id, b.id, 999], [a.id, 999]]) {
      await expect(reorderCategories(db, ids)).rejects.toMatchObject({ statusCode: 400 })
    }
    expect((await listCategories(db)).map(x => x.name)).toEqual(['A', 'B'])
  })

  it('404s on a missing id', async () => {
    await expect(renameCategory(db, 999, 'x')).rejects.toBeInstanceOf(CategoryError)
    await expect(deleteCategory(db, 999)).rejects.toMatchObject({ statusCode: 404 })
  })

  it('turns a concurrent duplicate slug into a 409', async () => {
    const results = await Promise.allSettled([createCategory(db, 'Bodas'), createCategory(db, 'Bodas')])
    const failed = results.filter(r => r.status === 'rejected')
    expect(failed.length).toBeLessThanOrEqual(1)
    for (const f of failed) expect((f as PromiseRejectedResult).reason).toMatchObject({ statusCode: 409 })
  })
})

describe('settings', () => {
  it('ignores an empty patch', async () => {
    expect((await updateSettings(db, {})).shippingCents).toBe(495)
    expect(await getSettings(db)).toMatchObject({ shippingCents: 495 })
  })

  it('validates the input', () => {
    const ok = { shippingCents: 495, freeShippingThresholdCents: 6000, whatsappNumber: '34600111222', notifyEmail: 'a@b.es' }
    expect(settingsInputSchema.safeParse(ok).success).toBe(true)
    expect(settingsInputSchema.safeParse({ ...ok, whatsappNumber: '' }).success).toBe(true)
    expect(settingsInputSchema.safeParse({ ...ok, whatsappNumber: '+34 600' }).success).toBe(false)
    expect(settingsInputSchema.safeParse({ ...ok, shippingCents: -1 }).success).toBe(false)
    expect(settingsInputSchema.safeParse({ ...ok, notifyEmail: 'x' }).success).toBe(false)
  })
})
