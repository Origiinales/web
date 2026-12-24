import { listDiscounts } from '../../../lib/discounts'

export default defineEventHandler(() => withDiscountErrors(() => listDiscounts(useStripe())))
