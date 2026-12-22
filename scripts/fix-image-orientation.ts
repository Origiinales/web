import { getDatabase } from '@netlify/database'
import { drizzle } from 'drizzle-orm/netlify-db'
import { eq } from 'drizzle-orm'
import { productImages } from '../server/db/schema'
import * as schema from '../server/db/schema'
import { saveImage } from '../server/lib/images'
import { imageStore } from './lib/netlify-store'
import { uprightImage } from './lib/upright-image'

process.loadEnvFile()

const store = await imageStore()
const db = drizzle({ client: getDatabase(), schema })

const rows = await db.select().from(productImages)
let fixed = 0
for (const row of rows) {
  const blob = await store.get(row.blobKey, { type: 'arrayBuffer' })
  if (!blob) {
    console.warn(`Foto ${row.blobKey} no encontrada`)
    continue
  }
  const upright = await uprightImage(blob)
  if (!upright) continue
  const blobKey = await saveImage(row.productId, upright, 'image/jpeg', store)
  await db.update(productImages).set({ blobKey }).where(eq(productImages.id, row.id))
  await store.delete(row.blobKey)
  fixed++
}

console.log(`${fixed} de ${rows.length} fotos enderezadas`)
process.exit(0)
