import { readServerConfig } from '@backend/loaders/config.loader'
import { toRetentionMap } from '@backend/logging/event.retention'
import { pruneExpiredEvents } from '@database/sources/event.source'
import { EVENT_NAMES } from '@shared/constants'
import { setEventError, startEvent } from '@shared/lib/event'
import { cron } from 'bun'
import { finalizeEvent } from './event.logger'

export { shouldPersistLogEvent } from './event.retention'

async function prune(): Promise<void> {
  const event = startEvent({ eventName: EVENT_NAMES.PRUNE, logLevel: 'debug' })
  try {
    pruneExpiredEvents(event, toRetentionMap(await readServerConfig()))
  } catch (error) {
    setEventError(event, error)
  } finally {
    await finalizeEvent(event)
  }
}

export async function startPruneService(): Promise<void> {
  await prune()
  cron((await readServerConfig()).eventRetention.schedule, prune)
}
