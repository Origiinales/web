import { createProduct, productInputSchema } from '../../../lib/products'

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, productInputSchema.parse)
  return withProductErrors(() => createProduct(useDb(), input))
})
