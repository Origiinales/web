import nodemailer from 'nodemailer'

export async function sendMail(msg: { to: string; subject: string; html: string; replyTo?: string }): Promise<void> {
  const { smtp } = useRuntimeConfig()
  const port = Number(smtp.port)
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port,
    secure: port === 465,
    auth: { user: smtp.user, pass: smtp.pass },
  })
  await transport.sendMail({ from: smtp.from, ...msg })
}
