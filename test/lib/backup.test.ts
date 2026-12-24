import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { sql } from 'drizzle-orm'
import { createTestDb } from '../helpers/db'
import { products, refunds, withdrawals } from '../../server/db/schema'
import { BACKUP_TABLES, backUpDatabase } from '../../server/lib/backup'
import { createOrder, getOrder, orderFromSession } from '../../server/lib/orders'
import { paidSession } from '../fixtures/checkout-session'

function memoryStore(keys: string[] = []) {
  const saved = new Map<string, string>(keys.map(k => [k, '{}']))
  const store = {
    setJSON: async (key: string, value: unknown) => { saved.set(key, JSON.stringify(value)) },
    list: async () => ({ blobs: [...saved.keys()].map(key => ({ key })) }),
    delete: async (key: string) => { saved.delete(key) },
  } as unknown as Parameters<typeof backUpDatabase>[1]
  return { saved, store }
}

it('can be restored into an empty database with restore.sql', async () => {
  const db = await createTestDb()
  await db.insert(products).values({ title: 'Abanico', slug: 'abanico', priceCents: 290 })
  const order = (await createOrder(db, orderFromSession(paidSession())!))!
  await db.insert(refunds).values({ orderId: order.id, amountCents: 100, stripeRefundId: 're_1' })
  await db.insert(withdrawals).values({ orderId: order.id, name: 'Ana', details: `it's "quoted"` })
  const { saved, store } = memoryStore()
  const backup = JSON.parse(saved.get(await backUpDatabase(db, store))!)

  const empty = await createTestDb()
  await empty.execute(sql`create table backup as select ${JSON.stringify(backup)}::json as data`)
  await empty.execute(sql.raw(readFileSync('server/db/restore.sql', 'utf8')))
  expect(await getOrder(empty, order.id)).toEqual(await getOrder(db, order.id))
  expect(await empty.select().from(withdrawals)).toEqual(await db.select().from(withdrawals))
  expect(await empty.select().from(refunds)).toEqual(await db.select().from(refunds))
  expect(await empty.select().from(products)).toEqual(await db.select().from(products))
  expect((await createOrder(empty, orderFromSession(paidSession({ id: 'cs_test_2' }))!))!.id).toBe(order.id + 1)
})

it('keeps 30 days', async () => {
  const { saved, store } = memoryStore(['2026-11-30', '2026-12-01', '2026-12-30'])
  await backUpDatabase(await createTestDb(), store, new Date('2026-12-31T03:00:00Z'))
  expect([...saved.keys()]).toEqual(['2026-12-01', '2026-12-30', '2026-12-31'])
})

it('covers every table except the rate limits', async () => {
  const db = await createTestDb()
  const { rows } = await db.execute(sql`select table_name from information_schema.tables where table_schema = 'public'`) as unknown as { rows: { table_name: string }[] }
  expect(rows.map(r => r.table_name).filter(t => t !== 'rate_limits').sort()).toEqual([...BACKUP_TABLES].sort())
})
