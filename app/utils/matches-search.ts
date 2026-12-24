const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

export function matchesSearch(text: string, query: string): boolean {
  return plain(text).includes(plain(query.trim()))
}
