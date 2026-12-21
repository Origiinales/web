import { DiscountError } from '../lib/discounts'

export async function withDiscountErrors<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (e) {
    if (e instanceof DiscountError) throw createError({ statusCode: e.statusCode, statusMessage: e.message })
    throw e
  }
}
