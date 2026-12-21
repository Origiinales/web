import { z } from 'zod'
import { deleteCategory } from '../../../lib/categories'

const paramsSchema = z.object({ id: z.coerce.number().int().positive() })

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  await withCategoryErrors(() => deleteCategory(useDb(), id))
  return { ok: true }
})
