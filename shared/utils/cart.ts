export type CartLineInput = { productId: number; quantity: number; customization: string }
export type CartRules = { title: string; minQuantity: number; maxQuantity: number | null; isCustomizable: boolean }
export type CartProblem = { productId: number; message: string }

export function cartProblems(lines: CartLineInput[], rules: Map<number, CartRules>): CartProblem[] {
  if (!lines.length) return [{ productId: 0, message: 'El carrito está vacío.' }]

  const byProduct = new Map<number, CartLineInput[]>()
  for (const l of lines) byProduct.set(l.productId, [...(byProduct.get(l.productId) ?? []), l])

  const problems: CartProblem[] = []
  for (const [productId, own] of byProduct) {
    const r = rules.get(productId)
    const message = !r
      ? 'Uno de los productos ya no está disponible. Quítalo del carrito para continuar.'
      : problemFor(r, own)
    if (message) problems.push({ productId, message })
  }
  return problems
}

function problemFor(r: CartRules, own: CartLineInput[]): string | null {
  const total = own.reduce((n, l) => n + l.quantity, 0)
  if (total < r.minQuantity) return `${r.title}: el mínimo son ${r.minQuantity} unidades en total.`
  if (r.maxQuantity !== null && total > r.maxQuantity) {
    return `${r.title}: el máximo son ${r.maxQuantity} unidades en total. Para más, pide presupuesto.`
  }
  if (r.isCustomizable && own.some(l => !l.customization.trim())) {
    return `${r.title}: falta el texto de personalización.`
  }
  return null
}

export function addableRange(rules: CartRules, inCart: number): { min: number; max: number | null } {
  return {
    min: Math.max(1, rules.minQuantity - inCart),
    max: rules.maxQuantity === null ? null : Math.max(0, rules.maxQuantity - inCart),
  }
}

export function shippingCents(
  subtotalCents: number,
  s: { shippingCents: number; freeShippingThresholdCents: number },
): number {
  return subtotalCents >= s.freeShippingThresholdCents ? 0 : s.shippingCents
}
