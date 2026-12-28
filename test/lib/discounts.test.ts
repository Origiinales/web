import { afterEach, describe, expect, it, vi } from 'vitest'
import type Stripe from 'stripe'
import { createDiscount, deleteDiscount, DiscountError, discountInputSchema, listDiscounts, setDiscountActive, toDiscountView, toStripeParams } from '../../server/lib/discounts'

const valid = { code: 'boda10', kind: 'percent', value: 10 }
const input = (o = {}) => discountInputSchema.parse({ ...valid, ...o })

const promotionCodeFixture = {
  id: 'promo_1',
  code: 'BODA10',
  active: true,
  times_redeemed: 3,
  max_redemptions: 20,
  expires_at: 1814399999,
  restrictions: { minimum_amount: 3000, minimum_amount_currency: 'eur' },
  promotion: { type: 'coupon', coupon: { id: 'co_1', percent_off: 10, amount_off: null } },
} as unknown as Stripe.PromotionCode

function stub() {
  const couponCreate = vi.fn(async () => ({ id: 'co_1' }))
  const couponDel = vi.fn(async () => ({}))
  const promoCreate = vi.fn(async () => ({ id: 'promo_1' }))
  const promoUpdate = vi.fn(async () => ({}))
  const promoRetrieve = vi.fn(async () => ({ promotion: { coupon: 'co_1' } }))
  return { couponCreate, couponDel, promoCreate, promoUpdate, promoRetrieve, stripe: { coupons: { create: couponCreate, del: couponDel }, promotionCodes: { create: promoCreate, update: promoUpdate, retrieve: promoRetrieve } } }
}

describe('discount params', () => {
  afterEach(() => vi.useRealTimers())
  it('builds a percent coupon', () => {
    expect(toStripeParams(input()).coupon).toEqual({ percent_off: 10, duration: 'once', name: 'BODA10' })
  })
  it('builds an amount coupon', () => {
    expect(toStripeParams(input({ kind: 'amount', value: 500 })).coupon).toEqual({ amount_off: 500, currency: 'eur', duration: 'once', name: 'BODA10' })
  })
  it('builds the promotion code with limits', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-21T00:00:00Z'))
    const params = toStripeParams(input({ expiresAt: '2027-06-30T23:59:59Z', maxRedemptions: 20, minimumCents: 3000 }))
    expect(params.promotionCode).toMatchObject({ code: 'BODA10', expires_at: 1814399999, max_redemptions: 20, restrictions: { minimum_amount: 3000, minimum_amount_currency: 'eur' } })
  })
})

describe('discountInputSchema', () => {
  it('uppercases the code', () => expect(input().code).toBe('BODA10'))
  it('rejects bad values', () => {
    expect(discountInputSchema.safeParse({ ...valid, value: 150 }).success).toBe(false)
    expect(discountInputSchema.safeParse({ ...valid, value: 0 }).success).toBe(false)
    expect(discountInputSchema.safeParse({ ...valid, code: 'ab' }).success).toBe(false)
    expect(discountInputSchema.safeParse({ ...valid, code: 'a b' }).success).toBe(false)
    expect(discountInputSchema.safeParse({ ...valid, expiresAt: '2020-01-01T00:00:00Z' }).success).toBe(false)
    expect(discountInputSchema.safeParse({ ...valid, maxRedemptions: 0 }).success).toBe(false)
  })
  it('accepts an amount larger than 100', () => {
    expect(discountInputSchema.safeParse({ ...valid, kind: 'amount', value: 500 }).success).toBe(true)
  })
})

describe('toDiscountView', () => {
  it('maps a promotion code', () => {
    expect(toDiscountView(promotionCodeFixture)).toEqual({
      id: 'promo_1', code: 'BODA10', active: true, kind: 'percent', value: 10, timesRedeemed: 3,
      maxRedemptions: 20, expiresAt: '2027-06-30T23:59:59.000Z', minimumCents: 3000,
    })
  })
  it('maps an amount coupon', () => {
    const pc = { ...promotionCodeFixture, promotion: { type: 'coupon', coupon: { percent_off: null, amount_off: 500 } } } as unknown as Stripe.PromotionCode
    expect(toDiscountView(pc)).toMatchObject({ kind: 'amount', value: 500 })
  })
})

