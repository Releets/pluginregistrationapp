import db from '@database/database'
import { entries, identities } from '@database/models'
import { CAPACITY, HOUR, type Identity } from '@shared/queue'
import { TRPCError } from '@trpc/server'
import { and, desc, eq, isNotNull, isNull } from 'drizzle-orm'
import { createHash } from 'node:crypto'

export function hashKey(key: string) {
  return createHash('sha256').update(key).digest('hex')
}

export function register() {
  const userId = crypto.randomUUID()
  const privateKey = crypto.randomUUID()
  db.insert(identities)
    .values({ userId, keyHash: hashKey(privateKey) })
    .run()
  return { userId, privateKey }
}

export function authorized({ userId, privateKey }: Omit<Identity, 'name'>) {
  return (
    db.select().from(identities).where(eq(identities.userId, userId)).get()
      ?.keyHash === hashKey(privateKey)
  )
}

function pending(tab: string) {
  return db
    .select()
    .from(entries)
    .where(and(eq(entries.tab, tab), isNull(entries.exited)))
    .orderBy(entries.ticket)
    .all()
}

export function snapshot(tab: string) {
  const history = db
    .select({
      ticket: entries.ticket,
      username: entries.username,
      exited: entries.exited,
    })
    .from(entries)
    .where(and(eq(entries.tab, tab), isNotNull(entries.exited)))
    .orderBy(desc(entries.exited), desc(entries.ticket))
    .limit(5)
    .all()
  return { queue: pending(tab), history }
}

export function join({
  tab,
  userId,
  name,
  estimated,
}: Identity & { tab: string; estimated: number }) {
  return db.transaction(
    tx => {
      const queue = pending(tab)
      if (queue.length >= CAPACITY || queue.some(e => e.userId === userId))
        throw new TRPCError({ code: 'CONFLICT' })
      return tx
        .insert(entries)
        .values({
          tab,
          userId,
          username: name,
          estimated,
          entered: queue.length ? null : Date.now(),
        })
        .returning({ ticket: entries.ticket })
        .get().ticket
    },
    { behavior: 'immediate' }
  )
}

export function leave(tab: string, ticket: number, owner?: string) {
  db.transaction(
    tx => {
      const queue = pending(tab)
      const entry = queue.find(e => e.ticket === ticket)
      if (!entry) throw new TRPCError({ code: 'NOT_FOUND' })
      if (owner !== undefined && entry.userId !== owner)
        throw new TRPCError({ code: 'FORBIDDEN' })
      const now = Date.now()
      tx.update(entries)
        .set({ exited: now })
        .where(eq(entries.ticket, ticket))
        .run()
      if (entry.entered !== null && queue[1]) {
        tx.update(entries)
          .set({ entered: now })
          .where(eq(entries.ticket, queue[1].ticket))
          .run()
      }
    },
    { behavior: 'immediate' }
  )
}

export function expire(tab: string) {
  const holder = pending(tab)[0]
  if (
    !holder ||
    holder.entered === null ||
    holder.entered + holder.estimated * HOUR > Date.now()
  )
    return
  leave(tab, holder.ticket)
  return holder.ticket
}
