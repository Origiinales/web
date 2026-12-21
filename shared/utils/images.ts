export function imageUrl(key: string, width?: number): string {
  const params = new URLSearchParams({ url: `/img/${key}` })
  if (width) params.set('w', String(width))
  return `/.netlify/images?${params}`
}
