import { describe, expect, it } from 'vitest'
import { addLine, parseStoredCart, type CartLine } from '../../shared/utils/cart-lines'

const base: CartLine = {
  productId: 1, quantity: 10, customization: 'Ana', slug: 'abanico', title: 'Abanico',
  priceCents: 500, image: null, minQuantity: 1, maxQuantity: null, isCustomizable: true,
}

describe('addLine', () => {
  it('merges the same product and customization', () => {
    expect(addLine([base], { ...base, quantity: 5 })).toEqual([{ ...base, quantity: 15 }])
  })
  it('creates a new line for another customization', () => {
    expect(addLine([base], { ...base, customization: 'Luis' })).toHaveLength(2)
  })
  it('merges when customizations differ only by surrounding spaces', () => {
    const lines = addLine([base], { ...base, customization: '  Ana ' })
    expect(lines).toHaveLength(1)
    expect(lines[0]!.quantity).toBe(20)
  })
  it('does not mutate the input', () => {
    const input = [base]
    addLine(input, base)
    expect(input[0]!.quantity).toBe(10)
  })
})

describe('parseStoredCart', () => {
  it('returns valid lines', () => {
    expect(parseStoredCart(JSON.stringify([base]))).toEqual([base])
  })
  it('drops invalid lines', () => {
    const raw = JSON.stringify([
      base,
      { ...base, quantity: 0 },
      { ...base, quantity: 1.5 },
      { ...base, productId: -1 },
      { ...base, customization: 3 },
      null,
    ])
    expect(parseStoredCart(raw)).toEqual([base])
  })
  it('returns [] for bad JSON, null or non-arrays', () => {
    expect(parseStoredCart('{nope')).toEqual([])
    expect(parseStoredCart(null)).toEqual([])
    expect(parseStoredCart('{"a":1}')).toEqual([])
  })
})
