import { appRouter, handleApi } from '@backend/api/router'
import { expireBookings, tabs } from '@backend/endpoints/queue.endpoint'
import { readServerConfig } from '@backend/loaders/config.loader'
import db from '@database/database'
import { entries, events, heartbeats } from '@database/models'
import { snapshot } from '@database/sources/queue.source'
import { heartbeat, uptime } from '@database/sources/uptime.source'
import { HOUR, parseTabs } from '@shared/queue'
import { beforeEach, expect, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import { rejects } from 'node:assert/strict'
import { checkDatabase } from '../setup'

checkDatabase(db.$client.filename)

const correlationId = crypto.randomUUID()
const api = appRouter.createCaller({
  clientId: 'integration',
  correlationId,
}).queue
const tab = 'one'
const booking = { tab, name: 'Ada', estimated: 2 }
await readServerConfig()
beforeEach(() => {
  db.delete(entries).run()
  db.delete(events).run()
})

test('normalizes configured tabs, rejects unknown queues and malformed bookings', async () => {
  expect(await api.tabs()).toEqual([
    { id: tab, label: 'One' },
    { id: 'two', label: 'Two' },
  ])
  expect(() => parseTabs(' , ')).toThrow()
  const alice = await api.register()
  for (const overrides of [
    { tab: 'three' },
    { name: '  ' },
    { estimated: 0 },
    { estimated: 9 },
    { estimated: 1.5 },
  ]) {
    await rejects(api.join({ ...booking, ...alice, ...overrides }))
  }
  await rejects(
    api.join({ ...booking, ...alice, privateKey: crypto.randomUUID() })
  )
  expect(snapshot(tab).queue).toHaveLength(0)
})

test('a rejected HTTP booking emits a single correlated error', async () => {
  const response = await handleApi(
    new Request('http://localhost/api/queue.join', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-correlation-id': correlationId,
      },
      body: JSON.stringify({
        json: {
          ...booking,
          userId: crypto.randomUUID(),
          privateKey: crypto.randomUUID(),
        },
      }),
    })
  )
  expect(response.status).toBe(401)
  expect(db.select().from(events).all()).toMatchObject([
    { correlationId, errorCode: 'UNAUTHORIZED' },
  ])
})

test('streams just the chosen queue, starts the clock at promotion, rejects replay and impersonation', async () => {
  const alice = await api.register()
  const bob = await api.register()
  const stream = (await api.watch({ tab }))[Symbol.asyncIterator]()
  expect((await stream.next()).value).toEqual({ queue: [], history: [] })
  await api.join({ ...booking, ...alice, tab: 'two' })
  await api.join({ ...booking, ...alice, tab: ' ONE ' })
  const initial = (await stream.next()).value
  expect(initial).toEqual(snapshot(tab))
  expect(JSON.stringify(initial)).not.toContain(alice.privateKey)
  const first = snapshot(tab).queue[0]
  if (!first) throw new Error('No holder')
  expect(first.entered).toBeNumber()
  await rejects(api.join({ ...booking, ...alice }))
  await api.join({ ...booking, ...bob, name: 'Bob' })
  expect((await stream.next()).value).toEqual(snapshot(tab))
  expect(snapshot(tab).queue[1]?.entered).toBeNull()
  const ticket = first.ticket
  for (const attempt of [
    bob,
    { ...bob, godmodePw: 'incorrect' },
    { ...alice, privateKey: bob.privateKey },
  ]) {
    await rejects(api.leave({ ...attempt, tab, ticket }))
  }
  await api.leave({ ...alice, tab, ticket })
  const updated = snapshot(tab)
  expect((await stream.next()).value).toEqual(updated)
  expect(updated.queue[0]?.userId).toBe(bob.userId)
  expect(updated.queue[0]?.entered).toBe(updated.history[0]?.exited)
  expect(snapshot('two').queue).toHaveLength(1)
  await api.join({ ...booking, ...alice })
  await rejects(api.leave({ ...alice, tab, ticket }))
  expect(snapshot(tab).queue).toHaveLength(2)
  await stream.return?.()
})

