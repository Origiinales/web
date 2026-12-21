import { z } from 'zod'
import { reorderCategories } from '../../../lib/categories'

const bodySchema = z.object({ ids: z.array(z.number().int()) })

export default defineEventHandler(async (event) => {
  const { ids } = await readValidatedBody(event, bodySchema.parse)
  await reorderCategories(useDb(), ids)
  return { ok: true }
})
