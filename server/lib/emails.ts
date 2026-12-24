import { z } from 'zod'
import { orderReference, type OrderWithLines } from './orders'
import type { Withdrawal } from './withdrawals'
import { formatDateTime, formatOrderNumber } from '../../shared/utils/orders'
import { formatPrice } from '../../shared/utils/money'

export type ContactMessage = { name: string; email: string; eventType: string; date: string; message: string }
type Email = { subject: string; html: string }

export const contactBodySchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  eventType: z.string().max(50).default(''),
  date: z.string().max(20).default(''),
  message: z.string().max(5000).default(''),
  botField: z.string().optional(),
})

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ')

function layout(title: string, body: string): string {
  return `<div style="background:#F3F8F3;padding:24px;font-family:Arial,sans-serif;color:#3C3C3C">
<div style="max-width:560px;margin:0 auto;background:#ffffff;padding:24px;border-radius:12px">
<h1 style="font-size:22px;color:#3C3C3C;border-bottom:2px solid #C4A661;padding-bottom:12px;margin:0 0 16px">${escapeHtml(title)}</h1>
${body}
</div></div>`
}

const row = (label: string, value: string, bold = false) =>
  `<tr><td style="padding:4px 0">${label}</td><td style="padding:4px 0;text-align:right${bold ? ';font-weight:bold' : ''}">${value}</td></tr>`

function linesTable(order: OrderWithLines): string {
  const lines = order.lines.map(l => `<tr><td style="padding:6px 0;border-bottom:1px solid #F0EEF8">${l.quantity} × ${escapeHtml(l.title)}${l.customization ? `<br><span style="color:#777;font-size:13px">Personalización: ${escapeHtml(l.customization).replace(/\n/g, '<br>')}</span>` : ''}</td><td style="padding:6px 0;border-bottom:1px solid #F0EEF8;text-align:right;vertical-align:top">${formatPrice(l.unitPriceCents * l.quantity)}</td></tr>`).join('')
  const discount = order.discountCents > 0 ? row(`Descuento${order.discountCode ? ` (${escapeHtml(order.discountCode)})` : ''}`, `-${formatPrice(order.discountCents)}`) : ''
  return `<table style="width:100%;border-collapse:collapse;font-size:15px">${lines}
${row('Subtotal', formatPrice(order.subtotalCents))}${row('Envío', formatPrice(order.shippingCents))}${discount}${row('Total', formatPrice(order.totalCents), true)}</table>`
}

function addressBlock(order: OrderWithLines): string {
  const a = order.shippingAddress
  const parts = [order.customerName, a.line1, a.line2, `${a.postalCode} ${a.city}`, a.state, a.country].filter(Boolean) as string[]
  return parts.map(escapeHtml).join('<br>')
}

export function orderReceivedEmail(order: OrderWithLines, siteUrl: string): Email {
  const num = formatOrderNumber(order.id)
  const reference = orderReference(order)
  return {
    subject: `Hemos recibido tu pedido ${num}`,
    html: layout(`Gracias por tu pedido, ${order.customerName}`, `<p>Hemos recibido tu pedido <strong>${reference}</strong> y ya estamos con él.</p>
${linesTable(order)}
<h2 style="font-size:16px;margin:20px 0 8px">Dirección de envío</h2>
<p style="margin:0">${addressBlock(order)}</p>
<p style="margin-top:20px">Te avisaremos cuando salga hacia ti.</p>
<p style="margin-top:20px;font-size:13px;color:#777">Tienes 14 días naturales desde que lo recibas para devolver los productos no personalizados: <a href="${escapeHtml(`${siteUrl}/desistimiento?pedido=${reference}`)}">desistir del contrato aquí</a>. Los personalizados no admiten desistimiento. Más información y modelo de formulario en las <a href="${escapeHtml(`${siteUrl}/legal/condiciones-de-venta`)}">condiciones de venta</a>.</p>`),
  }
}

