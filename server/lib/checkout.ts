import { z } from 'zod'
import { eq, inArray, and } from 'drizzle-orm'
import type Stripe from 'stripe'
import type { Db } from '../db/client'
import { products } from '../db/schema'
import { cartProblems, shippingCents as computeShipping, type CartLineInput, type CartProblem, type CartRules } from '../../shared/utils/cart'
import { getSettings } from './settings'

export const checkoutBodySchema = z.object({
  lines: z.array(z.object({
    productId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(10000),
    customization: z.string().trim().max(500).default(''),
  })).min(1).max(50),
})

export type PricedItem = {
  productId: number
  title: string
  unitPriceCents: number
  quantity: number
  customization: string | null
}

export type PricedCart = { items: PricedItem[]; shippingCents: number }

export async function priceCart(db: Db, lines: CartLineInput[]): Promise<
  { ok: false; problems: CartProblem[] } | ({ ok: true; subtotalCents: number } & PricedCart)
> {
  const ids = [...new Set(lines.map(l => l.productId))]
  const rows = ids.length
    ? await db.select().from(products).where(and(inArray(products.id, ids), eq(products.visible, true)))
    : []
  const byId = new Map(rows.map(r => [r.id, r]))
  const rules = new Map<number, CartRules>(rows.map(r => [r.id, {
    title: r.title,
    minQuantity: r.minQuantity,
    maxQuantity: r.maxQuantity,
    isCustomizable: r.isCustomizable,
  }]))

  const problems = cartProblems(lines, rules)
  if (problems.length) return { ok: false, problems }

  const items = lines.map((l): PricedItem => {
    const product = byId.get(l.productId)!
    return {
      productId: product.id,
      title: product.title,
      unitPriceCents: product.priceCents,
      quantity: l.quantity,
      customization: product.isCustomizable ? l.customization.trim() : null,
    }
  })
  const subtotalCents = items.reduce((n, i) => n + i.unitPriceCents * i.quantity, 0)
  return { ok: true, items, subtotalCents, shippingCents: computeShipping(subtotalCents, await getSettings(db)) }
}

export function buildSessionParams(cart: PricedCart, siteUrl: string): Stripe.Checkout.SessionCreateParams {
  return {
    mode: 'payment',
    // Otherwise prices stay payable for 24 hours after a change; Stripe's minimum is 30 minutes
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    line_items: cart.items.map(i => ({
      quantity: i.quantity,
      price_data: {
        currency: 'eur',
        unit_amount: i.unitPriceCents,
        product_data: {
          name: i.title,
          ...(i.customization ? { description: `Personalización: ${i.customization}` } : {}),
          metadata: { productId: String(i.productId), ...(i.customization ? { customization: i.customization } : {}) },
        },
      },
    })),
    allow_promotion_codes: true,
    phone_number_collection: { enabled: true },
    shipping_address_collection: { allowed_countries: ['ES'] },
    consent_collection: { terms_of_service: 'required' },
    shipping_options: [{
      shipping_rate_data: {
        display_name: cart.shippingCents === 0 ? 'Envío gratuito' : 'Envío estándar',
        type: 'fixed_amount',
        fixed_amount: { amount: cart.shippingCents, currency: 'eur' },
      },
    }],
    success_url: `${siteUrl}/pedido/recibido?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/carrito?cancelado=1`,
  }
}
