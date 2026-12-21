import { baseProcedure, trpcRouter } from '@backend/api/trpc'

export const healthCheckRouter = trpcRouter({
  check: baseProcedure.query(({ ctx }) => {
    ctx.event.message = 'Server is healthy'
    return true
  }),
})
