import { describe, expect, it } from 'vitest'
import { refundableCents, validateRefund } from '../../server/lib/refunds'
import { formatPrice } from '../../shared/utils/money'

describe('refunds', () => {
  it('computes what is left to refund', () => {
    expect(refundableCents(5000, [{ amountCents: 2000 }, { amountCents: 1000 }])).toBe(2000)
    expect(refundableCents(5000, [])).toBe(5000)
  })
  it('validates the amount', () => {
    expect(validateRefund(2001, 2000)).toBe(`No se puede devolver más de ${formatPrice(2000)}.`)
    expect(validateRefund(0, 2000)).toBe('El importe tiene que ser mayor que 0.')
    expect(validateRefund(2000, 2000)).toBeNull()
  })
})
