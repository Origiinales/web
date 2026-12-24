export function imageUrl(key: string, width?: number): string {
  const params = new URLSearchParams({ url: `/img/${key}` })
  if (width) params.set('w', String(width))
  return `/.netlify/images?${params}`
}

export function fitWithin(width: number, height: number, max: number): { width: number, height: number } {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}
