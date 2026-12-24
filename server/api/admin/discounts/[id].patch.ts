import { z } from 'zod'
import { setDiscountActive } from '../../../lib/discounts'

const paramsSchema = z.object({ id: z.string().startsWith('promo_') })
const bodySchema = z.object({ active: z.boolean() })

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  const { active } = await readValidatedBody(event, bodySchema.parse)
  await withDiscountErrors(() => setDiscountActive(useStripe(), id, active))
  return { ok: true }
})
