import { sql } from 'drizzle-orm'
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

export const identities = sqliteTable('identities', {
  userId: text().primaryKey(),
  keyHash: text().notNull(),
})

export const entries = sqliteTable(
  'entries',
  {
    ticket: integer().primaryKey({ autoIncrement: true }),
    tab: text().notNull(),
    userId: text().notNull(),
    username: text().notNull(),
    estimated: integer().notNull(),
    entered: integer(),
    exited: integer(),
  },
  t => [
    index('queue_history').on(t.tab, t.exited),
    uniqueIndex('one_active_ticket')
      .on(t.tab, t.userId)
      .where(sql`${t.exited} is null`),
    uniqueIndex('one_holder')
      .on(t.tab)
      .where(sql`${t.exited} is null and ${t.entered} is not null`),
  ]
)

export const heartbeats = sqliteTable('heartbeats', {
  id: integer().primaryKey(),
  time: integer().notNull(),
})

// One receipt per source lets an interrupted cleanup resume without appending data.
export const imports = sqliteTable('legacy_imports', {
  file: text().primaryKey(),
  digest: text().notNull(),
})
