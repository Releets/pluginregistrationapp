/**
 * Event pipeline: finalize request events, write one structured console line,
 * persist to SQLite, and handle boot/error logging. Application services should
 * enrich their request event (`ctx.event`) instead of writing ad-hoc console logs.
 * Replace or extend the marked hook when your app sends telemetry to a hosted
 * analytics, metrics, or tracing provider.
 */
import type { TRPCContext } from '@backend/api/trpc'
import config from '@backend/config'
import { shouldPersistLogEvent } from '@backend/logging/event.retention'
import type { Event } from '@database/sources/event.source'
import { storeEvent } from '@database/sources/event.source'
import { EVENT_NAMES } from '@shared/constants'
import {
  consoleLog,
  setEventError,
  startEvent,
  upgradeLogLevel,
  type WideEvent,
} from '@shared/lib/event'
import { TRPCError } from '@trpc/server'

/**
 * Sets `end`/`duration` if missing, applies severity rules, logs once, and
 * inserts the row into SQLite unless retention config drops it.
 */
export async function finalizeEvent(
  event: WideEvent,
  persist: boolean = true
): Promise<Event | undefined> {
  event.end ??= new Date()
  event.duration ??= event.end.getTime() - event.start.getTime()

  if (event.duration >= 500) upgradeLogLevel(event, 'warn')
  if (event.errorCode) upgradeLogLevel(event, 'error')

  consoleLog(event)
  if (!persist) return
  try {
    if (await shouldPersistLogEvent(event)) return await storeEvent(event)
  } catch {
    // Telemetry failures must not fail a committed booking or disclose query parameters.
    process.stderr.write('Could not persist application event\n')
  }
}

/** Captures tRPC resolver failures as persisted error events. */
export function logTRPCErrorEvent(
  error: TRPCError,
  path: string | undefined,
  type: string,
  ctx: TRPCContext | undefined
) {
  return finalizeEvent(
    setEventError(
      startEvent({
        eventName: [EVENT_NAMES.API, type, path, EVENT_NAMES.ERROR].join('.'),
        correlationId: ctx?.correlationId,
        clientId: ctx?.clientId,
        userId: ctx?.userId,
      }),
      error
    )
  )
}

export async function finalizeBootEvent(
  bootEvent: WideEvent,
  serverUrl: Readonly<URL>
) {
  bootEvent.customDimensions = { serverUrl: serverUrl.toString() }
  bootEvent.logLevel = 'debug'
  bootEvent.message = 'Server started'
  await finalizeEvent(bootEvent, config.production)
}
