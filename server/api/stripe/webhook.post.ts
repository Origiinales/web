import type Stripe from 'stripe'
import { createOrder, orderFromSession } from '../../lib/orders'
import { newOrderAdminEmail, orderReceivedEmail } from '../../lib/emails'
import { getSettings } from '../../lib/settings'

const PAID_EVENTS = new Set(['checkout.session.completed', 'checkout.session.async_payment_succeeded'])

export default defineEventHandler(async (event) => {
  const stripe = useStripe()
  const raw = await readRawBody(event, false)
  const signature = getHeader(event, 'stripe-signature')
  let stripeEvent: Stripe.Event
  try {
    stripeEvent = stripe.webhooks.constructEvent(raw!, signature!, useRuntimeConfig().stripeWebhookSecret)
  }
  catch (e) {
    console.warn('Stripe webhook signature check failed:', (e as Error).message)
    throw createError({ statusCode: 400, statusMessage: 'Invalid signature' })
  }

  if (!PAID_EVENTS.has(stripeEvent.type)) return { received: true }

  const { id } = stripeEvent.data.object as Stripe.Checkout.Session
  const session = await stripe.checkout.sessions.retrieve(id, {
    expand: ['discounts.promotion_code', 'payment_intent'],
  })
  // Expanding line_items on retrieve only returns the first ones; the cart allows up to 50 lines.
  session.line_items = await stripe.checkout.sessions.listLineItems(id, { limit: 100, expand: ['data.price.product'] })

  const data = orderFromSession(session)
  const order = data && await createOrder(useDb(), data)
  if (order) {
    const { siteUrl } = useRuntimeConfig()
    const adminUrl = `${siteUrl}/admin/pedidos/${order.id}`
    const sends = [
      async () => sendMail({ to: order.customerEmail, ...orderReceivedEmail(order, siteUrl) }),
      async () => sendMail({ to: (await getSettings(useDb())).notifyEmail, ...newOrderAdminEmail(order, adminUrl) }),
    ]
    const results = await Promise.allSettled(sends.map(send => send()))
    for (const r of results) {
      if (r.status === 'rejected') console.error('Order email failed', r.reason)
    }
  }
  return { received: true }
})
