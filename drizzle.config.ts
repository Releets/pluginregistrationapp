/** drizzle-kit CLI config: generates migrations from `models` into `./drizzle`. */
import { defineConfig } from 'drizzle-kit'
import path from 'node:path'

const configPath = process.env.APP_CONFIG_PATH || './data'
const databaseUrl =
  process.env.APP_DB_URL || path.join(configPath, 'database/sqlite.db')

export default defineConfig({
  out: './drizzle',
  dialect: 'sqlite',
  schema: './src/database/models',
  casing: 'camelCase',
  dbCredentials: {
    url: databaseUrl,
  },
})
