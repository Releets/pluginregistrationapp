import db from '@database/database'
import { addCustomDimension, type WideEvent } from '@shared/lib/event'
import type { EventLogLevel } from '@shared/logging'
import { and, eq, lt } from 'drizzle-orm'
import { createInsertSchema } from 'drizzle-zod'
import * as z from 'zod'
import { events } from '../models/events'

export type Event = typeof events.$inferSelect
export const eventSchema = createInsertSchema(events).extend({
  correlationId: z.guid(),
})

const MS_PER_DAY = 86_400_000 // 24 hours

/** Inserts one event row and returns the stored record. */
export async function storeEvent(event: WideEvent): Promise<Event> {
  const [createdEvent] = await db.insert(events).values(event).returning()
  if (!createdEvent) throw new Error('Created event is undefined')
  return createdEvent
}

/** Deletes event rows older than each log level's configured retention window. */
export function pruneExpiredEvents(
  event: WideEvent,
  retentionMap: Map<EventLogLevel, number>
): void {
  const now = Date.now()

  let pruned = 0

  db.transaction(tx => {
    for (const [level, days] of retentionMap) {
      const cutoff = new Date(now - days * MS_PER_DAY)
      const changes = tx
        .delete(events)
        .where(
          and(
            eq(events.logLevel, level),
            days > 0 ? lt(events.start, cutoff) : undefined
          )
        )
        .returning({ id: events.id })
        .all().length
      addCustomDimension(event, level, changes)
      pruned += changes
    }
  })
  event.message ??= `Pruned ${pruned} events`
}
