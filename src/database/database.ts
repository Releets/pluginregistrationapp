import config from '@backend/config'
import { Database } from 'bun:sqlite'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import { migrate } from 'drizzle-orm/bun-sqlite/migrator'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import * as schema from './models'

mkdirSync(path.dirname(config.database.url), { recursive: true })

const database = new Database(config.database.url, { create: true })
database.run('PRAGMA journal_mode = WAL;')
database.run('PRAGMA synchronous = FULL;')
database.run('PRAGMA busy_timeout = 5000;')
database.run('PRAGMA foreign_keys = ON;')

const db = drizzle(database, { schema })

migrate(db, {
  migrationsFolder: path.join(process.cwd(), 'drizzle'),
})

export default db
