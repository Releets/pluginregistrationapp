import { baseProcedure, trpcRouter } from '@backend/api/trpc'
import { eventSchema } from '@database/sources/event.source'
import { mergeEvents } from '@shared/lib/event'

export const eventRouter = trpcRouter({
  /** Merges client details into the server-created request event for persistence. */
  logEvent: baseProcedure.input(eventSchema).mutation(({ ctx, input }) => {
    ctx.event = mergeEvents(ctx.event, input)
    return { success: true }
  }),
})
