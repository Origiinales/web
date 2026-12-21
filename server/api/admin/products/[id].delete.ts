import { z } from 'zod'
import { deleteProduct } from '../../../lib/products'
import { deleteImages } from '../../../lib/images'

const paramsSchema = z.object({ id: z.coerce.number().int().positive() })

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  const keys = await withProductErrors(() => deleteProduct(useDb(), id))
  await deleteImages(keys).catch(e => console.error('Could not delete product blobs', keys, e))
  return { ok: true }
})
