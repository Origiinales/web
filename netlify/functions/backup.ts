import { getStore } from '@netlify/blobs'
import { createDb } from '../../server/db/client'
import { backUpDatabase } from '../../server/lib/backup'

export default async () => {
  const key = await backUpDatabase(createDb(process.env.NUXT_DATABASE_URL!), getStore('backups'))
  console.log('Database backed up', key)
}

export const config = { schedule: '0 3 * * *' }
