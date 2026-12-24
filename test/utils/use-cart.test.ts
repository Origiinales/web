import { beforeEach, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { addLine, parseStoredCart, type CartLine } from '../../shared/utils/cart-lines'
import { useCart } from '../../app/composables/useCart'

const line: CartLine = {
  productId: 1, quantity: 10, customization: 'Ana', slug: 'abanico', title: 'Abanico',
  priceCents: 500, image: null, minQuantity: 1, maxQuantity: null, isCustomizable: true,
}
let stored: Map<string, string>

beforeEach(() => {
  stored = new Map([['origiinales-cart', JSON.stringify([line])]])
  const state = new Map<string, unknown>()
  vi.stubGlobal('useState', (key: string, init: () => unknown) => {
    if (!state.has(key)) state.set(key, ref(init()))
    return state.get(key)
  })
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => { stored.set(key, value) },
    removeItem: (key: string) => { stored.delete(key) },
  })
  vi.stubGlobal('addLine', addLine)
  vi.stubGlobal('parseStoredCart', parseStoredCart)
})

const savedCart = () => parseStoredCart(stored.get('origiinales-cart') ?? null)

it('empties the cart when this browser comes back from its own payment', () => {
  const cart = useCart()
  cart.load()
  cart.startPayment('cs_test_1')
  cart.finishPayment('cs_test_1')
  expect(cart.lines.value).toEqual([])
  expect(savedCart()).toEqual([])
})

it.each([undefined, '', 'cs_test_2'])('keeps the cart when a link brings the session %j', (sessionId) => {
  const cart = useCart()
  cart.load()
  cart.finishPayment(sessionId)
  cart.startPayment('cs_test_1')
  cart.finishPayment(sessionId)
  expect(cart.lines.value).toEqual([line])
  expect(savedCart()).toEqual([line])
})

it('empties the cart only once per payment', () => {
  const cart = useCart()
  cart.load()
  cart.startPayment('cs_test_1')
  cart.finishPayment('cs_test_1')
  cart.lines.value = [line]
  cart.finishPayment('cs_test_1')
  expect(cart.lines.value).toEqual([line])
})
