import Stripe from 'stripe'

let instance: Stripe | undefined

export function useStripe(): Stripe {
  return (instance ??= new Stripe(useRuntimeConfig().stripeSecretKey))
}
