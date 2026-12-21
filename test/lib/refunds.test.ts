import { describe, expect, it, vi } from 'vitest'
import { createTestDb } from '../helpers/db'
import { createOrder, orderFromSession } from '../../server/lib/orders'
import { paidSession } from '../fixtures/checkout-session'
import { refunds } from '../../server/db/schema'
import { createRefund, refundableCents, RefundError, validateRefund } from '../../server/lib/refunds'
import { formatPrice } from '../../shared/utils/money'

describe('refunds', () => {
  it('computes what is left to refund', () => {
    expect(refundableCents(5000, [{ amountCents: 2000 }, { amountCents: 1000 }])).toBe(2000)
    expect(refundableCents(5000, [])).toBe(5000)
  })
  it('validates the amount', () => {
    expect(validateRefund(2001, 2000)).toBe(`No se puede devolver más de ${formatPrice(2000)}.`)
    expect(validateRefund(0, 2000)).toBe('El importe tiene que ser mayor que 0.')
    expect(validateRefund(2000, 2000)).toBeNull()
  })
})

async function setup(overrides = {}) {
  const db = await createTestDb()
  const order = (await createOrder(db, orderFromSession(paidSession({ amount_total: 5000, ...overrides }))!))!
  const create = vi.fn(async () => ({ id: `re_${Math.random()}` }))
  return { db, order, create, stripe: { refunds: { create } } }
}
const uuid = '11111111-1111-4111-8111-111111111111'

describe('createRefund', () => {
  it('rejects the second partial refund that exceeds the total and calls Stripe once', async () => {
    const { db, order, create, stripe } = await setup()
    await createRefund(db, stripe, order.id, { amountCents: 3000, reason: '', requestId: uuid })
    await expect(createRefund(db, stripe, order.id, { amountCents: 2500, reason: '', requestId: uuid.replace('1111', '2222') })).rejects.toMatchObject({ statusCode: 400 })
    expect(create).toHaveBeenCalledTimes(1)
    expect(await db.select().from(refunds)).toHaveLength(1)
  })
  it('passes the idempotency key to Stripe', async () => {
    const { db, order, create, stripe } = await setup()
    await createRefund(db, stripe, order.id, { amountCents: 1000, reason: 'x', requestId: uuid })
    expect(create).toHaveBeenCalledWith({ payment_intent: 'pi_1', amount: 1000 }, { idempotencyKey: `refund-${order.id}-${uuid}` })
  })
  it('never calls Stripe without a payment intent', async () => {
    const { db, order, create, stripe } = await setup({ payment_status: 'no_payment_required', payment_intent: null })
    await expect(createRefund(db, stripe, order.id, { amountCents: 100, reason: '', requestId: uuid })).rejects.toMatchObject({ statusCode: 400 })
    expect(create).not.toHaveBeenCalled()
  })
  it('returns 404 for a missing order', async () => {
    const { db, stripe } = await setup()
    await expect(createRefund(db, stripe, 999, { amountCents: 100, reason: '', requestId: uuid })).rejects.toMatchObject({ statusCode: 404 })
  })
  it('writes nothing and maps to 502 when Stripe fails', async () => {
    const { db, order, create, stripe } = await setup()
    create.mockRejectedValueOnce(Object.assign(new Error('boom'), { type: 'StripeInvalidRequestError' }))
    const err = await createRefund(db, stripe, order.id, { amountCents: 100, reason: '', requestId: uuid }).catch(e => e)
    expect(err).toBeInstanceOf(RefundError)
    expect(err.statusCode).toBe(502)
    expect(err.message).not.toContain('boom')
    expect(await db.select().from(refunds)).toHaveLength(0)
  })
  it('maps connection errors to 500', async () => {
    const { db, order, create, stripe } = await setup()
    create.mockRejectedValueOnce(Object.assign(new Error('net'), { type: 'StripeConnectionError' }))
    await expect(createRefund(db, stripe, order.id, { amountCents: 100, reason: '', requestId: uuid })).rejects.toMatchObject({ statusCode: 500 })
  })
  it('reports a saved-in-Stripe-only refund as 500 when the insert fails', async () => {
    const { db, order, create, stripe } = await setup()
    create.mockResolvedValueOnce({ id: null as unknown as string })
    await expect(createRefund(db, stripe, order.id, { amountCents: 100, reason: '', requestId: uuid })).rejects.toMatchObject({ statusCode: 500 })
  })
})
