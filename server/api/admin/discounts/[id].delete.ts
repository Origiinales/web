import { z } from 'zod'
import { deleteDiscount } from '../../../lib/discounts'

const paramsSchema = z.object({ id: z.string().startsWith('promo_') })

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  await withDiscountErrors(() => deleteDiscount(useStripe(), id))
  return { ok: true }
})