test('enforces capacity and handles waiting departures, admin removal and expiry', async () => {
  const users = await Promise.all(
    Array.from({ length: 6 }, () => api.register())
  )
  for (const user of users.slice(0, 5)) await api.join({ ...booking, ...user })
  const extra = users[5]
  const [holder, second, third] = snapshot(tab).queue
  if (!extra || !holder || !second || !third)
    throw new Error('Queue setup failed')
  await rejects(api.join({ ...booking, ...extra }))
  await api.leave({
    ...extra,
    tab,
    ticket: third.ticket,
    godmodePw: process.env.GODMODE,
  })
  await expireBookings()
  expect(snapshot(tab).queue.slice(0, 2)).toEqual([holder, second])
  db.update(entries)
    .set({ entered: Date.now() - 2 * HOUR })
    .where(eq(entries.ticket, holder.ticket))
    .run()
  await expireBookings()
  expect(snapshot(tab).queue[0]?.ticket).toBe(second.ticket)
  for (const item of snapshot(tab).queue)
    await api.leave({
      ...extra,
      tab,
      ticket: item.ticket,
      godmodePw: process.env.GODMODE,
    })
  await api.join({ ...booking, ...extra })
  const last = snapshot(tab).queue[0]
  if (!last) throw new Error()
  await api.leave({ ...extra, tab, ticket: last.ticket })
  expect(snapshot(tab).queue).toEqual([])
  expect(snapshot(tab).history).toHaveLength(5)
  expect(snapshot(tab).history[0]?.ticket).toBe(last.ticket)
  expect(tabs.length).toBe(2)
  const activity = db.select().from(events).all()
  const actions = activity.map(e => e.customDimensions?.action)
  for (const action of ['joined', 'expired', 'left', 'removed'])
    expect(actions).toContain(action)
  expect(
    activity.find(e => e.eventName === 'queue.expire')?.customDimensions
  ).toEqual({ tab, ticket: holder.ticket, action: 'expired' })
  expect(
    activity.find(e => e.customDimensions?.action === 'joined')?.correlationId
  ).toBe(correlationId)
  expect(JSON.stringify(activity)).not.toContain(extra.privateKey)
  expect(JSON.stringify(activity)).not.toContain(process.env.GODMODE ?? '')
})

test('counts hourly UTC slots once, trims today before first log and prunes only expired samples', async () => {
  const now = Date.UTC(2026, 3, 4, 10, 15)
  expect(uptime(now).days.at(-1)?.expected).toBe(11)
  for (const time of [
    now - 31 * 24 * HOUR,
    now - 24 * HOUR,
    now - 2 * HOUR,
    now - 1,
    now,
  ])
    heartbeat(time)
  expect(db.select().from(heartbeats).all()).toHaveLength(4)
  const { days, percentage } = uptime(now)
  expect(days).toHaveLength(30)
  expect(days.at(-1)).toEqual({ date: '2026-04-04', actual: 2, expected: 3 })
  expect(days.at(-2)).toEqual({ date: '2026-04-03', actual: 1, expected: 24 })
  expect(percentage).toBeCloseTo(300 / (29 * 24 + 3))
  expect((await api.uptime()).days.length).toBe(30)
})

test('bookings accept names saved by legacy settings even when event storage fails', async () => {
  // Reject event inserts without affecting the booking tables.
  db.$client.run(
    "CREATE TEMP TRIGGER offline BEFORE INSERT ON events BEGIN SELECT RAISE(ABORT,'offline'); END;"
  )
  try {
    for (const name of ['X', 'Longer name']) {
      const identity = await api.register()
      await api.join({ ...booking, ...identity, name })
    }
    expect(snapshot(tab).queue.map(e => e.username)).toEqual([
      'X',
      'Longer name',
    ])
  } finally {
    db.$client.run('DROP TRIGGER offline')
  }
})
