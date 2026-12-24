import { randomUUID } from 'node:crypto'
import { getStore } from '@netlify/blobs'

export const IMAGE_STORE = 'product-images'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 10 * 1024 * 1024

type ImageStore = ReturnType<typeof getStore>

export function checkImageUpload(file: { type?: string; size: number }): string | null {
  if (!file.type || !ALLOWED_TYPES.includes(file.type)) return 'Solo se admiten fotos JPG, PNG o WebP.'
  if (file.size > MAX_BYTES) return 'La foto no puede pasar de 10 MB.'
  return null
}

export async function saveImage(
  productId: number,
  data: ArrayBuffer | Uint8Array,
  contentType: string,
  store: ImageStore = getStore(IMAGE_STORE),
): Promise<string> {
  const key = `${productId}/${randomUUID()}`
  const body = data instanceof Uint8Array ? new Uint8Array(data).buffer : data
  await store.set(key, body, { metadata: { contentType } })
  return key
}

export async function readImage(key: string): Promise<{ data: ArrayBuffer; contentType: string } | null> {
  // The Blobs client resolves `..\` and `#` in the key, which would leave the store
  if (!/^\d+\/[\w-]+$/.test(key)) return null
  const blob = await getStore(IMAGE_STORE).getWithMetadata(key, { type: 'arrayBuffer' })
  if (!blob) return import.meta.dev ? copyPublishedImage(key) : null
  return { data: blob.data, contentType: String(blob.metadata.contentType ?? 'application/octet-stream') }
}

// The local catalogue comes from Neon, but its photos only exist in the published site
async function copyPublishedImage(key: string): Promise<{ data: ArrayBuffer; contentType: string } | null> {
  const res = await fetch(`https://web-origiinales.netlify.app/img/${key}`)
  if (!res.ok) return null
  const data = await res.arrayBuffer()
  const contentType = res.headers.get('content-type') ?? 'application/octet-stream'
  await getStore(IMAGE_STORE).set(key, data, { metadata: { contentType } })
  return { data, contentType }
}

export async function deleteImages(keys: string[]): Promise<void> {
  const store = getStore(IMAGE_STORE)
  await Promise.all(keys.map((key) => store.delete(key)))
}
