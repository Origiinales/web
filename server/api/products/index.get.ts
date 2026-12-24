import { listVisibleProducts } from '../../lib/catalog'

export default defineEventHandler(() => listVisibleProducts(useDb()))
