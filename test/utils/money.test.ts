import { describe, expect, it } from 'vitest'
import { formatPrice, parseEuros } from '../../shared/utils/money'

describe('money', () => {
  it('formats cents as euros', () => {
    expect(formatPrice(1290).replace(/\s/g, ' ')).toBe('12,90 €')
  })

  it('parses euro input to cents', () => {
    expect(parseEuros('12,90')).toBe(1290)
    expect(parseEuros('12.9')).toBe(1290)
    expect(parseEuros('0,29')).toBe(29)
  })

  it('rejects invalid input', () => {
    expect(parseEuros('abc')).toBeNull()
    expect(parseEuros('-1')).toBeNull()
    expect(parseEuros('')).toBeNull()
  })
})
