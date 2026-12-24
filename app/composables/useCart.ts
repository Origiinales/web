import { computed } from 'vue'
import type { PublicProduct } from '#shared/types/store'

const STORAGE_KEY = 'origiinales-cart'
const PAYMENT_KEY = 'origiinales-payment'

export function useCart() {
  const lines = useState<CartLine[]>('cart', () => [])
  const loaded = useState('cart-loaded', () => false)

  const count = computed(() => lines.value.reduce((n, l) => n + l.quantity, 0))
  const subtotalCents = computed(() => lines.value.reduce((n, l) => n + l.quantity * l.priceCents, 0))

  function load() {
    if (loaded.value) return
    lines.value = parseStoredCart(localStorage.getItem(STORAGE_KEY))
    loaded.value = true
  }

  function save() {
    if (loaded.value) localStorage.setItem(STORAGE_KEY, JSON.stringify(lines.value))
  }

  function quantityOf(productId: number) {
    return lines.value.filter(l => l.productId === productId).reduce((n, l) => n + l.quantity, 0)
  }

  function add(product: PublicProduct, quantity: number, customization: string) {
    lines.value = addLine(lines.value, {
      productId: product.id,
      quantity,
      customization,
      slug: product.slug,
      title: product.title,
      priceCents: product.priceCents,
      image: product.images[0] ?? null,
      minQuantity: product.minQuantity,
      maxQuantity: product.maxQuantity,
      isCustomizable: product.isCustomizable,
    })
    save()
  }

  function setQuantity(index: number, quantity: number) {
    const line = lines.value[index]
    if (line && Number.isInteger(quantity) && quantity > 0) {
      line.quantity = quantity
      save()
    }
  }

  function remove(index: number) {
    lines.value = lines.value.filter((_, i) => i !== index)
    save()
  }

  function clear() {
    lines.value = []
    loaded.value = true
    save()
  }

  function startPayment(sessionId: string) {
    localStorage.setItem(PAYMENT_KEY, sessionId)
  }

  // Any link can open the order received page; only the payment started here empties the cart
  function finishPayment(sessionId: unknown) {
    if (!sessionId || sessionId !== localStorage.getItem(PAYMENT_KEY)) return
    localStorage.removeItem(PAYMENT_KEY)
    clear()
  }

  return { lines, count, subtotalCents, load, quantityOf, add, setQuantity, remove, startPayment, finishPayment }
}
