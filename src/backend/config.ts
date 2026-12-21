import path from 'node:path'

/** HTTP port for Bun and tRPC fetch requests. */
const httpPort = process.env.APP_PORT
  ? Number.parseInt(process.env.APP_PORT)
  : 3101

/** App data root; DB path and active `config.yaml` live under here unless overridden. */
const root = process.env.APP_ROOT || process.cwd()
const configPath = path.resolve(root, process.env.APP_CONFIG_PATH || './data')

const config = {
  production: process.env.NODE_ENV === 'production',

  port: httpPort,

  configPath,
  database: {
    url: process.env.APP_DB_URL
      ? path.resolve(root, process.env.APP_DB_URL)
      : path.join(configPath, 'database/sqlite.db'),
  },
}

export default config
