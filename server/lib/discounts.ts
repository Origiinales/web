import { z } from 'zod'
import type Stripe from 'stripe'

export const discountInputSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(30).regex(/^[A-Z0-9_-]+$/),
  kind: z.enum(['percent', 'amount']),
  value: z.number().int().min(1),
  expiresAt: z.iso.datetime().refine(v => new Date(v).getTime() > Date.now(), 'La caducidad tiene que ser futura.').optional(),
  maxRedemptions: z.number().int().min(1).optional(),
  minimumCents: z.number().int().min(1).optional(),
}).refine(d => d.kind === 'amount' || d.value <= 100, { path: ['value'], message: 'El porcentaje no puede pasar de 100.' })

export type DiscountInput = z.infer<typeof discountInputSchema>

export type DiscountView = {
  id: string
  code: string
  active: boolean
  kind: 'percent' | 'amount'
  value: number
  timesRedeemed: number
  maxRedemptions: number | null
  expiresAt: string | null
  minimumCents: number | null
}

export function toStripeParams(input: DiscountInput): { coupon: Stripe.CouponCreateParams, promotionCode: Omit<Stripe.PromotionCodeCreateParams, 'promotion'> } {
  const coupon: Stripe.CouponCreateParams = input.kind === 'percent'
    ? { percent_off: input.value, duration: 'once', name: input.code }
    : { amount_off: input.value, currency: 'eur', duration: 'once', name: input.code }
  const promotionCode: Omit<Stripe.PromotionCodeCreateParams, 'promotion'> = { code: input.code }
  if (input.expiresAt) promotionCode.expires_at = Math.floor(new Date(input.expiresAt).getTime() / 1000)
  if (input.maxRedemptions) promotionCode.max_redemptions = input.maxRedemptions
  if (input.minimumCents) promotionCode.restrictions = { minimum_amount: input.minimumCents, minimum_amount_currency: 'eur' }
  return { coupon, promotionCode }
}

export function toDiscountView(pc: Stripe.PromotionCode): DiscountView {
  const coupon = typeof pc.promotion.coupon === 'object' ? pc.promotion.coupon : null
  const percent = coupon?.percent_off != null
  return {
    id: pc.id,
    code: pc.code,
    active: pc.active,
    kind: percent ? 'percent' : 'amount',
    value: (percent ? coupon?.percent_off : coupon?.amount_off) ?? 0,
    timesRedeemed: pc.times_redeemed,
    maxRedemptions: pc.max_redemptions,
    expiresAt: pc.expires_at ? new Date(pc.expires_at * 1000).toISOString() : null,
    minimumCents: pc.restrictions.minimum_amount,
  }
}

export class DiscountError extends Error {
  constructor(public statusCode: 404 | 409 | 500 | 502, message: string) {
    super(message)
  }
}

export type DiscountGateway = {
  coupons: {
    create(params: Stripe.CouponCreateParams): Promise<{ id: string }>
    del(id: string): Promise<unknown>
  }
  promotionCodes: {
    create(params: Stripe.PromotionCodeCreateParams): Promise<{ id: string }>
    retrieve(id: string): Promise<{ promotion: { coupon: string | { id: string } | null } }>
    update(id: string, params: { active: boolean }): Promise<unknown>
  }
}

type StripeLikeError = { type?: string, code?: string, message?: string }

function stripeFailure(e: unknown, action: string): DiscountError {
  console.error('Stripe discount call failed', e)
  if ((e as StripeLikeError).type === 'StripeConnectionError') {
    return new DiscountError(500, 'No se ha podido conectar con Stripe. Inténtalo de nuevo.')
  }
  return new DiscountError(502, `Stripe no ha podido ${action}. Inténtalo de nuevo.`)
}

function existingCodeFailure(e: unknown, action: string): DiscountError {
  const err = e as StripeLikeError
  if (err.type === 'StripeInvalidRequestError' && err.code === 'resource_missing') {
    return new DiscountError(404, 'Código no encontrado.')
  }
  return stripeFailure(e, action)
}

// Stripe keeps listing a promotion code after its coupon is deleted
const isDeleted = (pc: Stripe.PromotionCode) =>
  typeof pc.promotion.coupon === 'object' && !!pc.promotion.coupon && 'deleted' in pc.promotion.coupon

export async function listDiscounts(stripe: Pick<Stripe, 'promotionCodes'>): Promise<DiscountView[]> {
  try {
    const list = await stripe.promotionCodes.list({ limit: 100, expand: ['data.promotion.coupon'] })
    return list.data.filter(pc => !isDeleted(pc)).map(toDiscountView)
  } catch (e) {
    throw stripeFailure(e, 'cargar los códigos')
  }
}

export async function createDiscount(stripe: DiscountGateway, input: DiscountInput): Promise<void> {
  const params = toStripeParams(input)
  let couponId: string
  try {
    couponId = (await stripe.coupons.create(params.coupon)).id
  } catch (e) {
    throw stripeFailure(e, 'crear el código')
  }
  try {
    await stripe.promotionCodes.create({ ...params.promotionCode, promotion: { type: 'coupon', coupon: couponId } })
  } catch (e) {
    await stripe.coupons.del(couponId).catch(err => console.error('Orphan coupon not removed', couponId, err))
    const err = e as StripeLikeError
    if (err.type === 'StripeInvalidRequestError' && (err.code === 'resource_already_exists' || /already exists/i.test(err.message ?? ''))) {
      throw new DiscountError(409, 'Ese código ya existe.')
    }
    throw stripeFailure(e, 'crear el código')
  }
}

export async function setDiscountActive(stripe: DiscountGateway, id: string, active: boolean): Promise<void> {
  try {
    await stripe.promotionCodes.update(id, { active })
  } catch (e) {
    throw existingCodeFailure(e, 'actualizar el código')
  }
}

// Stripe cannot delete promotion codes; deleting the coupon disables the code for good and frees its name
export async function deleteDiscount(stripe: DiscountGateway, id: string): Promise<void> {
  try {
    const { coupon } = (await stripe.promotionCodes.retrieve(id)).promotion
    if (!coupon) throw new DiscountError(404, 'Código no encontrado.')
    await stripe.coupons.del(typeof coupon === 'string' ? coupon : coupon.id)
  } catch (e) {
    throw e instanceof DiscountError ? e : existingCodeFailure(e, 'borrar el código')
  }
}
