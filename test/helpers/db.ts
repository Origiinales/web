import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import * as schema from '../../server/db/schema'
import type { Db } from '../../server/db/client'

export async function createTestDb(): Promise<Db> {
  const db = drizzle({ client: new PGlite(), schema })
  await migrate(db, { migrationsFolder: 'netlify/database/migrations' })
  return db as unknown as Db
}
