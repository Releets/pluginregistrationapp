import { randomUUID } from '@shared/lib/randomUUID'
import { describe, expect, test } from 'bun:test'

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

describe('randomUUID', () => {
  test('returns an RFC 4122 UUID v4', () => {
    expect(randomUUID()).toMatch(UUID_V4)
  })

  test('uses getRandomValues when randomUUID is unavailable', () => {
    const native = crypto.randomUUID.bind(crypto)
    try {
      Object.defineProperty(crypto, 'randomUUID', {
        configurable: true,
        value: undefined,
      })
      expect(randomUUID()).toMatch(UUID_V4)
    } finally {
      Object.defineProperty(crypto, 'randomUUID', {
        configurable: true,
        value: native,
      })
    }
  })
})
