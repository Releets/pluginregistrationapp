import config from '@backend/config'
import { readServerConfig } from '@backend/loaders/config.loader'
import { describe, expect, test } from 'bun:test'
import { rejects } from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { checkDatabase } from '../../setup'

checkDatabase(config.database.url)

describe('config.loader', () => {
  test('a missing alternate file leaves the active retention policy intact', async () => {
    const active = path.join(config.configPath, 'config.yaml')
    const policy =
      'eventRetention: { days: 2, schedule: "0 3 * * *", rules: [] }'
    await writeFile(active, policy)
    await rejects(
      readServerConfig(path.join(config.configPath, 'missing.yaml'))
    )
    expect(await Bun.file(active).text()).toBe(policy)
  })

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
