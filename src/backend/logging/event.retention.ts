import { readServerConfig } from '@backend/loaders/config.loader'
import type { ServerConfig } from '@shared/config/configSchema'
import type { WideEvent } from '@shared/lib/event'
import { EVENT_LOG_LEVELS, type EventLogLevel } from '@shared/logging'

function getRetentionDays(config: ServerConfig, level: EventLogLevel): number {
  const rule = config.eventRetention.rules.find(rule => rule.level === level)
  if (rule?.days === undefined) return config.eventRetention.days
  return rule.days || 0
}

export function toRetentionMap(
  config: ServerConfig
): Map<EventLogLevel, number> {
  return new Map(
    EVENT_LOG_LEVELS.map(level => [level, getRetentionDays(config, level)])
  )
}

export async function shouldPersistLogEvent(
  event: WideEvent
): Promise<boolean> {
  return (
    getRetentionDays(await readServerConfig(), event.logLevel ?? 'info') > 0
  )
}
