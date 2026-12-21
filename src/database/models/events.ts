/**
 * Drizzle SQLite table definition for persisted analytics events.
 * Keep this table when using the built-in event pipeline; add app-specific
 * domain tables in sibling model files.
 */
import { APP_VERSION } from '@shared/constants'
import { EVENT_LOG_LEVELS } from '@shared/logging'
import {
  blob,
  index,
  integer,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core'
import os from 'node:os'
import { metadata } from './metadata'

/** Event log table used by backend telemetry and retention pruning. */
export const events = sqliteTable(
  'events',
  {
    ...metadata,

    // Context
    correlationId: text('correlation_id'),
    eventName: text('event_name').notNull(),
    clientId: text('client_id'),
    userId: text('user_id'),
    message: text(),

    // Environment
    appVersion: text('app_version')
      .notNull()
      .$defaultFn(() => APP_VERSION),
    serverDevice: text('server_device')
      .notNull()
      .$defaultFn(() => `${os.platform()}-${os.arch()} (bun-${Bun.version})`),

    // Error, if the event failed
    errorType: text('error_type'),
    errorCode: text('error_code'),
    errorMessage: text('error_message'),

    /** Retention pruning key; one of {@link EVENT_LOG_LEVELS}. */
    logLevel: text('log_level', { enum: EVENT_LOG_LEVELS })
      .notNull()
      .default('info'),

    // Custom dimensions: add domain context here via event helpers instead of console logs.
    customDimensions: blob('custom_dimensions', { mode: 'json' }).$type<
      Record<string, unknown>
    >(),

    // Timestamps
    duration: integer('duration'),
    start: integer({ mode: 'timestamp_ms' }).notNull(),
    end: integer({ mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [
    index('idx_event_name').on(table.eventName),
    index('idx_user_id').on(table.userId),
    index('idx_client_id').on(table.clientId),
    index('idx_log_level_start').on(table.logLevel, table.start),
  ]
)
