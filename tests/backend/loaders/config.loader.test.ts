import { readServerConfig } from '@backend/loaders/config.loader'
import { describe, expect, test } from 'bun:test'
import { mkdtemp, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

describe('config.loader', () => {
  test('reads and validates an explicit config file', async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'ruud-config-'))
    const configPath = path.join(directory, 'config.yaml')
    await writeFile(
      configPath,
      Bun.YAML.stringify({
        eventRetention: { days: 7, schedule: '0 3 * * *', rules: [] },
      })
    )

    expect(await readServerConfig(configPath)).toEqual({
      eventRetention: { days: 7, schedule: '0 3 * * *', rules: [] },
    })
  })
})
