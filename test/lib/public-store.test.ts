import { beforeEach, expect, it, vi } from 'vitest'
import { createTestDb } from '../helpers/db'
import type { Db } from '../../server/db/client'
import { products } from '../../server/db/schema'
import { readPublicStore, refreshPublicStore } from '../../server/lib/public-store'
import { updateSettings } from '../../server/lib/settings'

let db: Db
let saved: string | null
const open = () => ({
  get: async () => saved && JSON.parse(saved),
  setJSON: async (_key: string, value: unknown) => { saved = JSON.stringify(value) },
}) as unknown as ReturnType<Parameters<typeof readPublicStore>[1]>

beforeEach(async () => {
  db = await createTestDb()
  saved = null
  vi.useRealTimers()
  await db.insert(products).values([{ title: 'A', slug: 'a', priceCents: 1000 }, { title: 'B', slug: 'b', priceCents: 1000, visible: false }])
})

it('does not touch the database once saved', async () => {
  await readPublicStore(db, open)
  const noDb = new Proxy({}, { get: () => { throw new Error('database used') } }) as Db
  expect((await readPublicStore(noDb, open)).products.map(p => p.slug)).toEqual(['a'])
})

it('shows a price change and a hidden product after a refresh', async () => {
  await readPublicStore(db, open)
  await db.update(products).set({ priceCents: 2000 })
  await refreshPublicStore(db, open)
  expect((await readPublicStore(db, open)).products[0]!.priceCents).toBe(2000)
  await db.update(products).set({ visible: false })
  await refreshPublicStore(db, open)
  expect((await readPublicStore(db, open)).products).toEqual([])
})

it('never publishes the notification email', async () => {
  await updateSettings(db, { notifyEmail: 'private@example.com' })
  await readPublicStore(db, open)
  expect(saved).not.toContain('private@example.com')
})

it('expires after a day', async () => {
  await readPublicStore(db, open)
  await db.update(products).set({ priceCents: 3000 })
  vi.useFakeTimers({ now: Date.now() + 25 * 60 * 60 * 1000, toFake: ['Date'] })
  expect((await readPublicStore(db, open)).products[0]!.priceCents).toBe(3000)
})

it('falls back to the database when the store fails', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const broken = () => { throw new Error('no store') }
  expect((await readPublicStore(db, broken)).products).toHaveLength(1)
  expect(log).toHaveBeenCalledTimes(1)
  const hung = () => ({ get: () => new Promise(() => {}) }) as unknown as ReturnType<typeof open>
  const start = Date.now()
  expect((await readPublicStore(db, hung)).products).toHaveLength(1)
  expect(Date.now() - start).toBeLessThan(5000)
  log.mockRestore()
})
