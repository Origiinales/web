import { getDeployStore } from '@netlify/blobs'
import { loadPublicStore, readPublicStore, refreshPublicStore, type PublicStore } from '../lib/public-store'

// One snapshot per deploy: previews use another database and a new version may expect other fields
const openStore = () => getDeployStore({ name: 'public-store', consistency: 'strong' })

export function usePublicStore(): Promise<PublicStore> {
  return import.meta.dev ? loadPublicStore(useDb()) : readPublicStore(useDb(), openStore)
}

export async function updatePublicStore(): Promise<void> {
  if (!import.meta.dev) await refreshPublicStore(useDb(), openStore)
}
