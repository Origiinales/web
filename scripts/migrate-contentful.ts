import { getDatabase } from '@netlify/database'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { getStore } from '@netlify/blobs'
import { BlobsServer } from '@netlify/blobs/server'
import { createClient } from 'contentful'
import { drizzle } from 'drizzle-orm/netlify-db'
import { eq, sql } from 'drizzle-orm'
import { categories, productCategories, productImages, products } from '../server/db/schema'
import * as schema from '../server/db/schema'
import { IMAGE_STORE, saveImage } from '../server/lib/images'
import { mapContentfulCategory, mapContentfulProduct, type ContentfulEntry } from './lib/contentful-map'

process.loadEnvFile()

function env(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing ${name}`)
  return value
}

const contentful = createClient({
  space: env('NUXT_CONTENTFUL_SPACE_ID'),
  accessToken: env('NUXT_CONTENTFUL_ACCESS_TOKEN'),
})

async function fetchAll(contentType: string): Promise<ContentfulEntry[]> {
  const items: ContentfulEntry[] = []
  for (let skip = 0; ; skip += 100) {
    const page = await contentful.getEntries({ content_type: contentType, include: 2, limit: 100, skip })
    items.push(...(page.items as unknown as ContentfulEntry[]))
    if (items.length >= page.total || page.items.length === 0) return items
  }
}

async function localStore() {
  const netlifyDir = resolve(import.meta.dirname, '../.netlify')
  // shortcut: reads netlify-cli's own state file; revisit if a CLI update moves the local database URL
  const state = JSON.parse(readFileSync(resolve(netlifyDir, 'state.json'), 'utf8')) as { siteId?: string, dbConnectionString?: string }
  if (!state.dbConnectionString) throw new Error('Arranca netlify dev antes de migrar en local')
  process.env.NETLIFY_DB_URL = state.dbConnectionString
  const token = randomUUID()
  const { port } = await new BlobsServer({ directory: resolve(netlifyDir, 'blobs-serve'), token }).start()
  return getStore({ name: IMAGE_STORE, siteID: state.siteId ?? 'unlinked', token, apiURL: `http://localhost:${port}` })
}

const store = process.argv.includes('--local')
  ? await localStore()
  : getStore({ name: IMAGE_STORE, siteID: env('NETLIFY_SITE_ID'), token: env('NETLIFY_AUTH_TOKEN') })
const db = drizzle({ client: getDatabase(), schema })

const categoryEntries = await fetchAll('categoria')
for (const [position, entry] of categoryEntries.entries()) {
  const { name, slug } = mapContentfulCategory(entry)
  await db.insert(categories).values({ name, slug, position })
    .onConflictDoUpdate({ target: categories.slug, set: { name, position } })
}

const productEntries = await fetchAll('producto')
let newImages = 0
for (const entry of productEntries) {
  const { product, categorySlug, imageUrls } = mapContentfulProduct(entry)
  const [row] = await db.insert(products).values(product)
    .onConflictDoUpdate({ target: products.slug, set: { ...product, updatedAt: sql`now()` } })
    .returning({ id: products.id })
  if (!row) throw new Error(`Could not upsert product ${product.slug}`)

  await db.delete(productCategories).where(eq(productCategories.productId, row.id))
  if (categorySlug) {
    const [category] = await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, categorySlug))
    if (category) await db.insert(productCategories).values({ productId: row.id, categoryId: category.id })
    else console.warn(`Product ${product.slug}: category ${categorySlug} not found`)
  }

  const existing = await db.select({ id: productImages.id }).from(productImages).where(eq(productImages.productId, row.id))
  if (existing.length > 0) continue
  const downloads = await Promise.all(imageUrls.map(async (url) => {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Could not download ${url}: ${res.status}`)
    return { data: await res.arrayBuffer(), contentType: res.headers.get('content-type') ?? 'application/octet-stream' }
  }))
  const savedKeys: string[] = []
  try {
    for (const [position, { data, contentType }] of downloads.entries()) {
      const blobKey = await saveImage(row.id, data, contentType, store)
      savedKeys.push(blobKey)
      await db.insert(productImages).values({ productId: row.id, blobKey, position })
    }
  }
  catch (error) {
    await db.delete(productImages).where(eq(productImages.productId, row.id))
    await Promise.allSettled(savedKeys.map(key => store.delete(key)))
    throw error
  }
  newImages += downloads.length
}

console.log(`${categoryEntries.length} categorías, ${productEntries.length} productos, ${newImages} fotos nuevas`)
process.exit(0)
