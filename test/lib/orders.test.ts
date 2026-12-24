import { describe, expect, it } from 'vitest'
import { createTestDb } from '../helpers/db'
import { orderLines, orders, products } from '../../server/db/schema'
import { createOrder, getOrder, listOrders, orderFromSession, updateOrder } from '../../server/lib/orders'
import { formatOrderNumber, isRemoteZone } from '../../shared/utils/orders'
import { paidSession } from '../fixtures/checkout-session'

describe('orderFromSession', () => {
  it('maps a paid session to an order with its lines', () => {
    const r = orderFromSession(paidSession())!
    expect(r.order).toMatchObject({ stripeSessionId: 'cs_test_1', customerEmail: 'ana@example.com', discountCode: 'BODA10', discountCents: 500 })
    expect(r.lines.map(l => [l.quantity, l.customization])).toEqual([[10, 'Ana'], [15, 'Luis']])
  })
  it('maps customer, address, amounts and line details', () => {
    const r = orderFromSession(paidSession())!
    expect(r.order).toMatchObject({
      customerName: 'Ana García',
      customerPhone: '+34600000000',
      shippingAddress: { line1: 'Calle Mayor 1', line2: '2º B', city: 'Madrid', postalCode: '28013', state: 'M', country: 'ES' },
      subtotalCents: 7250,
      shippingCents: 0,
      totalCents: 6750,
      stripePaymentIntentId: 'pi_1',
    })
    expect(r.lines[0]).toEqual({ productId: 1, title: 'Abanico', unitPriceCents: 290, quantity: 10, customization: 'Ana' })
  })
  it('returns null while the payment is not confirmed', () => {
    expect(orderFromSession(paidSession({ payment_status: 'unpaid' }))).toBeNull()
  })
  it.each(['paid', 'no_payment_required'] as const)('creates an order for a zero-total checkout without payment intent (%s)', (payment_status) => {
    const r = orderFromSession(paidSession({ payment_status, payment_intent: null, amount_total: 0 }))!
    expect(r.order).toMatchObject({ stripePaymentIntentId: null, totalCents: 0 })
  })
  it('rejects a paid checkout with an amount but no payment intent', () => {
    expect(() => orderFromSession(paidSession({ payment_intent: null }))).toThrow('missing order data')
  })
  it('accepts an unexpanded payment intent and no discount', () => {
    const r = orderFromSession(paidSession({ payment_intent: 'pi_2', discounts: [], total_details: { amount_discount: 0, amount_shipping: 0, amount_tax: 0 } }))!
    expect(r.order).toMatchObject({ stripePaymentIntentId: 'pi_2', discountCode: null, discountCents: 0 })
  })
  it('stores a null product id when the metadata has no valid one', () => {
    const s = paidSession()
    const product = s.line_items!.data[0]!.price!.product as { metadata: Record<string, string> }
    product.metadata = { productId: 'abc' }
    expect(orderFromSession(s)!.lines[0]).toMatchObject({ productId: null, customization: null })
  })
  it('throws instead of dropping a paid order with missing data', () => {
    expect(() => orderFromSession(paidSession({ payment_intent: null }))).toThrow()
    expect(() => orderFromSession(paidSession({ customer_details: null }))).toThrow()
    expect(() => orderFromSession(paidSession({ collected_information: null }))).toThrow()
    expect(() => orderFromSession(paidSession({ line_items: undefined }))).toThrow()
  })
})

describe('createOrder', () => {
  it('creates the order only once for the same session', async () => {
    const db = await createTestDb()
    expect(await createOrder(db, orderFromSession(paidSession())!)).not.toBeNull()
    expect(await createOrder(db, orderFromSession(paidSession())!)).toBeNull()
    expect(await db.select().from(orders)).toHaveLength(1)
    expect(await db.select().from(orderLines)).toHaveLength(2)
  })
  it('stores a zero-total order without payment intent', async () => {
    const db = await createTestDb()
    const created = await createOrder(db, orderFromSession(paidSession({ payment_status: 'no_payment_required', payment_intent: null }))!)
    expect(created).toMatchObject({ stripePaymentIntentId: null })
  })
  it('keeps the order when a product was deleted after checkout', async () => {
    const db = await createTestDb()
    const created = (await createOrder(db, orderFromSession(paidSession())!))!
    expect(created.lines.map(l => l.productId)).toEqual([null, null])
  })
  it('returns the new order with its lines, readable with getOrder', async () => {
    const db = await createTestDb()
    await db.insert(products).values({ id: 1, title: 'Abanico', slug: 'abanico', priceCents: 290 })
    const created = (await createOrder(db, orderFromSession(paidSession())!))!
    expect(created).toMatchObject({ status: 'pagado', lines: [{ orderId: created.id, productId: 1, quantity: 10 }, { orderId: created.id, productId: 1, quantity: 15 }] })
    expect(await getOrder(db, created.id)).toEqual(created)
    expect(await getOrder(db, created.id + 1)).toBeNull()
  })
})

describe('order helpers', () => {
  it('formats order numbers and flags remote zones', () => {
    expect(formatOrderNumber(42)).toBe('ORI-00042')
    expect(['35001', '38200', '51001', '52001'].every(isRemoteZone)).toBe(true)
    expect(isRemoteZone('28001')).toBe(false)
    expect(isRemoteZone(null)).toBe(false)
  })
})

describe('updateOrder', () => {
  it('reports becameShipped only on the transition into enviado', async () => {
    const db = await createTestDb()
    const { id } = (await createOrder(db, orderFromSession(paidSession())!))!
    expect((await updateOrder(db, id, { status: 'enviado', trackingNumber: 'T1' }))!.becameShipped).toBe(true)
    const again = (await updateOrder(db, id, { status: 'enviado' }))!
    expect(again.becameShipped).toBe(false)
    expect(again.order.trackingNumber).toBe('T1')
    const notes = await updateOrder(db, id, { internalNotes: 'hola' })
    expect(notes).toMatchObject({ becameShipped: false, order: { status: 'enviado', internalNotes: 'hola' } })
  })
  it('returns null for a missing order', async () => {
    expect(await updateOrder(await createTestDb(), 99, { status: 'enviado' })).toBeNull()
  })
})

describe('listOrders', () => {
  it('filters orders by status, newest first', async () => {
    const db = await createTestDb()
    const a = (await createOrder(db, orderFromSession(paidSession())!))!
    const b = (await createOrder(db, orderFromSession(paidSession({ id: 'cs_test_2' }))!))!
    await updateOrder(db, a.id, { status: 'enviado' })
    expect((await listOrders(db)).map(o => o.id)).toEqual([b.id, a.id])
    expect((await listOrders(db, 'enviado')).map(o => o.id)).toEqual([a.id])
    expect(await listOrders(db, 'cancelado')).toEqual([])
  })
})
