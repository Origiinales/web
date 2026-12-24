import { describe, expect, it } from 'vitest'
import { contactBodySchema, contactEmail, newOrderAdminEmail, orderReceivedEmail, orderShippedEmail, withdrawalAdminEmail, withdrawalReceivedEmail } from '../../server/lib/emails'
import { orderReference, type OrderWithLines } from '../../server/lib/orders'

type Line = OrderWithLines['lines'][number]

function line(over: Partial<Line> = {}): Line {
  return { id: 1, orderId: 42, productId: 1, title: 'Abanico', unitPriceCents: 290, quantity: 10, customization: null, ...over }
}

function order(over: Partial<OrderWithLines> = {}): OrderWithLines {
  return {
    id: 42,
    status: 'pagado',
    customerName: 'Ana García',
    customerEmail: 'ana@example.com',
    customerPhone: null,
    shippingAddress: { line1: 'Calle Mayor 1', line2: '2º B', city: 'Madrid', postalCode: '28013', state: 'M', country: 'ES' },
    subtotalCents: 2900,
    shippingCents: 495,
    discountCents: 500,
    discountCode: 'BODA10',
    totalCents: 2895,
    stripeSessionId: 'cs_1',
    stripePaymentIntentId: 'pi_1',
    trackingNumber: null,
    internalNotes: '',
    createdAt: new Date(),
    lines: [line()],
    ...over,
  }
}

const contact = { name: 'Ana', email: 'ana@example.com', eventType: 'Boda', date: '2027-06-01', message: 'Hola' }

describe('emails', () => {
  it('escapes customer text in the order email', () => {
    const { html } = orderReceivedEmail(order({ lines: [line({ customization: '<b>Ana</b>' })] }), 'https://x.test')
    expect(html).toContain('&lt;b&gt;Ana&lt;/b&gt;')
    expect(html).not.toContain('<b>Ana</b>')
  })
  it('keeps line breaks in the customization', () => {
    expect(orderReceivedEmail(order({ lines: [line({ customization: 'Ana y Luis\n14/06/2027' })] }), 'https://x.test').html).toContain('Ana y Luis<br>14/06/2027')
  })
  it('escapes the contact message', () => {
    const { html } = contactEmail({ ...contact, message: '<script>x</script>' })
    expect(html).toContain('&lt;script&gt;x&lt;/script&gt;')
    expect(html).not.toContain('<script>')
  })
  it('lists lines with customization, shipping, discount, total and address in the receipt', () => {
    const { subject, html } = orderReceivedEmail(order({ lines: [line({ customization: 'Luis' })] }), 'https://x.test')
    expect(subject).toBe('Hemos recibido tu pedido ORI-00042')
    for (const s of ['Abanico', 'Luis', '10 ×', 'BODA10', 'Calle Mayor 1', '2º B', 'Madrid', '28013', 'Envío', 'Total']) expect(html).toContain(s)
    expect(html).toContain('4,95')
    expect(html).toContain('28,95')
  })
  it('includes the tracking number in the shipped email only when there is one', () => {
    expect(orderShippedEmail(order({ trackingNumber: 'TRK123' })).html).toContain('TRK123')
    expect(orderShippedEmail(order()).html).not.toContain('seguimiento')
    expect(orderShippedEmail(order()).subject).toBe('Tu pedido ORI-00042 va de camino')
  })
  it('links to the order in the admin email', () => {
    const { subject, html } = newOrderAdminEmail(order(), 'https://x.test/admin/pedidos/42')
    expect(html).toContain('https://x.test/admin/pedidos/42')
    expect(subject).toMatch(/^Pedido nuevo ORI-00042 \(28,95/)
  })
  it('gives the customer the full order reference that the withdrawal page asks for', () => {
    const reference = orderReference(order())
    const { html } = orderReceivedEmail(order(), 'https://x.test')
    expect(reference).toMatch(/^ORI-00042-[0-9A-F]{8}$/)
    expect(html).toContain(`<strong>${reference}</strong>`)
    expect(html).toContain(`https://x.test/desistimiento?pedido=${reference}"`)
  })
  it('acknowledges a withdrawal with its content and the time in Spain, escaping customer text', () => {
    const w = { id: 1, orderId: 42, name: '<b>Ana</b>', details: '', createdAt: new Date('2027-02-01T23:30:00Z') }
    for (const { subject, html } of [withdrawalReceivedEmail(order(), w), withdrawalAdminEmail(order(), w, 'https://x.test/admin/pedidos/42')]) {
      expect(subject).toContain('ORI-00042')
      expect(html).toContain('&lt;b&gt;Ana&lt;/b&gt;')
      expect(html).toContain('2 de febrero de 2027 a las 0:30')
      expect(html).toContain('Todo el pedido')
    }
  })
  it('builds the contact subject and validates the body', () => {
    expect(contactEmail(contact).subject).toBe('Mensaje de Ana desde la web')
    expect(contactBodySchema.safeParse({ ...contact, email: 'nope' }).success).toBe(false)
    expect(contactBodySchema.safeParse({ ...contact, name: '' }).success).toBe(false)
    expect(contactBodySchema.safeParse({ ...contact, email: `${'a'.repeat(60)}@${'b.'.repeat(94)}com` }).success).toBe(true)
    expect(contactBodySchema.safeParse({ ...contact, email: `${'a'.repeat(60)}@${'b.'.repeat(100)}com` }).success).toBe(false)
    expect(contactBodySchema.safeParse({ ...contact, botField: 'x' }).success).toBe(true)
  })
})
