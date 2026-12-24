import { beforeEach, expect, it, vi } from 'vitest'
import { createTestDb } from '../helpers/db'
import { paidSession } from '../fixtures/checkout-session'
import type { Db } from '../../server/db/client'
import { createOrder, listOrders, orderFromSession } from '../../server/lib/orders'
import { cancelOrderEmail, listUnsentEmails, retryOrderEmail, sendOrderEmail } from '../../server/lib/order-emails'

const email = { to: 'ana@example.com', subject: 'Hemos recibido tu pedido', html: '<p>Hola</p>', replyTo: 'tienda@example.com' }
const works = vi.fn(async () => {})
const fails = vi.fn(async () => { throw new Error('SMTP caído') })
let db: Db
let orderId: number

beforeEach(async () => {
  works.mockClear()
  db = await createTestDb()
  orderId = (await createOrder(db, orderFromSession(paidSession())!))!.id
})

it('keeps nothing when the email goes out', async () => {
  await sendOrderEmail(db, works, orderId, email)
  expect(works).toHaveBeenCalledWith(email)
  expect(await listUnsentEmails(db, orderId)).toEqual([])
  expect(await listOrders(db)).toMatchObject([{ hasUnsentEmails: false }])
})

it('keeps a failed email and flags its order', async () => {
  await expect(sendOrderEmail(db, fails, orderId, email)).rejects.toThrow('SMTP caído')
  expect(await listUnsentEmails(db, orderId)).toMatchObject([{ to: email.to, subject: email.subject }])
  expect(await listOrders(db)).toMatchObject([{ hasUnsentEmails: true }])
})

it('keeps the email while it is being sent, so a killed function leaves a trace', async () => {
  let during: unknown[] = []
  await sendOrderEmail(db, async () => { during = await listUnsentEmails(db, orderId) }, orderId, email)
  expect(during).toHaveLength(1)
})

it('retries the same email until it goes out', async () => {
  await sendOrderEmail(db, fails, orderId, email).catch(() => {})
  const [unsent] = await listUnsentEmails(db, orderId)
  await expect(retryOrderEmail(db, fails, orderId, unsent!.id)).rejects.toThrow('SMTP caído')
  expect(await listUnsentEmails(db, orderId)).toHaveLength(1)
  expect(await retryOrderEmail(db, works, orderId, unsent!.id)).toBe(true)
  expect(works).toHaveBeenCalledWith(email)
  expect(await listUnsentEmails(db, orderId)).toEqual([])
  expect(await retryOrderEmail(db, works, orderId, unsent!.id)).toBe(false)
})

it('cancels an email only from its own order', async () => {
  await sendOrderEmail(db, fails, orderId, email).catch(() => {})
  const [unsent] = await listUnsentEmails(db, orderId)
  expect(await cancelOrderEmail(db, orderId + 1, unsent!.id)).toBe(false)
  expect(await retryOrderEmail(db, works, orderId + 1, unsent!.id)).toBe(false)
  expect(await cancelOrderEmail(db, orderId, unsent!.id)).toBe(true)
  expect(await listUnsentEmails(db, orderId)).toEqual([])
  expect(works).not.toHaveBeenCalled()
})
