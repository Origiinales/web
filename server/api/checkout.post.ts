import { checkoutBodySchema, priceCart, buildSessionParams } from '../lib/checkout'

export default defineEventHandler(async (event) => {
  const { lines } = await readValidatedBody(event, checkoutBodySchema.parse)
  await limitByIp(event, 'checkout', 30)
  const cart = await priceCart(useDb(), lines)
  if (!cart.ok) throw createError({ statusCode: 400, data: { problems: cart.problems } })

  const session = await useStripe().checkout.sessions.create(
    buildSessionParams(cart, useRuntimeConfig().siteUrl),
  )
  return { url: session.url!, sessionId: session.id }
})
