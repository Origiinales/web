import { readImage } from '../../lib/images'

export default defineEventHandler(async (event) => {
  const key = getRouterParam(event, 'key')
  const image = key ? await readImage(key) : null
  if (!image) throw createError({ statusCode: 404 })
  setHeader(event, 'Content-Type', image.contentType)
  setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
  return new Uint8Array(image.data)
})
