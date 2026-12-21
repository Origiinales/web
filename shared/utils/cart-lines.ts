import type { CartLineInput } from './cart'

export type CartLine = CartLineInput & {
  slug: string
  title: string
  priceCents: number
  image: string | null
  minQuantity: number
  maxQuantity: number | null
  isCustomizable: boolean
}

export function addLine(lines: CartLine[], line: CartLine): CartLine[] {
  const customization = line.customization.trim()
  const index = lines.findIndex(l => l.productId === line.productId && l.customization.trim() === customization)
  if (index === -1) return [...lines, { ...line, customization }]
  return lines.map((l, i) => (i === index ? { ...l, quantity: l.quantity + line.quantity } : l))
}

const isPositiveInt = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0

export function parseStoredCart(raw: string | null): CartLine[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((l): l is CartLine =>
      !!l && typeof l === 'object' && isPositiveInt(l.quantity) && isPositiveInt(l.productId) && typeof l.customization === 'string')
  } catch {
    return []
  }
}
