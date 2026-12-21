import { eventRouter } from '@backend/endpoints/event.endpoint'
import { healthCheckRouter } from '@backend/endpoints/health.endpoint'
import { queueRouter } from '@backend/endpoints/queue.endpoint'
import { logTRPCErrorEvent } from '@backend/logging/event.logger'
import { API_PATH } from '@shared/constants'
import { fetchRequestHandler } from '@trpc/server/adapters/fetch'
import { createContext, trpcRouter } from './trpc'

/** Root tRPC router; sub-keys match client usage (`trpc.health`, `trpc.queue`, etc.). */
export const appRouter = trpcRouter({
  health: healthCheckRouter,
  queue: queueRouter,
  event: eventRouter,
})

/** Inferred router type — import on the client for end-to-end typed `trpc` calls. */
export type AppRouter = typeof appRouter

/** Adapter entry: forwards fetch `Request` to tRPC with SuperJSON transformer. */
export async function handleApi(req: Request) {
  return fetchRequestHandler({
    endpoint: API_PATH,
    req,
    router: appRouter,
    createContext,
    onError: ({ error, path, type, ctx }) => {
      logTRPCErrorEvent(error, path, type, ctx)
    },
  })
}
