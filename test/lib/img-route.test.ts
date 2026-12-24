import { beforeEach, expect, it, vi } from 'vitest'

const bytes = new Uint8Array([1, 2, 3]).buffer

vi.mock('@netlify/blobs', () => ({
  getStore: () => ({ getWithMetadata: async () => ({ data: bytes, metadata: { contentType: 'image/png' } }) }),
}))

beforeEach(() => {
  vi.stubGlobal('defineEventHandler', (fn: unknown) => fn)
  vi.stubGlobal('getRouterParam', () => '3/abc')
  vi.stubGlobal('setHeader', () => {})
  vi.stubGlobal('createError', (e: unknown) => e)
})

it('returns binary bytes, not a bare ArrayBuffer', async () => {
  const { default: handler } = await import('../../server/routes/img/[...key].get')
  const result = await (handler as (e: unknown) => Promise<unknown>)({})
  expect(result).toBeInstanceOf(Uint8Array)
  expect(Array.from(result as Uint8Array)).toEqual([1, 2, 3])
})

it.each(['..\\site:product-images', '../site:product-images', '3/..', '#', '3/abc?x', '3', ''])('answers 404 to the key %j without reading the store', async (key) => {
  vi.stubGlobal('getRouterParam', () => key)
  const { default: handler } = await import('../../server/routes/img/[...key].get')
  await expect((handler as (e: unknown) => Promise<unknown>)({})).rejects.toMatchObject({ statusCode: 404 })
})
