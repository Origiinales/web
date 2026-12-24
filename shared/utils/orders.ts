export const ORDER_STATUSES = ['pagado', 'en_preparacion', 'enviado', 'entregado', 'cancelado'] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pagado: 'Pagado',
  en_preparacion: 'En preparación',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

export function formatOrderNumber(id: number): string {
  return `ORI-${String(id).padStart(5, '0')}`
}

export function formatDateTime(date: Date | string): string {
  return new Date(date).toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Madrid' })
}

export function parseOrderReference(text: string): { id: number, code: string } | null {
  const [, digits, code] = /^(?:ORI)?[\s-]*(\d{1,9})[\s-]+([0-9a-f]{8})$/i.exec(text.trim()) ?? []
  const id = Number(digits)
  return id && code ? { id, code: code.toUpperCase() } : null
}

export function isRemoteZone(postalCode: string | null | undefined): boolean {
  return /^(35|38|51|52)/.test(postalCode?.trim() ?? '')
}
