import { getOrCreateClientIdentity } from '@frontend/lib/localStorage'
import { startEvent, type RequiredInitEvent } from '@shared/lib/event'

/** Starts a browser-originated event with persistent client identity attached. */
export function startClientEvent(event: RequiredInitEvent) {
  return startEvent({
    ...event,
    clientId: getOrCreateClientIdentity(),
  })
}
