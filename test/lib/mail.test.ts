import { createServer, type AddressInfo } from 'node:net'
import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => { vi.unstubAllGlobals() })

it('does not send the password or the message to a server without encryption', async () => {
  const received: string[] = []
  const server = createServer((socket) => {
    socket.on('error', () => {})
    socket.write('220 test\r\n')
    socket.on('data', (data) => {
      received.push(data.toString())
      socket.write(/^EHLO/i.test(data.toString()) ? '250-test\r\n250 AUTH PLAIN\r\n' : '500 no\r\n')
    })
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const smtp = { host: '127.0.0.1', port: String((server.address() as AddressInfo).port), user: 'tienda', pass: 'secreta', from: 'tienda@example.com' }
  vi.stubGlobal('useRuntimeConfig', () => ({ smtp }))

  const { sendMail } = await import('../../server/utils/mail')
  await expect(sendMail({ to: 'ana@example.com', subject: 'Hola', html: '<p>Hola</p>' })).rejects.toThrow()
  expect(received.join('')).not.toMatch(/AUTH/)
  server.close()
})
