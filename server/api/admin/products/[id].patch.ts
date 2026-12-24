import { z } from 'zod'
import { productInputSchema, updateProduct } from '../../../lib/products'

const paramsSchema = z.object({ id: z.coerce.number().int().positive() })

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  const input = await readValidatedBody(event, productInputSchema.parse)
  await withProductErrors(() => updateProduct(useDb(), id, input))
  return { ok: true }
})
