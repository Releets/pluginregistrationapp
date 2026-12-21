import { randomUUIDv7 } from 'bun'
import { text } from 'drizzle-orm/sqlite-core'

/**
 * Common metadata for all tables.
 * Reuse this object in new Drizzle models when records need UUID primary keys.
 */
export const metadata = {
  id: text()
    .primaryKey()
    .$defaultFn(() => randomUUIDv7()),
}
