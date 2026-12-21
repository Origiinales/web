import { z } from 'zod'
import { getProductForAdmin } from '../../../lib/products'

const paramsSchema = z.object({ id: z.coerce.number().int().positive() })

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  const product = await getProductForAdmin(useDb(), id)
  if (!product) throw createError({ statusCode: 404, statusMessage: 'Producto no encontrado' })
  return product
})
