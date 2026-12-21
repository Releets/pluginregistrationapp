import { tryCatch, tryCatchAsync } from '@shared/lib/trycatch'
import { describe, expect, test } from 'bun:test'

describe('tryCatch', () => {
  test('wraps a value as success', () => {
    expect(tryCatch(() => 42)).toEqual({ data: 42, error: null })
  })
})

describe('tryCatchAsync', () => {
  test('returns data on success', async () => {
    expect(await tryCatchAsync(Promise.resolve(1))).toEqual({
      data: 1,
      error: null,
    })
  })

  test('returns error on rejection', async () => {
    const r = await tryCatchAsync(Promise.reject(new Error('x')))
    expect(r.data).toBeNull()
    expect(r.error).toBeInstanceOf(Error)
  })
})
