import { listAllProducts } from '../../../lib/products'

export default defineEventHandler(() => listAllProducts(useDb()))
