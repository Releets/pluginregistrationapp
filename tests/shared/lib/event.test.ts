import { mergeEvents, setEventError, startEvent } from '@shared/lib/event'
import { TRPCError } from '@trpc/server'
import { describe, expect, test } from 'bun:test'

describe('setEventError', () => {
  test('maps TRPCError details to event fields', () => {
    const event = startEvent({
      eventName: 'client_error',
      start: new Date('2026-01-01T00:00:00.000Z'),
      logLevel: 'info',
    })

    const next = setEventError(
      event,
      new TRPCError({ code: 'FORBIDDEN', message: 'no access' })
    )

    expect(next.errorCode).toBe('FORBIDDEN')
    expect(next.errorType).toBe('TRPCError')
    expect(next.errorMessage).toBe('no access')
    expect(next.logLevel).toBe('error')
    expect(next.customDimensions?.stacktrace).toBeString()
  })

  test('still sets error level for unknown throw value', () => {
    const event = startEvent({
      eventName: 'client_error',
      start: new Date('2026-01-01T00:00:00.000Z'),
    })

    const next = setEventError(event, 'plain-string-error')
    expect(next.logLevel).toBe('error')
    expect(next.errorMessage).toBeUndefined()
    expect(next.errorType).toBeUndefined()
  })
})

describe('mergeEvents', () => {
  test('merges metadata, timing window, and dimensions', () => {
    const base = startEvent({
      eventName: 'base',
      start: new Date('2026-01-01T00:00:01.000Z'),
      end: new Date('2026-01-01T00:00:03.000Z'),
      logLevel: 'info',
      message: 'base-message',
      customDimensions: { baseOnly: true, shared: 'old' },
    })

    const incoming = startEvent({
      eventName: 'incoming',
      start: new Date('2026-01-01T00:00:00.500Z'),
      end: new Date('2026-01-01T00:00:05.000Z'),
      logLevel: 'warn',
      errorType: 'Error',
      errorMessage: 'boom',
      customDimensions: { shared: 'new', incomingOnly: 42 },
    })

    const merged = mergeEvents(base, incoming)

    expect(merged.eventName).toBe('incoming')
    expect(merged.correlationId).toBe(incoming.correlationId)
    expect(merged.logLevel).toBe('warn')
    expect(merged.start.toISOString()).toBe('2026-01-01T00:00:00.500Z')
    expect(merged.end?.toISOString()).toBe('2026-01-01T00:00:05.000Z')
    expect(merged.duration).toBe(4500)
    expect(merged.errorType).toBe('Error')
    expect(merged.errorMessage).toBe('boom')
    expect(merged.customDimensions).toEqual({
      baseOnly: true,
      shared: 'new',
      incomingOnly: 42,
    })
  })
})
