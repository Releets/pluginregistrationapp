import { EVENT_NAMES } from '@shared/constants'
import { startEvent, type WideEvent } from '@shared/lib/event'
import { TRPCError } from '@trpc/server'
import { describe, expect, mock, test } from 'bun:test'

const storedEvents: WideEvent[] = []

void mock.module('@backend/config', () => ({
  default: {
    production: true,
  },
}))

void mock.module('@database/sources/event.source', () => ({
  storeEvent: (event: WideEvent) => {
    storedEvents.push(event)
    return Promise.resolve(event)
  },
}))

void mock.module('@backend/logging/event.retention', () => ({
  shouldPersistLogEvent: () => Promise.resolve(true),
}))

const eventLogger: typeof import('@backend/logging/event.logger') =
  await import('@backend/logging/event.logger')
const { finalizeEvent, finalizeBootEvent, logTRPCErrorEvent } = eventLogger
const { BOOT } = EVENT_NAMES

describe('event.logger', () => {
  test('startEvent initializes start when missing', () => {
    const event = startEvent({ eventName: 'test-event' })
    expect(event.start).toBeInstanceOf(Date)
    expect(event.eventName).toBe('test-event')
  })

  test('finalizeEvent sets end/duration and stores event', async () => {
    storedEvents.length = 0
    const start = new Date('2025-01-01T00:00:00.000Z')
    const event = startEvent({ eventName: 'finalize-test', start })

    const stored = await finalizeEvent(event)
    if (stored === undefined)
      throw new Error('expected finalizeEvent to persist')
    expect(stored.end).toBeInstanceOf(Date)
    expect(stored.duration).toBeDefined()
    expect(stored.duration).toBeGreaterThanOrEqual(0)
    expect(storedEvents).toHaveLength(1)
    if (!stored.correlationId) throw new Error('expected correlation ID')
    expect(storedEvents[0]?.correlationId).toBe(stored.correlationId)
  })

  test('finalizeEvent logs 0ms when duration is zero (same start/end)', async () => {
    storedEvents.length = 0
    const calls: unknown[][] = []
    const origInfo = console.info
    console.info = (...args: unknown[]) => {
      calls.push(args)
      origInfo(...args)
    }
    try {
      const t = new Date('2025-06-01T12:00:00.000Z')
      await finalizeEvent(
        startEvent({
          eventName: 'zero-ms',
          start: t,
          end: t,
        })
      )
      const hasZeroMs = calls.some(args => args.some(a => a === '0ms'))
      expect(hasZeroMs).toBe(true)
    } finally {
      console.info = origInfo
    }
  })

  test('finalizeBootEvent stores boot event with urls', async () => {
    storedEvents.length = 0
    const draft = startEvent({ eventName: BOOT })
    await finalizeBootEvent(draft, new URL('http://localhost:3000'))

    expect(storedEvents).toHaveLength(1)
    const storedBoot = storedEvents[0]
    if (storedBoot === undefined) {
      throw new Error('expected stored boot event')
    }
    expect(storedBoot.eventName).toBe(BOOT)
    expect(storedBoot.customDimensions).toEqual({
      serverUrl: 'http://localhost:3000/',
    })
  })

  test('finalizeEvent upgrades level to warn for slow events', async () => {
    storedEvents.length = 0
    const start = new Date('2025-01-01T00:00:00.000Z')
    const end = new Date(start.getTime() + 600)

    const stored = await finalizeEvent(
      startEvent({
        eventName: 'slow-event',
        start,
        end,
        logLevel: 'info',
      })
    )

    expect(stored?.logLevel).toBe('warn')
  })

  test('logTRPCErrorEvent builds API event from error and context', async () => {
    storedEvents.length = 0

    await logTRPCErrorEvent(
      new TRPCError({ code: 'BAD_REQUEST', message: 'broken input' }),
      'event.reportClientError',
      'mutation',
      {
        correlationId: 'corr-1',
        clientId: 'client-1',
        userId: 'user-1',
      }
    )

    expect(storedEvents).toHaveLength(1)
    const stored = storedEvents[0]
    if (stored === undefined) {
      throw new Error('expected stored error event')
    }

    expect(stored.eventName).toBe('api.mutation.event.reportClientError.error')
    expect(stored.errorCode).toBe('BAD_REQUEST')
    expect(stored.errorMessage).toBe('broken input')
    expect(stored.logLevel).toBe('error')
    expect(stored.correlationId).toBe('corr-1')
    expect(stored.clientId).toBe('client-1')
    expect(stored.userId).toBe('user-1')
  })
})
