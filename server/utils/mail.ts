import nodemailer from 'nodemailer'
import type { OutgoingEmail } from '../lib/order-emails'

export async function sendMail(msg: OutgoingEmail): Promise<void> {
  const { smtp } = useRuntimeConfig()
  const port = Number(smtp.port)
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port,
    secure: port === 465,
    // Local test mailboxes have no TLS
    requireTLS: !import.meta.dev,
    auth: { user: smtp.user, pass: smtp.pass },
  })
  await transport.sendMail({ from: smtp.from, ...msg })
}
