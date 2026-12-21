import { CategoryError } from '../lib/categories'

export async function withCategoryErrors<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (e) {
    if (e instanceof CategoryError) throw createError({ statusCode: e.statusCode, statusMessage: e.message })
    throw e
  }
}
