import { ProductError } from '../lib/products'

export async function withProductErrors<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (e) {
    if (e instanceof ProductError) throw createError({ statusCode: e.statusCode, statusMessage: e.message })
    throw e
  }
}
