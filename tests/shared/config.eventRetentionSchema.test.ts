import { eventRetentionSchema } from '@shared/config/eventRetentionSchema'
import { EVENT_LOG_LEVELS } from '@shared/logging'
import { describe, expect, test } from 'bun:test'

describe('eventRetentionSchema', () => {
  test('rejects duplicate rule levels', () => {
    const result = eventRetentionSchema.safeParse({
      days: 7,
      schedule: '0 3 * * *',
      rules: [
        { level: 'info', days: 7 },
        { level: 'info', days: 14 },
      ],
    })
    expect(result.success).toBe(false)
  })

  test('rejects invalid cron expression', () => {
    const result = eventRetentionSchema.safeParse({
      days: 7,
      schedule: 'not-valid-cron',
      rules: [],
    })
    expect(result.success).toBe(false)
  })

  test('accepts minimal valid config', () => {
    const parsed = eventRetentionSchema.parse({
      days: 1,
      schedule: '0 3 * * *',
      rules: EVENT_LOG_LEVELS.map(level => ({
        level,
        days: 7,
      })),
    })
    expect(parsed.rules).toHaveLength(4)
  })
})
