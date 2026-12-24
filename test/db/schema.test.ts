import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { categories, orders, productCategories, products, settings } from '../../server/db/schema'
import { createTestDb } from '../helpers/db'

const order = (stripeSessionId: string) => ({
  customerName: 'Ana',
  customerEmail: 'ana@example.com',
  shippingAddress: { line1: 'Calle 1', city: 'Madrid', postalCode: '28001', country: 'ES' },
  subtotalCents: 290,
  shippingCents: 495,
  totalCents: 785,
  stripeSessionId,
  stripePaymentIntentId: 'pi_1',
})

describe('database schema', () => {
  it('applies migrations and links a product to several categories', async () => {
    const db = await createTestDb()
    const [a, b] = await db.insert(categories).values([{ name: 'Bodas', slug: 'bodas' }, { name: 'Bautizos', slug: 'bautizos' }]).returning()
    const [p] = await db.insert(products).values({ title: 'Abanico', slug: 'abanico', priceCents: 290 }).returning()
    await db.insert(productCategories).values([{ productId: p.id, categoryId: a.id }, { productId: p.id, categoryId: b.id }])
    await db.delete(categories).where(eq(categories.id, a.id))
    expect(await db.select().from(productCategories)).toHaveLength(1)
    expect(await db.select().from(products)).toHaveLength(1)
  })

  it('rejects a second order with the same stripe session id', async () => {
    const db = await createTestDb()
    await db.insert(orders).values(order('cs_1'))
    await expect(db.insert(orders).values(order('cs_1'))).rejects.toThrow()
  })

  it('seeds the settings row', async () => {
    const [s] = await (await createTestDb()).select().from(settings)
    expect(s).toMatchObject({ id: 1, shippingCents: 495, freeShippingThresholdCents: 5000 })
  })
})
