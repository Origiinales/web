import { expect, it } from 'vitest'
import { createTestDb } from '../helpers/db'
import { withdrawals } from '../../server/db/schema'
import { createOrder, orderFromSession, orderReference } from '../../server/lib/orders'
import { createWithdrawal } from '../../server/lib/withdrawals'
import { formatOrderNumber, parseOrderReference } from '../../shared/utils/orders'
import { paidSession } from '../fixtures/checkout-session'

it('registers a withdrawal only when the order number and email match', async () => {
  const db = await createTestDb()
  const order = (await createOrder(db, orderFromSession(paidSession())!))!
  const input = { orderNumber: orderReference(order), name: 'Ana', email: 'ANA@example.com', details: 'El abanico' }

  expect(await createWithdrawal(db, { ...input, email: 'otra@example.com' })).toBeNull()
  expect(await createWithdrawal(db, { ...input, orderNumber: 'ORI-00999-00000000' })).toBeNull()
  expect(await db.select().from(withdrawals)).toHaveLength(0)

  const result = await createWithdrawal(db, input)
  expect(result?.withdrawal).toMatchObject({ orderId: order.id, name: 'Ana', details: 'El abanico' })
  expect(await db.select().from(withdrawals)).toHaveLength(1)
})

it('accepts 3 withdrawals of one order per day', async () => {
  const db = await createTestDb()
  const order = (await createOrder(db, orderFromSession(paidSession())!))!
  const input = { orderNumber: orderReference(order), name: 'Ana', email: order.customerEmail, details: '' }
  for (let i = 0; i < 3; i++) expect(await createWithdrawal(db, input)).toMatchObject({ withdrawal: { orderId: order.id } })
  expect(await createWithdrawal(db, input)).toBe('limited')
  expect(await db.select().from(withdrawals)).toHaveLength(3)
})

it('rejects the sequential order number without its code, or with another order\'s code', async () => {
  const db = await createTestDb()
  const order = (await createOrder(db, orderFromSession(paidSession())!))!
  const other = (await createOrder(db, orderFromSession(paidSession({ id: 'cs_test_2' }))!))!
  const input = { name: 'Ana', email: order.customerEmail, details: '' }
  const otherCode = orderReference(other).slice(-8)

  expect(await createWithdrawal(db, { ...input, orderNumber: formatOrderNumber(order.id) })).toBeNull()
  expect(await createWithdrawal(db, { ...input, orderNumber: `${formatOrderNumber(order.id)}-${otherCode}` })).toBeNull()
  expect(await db.select().from(withdrawals)).toHaveLength(0)
})

it.each([
  ['ORI-00042-9F3A1C7B', { id: 42, code: '9F3A1C7B' }],
  [' ori 42 9f3a1c7b ', { id: 42, code: '9F3A1C7B' }],
  ['42-9F3A1C7B', { id: 42, code: '9F3A1C7B' }],
  ['ORI-00042', null],
  ['0-9F3A1C7B', null],
  ['ORI-00042-9F3A1C7', null],
  ['ORI-00042-9F3A1C7G', null],
  ['9999999999-9F3A1C7B', null],
])('parses the order reference %s', (text, reference) => {
  expect(parseOrderReference(text)).toEqual(reference)
})
