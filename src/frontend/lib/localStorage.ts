import { randomUUID } from '@shared/lib/randomUUID'
import * as z from 'zod'

// Telemetry uses a separate identifier. Queue credentials never enter request headers.
export function getOrCreateClientIdentity() {
  const stored = z.uuidv4().safeParse(localStorage.getItem('identity'))
  if (stored.success) return stored.data
  const id = randomUUID()
  localStorage.setItem('identity', id)
  return id
}
