import { drizzle } from 'drizzle-orm/netlify-db'
import type { PgAsyncDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import * as schema from './schema'

export type Db = PgAsyncDatabase<PgQueryResultHKT, typeof schema>

export function createDb(): Db {
  return drizzle({ schema })
}
