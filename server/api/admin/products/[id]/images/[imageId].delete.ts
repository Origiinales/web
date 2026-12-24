import { z } from 'zod'
import { deleteProductImage } from '../../../../../lib/product-images'
import { deleteImages } from '../../../../../lib/images'

const paramsSchema = z.object({ id: z.coerce.number().int().positive(), imageId: z.coerce.number().int().positive() })

export default defineEventHandler(async (event) => {
  const { id, imageId } = await getValidatedRouterParams(event, paramsSchema.parse)
  const key = await withProductErrors(() => deleteProductImage(useDb(), id, imageId))
  await deleteImages([key]).catch(e => console.error('Could not delete blob', key, e))
  return { ok: true }
})
