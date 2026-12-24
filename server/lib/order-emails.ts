import { and, asc, eq } from 'drizzle-orm'
import type { Db } from '../db/client'
import { unsentEmails } from '../db/schema'

export type OutgoingEmail = { to: string, subject: string, html: string, replyTo?: string }
type Send = (email: OutgoingEmail) => Promise<void>

const byId = (orderId: number, id: number) => and(eq(unsentEmails.id, id), eq(unsentEmails.orderId, orderId))

// Saved before sending: if the function is killed halfway, the panel still shows the email
export async function sendOrderEmail(db: Db, send: Send, orderId: number, email: OutgoingEmail): Promise<void> {
  const [row] = await db.insert(unsentEmails).values({ orderId, ...email }).returning({ id: unsentEmails.id })
  await send(email)
  await db.delete(unsentEmails).where(byId(orderId, row!.id))
}

export async function listUnsentEmails(db: Db, orderId: number) {
  return db.select({ id: unsentEmails.id, to: unsentEmails.to, subject: unsentEmails.subject, createdAt: unsentEmails.createdAt })
    .from(unsentEmails).where(eq(unsentEmails.orderId, orderId)).orderBy(asc(unsentEmails.id))
}

export async function retryOrderEmail(db: Db, send: Send, orderId: number, id: number): Promise<boolean> {
  const [row] = await db.select().from(unsentEmails).where(byId(orderId, id))
  if (!row) return false
  await send({ to: row.to, subject: row.subject, html: row.html, ...(row.replyTo ? { replyTo: row.replyTo } : {}) })
  await db.delete(unsentEmails).where(byId(orderId, id))
  return true
}

export async function cancelOrderEmail(db: Db, orderId: number, id: number): Promise<boolean> {
  const rows = await db.delete(unsentEmails).where(byId(orderId, id)).returning({ id: unsentEmails.id })
  return rows.length > 0
}
