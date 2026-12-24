import { z } from 'zod'
import { createRefund } from '../../../../lib/refunds'

const paramsSchema = z.object({ id: z.coerce.number().int().positive() })
const bodySchema = z.object({
  amountCents: z.number().int(),
  reason: z.string().trim().max(500).default(''),
  requestId: z.uuid(),
})

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, paramsSchema.parse)
  const input = await readValidatedBody(event, bodySchema.parse)
  await withRefundErrors(() => createRefund(useDb(), useStripe(), id, input))
  return { ok: true }
})
