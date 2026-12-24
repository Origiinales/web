const fields = ['bg-brand-pink', 'bg-brand-lilac', 'bg-brand-mint']

export function tileField(n: number): string {
  return fields[n % fields.length]!
}
