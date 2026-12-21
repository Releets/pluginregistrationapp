/** HTTP path where the Bun server mounts tRPC. */
export const API_PATH = '/api'

/** Request headers. */
export const HEADER_KEYS = {
  CORRELATION_ID: 'x-correlation-id',
  CLIENT_ID: 'x-client-id',
} as const

/** Stable names for analytics, and server-side correlation events. */
export const EVENT_NAMES = {
  PRUNE: 'prune',
  API: 'api',
  BOOT: 'boot',
  ERROR: 'error',
  CLIENT_ERROR: 'client_error',
} as const

/** App version string stored on each persisted event row. */
export { version as APP_VERSION } from '../../package.json' with { type: 'json' }
