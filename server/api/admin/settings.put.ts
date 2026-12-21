import { settingsInputSchema } from '../../lib/categories'
import { updateSettings } from '../../lib/settings'

export default defineEventHandler(async (event) => {
  const patch = await readValidatedBody(event, settingsInputSchema.parse)
  return updateSettings(useDb(), patch)
})