describe('createDiscount', () => {
  it('creates the coupon then the promotion code', async () => {
    const s = stub()
    await createDiscount(s.stripe, input())
    expect(s.couponCreate).toHaveBeenCalledWith({ percent_off: 10, duration: 'once', name: 'BODA10' })
    expect(s.promoCreate).toHaveBeenCalledWith(expect.objectContaining({ code: 'BODA10', promotion: { type: 'coupon', coupon: 'co_1' } }))
  })
  it('maps a duplicate code to 409 and removes the orphan coupon', async () => {
    const s = stub()
    s.promoCreate.mockRejectedValueOnce(Object.assign(new Error("An active promotion code with `code: 'BODA10'` already exists."), { type: 'StripeInvalidRequestError' }))
    const err = await createDiscount(s.stripe, input()).catch(e => e)
    expect(err).toBeInstanceOf(DiscountError)
    expect(err).toMatchObject({ statusCode: 409, message: 'Ese código ya existe.' })
    expect(s.couponDel).toHaveBeenCalledWith('co_1')
  })
  it('detects a duplicate by error code alone', async () => {
    const s = stub()
    s.promoCreate.mockRejectedValueOnce(Object.assign(new Error('otro texto'), { type: 'StripeInvalidRequestError', code: 'resource_already_exists' }))
    await expect(createDiscount(s.stripe, input())).rejects.toMatchObject({ statusCode: 409 })
  })
  it('maps other failures to 502 and still tolerates a failing cleanup', async () => {
    const s = stub()
    s.promoCreate.mockRejectedValueOnce(Object.assign(new Error('boom'), { type: 'StripeAPIError' }))
    s.couponDel.mockRejectedValueOnce(new Error('nope'))
    const err = await createDiscount(s.stripe, input()).catch(e => e)
    expect(err.statusCode).toBe(502)
    expect(err.message).not.toContain('boom')
  })
  it('maps connection errors to 500', async () => {
    const s = stub()
    s.couponCreate.mockRejectedValueOnce(Object.assign(new Error('x'), { type: 'StripeConnectionError' }))
    await expect(createDiscount(s.stripe, input())).rejects.toMatchObject({ statusCode: 500 })
    expect(s.promoCreate).not.toHaveBeenCalled()
  })
})

describe('setDiscountActive', () => {
  it('updates the promotion code', async () => {
    const s = stub()
    await setDiscountActive(s.stripe, 'promo_1', false)
    expect(s.promoUpdate).toHaveBeenCalledWith('promo_1', { active: false })
  })
  it('maps a missing code to 404', async () => {
    const s = stub()
    s.promoUpdate.mockRejectedValueOnce(Object.assign(new Error('x'), { type: 'StripeInvalidRequestError', code: 'resource_missing' }))
    await expect(setDiscountActive(s.stripe, 'promo_x', true)).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('deleteDiscount', () => {
  it('deletes the coupon behind the code', async () => {
    const s = stub()
    await deleteDiscount(s.stripe, 'promo_1')
    expect(s.promoRetrieve).toHaveBeenCalledWith('promo_1')
    expect(s.couponDel).toHaveBeenCalledWith('co_1')
  })
  it('maps an already deleted code to 404', async () => {
    const s = stub()
    s.couponDel.mockRejectedValueOnce(Object.assign(new Error('x'), { type: 'StripeInvalidRequestError', code: 'resource_missing' }))
    await expect(deleteDiscount(s.stripe, 'promo_1')).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('listDiscounts', () => {
  it('hides the codes whose coupon was deleted', async () => {
    const deleted = { ...promotionCodeFixture, id: 'promo_2', active: false, promotion: { type: 'coupon', coupon: { id: 'co_2', object: 'coupon', deleted: true } } }
    const stripe = { promotionCodes: { list: async () => ({ data: [promotionCodeFixture, deleted] }) } } as unknown as Stripe
    expect((await listDiscounts(stripe)).map(d => d.id)).toEqual(['promo_1'])
  })
})
