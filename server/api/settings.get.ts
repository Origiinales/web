import { getSettings } from '../lib/settings'
import type { PublicSettings } from '../../shared/types/store'

export default defineEventHandler(async (): Promise<PublicSettings> => {
  const { shippingCents, freeShippingThresholdCents, whatsappNumber } = await getSettings(useDb())
  return { shippingCents, freeShippingThresholdCents, whatsappNumber }
})
