import { expect, it } from 'vitest'
import { createDb } from '../../server/db/client'

// The other tests use PGlite and would not notice a missing driver package
it('loads the production database driver', () => {
  expect(createDb('postgresql://user:pass@localhost/db')).toBeDefined()
})
