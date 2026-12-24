import type { getDeployStore } from '@netlify/blobs'
import type { Db } from '../db/client'
import type { PublicCategory, PublicProduct, PublicSettings } from '../../shared/types/store'
import { listCategories, listVisibleProducts } from './catalog'
import { getSettings } from './settings'

export type PublicStore = { products: PublicProduct[], categories: PublicCategory[], settings: PublicSettings }

type Snapshot = PublicStore & { savedAt: number }
type SnapshotStore = Pick<ReturnType<typeof getDeployStore>, 'get' | 'setJSON'>

const KEY = 'snapshot'
// Safety net for changes made outside the panel; each expiry wakes the database up
const MAX_AGE_MS = 24 * 60 * 60 * 1000

// The Blobs client retries for almost a minute, longer than a page can wait
function withTimeout<T>(work: Promise<T>): Promise<T> {
  return Promise.race([work, new Promise<never>((_, reject) => setTimeout(reject, 2000, new Error('Blobs timeout')))])
}

export async function loadPublicStore(db: Db): Promise<PublicStore> {
  const [products, categories, { shippingCents, freeShippingThresholdCents, whatsappNumber }] = await Promise.all([
    listVisibleProducts(db), listCategories(db), getSettings(db),
  ])
  return { products, categories, settings: { shippingCents, freeShippingThresholdCents, whatsappNumber } }
}

// Takes a function because opening the store can also fail, and the shop must work without it
export async function readPublicStore(db: Db, openStore: () => SnapshotStore): Promise<PublicStore> {
  try {
    const saved = await withTimeout(openStore().get(KEY, { type: 'json' })) as Snapshot | null
    if (saved && Date.now() - saved.savedAt < MAX_AGE_MS) return saved
  } catch (e) {
    console.error('Could not read the catalogue snapshot', e)
    return loadPublicStore(db)
  }
  return refreshPublicStore(db, openStore)
}

export async function refreshPublicStore(db: Db, openStore: () => SnapshotStore): Promise<PublicStore> {
  const fresh = await loadPublicStore(db)
  try {
    await withTimeout(openStore().setJSON(KEY, { ...fresh, savedAt: Date.now() } satisfies Snapshot))
  } catch (e) {
    console.error('Could not save the catalogue snapshot', e)
  }
  return fresh
}
