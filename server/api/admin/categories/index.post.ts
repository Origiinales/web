import { z } from 'zod'
import { createCategory } from '../../../lib/categories'

const bodySchema = z.object({ name: z.string().trim().min(1).max(80) })

export default defineEventHandler(async (event) => {
  const { name } = await readValidatedBody(event, bodySchema.parse)
  return withCategoryErrors(() => createCategory(useDb(), name))
})
