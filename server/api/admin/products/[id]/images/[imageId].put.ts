import { z } from 'zod'
import { replaceProductImage } from '../../../../../lib/product-images'
import { checkImageUpload, deleteImages, saveImage } from '../../../../../lib/images'

const paramsSchema = z.object({ id: z.coerce.number().int().positive(), imageId: z.coerce.number().int().positive() })

export default defineEventHandler(async (event) => {
  const { id, imageId } = await getValidatedRouterParams(event, paramsSchema.parse)
  const file = (await readMultipartFormData(event) ?? []).find(part => part.filename)
  if (!file) throw createError({ statusCode: 400, statusMessage: 'No has enviado ninguna foto.' })
  const problem = checkImageUpload({ type: file.type, size: file.data.length })
  if (problem) throw createError({ statusCode: 400, statusMessage: problem })
  const key = await saveImage(id, file.data, file.type!)
  let oldKey: string
  try {
    oldKey = await withProductErrors(() => replaceProductImage(useDb(), id, imageId, key))
  } catch (e) {
    await deleteImages([key]).catch(err => console.error('Could not delete orphan blob', key, err))
    throw e
  }
  await deleteImages([oldKey]).catch(e => console.error('Could not delete blob', oldKey, e))
  return { blobKey: key }
})
