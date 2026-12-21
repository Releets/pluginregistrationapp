import { tryCatch } from '@shared/lib/trycatch'
import { EVENT_LOG_LEVELS, type EventLogLevel } from '@shared/logging'
import * as z from 'zod'

export const eventRetentionSchema = z.object({
  days: z.number(),
  schedule: z
    .string()
    .trim()
    .min(1)
    .superRefine((schedule, ctx) => {
      if (tryCatch(() => Bun.cron.parse(schedule)).error) {
        ctx.addIssue({ code: 'invalid_format', format: 'cron' })
      }
    }),
  rules: z
    .array(
      z.object({
        level: z.enum(EVENT_LOG_LEVELS),
        days: z.number().nullable().optional(),
      })
    )
    .superRefine((rules, ctx) => {
      const seen = new Set<EventLogLevel>()
      for (const [index, rule] of rules.entries()) {
        if (seen.has(rule.level)) {
          ctx.addIssue({
            code: 'custom',
            message: `Duplicate retention rule for level "${rule.level}"`,
            path: [index, 'level'],
          })
          return
        }
        seen.add(rule.level)
      }
    })
    .default([]),
})
