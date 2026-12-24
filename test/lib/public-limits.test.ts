import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createTestDb } from '../helpers/db'
import { paidSession } from '../fixtures/checkout-session'
import type { Db } from '../../server/db/client'
import { products } from '../../server/db/schema'
import { createOrder, orderFromSession, orderReference } from '../../server/lib/orders'

type Handler = (event: { body: unknown, headers: Record<string, string> }) => Promise<unknown>

const sendMail = vi.fn(async () => {})
const createSession = vi.fn(async () => ({ id: 'cs_test_1', url: 'https://checkout.stripe.test' }))
let db: Db

beforeEach(async () => {
  db = await createTestDb()
  sendMail.mockClear()
  createSession.mockClear()
  vi.stubGlobal('defineEventHandler', (fn: unknown) => fn)
  vi.stubGlobal('readValidatedBody', async (event: { body: unknown }, parse: (b: unknown) => unknown) => parse(event.body))
  vi.stubGlobal('createError', (e: { statusMessage?: string }) => Object.assign(new Error(e.statusMessage), e))
  vi.stubGlobal('getRequestHeader', (event: { headers: Record<string, string> }, name: string) => event.headers[name])
  vi.stubGlobal('getRequestIP', () => undefined)
  vi.stubGlobal('useRuntimeConfig', () => ({ siteUrl: 'https://tienda.test' }))
  vi.stubGlobal('useDb', () => db)
  vi.stubGlobal('sendMail', sendMail)
  vi.stubGlobal('useStripe', () => ({ checkout: { sessions: { create: createSession } } }))
  vi.stubGlobal('limitByIp', (await import('../../server/utils/rate-limit')).limitByIp)
})

afterEach(() => { vi.useRealTimers() })

const from = (ip: string, body: unknown) => ({ body, headers: { 'x-nf-client-connection-ip': ip } })
const load = async (path: string) => (await import(`../../server/api/${path}.post.ts`)).default as Handler
const message = { name: 'Ana', email: 'ana@example.com' }

it('sends 5 contact messages per day and IP', async () => {
  const contact = await load('contact')
  for (let i = 0; i < 5; i++) await contact(from('1.1.1.1', message))
  await expect(contact(from('1.1.1.1', message))).rejects.toMatchObject({ statusCode: 429 })
  await contact(from('2.2.2.2', message))
  expect(sendMail).toHaveBeenCalledTimes(6)
})

it('does not let one IP use up the contact messages of everybody', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  const contact = await load('contact')
  for (let i = 0; i < 5; i++) await contact(from('1.1.1.1', message))
  vi.setSystemTime(Date.now() + 2 * 3600_000)
  await expect(contact(from('1.1.1.1', message))).rejects.toMatchObject({ statusCode: 429 })
  vi.setSystemTime(Date.now() + 23 * 3600_000)
  await contact(from('1.1.1.1', message))
})

it('treats a compressed IPv6 /64 as one client', async () => {
  const contact = await load('contact')
  for (const ip of ['2001:db8::1', '2001:db8::a:b:c:d', '2001:db8::e:b:c:d', '2001:db8:0:0:1::', '2001:db8::']) await contact(from(ip, message))
  await expect(contact(from('2001:db8::f:0:0:1', message))).rejects.toMatchObject({ statusCode: 429 })
  await contact(from('2001:db8:0:1::1', message))
  await contact(from('2001:db8:1::1', message))
})

it('keeps IPv4 addresses written as IPv6 apart', async () => {
  const contact = await load('contact')
  for (let i = 0; i < 5; i++) await contact(from('::ffff:1.1.1.1', message))
  await expect(contact(from('1.1.1.1', message))).rejects.toMatchObject({ statusCode: 429 })
  await contact(from('::ffff:2.2.2.2', message))
})

it('treats an IPv6 /64 as one client', async () => {
  const contact = await load('contact')
  for (let i = 0; i < 5; i++) await contact(from(`2001:db8:1:2:3:4:5:${i}`, message))
  await expect(contact(from('2001:db8:1:2:9:9:9:9', message))).rejects.toMatchObject({ statusCode: 429 })
})

it('caps the contact messages of all IPs, so the mail quota is left for the orders', async () => {
  const contact = await load('contact')
  for (let i = 0; i < 100; i++) await contact(from(`10.0.0.${i}`, message))
  await expect(contact(from('10.0.1.1', message))).rejects.toMatchObject({ statusCode: 429 })
  expect(sendMail).toHaveBeenCalledTimes(100)
})

it('stops guessing order numbers, also when the last guess is right', async () => {
  const order = (await createOrder(db, orderFromSession(paidSession())!))!
  const withdraw = await load('withdrawals')
  const body = { orderNumber: '999-00000000', name: 'Ana', email: order.customerEmail }
  for (let i = 0; i < 10; i++) await expect(withdraw(from('1.1.1.1', body))).rejects.toMatchObject({ statusCode: 422 })
  await expect(withdraw(from('1.1.1.1', { ...body, orderNumber: orderReference(order) }))).rejects.toMatchObject({ statusCode: 429 })
  expect(sendMail).not.toHaveBeenCalled()
})

it('sends no more emails after 3 withdrawals of one order, whatever the IP', async () => {
  const order = (await createOrder(db, orderFromSession(paidSession())!))!
  const withdraw = await load('withdrawals')
  const body = { orderNumber: orderReference(order), name: 'Ana', email: order.customerEmail }
  for (let i = 0; i < 3; i++) await withdraw(from(`10.0.0.${i}`, body))
  await expect(withdraw(from('10.0.0.9', body))).rejects.toMatchObject({ statusCode: 429 })
  expect(sendMail).toHaveBeenCalledTimes(6)
})

it('gives the browser the session id, to recognise its own payment later', async () => {
  const [product] = await db.insert(products).values({ title: 'Abanico', slug: 'abanico', priceCents: 500 }).returning()
  const checkout = await load('checkout')
  expect(await checkout(from('1.1.1.1', { lines: [{ productId: product!.id, quantity: 1 }] })))
    .toEqual({ url: 'https://checkout.stripe.test', sessionId: 'cs_test_1' })
})

it('starts 30 payments per hour and IP', async () => {
  const [product] = await db.insert(products).values({ title: 'Abanico', slug: 'abanico', priceCents: 500 }).returning()
  const checkout = await load('checkout')
  const body = { lines: [{ productId: product!.id, quantity: 1 }] }
  for (let i = 0; i < 30; i++) await checkout(from('1.1.1.1', body))
  await expect(checkout(from('1.1.1.1', body))).rejects.toMatchObject({ statusCode: 429 })
  expect(createSession).toHaveBeenCalledTimes(30)
})