export function orderShippedEmail(order: OrderWithLines): Email {
  const num = formatOrderNumber(order.id)
  const tracking = order.trackingNumber ? `<p>Número de seguimiento: <strong>${escapeHtml(order.trackingNumber)}</strong></p>` : ''
  return {
    subject: `Tu pedido ${num} va de camino`,
    html: layout(`Tu pedido ${num} va de camino`, `<p>Hola ${escapeHtml(order.customerName)}, tu pedido ya ha salido.</p>${tracking}
<h2 style="font-size:16px;margin:20px 0 8px">Dirección de envío</h2>
<p style="margin:0">${addressBlock(order)}</p>`),
  }
}

export function newOrderAdminEmail(order: OrderWithLines, adminUrl: string): Email {
  const num = formatOrderNumber(order.id)
  return {
    subject: `Pedido nuevo ${num} (${formatPrice(order.totalCents)})`,
    html: layout(`Pedido nuevo ${num}`, `<p>${escapeHtml(order.customerName)} (${escapeHtml(order.customerEmail)}${order.customerPhone ? `, ${escapeHtml(order.customerPhone)}` : ''})</p>
${linesTable(order)}
<h2 style="font-size:16px;margin:20px 0 8px">Dirección de envío</h2>
<p style="margin:0">${addressBlock(order)}</p>
<p style="margin-top:20px"><a href="${escapeHtml(adminUrl)}" style="background:#C4A661;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none">Ver pedido</a></p>`),
  }
}

function withdrawalBlock(order: OrderWithLines, w: Withdrawal): string {
  return `<p style="margin:4px 0"><strong>Pedido:</strong> ${formatOrderNumber(order.id)}, del ${formatDateTime(order.createdAt)}</p>
<p style="margin:4px 0"><strong>Nombre:</strong> ${escapeHtml(w.name)}</p>
<p style="margin:4px 0"><strong>Email:</strong> ${escapeHtml(order.customerEmail)}</p>
<p style="margin:4px 0"><strong>Presentado el:</strong> ${formatDateTime(w.createdAt)}</p>
<p style="margin:4px 0;white-space:pre-wrap"><strong>Qué se devuelve:</strong> ${escapeHtml(w.details || 'Todo el pedido')}</p>`
}

export function withdrawalReceivedEmail(order: OrderWithLines, w: Withdrawal): Email {
  const num = formatOrderNumber(order.id)
  return {
    subject: `Hemos recibido tu desistimiento del pedido ${num}`,
    html: layout('Hemos recibido tu desistimiento', `<p>Este email es el acuse de recibo. Guárdalo.</p>
${withdrawalBlock(order, w)}
<p style="margin-top:20px">Te escribiremos para explicarte cómo devolverlo. Recuerda que los productos personalizados no admiten desistimiento.</p>`),
  }
}

export function withdrawalAdminEmail(order: OrderWithLines, w: Withdrawal, adminUrl: string): Email {
  const num = formatOrderNumber(order.id)
  return {
    subject: `Desistimiento del pedido ${num}`,
    html: layout(`Desistimiento del pedido ${num}`, `${withdrawalBlock(order, w)}
<p style="margin-top:20px">Comprueba que esté en plazo (14 días naturales desde la entrega) y que no sea un producto personalizado. Si procede, hay 14 días naturales desde hoy para devolver el dinero, y puedes esperar a recibir el producto o la prueba de que lo ha enviado.</p>
<p style="margin-top:20px"><a href="${escapeHtml(adminUrl)}" style="background:#C4A661;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none">Ver pedido</a></p>`),
  }
}

export function contactEmail(msg: ContactMessage): Email {
  const field = (label: string, value: string) => `<p style="margin:4px 0"><strong>${label}:</strong> ${escapeHtml(value)}</p>`
  return {
    subject: `Mensaje de ${oneLine(msg.name)} desde la web`,
    html: layout('Nuevo mensaje desde la web', `${field('Nombre', msg.name)}${field('Email', msg.email)}${field('Tipo de evento', msg.eventType)}${field('Fecha', msg.date)}
<p style="white-space:pre-wrap;margin-top:16px">${escapeHtml(msg.message)}</p>`),
  }
}
