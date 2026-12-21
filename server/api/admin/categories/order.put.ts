import { z } from 'zod'
import { reorderCategories } from '../../../lib/categories'

const bodySchema = z.object({ ids: z.array(z.number().int().positive()).min(1) })

export default defineEventHandler(async (event) => {
  const { ids } = await readValidatedBody(event, bodySchema.parse)
  await withCategoryErrors(() => reorderCategories(useDb(), ids))
  return { ok: true }
})
