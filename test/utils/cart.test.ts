import { describe, expect, it } from 'vitest'
import { addableRange, cartProblems, shippingCents } from '../../shared/utils/cart'

const rules = new Map([[1, { title: 'Abanico', minQuantity: 25, maxQuantity: 100, isCustomizable: true }]])
const line = (quantity: number, customization = 'Ana', productId = 1) => ({ productId, quantity, customization })

describe('cartProblems', () => {
  it('applies the minimum to the sum of all lines of a product', () => {
    expect(cartProblems([line(10), line(15, 'Luis')], rules)).toEqual([])
    expect(cartProblems([line(10)], rules)).toEqual([
      { productId: 1, message: 'Abanico: el mínimo son 25 unidades en total.' },
    ])
  })

  it('applies the maximum to the sum, so splitting lines does not skip it', () => {
    expect(cartProblems([line(60), line(60, 'Luis')], rules)).toEqual([
      { productId: 1, message: 'Abanico: el máximo son 100 unidades en total. Para más, pide presupuesto.' },
    ])
  })

  it('requires a non-blank customization on every line of a customizable product', () => {
    expect(cartProblems([line(30, '  ')], rules)).toEqual([
      { productId: 1, message: 'Abanico: falta el texto de personalización.' },
    ])
    const plain = new Map([[1, { ...rules.get(1)!, isCustomizable: false }]])
    expect(cartProblems([line(30, '')], plain)).toEqual([])
  })

  it('reports products missing from the rules', () => {
    expect(cartProblems([line(30, 'Ana', 9)], rules)).toEqual([
      { productId: 9, message: 'Uno de los productos ya no está disponible. Quítalo del carrito para continuar.' },
    ])
  })

  it('reports an empty cart', () => {
    expect(cartProblems([], rules)).toEqual([{ productId: 0, message: 'El carrito está vacío.' }])
  })

  it('reports each product once even with several bad lines', () => {
    expect(cartProblems([line(5, ''), line(5, ' ')], rules)).toHaveLength(1)
    expect(cartProblems([line(1, 'a', 9), line(1, 'b', 9)], rules)).toHaveLength(1)
  })

  it('orders problems by first appearance of the product', () => {
    const two = new Map([...rules, [2, { title: 'Pulsera', minQuantity: 5, maxQuantity: null, isCustomizable: false }]])
    const out = cartProblems([line(1, 'x', 2), line(1, 'x', 9), line(1, 'x', 1)], two)
    expect(out.map(p => p.productId)).toEqual([2, 9, 1])
  })
})

describe('addableRange', () => {
  it('computes what can still be added', () => {
    expect(addableRange(rules.get(1)!, 0)).toEqual({ min: 25, max: 100 })
    expect(addableRange(rules.get(1)!, 30)).toEqual({ min: 1, max: 70 })
    expect(addableRange(rules.get(1)!, 100)).toEqual({ min: 1, max: 0 })
    expect(addableRange({ ...rules.get(1)!, maxQuantity: null }, 10)).toEqual({ min: 15, max: null })
  })
})

describe('shippingCents', () => {
  it('charges shipping below the threshold and not from it', () => {
    const s = { shippingCents: 495, freeShippingThresholdCents: 5000 }
    expect(shippingCents(4999, s)).toBe(495)
    expect(shippingCents(5000, s)).toBe(0)
  })
})
