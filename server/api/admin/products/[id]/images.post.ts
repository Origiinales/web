import { z } from 'zod'
import { getProductForAdmin } from '../../../../lib/products'
import { addProductImage } from '../../../../lib/product-images'
import { checkImageUpload, deleteImages, saveImage } from '../../../../lib/images'

const paramsSchema = z.object({ id: z.coerce.number().int().positive() })
const MAX_FILES = 20

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  if (!await getProductForAdmin(useDb(), id)) throw createError({ statusCode: 404, statusMessage: 'Producto no encontrado' })
  const files = (await readMultipartFormData(event) ?? []).filter(part => part.filename)
  if (!files.length) throw createError({ statusCode: 400, statusMessage: 'No has elegido ninguna foto.' })
  if (files.length > MAX_FILES) throw createError({ statusCode: 400, statusMessage: `Sube como máximo ${MAX_FILES} fotos a la vez.` })
  for (const file of files) {
    const problem = checkImageUpload({ type: file.type, size: file.data.length })
    if (problem) throw createError({ statusCode: 400, statusMessage: problem })
  }
  const added = []
  for (const file of files) {
    const key = await saveImage(id, file.data, file.type!)
    try {
      added.push(await addProductImage(useDb(), id, key))
    } catch (e) {
      await deleteImages([key]).catch(err => console.error('Could not delete orphan blob', key, err))
      throw e
    }
  }
  return added
})
