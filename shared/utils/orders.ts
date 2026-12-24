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

export function isRemoteZone(postalCode: string | null | undefined): boolean {
  return /^(35|38|51|52)/.test(postalCode?.trim() ?? '')
}
