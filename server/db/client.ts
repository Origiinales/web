// Despite its name, this is Neon's own driver: HTTP for single queries, WebSocket for transactions.
// It also imports `pg`, so that package must stay installed.
import { drizzle } from 'drizzle-orm/netlify-db'
import type { PgAsyncDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import * as schema from './schema'

export type Db = PgAsyncDatabase<PgQueryResultHKT, typeof schema>

export function createDb(connectionString: string): Db {
  return drizzle(connectionString, { schema })
}
