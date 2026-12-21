import * as bun from 'bun'
import { beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import { mkdtemp } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'ruud-prune-'))

void mock.module('@backend/config', () => ({
  default: {
    production: false,
    port: 3101,
    wsPort: 3102,
    configPath: tmpDir,
    database: { url: path.join(tmpDir, 'prune.sqlite') },
  },
}))

const parseCron = bun.cron.parse.bind(bun.cron)
spyOn(bun, 'cron').mockResolvedValue(undefined)
Object.assign(bun.cron, { parse: parseCron })

const { default: db } = await import('@database/database')
const { events } = await import('@database/models')
const { startEvent } = await import('@shared/lib/event')
const { shouldPersistLogEvent, startPruneService } =
  await import('@backend/logging/event.pruner')

beforeEach(async () => {
  await db.delete(events)
})

describe('event.pruner', () => {
  test('shouldPersistLogEvent reflects loaded retention config', async () => {
    expect(
      await shouldPersistLogEvent(
        startEvent({
          eventName: 'persist-info',
          start: new Date(),
          logLevel: 'info',
        })
      )
    ).toBe(true)
    expect(
      await shouldPersistLogEvent(
        startEvent({
          eventName: 'persist-warn',
          start: new Date(),
          logLevel: 'warn',
        })
      )
    ).toBe(true)
  })

  test('startPruneService bootstraps config and prunes expired persisted events', async () => {
    const old = new Date('2025-01-01T00:00:00.000Z')
    const recent = new Date()
    await db.insert(events).values([
      { eventName: 'expired-debug', start: old, logLevel: 'debug' },
      { eventName: 'expired-info', start: old, logLevel: 'info' },
      { eventName: 'kept-warn', start: recent, logLevel: 'warn' },
    ])

    await startPruneService()

    expect(
      await db
        .select()
        .from(events)
        .where(eq(events.eventName, 'expired-debug'))
    ).toHaveLength(0)
    expect(
      await db.select().from(events).where(eq(events.eventName, 'expired-info'))
    ).toHaveLength(0)
    expect(
      await db.select().from(events).where(eq(events.eventName, 'kept-warn'))
    ).toHaveLength(1)
  })
})
