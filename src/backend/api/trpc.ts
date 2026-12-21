import config from '@backend/config'
import { finalizeEvent } from '@backend/logging/event.logger'
import { EVENT_NAMES, HEADER_KEYS } from '@shared/constants'
import { startEvent } from '@shared/lib/event'
import { randomUUID } from '@shared/lib/randomUUID'
import { initTRPC } from '@trpc/server'
import type { FetchCreateContextFnOptions } from '@trpc/server/adapters/fetch'
import superjson from 'superjson'
import * as z from 'zod'

const trpcContextSchema = z.object({
  correlationId: z.uuidv4().default(() => randomUUID()),
  clientId: z.string().trim(),
  userId: z.string().trim().optional(),
})

export type TRPCContext = z.infer<typeof trpcContextSchema>

export const createContext = ({ req }: FetchCreateContextFnOptions) =>
  trpcContextSchema.parse({
    correlationId: req.headers.get(HEADER_KEYS.CORRELATION_ID)?.trim(),
    clientId: req.headers.get(HEADER_KEYS.CLIENT_ID)?.trim() ?? 'stream',
  })

const t = initTRPC.context<TRPCContext>().create({
  isDev: !config.production,
  transformer: superjson,
  sse: {
    ping: { enabled: true, intervalMs: 15000 },
    client: { reconnectAfterInactivityMs: 35000 },
  },
})

export const trpcRouter = t.router
/**
 * Base procedure used by every service route.
 * It starts an analytics event before each resolver, injects it into context,
 * and finalizes it after the resolver completes.
 * Service code should enrich `ctx.event` instead of calling `console.log` so
 * logs keep correlation IDs, timing, retention, and persistence.
 */
export const baseProcedure = t.procedure.use(
  async ({ ctx, type, path, next }) => {
    const event = startEvent({
      eventName: [EVENT_NAMES.API, type, path].join('.'),
      correlationId: ctx.correlationId,
      clientId: ctx.clientId,
      userId: ctx.userId,
    })

    const result = await next({
      ctx: {
        ...ctx,
        event,
      },
    })

    if (!result.ok) event.errorCode = result.error.code
    await finalizeEvent(event)
    return result
  }
)
