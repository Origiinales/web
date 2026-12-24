import { createDb, type Db } from '../db/client'

let instance: Db | undefined

export function useDb(): Db {
  return (instance ??= createDb(useRuntimeConfig().databaseUrl))
}
