import { sql } from 'drizzle-orm'
import type { getStore } from '@netlify/blobs'
import type { Db } from '../db/client'

// Parents first, the order a restore needs. rate_limits is left out: it holds IPs and expires in an hour
export const BACKUP_TABLES = [
  'settings', 'categories', 'products', 'product_categories', 'product_images',
  'orders', 'order_lines', 'refunds', 'withdrawals', 'unsent_emails',
] as const

const KEEP_DAYS = 30

type BackupStore = Pick<ReturnType<typeof getStore>, 'setJSON' | 'list' | 'delete'>

export async function backUpDatabase(db: Db, store: BackupStore, now = new Date()): Promise<string> {
  const backup = await db.transaction(async (tx) => {
    const tables: Record<string, unknown> = {}
    for (const table of BACKUP_TABLES) {
      const result = await tx.execute(sql`select coalesce(json_agg(t), '[]') as rows from ${sql.identifier(table)} t`)
      tables[table] = (result as unknown as { rows: { rows: unknown }[] }).rows[0]!.rows
    }
    return tables
  }, { isolationLevel: 'repeatable read' })

  const key = now.toISOString().slice(0, 10)
  await store.setJSON(key, backup)

  const oldest = new Date(now.getTime() - KEEP_DAYS * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const { blobs } = await store.list()
  await Promise.all(blobs.filter(b => b.key < oldest).map(b => store.delete(b.key)))
  return key
}
