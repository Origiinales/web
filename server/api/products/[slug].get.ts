export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  const product = (await usePublicStore()).products.find(p => p.slug === slug)
  if (!product) throw createError({ statusCode: 404, statusMessage: 'Producto no encontrado' })
  return product
})
