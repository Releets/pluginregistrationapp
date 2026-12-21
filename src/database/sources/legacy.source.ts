import config from '@backend/config'
import db from '@database/database'
import { entries, heartbeats, identities, imports } from '@database/models'
import { CAPACITY, HOUR } from '@shared/queue'
import { eq } from 'drizzle-orm'
import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import * as z from 'zod'
import { hashKey } from './queue.source'

const timestampSchema = z.int().min(0).max(8_640_000_000_000_000)
const legacyQueueSchema = z.array(
  z.strictObject({
    id: z.uuid(),
    // eslint-disable-next-line zod/prefer-string-schema-with-trim -- Retain the exact legacy display name.
    username: z.string(),
    estimated: z.int().positive(),
    entered: timestampSchema.optional(),
    exited: timestampSchema.optional(),
  })
)

export function legacyFiles() {
  return readdirSync(config.configPath)
    .filter(name => name.endsWith('.json'))
    .sort()
}

function read(file: string) {
  const path = join(config.configPath, file)
  if (!lstatSync(path).isFile())
    throw new Error('Expected a regular legacy file')
  const bytes = readFileSync(path)
  return {
    path,
    bytes,
    digest: createHash('sha256').update(bytes).digest('hex'),
  }
}

function load(file: string) {
  const { bytes, digest } = read(file)
  try {
    const data: unknown = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    )
    if (file === 'auth.json') {
      const auth = z.record(z.uuid(), z.uuid()).parse(data)
      const rows = Object.entries(auth)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([userId, key]) => ({ userId, keyHash: hashKey(key) }))
      return { file, digest, rows, table: 'identities' as const }
    }
    if (file === 'uptime.json') {
      const rows = z
        .array(timestampSchema)
        .parse(data)
        .map(time => ({ time }))
      return { file, digest, rows, table: 'heartbeats' as const }
    }
    const tab = file.slice(0, -5)
    const rows = legacyQueueSchema
      .parse(data)
      .map(({ id, username, estimated, entered, exited }) => ({
        tab,
        userId: id,
        username,
        estimated,
        entered: entered ?? null,
        exited: exited ?? null,
      }))
    const active = rows.filter(e => e.exited === null)
    if (
      active.length > CAPACITY ||
      active.some(
        e =>
          !Number.isFinite(
            new Date((e.entered ?? Date.now()) + e.estimated * HOUR).valueOf()
          )
      ) ||
      active.some((e, i) => (i === 0) !== (e.entered !== null))
    )
      throw new Error()
    return { file, digest, rows, table: 'entries' as const, tab }
  } catch {
    // Do not echo the file contents or validation details (especially auth keys).
    throw new Error(`Invalid legacy data in ${file}`)
  }
}

type Batch = ReturnType<typeof load>

function verify(batch: Batch) {
  let rows
  switch (batch.table) {
    case 'identities':
      rows = db.select().from(identities).orderBy(identities.userId).all()
      break
    case 'heartbeats':
      rows = db
        .select({ time: heartbeats.time })
        .from(heartbeats)
        .orderBy(heartbeats.id)
        .all()
      break
    case 'entries':
      rows = db
        .select()
        .from(entries)
        .where(eq(entries.tab, batch.tab))
        .orderBy(entries.ticket)
        .all()
        .map(({ tab, userId, username, estimated, entered, exited }) => ({
          tab,
          userId,
          username,
          estimated,
          entered,
          exited,
        }))
  }
  if (!isDeepStrictEqual(rows, batch.rows))
    throw new Error(`Verification failed for ${batch.file}`)
}

/** Run offline, with the old writer stopped. Never delete on a failed import. */
export function migrateLegacy(tabs: { id: string }[]) {
  if (!db.$client.filename || config.database.url.includes(':memory:'))
    throw new Error('Migration requires persistent SQLite')
  const files = legacyFiles()
  const expected = [
    'auth.json',
    'uptime.json',
    ...tabs.map(t => t.id + '.json'),
  ]
  const allowed = new Set(expected)
  const present = new Set(files)
  const receipts = new Map(
    db
      .select()
      .from(imports)
      .all()
      .map(r => [r.file, r.digest])
  )
  if (allowed.size !== expected.length)
    throw new Error('Reserved legacy tab names: auth, uptime')
  const unexpected = files.filter(f => !allowed.has(f))
  const missing = expected.filter(f => !present.has(f) && !receipts.has(f))
  if (missing.length || unexpected.length)
    throw new Error(
      'Check TABS against legacy files ' +
        JSON.stringify({ missing, unexpected })
    )
  const batches = files.map(load)
  db.transaction(
    tx => {
      if (
        !receipts.size &&
        [entries, identities, heartbeats].some(table =>
          tx.select().from(table).limit(1).get()
        )
      )
        throw new Error('Import requires an empty database')
      for (const batch of batches) {
        const { file, digest } = batch
        if (receipts.size) {
          if (receipts.get(file) !== digest)
            throw new Error('Legacy data changed since import')
          continue
        }
        switch (batch.table) {
          case 'identities':
            for (const row of batch.rows)
              tx.insert(identities).values(row).run()
            break
          case 'heartbeats':
            for (const row of batch.rows)
              tx.insert(heartbeats).values(row).run()
            break
          case 'entries':
            for (const row of batch.rows) tx.insert(entries).values(row).run()
        }
        tx.insert(imports).values({ file, digest }).run()
      }
    },
    { behavior: 'immediate' }
  )
  for (const batch of batches) verify(batch)
  for (const { file, digest } of batches) {
    const current = read(file)
    if (current.digest !== digest)
      throw new Error('Source changed during import')
    unlinkSync(current.path)
  }
  return batches.map(({ file, rows }) => ({ file, count: rows.length }))
}
