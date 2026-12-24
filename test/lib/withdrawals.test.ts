import { expect, it } from 'vitest'
import { createTestDb } from '../helpers/db'
import { withdrawals } from '../../server/db/schema'
import { createOrder, orderFromSession } from '../../server/lib/orders'
import { createWithdrawal } from '../../server/lib/withdrawals'
import { formatOrderNumber, parseOrderNumber } from '../../shared/utils/orders'
import { paidSession } from '../fixtures/checkout-session'

it('registers a withdrawal only when the order number and email match', async () => {
  const db = await createTestDb()
  const order = (await createOrder(db, orderFromSession(paidSession())!))!
  const input = { orderNumber: formatOrderNumber(order.id), name: 'Ana', email: 'ANA@example.com', details: 'El abanico' }

  expect(await createWithdrawal(db, { ...input, email: 'otra@example.com' })).toBeNull()
  expect(await createWithdrawal(db, { ...input, orderNumber: 'ORI-00999' })).toBeNull()
  expect(await db.select().from(withdrawals)).toHaveLength(0)

  const result = await createWithdrawal(db, input)
  expect(result?.withdrawal).toMatchObject({ orderId: order.id, name: 'Ana', details: 'El abanico' })
  expect(await db.select().from(withdrawals)).toHaveLength(1)
})

it('accepts 3 withdrawals of one order per day', async () => {
  const db = await createTestDb()
  const order = (await createOrder(db, orderFromSession(paidSession())!))!
  const input = { orderNumber: formatOrderNumber(order.id), name: 'Ana', email: order.customerEmail, details: '' }
  for (let i = 0; i < 3; i++) expect(await createWithdrawal(db, input)).toMatchObject({ withdrawal: { orderId: order.id } })
  expect(await createWithdrawal(db, input)).toBe('limited')
  expect(await db.select().from(withdrawals)).toHaveLength(3)
})

it.each([['ORI-00042', 42], [' ori 42 ', 42], ['42', 42], ['0', null], ['ORI-', null], ['42x', null], ['99999999999', null]])('parses the order number %s', (text, id) => {
  expect(parseOrderNumber(text)).toBe(id)
})
