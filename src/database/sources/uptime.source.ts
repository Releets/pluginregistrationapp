import db from '@database/database'
import { heartbeats } from '@database/models'
import { HOUR } from '@shared/queue'
import { between, lt } from 'drizzle-orm'

const DAY = 24 * HOUR
const DAYS = 30

export function heartbeat(now = Date.now()) {
  db.insert(heartbeats).values({ time: now }).run()
  db.delete(heartbeats)
    .where(lt(heartbeats.time, now - DAYS * DAY))
    .run()
}

export function uptime(now = Date.now()) {
  const start = Math.floor(now / DAY) * DAY - (DAYS - 1) * DAY
  const slots = Array.from({ length: DAYS }, () => new Set<number>())
  for (const { time } of db
    .select()
    .from(heartbeats)
    .where(between(heartbeats.time, start, now))
    .all()) {
    slots[Math.floor((time - start) / DAY)]?.add(Math.floor(time / HOUR) % 24)
  }
  let total = 0
  let successful = 0
  const days = slots.map((hours, i) => {
    const first = hours.size ? Math.min(...hours) : 0
    const expected =
      i === DAYS - 1 ? (Math.floor(now / HOUR) % 24) + 1 - first : 24
    total += expected
    successful += hours.size
    return {
      date: new Date(start + i * DAY).toISOString().slice(0, 10),
      actual: hours.size,
      expected,
    }
  })
  return { days, percentage: (successful / total) * 100 }
}
