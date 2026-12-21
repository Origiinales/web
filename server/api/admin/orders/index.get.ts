import { z } from 'zod'
import { ORDER_STATUSES } from '../../../../shared/utils/orders'
import { listOrders } from '../../../lib/orders'

const querySchema = z.object({ status: z.enum(ORDER_STATUSES).optional() })

export default defineEventHandler(async (event) => {
  const { status } = await getValidatedQuery(event, querySchema.parse)
  return listOrders(useDb(), status)
})
