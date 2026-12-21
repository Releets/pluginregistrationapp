import { serverConfig } from '@backend/backend'
import config from '@backend/config'
import { expireBookings, tabs } from '@backend/endpoints/queue.endpoint'
import { finalizeBootEvent } from '@backend/logging/event.logger'
import { startPruneService } from '@backend/logging/event.pruner'
import { legacyFiles, migrateLegacy } from '@database/sources/legacy.source'
import { heartbeat } from '@database/sources/uptime.source'
import { EVENT_NAMES } from '@shared/constants'
import { startEvent } from '@shared/lib/event'
import { HOUR } from '@shared/queue'
import { mkdirSync } from 'node:fs'

mkdirSync(config.configPath, { recursive: true })
if (process.argv.includes('--migrate-legacy')) {
  process.stdout.write(JSON.stringify(migrateLegacy(tabs)) + '\n')
} else {
  if (legacyFiles().length)
    throw new Error('Stop the legacy server and run migrate:legacy first')
  if (!process.env.GODMODE || !process.env.TABS)
    throw new Error('Set GODMODE and TABS before serving')
  const bootEvent = startEvent({ eventName: EVENT_NAMES.BOOT })
  await startPruneService()
  heartbeat()
  await expireBookings()
  setInterval(heartbeat, HOUR)
  setInterval(expireBookings, 60_000)
  const server = Bun.serve(serverConfig)
  await finalizeBootEvent(bootEvent, server.url)
}
