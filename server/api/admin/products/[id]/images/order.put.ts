import { z } from 'zod'
import { reorderProductImages } from '../../../../../lib/product-images'

const paramsSchema = z.object({ id: z.coerce.number().int().positive() })
const bodySchema = z.object({ ids: z.array(z.number().int().positive()) })

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  const { ids } = await readValidatedBody(event, bodySchema.parse)
  await withProductErrors(() => reorderProductImages(useDb(), id, ids))
  return { ok: true }
})
