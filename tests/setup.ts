import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const testDir = mkdtempSync(join(tmpdir(), 'registration-test-'))
process.env.APP_CONFIG_PATH = testDir
delete process.env.APP_DB_URL
process.env.TABS = 'One, Two, ONE'
process.env.GODMODE = crypto.randomUUID()

export function checkDatabase(filename: string) {
  if (filename !== join(testDir, 'database', 'sqlite.db'))
    throw new Error('Run with bun run test to isolate database tests')
}
