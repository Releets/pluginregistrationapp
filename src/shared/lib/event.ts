/**
 * Shared event helpers.
 * Use these from frontend/backend code to enrich structured events. Prefer
 * `event.message`, `addCustomDimension`, `addCustomDimensions`, and
 * `setEventError` over direct `console.log` calls in app logic.
 */
import type { events } from '@database/models'
import { randomUUID } from '@shared/lib/randomUUID'
import { EVENT_LOG_LEVELS, type EventLogLevel } from '@shared/logging'
import { TRPCError } from '@trpc/server'

export type RequiredInitEvent = Required<
  Pick<typeof events.$inferInsert, 'eventName'>
> &
  Partial<Omit<typeof events.$inferInsert, 'eventName'>>

export type WideEvent = ReturnType<typeof startEvent>

const ANSI_COLORS = {
  debug: '\x1b[90m',
  info: '\x1b[34m',
  warn: '\x1b[33m',
  error: '\x1b[31m',
  reset: '\x1b[0m',
} as Record<EventLogLevel | 'reset', string>

/** Builds an event object with a `start` timestamp (template for new events). */
export function startEvent(event: RequiredInitEvent) {
  const correlationId = event.correlationId ?? randomUUID()
  const start = event.start ?? new Date()
  return {
    ...event,
    correlationId,
    start,
  }
}

/** Copies safe error metadata into an event and promotes it to error level. */
export function setEventError(event: WideEvent, e: unknown) {
  if (e instanceof Error) {
    event.errorMessage = e.message
    event.errorType = e.name
    addCustomDimension(event, 'stacktrace', e.stack)
  }

  if (e instanceof TRPCError) {
    event.errorCode = e.code
  }

  event.logLevel = 'error'
  return event
}

/** Merges multiple custom dimensions into an event payload. */
function addCustomDimensions(
  event: WideEvent,
  customDimensions: Record<string, unknown>
) {
  event.customDimensions = {
    ...event.customDimensions,
    ...customDimensions,
  }
}

/** Adds or replaces one custom dimension on an event payload. */
export function addCustomDimension(
  event: WideEvent,
  key: string,
  value: unknown
) {
  event.customDimensions = {
    ...event.customDimensions,
    [key]: value,
  }
}

export function consoleLog(event: WideEvent) {
  const logLevel = event.logLevel ?? 'info'
  const ansiColor = ANSI_COLORS[logLevel]

  const stringBuilder = [
    event.start,
    `${ansiColor}[${logLevel}]${ANSI_COLORS.reset}`,
    `[${event.eventName}]`,
  ]

  if (event.duration !== undefined && event.duration !== null) {
    stringBuilder.push(`${event.duration}ms`)
  }

  if (event.errorType) stringBuilder.push(event.errorType + ':')
  if (event.errorMessage) stringBuilder.push(event.errorMessage)

  if (event.message) stringBuilder.push(event.message)

  // eslint-disable-next-line no-console
  console[logLevel](...stringBuilder)
}

/** Promotes the log level when `to` is more severe than the current level. */
export function upgradeLogLevel(
  event: WideEvent,
  to: EventLogLevel | undefined
) {
  if (!to) return
  if (!event.logLevel) {
    event.logLevel = to
    return
  }
  if (EVENT_LOG_LEVELS.indexOf(event.logLevel) < EVENT_LOG_LEVELS.indexOf(to)) {
    event.logLevel = to
  }
}

/** Merges a client event into a server event while preserving widest time range. */
export function mergeEvents(event1: WideEvent, event2: WideEvent) {
  event1.eventName = event2.eventName
  event1.correlationId = event2.correlationId

  event1.appVersion = event2.appVersion ?? event1.appVersion
  event1.serverDevice = event2.serverDevice ?? event1.serverDevice
  event1.clientId = event2.clientId ?? event1.clientId
  event1.userId = event2.userId ?? event1.userId
  event1.message = event2.message ?? event1.message

  upgradeLogLevel(event1, event2.logLevel)

  event1.errorCode = event2.errorCode ?? event1.errorCode
  event1.errorMessage = event2.errorMessage ?? event1.errorMessage
  event1.errorType = event2.errorType ?? event1.errorType

  const startMs = Math.min(event1.start.getTime(), event2.start.getTime())
  const endMs = Math.max(event1.end?.getTime() ?? 0, event2.end?.getTime() ?? 0)

  event1.start = new Date(startMs)
  event1.end = endMs > startMs ? new Date(endMs) : undefined
  event1.duration = event1.end ? endMs - startMs : undefined

  addCustomDimensions(event1, event2.customDimensions ?? {})

  return event1
}
