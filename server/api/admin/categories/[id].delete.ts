import { z } from 'zod'
import { deleteCategory } from '../../../lib/categories'

const paramsSchema = z.object({ id: z.coerce.number().int() })

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  await deleteCategory(useDb(), id)
  return { ok: true }
})
