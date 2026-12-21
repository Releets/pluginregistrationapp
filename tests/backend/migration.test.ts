import config from '@backend/config'
import db from '@database/database'
import { entries, heartbeats, identities, imports } from '@database/models'
import { legacyFiles, migrateLegacy } from '@database/sources/legacy.source'
import { authorized, snapshot } from '@database/sources/queue.source'
import { parseTabs } from '@shared/queue'
import { beforeEach, expect, test } from 'bun:test'
import { symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { checkDatabase } from '../setup'

checkDatabase(db.$client.filename)

const tabs = parseTabs('One,Two')
const userId = crypto.randomUUID()
const privateKey = crypto.randomUUID()
const row = { id: userId, username: ' A ', estimated: 3000 }
const records = [
  { ...row, exited: 2 },
  { ...row, entered: 3, exited: 4 },
  { ...row, entered: 5 },
]
const file = (name: string) => join(config.configPath, name + '.json')
function write(name: string, data: unknown) {
  writeFileSync(file(name), JSON.stringify(data))
}
beforeEach(() => {
  for (const table of [entries, identities, imports, heartbeats])
    db.delete(table).run()
  for (const name of legacyFiles()) unlinkSync(join(config.configPath, name))
  write('auth', { [userId]: privateKey })
  write('one', records)
  write('two', [])
  write('uptime', [1, 1, 2])
})

test('retains credentials, exact history, active state and raw uptime, resumes cleanup once', () => {
  expect(migrateLegacy(tabs)).toHaveLength(4)
  expect(legacyFiles()).toEqual([])
  expect(authorized({ userId, privateKey })).toBe(true)
  expect(db.select().from(identities).get()?.keyHash).not.toBe(privateKey)
  expect(snapshot('one').queue[0]).toMatchObject({
    username: ' A ',
    estimated: 3000,
    entered: 5,
  })
  expect(snapshot('one').history.map(e => e.exited)).toEqual([4, 2])
  expect(
    db
      .select()
      .from(heartbeats)
      .all()
      .map(e => e.time)
  ).toEqual([1, 1, 2])
  write('one', records)
  migrateLegacy(tabs)
  expect(migrateLegacy(tabs)).toEqual([])
  expect(db.select().from(entries).all()).toHaveLength(3)
  write('one', [])
  expect(() => migrateLegacy(tabs)).toThrow('changed')
  write('one', records)
  db.delete(entries).run()
  expect(() => migrateLegacy(tabs)).toThrow('Verification')
  expect(legacyFiles()).toEqual(['one.json'])
})

test('fails closed on missing, unrelated, linked or malformed files and rolls back invalid live queues', () => {
  unlinkSync(file('two'))
  expect(() => migrateLegacy(tabs)).toThrow('two.json')
  symlinkSync(file('one'), file('two'))
  expect(() => migrateLegacy(tabs)).toThrow()
  unlinkSync(file('two'))
  write('two', [])
  write('other', [])
  expect(() => migrateLegacy(tabs)).toThrow()
  unlinkSync(file('other'))
  writeFileSync(file('one'), Buffer.from([0x5b, 0x22, 0xff, 0x22, 0x5d]))
  expect(() => migrateLegacy(tabs)).toThrow('Invalid legacy data')
  for (const invalid of [
    [{ ...row, unknown: 1 }],
    [row],
    [{ ...row, entered: 1 }, row],
    [
      { ...row, entered: 1 },
      { ...row, id: crypto.randomUUID(), estimated: Number.MAX_SAFE_INTEGER },
    ],
  ]) {
    write('one', invalid)
    expect(() => migrateLegacy(tabs)).toThrow()
    expect(legacyFiles()).toHaveLength(4)
    expect(db.select().from(identities).all()).toEqual([])
    expect(db.select().from(imports).all()).toEqual([])
  }
  write('one', records)
  db.insert(heartbeats).values({ time: 1 }).run()
  expect(() => migrateLegacy(tabs)).toThrow('empty')
  expect(legacyFiles()).toHaveLength(4)
})
