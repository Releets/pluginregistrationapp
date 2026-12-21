/** Levels for persisted event rows and log retention rules. */
export const EVENT_LOG_LEVELS = ['debug', 'info', 'warn', 'error'] as const

export type EventLogLevel = (typeof EVENT_LOG_LEVELS)[number]
