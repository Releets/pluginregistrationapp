import { baseProcedure, trpcRouter } from '@backend/api/trpc'
import { EVENT_NAMES } from '@shared/constants'
import * as z from 'zod'

export const eventRouter = trpcRouter({
  reportClientError: baseProcedure
    .input(z.enum(['error', 'unhandledrejection']))
    .mutation(({ ctx, input }) => {
      ctx.event.eventName = EVENT_NAMES.CLIENT_ERROR
      ctx.event.errorType = input
      ctx.event.logLevel = 'error'
    }),
})
