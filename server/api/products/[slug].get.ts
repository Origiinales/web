import { getVisibleProduct } from '../../lib/catalog'

export default defineEventHandler(async (event) => {
  const product = await getVisibleProduct(useDb(), getRouterParam(event, 'slug') ?? '')
  if (!product) throw createError({ statusCode: 404, statusMessage: 'Producto no encontrado' })
  return product
})
