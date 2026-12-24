import { beforeEach, describe, expect, it } from 'vitest'
import { createTestDb } from '../helpers/db'
import type { Db } from '../../server/db/client'
import { orderLines, orders, productImages } from '../../server/db/schema'
import { createCategory } from '../../server/lib/categories'
import { createProduct, deleteProduct, getProductForAdmin, listAllProducts, productInputSchema, sanitizeDescription, updateProduct } from '../../server/lib/products'
import { addProductImage, deleteProductImage, reorderProductImages, replaceProductImage } from '../../server/lib/product-images'

let db: Db

const input = (over: Record<string, unknown> = {}) => productInputSchema.parse({
  title: 'Vela', priceCents: 500, descriptionHtml: '', isCustomizable: false, minQuantity: 1, maxQuantity: null, visible: true, categoryIds: [], ...over,
})

beforeEach(async () => {
  db = await createTestDb()
})

describe('sanitizeDescription', () => {
  it('strips scripts and attributes', () => {
    expect(sanitizeDescription('<p onclick="x()">Hola <script>a()</script><strong>ya</strong></p>')).toBe('<p>Hola <strong>ya</strong></p>')
  })
  it('drops dangerous link schemes and hardens links', () => {
    expect(sanitizeDescription('<a href="javascript:alert(1)">x</a>')).not.toContain('javascript:')
    expect(sanitizeDescription('<a href="https://a.es">x</a>')).toBe('<a href="https://a.es" target="_blank" rel="noopener noreferrer">x</a>')
  })
})

describe('productInputSchema', () => {
  it('rejects a maximum below the minimum', () => {
    expect(productInputSchema.safeParse({ title: 'a', priceCents: 1, descriptionHtml: '', isCustomizable: false, minQuantity: 10, maxQuantity: 5, visible: true, categoryIds: [] }).success).toBe(false)
  })
})

describe('products', () => {
  it('accepts a product as the admin API returns it, so the list can hide it', async () => {
    const { id } = await createProduct(db, input())
    const product = (await getProductForAdmin(db, id))!
    await updateProduct(db, id, productInputSchema.parse({ ...product, visible: false }))
    expect((await getProductForAdmin(db, id))!.visible).toBe(false)
  })
  it('saves the product with its categories and replaces them on update', async () => {
    const a = await createCategory(db, 'A')
    const b = await createCategory(db, 'B')
    const p = await createProduct(db, input({ categoryIds: [a.id, b.id], descriptionHtml: '<script>x</script><p>ok</p>' }))
    expect(p.slug).toBe('vela')
    expect((await getProductForAdmin(db, p.id))).toMatchObject({ descriptionHtml: '<p>ok</p>', categoryIds: [a.id, b.id] })
    await updateProduct(db, p.id, input({ title: 'Vela 2', slug: 'vela', categoryIds: [b.id] }))
    expect(await getProductForAdmin(db, p.id)).toMatchObject({ title: 'Vela 2', categoryIds: [b.id] })
  })

  it('picks a free slug on create, rejects an update collision with 409 and unknown ids with 404', async () => {
    await createProduct(db, input())
    expect((await createProduct(db, input())).slug).toBe('vela-2')
    expect((await createProduct(db, input())).slug).toBe('vela-3')
    const other = await createProduct(db, input({ slug: 'otra' }))
    await expect(updateProduct(db, other.id, input({ slug: 'vela' }))).rejects.toMatchObject({ statusCode: 409, message: 'Ya hay otro producto con ese título. Cambia el título.' })
    await expect(updateProduct(db, 999, input())).rejects.toMatchObject({ statusCode: 404 })
    expect(await getProductForAdmin(db, 999)).toBeNull()
  })

  it('stores the customization hint and clears it when empty', async () => {
    const p = await createProduct(db, input({ isCustomizable: true, customizationHint: '  Nombres y fecha ' }))
    expect(await getProductForAdmin(db, p.id)).toMatchObject({ customizationHint: 'Nombres y fecha' })
    await updateProduct(db, p.id, input({ slug: 'vela', isCustomizable: true, customizationHint: '' }))
    expect(await getProductForAdmin(db, p.id)).toMatchObject({ customizationHint: null })
  })

  it('lists hidden products too', async () => {
    await createProduct(db, input({ visible: false }))
    expect(await listAllProducts(db)).toHaveLength(1)
  })

  it('returns the blob keys of a deleted product and keeps its order lines', async () => {
    const p = await createProduct(db, input())
    await addProductImage(db, p.id, 'k1')
    await addProductImage(db, p.id, 'k2')
    const [o] = await db.insert(orders).values({ customerName: 'n', customerEmail: 'e@e.es', shippingAddress: { line1: 'a', city: 'b', postalCode: '1', country: 'ES' }, subtotalCents: 1, shippingCents: 0, totalCents: 1, stripeSessionId: 's' }).returning()
    await db.insert(orderLines).values({ orderId: o!.id, productId: p.id, title: 'Vela', unitPriceCents: 500, quantity: 1 })
    expect((await deleteProduct(db, p.id)).sort()).toEqual(['k1', 'k2'])
    expect((await db.select().from(orderLines))[0]!.productId).toBeNull()
    expect(await db.select().from(productImages)).toHaveLength(0)
    await expect(deleteProduct(db, p.id)).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('product images', () => {
  it('appends, reorders strictly and deletes', async () => {
    const p = await createProduct(db, input())
    const i1 = await addProductImage(db, p.id, 'k1')
    const i2 = await addProductImage(db, p.id, 'k2')
    expect(i2.position).toBeGreaterThan(i1.position)
    await reorderProductImages(db, p.id, [i2.id, i1.id])
    expect((await getProductForAdmin(db, p.id))!.images.map(i => i.blobKey)).toEqual(['k2', 'k1'])
    await expect(reorderProductImages(db, p.id, [i1.id])).rejects.toMatchObject({ statusCode: 400 })
    await expect(reorderProductImages(db, p.id, [i1.id, i1.id])).rejects.toMatchObject({ statusCode: 400 })
    expect(await replaceProductImage(db, p.id, i1.id, 'k1b')).toBe('k1')
    await expect(replaceProductImage(db, p.id + 1, i1.id, 'x')).rejects.toMatchObject({ statusCode: 404 })
    expect((await getProductForAdmin(db, p.id))!.images.map(i => i.blobKey)).toEqual(['k2', 'k1b'])
    expect(await deleteProductImage(db, p.id, i1.id)).toBe('k1b')
    await expect(deleteProductImage(db, p.id, i1.id)).rejects.toMatchObject({ statusCode: 404 })
  })
})
