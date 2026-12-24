import { createDiscount, discountInputSchema } from '../../../lib/discounts'

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, discountInputSchema.parse)
  await withDiscountErrors(() => createDiscount(useStripe(), input))
  return { ok: true }
})
