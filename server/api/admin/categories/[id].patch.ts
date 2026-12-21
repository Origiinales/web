import { z } from 'zod'
import { renameCategory } from '../../../lib/categories'

const paramsSchema = z.object({ id: z.coerce.number().int().positive() })
const bodySchema = z.object({ name: z.string().trim().min(1).max(80) })

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  const { name } = await readValidatedBody(event, bodySchema.parse)
  await withCategoryErrors(() => renameCategory(useDb(), id, name))
  return { ok: true }
})
