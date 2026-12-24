import type Stripe from 'stripe'

function line(id: string, quantity: number, customization: string) {
  return {
    id,
    object: 'item',
    description: 'Abanico',
    quantity,
    amount_subtotal: 290 * quantity,
    amount_total: 290 * quantity,
    price: {
      id: `price_${id}`,
      unit_amount: 290,
      currency: 'eur',
      product: {
        id: `prod_${id}`,
        object: 'product',
        name: 'Abanico',
        description: `Personalización: ${customization}`,
        metadata: { productId: '1', customization },
      },
    },
  }
}

export function paidSession(overrides: Partial<Stripe.Checkout.Session> = {}): Stripe.Checkout.Session {
  return {
    id: 'cs_test_1',
    object: 'checkout.session',
    payment_status: 'paid',
    status: 'complete',
    currency: 'eur',
    amount_subtotal: 7250,
    amount_total: 6750,
    customer_details: { name: 'Ana García', email: 'ana@example.com', phone: '+34600000000' },
    collected_information: {
      shipping_details: {
        name: 'Ana García',
        address: { line1: 'Calle Mayor 1', line2: '2º B', city: 'Madrid', postal_code: '28013', state: 'M', country: 'ES' },
      },
    },
    shipping_cost: { amount_subtotal: 0, amount_tax: 0, amount_total: 0, shipping_rate: 'shr_1' },
    total_details: { amount_discount: 500, amount_shipping: 0, amount_tax: 0 },
    discounts: [{ coupon: null, promotion_code: { id: 'promo_1', object: 'promotion_code', code: 'BODA10' } }],
    payment_intent: { id: 'pi_1', object: 'payment_intent' },
    line_items: {
      object: 'list',
      has_more: false,
      url: '/v1/checkout/sessions/cs_test_1/line_items',
      data: [line('li_1', 10, 'Ana'), line('li_2', 15, 'Luis')],
    },
    ...overrides,
  } as unknown as Stripe.Checkout.Session
}
