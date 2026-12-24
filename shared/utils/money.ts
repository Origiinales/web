const formatter = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })

export function formatPrice(cents: number): string {
  return formatter.format(cents / 100)
}

export function parseEuros(input: string): number | null {
  const value = input.trim()
  if (!/^\d+([.,]\d{1,2})?$/.test(value)) return null
  return Math.round(Number(value.replace(',', '.')) * 100)
}
