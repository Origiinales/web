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
  if (!blob) return null
  return { data: blob.data, contentType: String(blob.metadata.contentType ?? 'application/octet-stream') }
}

export async function deleteImages(keys: string[]): Promise<void> {
  const store = getStore(IMAGE_STORE)
  await Promise.all(keys.map((key) => store.delete(key)))
}
