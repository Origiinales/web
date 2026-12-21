import { formatPrice } from '../../shared/utils/money'

export function refundableCents(totalCents: number, refunds: { amountCents: number }[]): number {
  return totalCents - refunds.reduce((sum, r) => sum + r.amountCents, 0)
}

export function validateRefund(amountCents: number, refundable: number): string | null {
  if (amountCents <= 0) return 'El importe tiene que ser mayor que 0.'
  if (amountCents > refundable) return `No se puede devolver más de ${formatPrice(refundable)}.`
  return null
}
