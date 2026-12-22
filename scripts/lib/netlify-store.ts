import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { getStore } from '@netlify/blobs'
import { BlobsServer } from '@netlify/blobs/server'
import { IMAGE_STORE } from '../../server/lib/images'

function env(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing ${name}`)
  return value
}

async function localStore() {
  const netlifyDir = resolve(import.meta.dirname, '../../.netlify')
  // shortcut: reads netlify-cli's own state file; revisit if a CLI update moves the local database URL
  const state = JSON.parse(readFileSync(resolve(netlifyDir, 'state.json'), 'utf8')) as { siteId?: string, dbConnectionString?: string }
  if (!state.dbConnectionString) throw new Error('Arranca netlify dev antes de ejecutar el script en local')
  process.env.NETLIFY_DB_URL = state.dbConnectionString
  const token = randomUUID()
  const { port } = await new BlobsServer({ directory: resolve(netlifyDir, 'blobs-serve'), token }).start()
  return getStore({ name: IMAGE_STORE, siteID: state.siteId ?? 'unlinked', token, apiURL: `http://localhost:${port}` })
}

export function imageStore() {
  return process.argv.includes('--local')
    ? localStore()
    : Promise.resolve(getStore({ name: IMAGE_STORE, siteID: env('NETLIFY_SITE_ID'), token: env('NETLIFY_AUTH_TOKEN') }))
}
