/**
 * Runs before suites that may load the default retention config. Exercises the
 * app-level prune startup path that bootstraps `config.yaml`.
 */
import * as bun from 'bun'
import { describe, expect, mock, spyOn, test } from 'bun:test'
import { mkdtemp } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'ruud-ret-boot-'))

void mock.module('@backend/config', () => ({
  default: {
    production: false,
    port: 3101,
    wsPort: 3102,
    configPath: tmpDir,
    database: { url: path.join(tmpDir, 'bootstrap.sqlite') },
  },
}))

const parseCron = bun.cron.parse.bind(bun.cron)
spyOn(bun, 'cron').mockResolvedValue(undefined)
Object.assign(bun.cron, { parse: parseCron })

const { startPruneService } = await import('@backend/logging/event.pruner')

describe('retention bootstrap', () => {
  test('startup prune service creates active yaml from example when missing', async () => {
    await startPruneService()

    const activeConfig = Bun.file(path.join(tmpDir, 'config.yaml'))
    expect(await activeConfig.exists()).toBe(true)
    expect(await activeConfig.text()).toContain('eventRetention')
  })
})
