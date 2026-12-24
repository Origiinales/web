import { afterEach, expect, it, vi } from 'vitest'
import { createTestDb } from '../helpers/db'
import { withinRateLimit } from '../../server/lib/rate-limit'

afterEach(() => { vi.useRealTimers() })

it('blocks a key after its maximum and leaves the others alone', async () => {
  const db = await createTestDb()
  expect(await withinRateLimit(db, 'a', 2, 60)).toBe(true)
  expect(await withinRateLimit(db, 'a', 2, 60)).toBe(true)
  expect(await withinRateLimit(db, 'a', 2, 60)).toBe(false)
  expect(await withinRateLimit(db, 'b', 2, 60)).toBe(true)
})

it('counts simultaneous hits', async () => {
  const db = await createTestDb()
  const results = await Promise.all(Array.from({ length: 5 }, () => withinRateLimit(db, 'a', 2, 60)))
  expect(results.filter(Boolean)).toHaveLength(2)
})

it('starts again when the window ends', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  const db = await createTestDb()
  expect(await withinRateLimit(db, 'a', 1, 60)).toBe(true)
  vi.setSystemTime(Date.now() + 59_000)
  expect(await withinRateLimit(db, 'a', 1, 60)).toBe(false)
  vi.setSystemTime(Date.now() + 2_000)
  expect(await withinRateLimit(db, 'a', 1, 60)).toBe(true)
})
