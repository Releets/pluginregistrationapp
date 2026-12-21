import { setEventError, startEvent } from '@shared/lib/event'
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
