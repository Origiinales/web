import { RefundError } from '../lib/refunds'

export async function withRefundErrors<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (e) {
    if (e instanceof RefundError) throw createError({ statusCode: e.statusCode, statusMessage: e.message })
    throw e
  }
}
