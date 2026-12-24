import { beforeEach, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { createTestDb } from '../helpers/db'
import type { Db } from '../../server/db/client'
import { products } from '../../server/db/schema'
import type { CartLineInput } from '../../shared/utils/cart'
import { buildSessionParams, checkoutBodySchema, priceCart } from '../../server/lib/checkout'

let db: Db
let p: typeof products.$inferSelect

beforeEach(async () => {
  db = await createTestDb()
  ;[p] = await db.insert(products).values({
    title: 'Abanico', slug: 'abanico', priceCents: 290, isCustomizable: true, minQuantity: 25, visible: true,
  }).returning()
})

describe('priceCart', () => {
  it('prices from the database, whatever the browser says', async () => {
    const r = await priceCart(db, [{ productId: p.id, quantity: 25, customization: 'Ana', priceCents: 1 } as CartLineInput])
    expect(r).toMatchObject({ ok: true, subtotalCents: 7250, shippingCents: 0 })
  })
  it('rejects a hidden product with a message naming it', async () => {
    await db.update(products).set({ visible: false }).where(eq(products.id, p.id))
    const r = await priceCart(db, [{ productId: p.id, quantity: 25, customization: 'Ana' }])
    expect(r).toMatchObject({ ok: false, problems: [{ productId: p.id }] })
  })
  it('rejects a deleted product', async () => {
    await db.delete(products).where(eq(products.id, p.id))
    const r = await priceCart(db, [{ productId: p.id, quantity: 25, customization: 'Ana' }])
    expect(r).toMatchObject({ ok: false, problems: [{ productId: p.id }] })
  })
  it('rejects quantities below the minimum', async () => {
    const r = await priceCart(db, [{ productId: p.id, quantity: 5, customization: 'Ana' }])
    expect(r.ok).toBe(false)
  })
  it('drops the customization of non-customizable products', async () => {
    await db.update(products).set({ isCustomizable: false }).where(eq(products.id, p.id))
    const r = await priceCart(db, [{ productId: p.id, quantity: 25, customization: 'Ana' }])
    expect(r).toMatchObject({ ok: true, items: [{ customization: null }] })
  })
  it('charges shipping below the threshold', async () => {
    await db.update(products).set({ minQuantity: 1 }).where(eq(products.id, p.id))
    const r = await priceCart(db, [{ productId: p.id, quantity: 10, customization: 'Ana' }])
    expect(r).toMatchObject({ ok: true, subtotalCents: 2900, shippingCents: 495 })
  })
})

describe('checkoutBodySchema', () => {
  it('trims customization and defaults it to empty', () => {
    const r = checkoutBodySchema.parse({ lines: [{ productId: 1, quantity: 2, customization: ' Ana ' }, { productId: 2, quantity: 1 }] })
    expect(r.lines.map(l => l.customization)).toEqual(['Ana', ''])
  })
  it('rejects empty carts', () => {
    expect(() => checkoutBodySchema.parse({ lines: [] })).toThrow()
  })
})

describe('buildSessionParams', () => {
  const cart = { items: [{ productId: 7, title: 'Abanico', unitPriceCents: 290, quantity: 25, customization: 'Ana' }], shippingCents: 495 }
  it('builds the session with database prices, the line customization and Spain-only shipping', () => {
    const params = buildSessionParams(cart, 'https://x.test')
    expect(params.line_items![0]).toMatchObject({ quantity: 25, price_data: { currency: 'eur', unit_amount: 290, product_data: { name: 'Abanico', description: 'Personalización: Ana', metadata: { productId: '7', customization: 'Ana' } } } })
    expect(params).toMatchObject({ mode: 'payment', allow_promotion_codes: true, phone_number_collection: { enabled: true }, shipping_address_collection: { allowed_countries: ['ES'] }, consent_collection: { terms_of_service: 'required' } })
    expect(params.shipping_options![0]).toMatchObject({ shipping_rate_data: { display_name: 'Envío estándar', type: 'fixed_amount', fixed_amount: { amount: 495, currency: 'eur' } } })
    expect(params.success_url).toBe('https://x.test/pedido/recibido?session_id={CHECKOUT_SESSION_ID}')
    expect(params.cancel_url).toBe('https://x.test/carrito?cancelado=1')
  })
  it('expires after an hour, so an old price cannot be paid the next day', () => {
    const inAnHour = Date.now() / 1000 + 3600
    expect(Math.abs(buildSessionParams(cart, 'https://x.test').expires_at! - inAnHour)).toBeLessThan(5)
  })
  it('names free shipping and omits description without customization', () => {
    const params = buildSessionParams({ items: [{ ...cart.items[0]!, customization: null }], shippingCents: 0 }, 'https://x.test')
    expect(params.shipping_options![0]).toMatchObject({ shipping_rate_data: { display_name: 'Envío gratuito' } })
    const pd = (params.line_items![0]!.price_data as { product_data: { description?: string; metadata: object } }).product_data
    expect(pd.description).toBeUndefined()
    expect(pd.metadata).toEqual({ productId: '7' })
  })
})
