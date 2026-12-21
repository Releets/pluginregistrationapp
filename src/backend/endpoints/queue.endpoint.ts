import { baseProcedure, trpcRouter } from '@backend/api/trpc'
import {
  authorized,
  expire,
  join,
  leave,
  register,
  snapshot,
} from '@database/sources/queue.source'
import { uptime } from '@database/sources/uptime.source'
import {
  credentialsSchema,
  nameSchema,
  parseTabs,
  passwordSchema,
} from '@shared/queue'
import { TRPCError } from '@trpc/server'
import { EventEmitter, on } from 'node:events'
import * as z from 'zod'

export const tabs = parseTabs(process.env.TABS ?? '')
const tabSchema = z
  .string()
  .trim()
  .toLowerCase()
  .refine(id => tabs.some(t => t.id === id), 'Unknown queue')
const changes = new EventEmitter().setMaxListeners(0)
const authenticated = baseProcedure
  .input(credentialsSchema)
  .use(({ input, next }) => {
    if (!authorized(input)) throw new TRPCError({ code: 'UNAUTHORIZED' })
    return next()
  })

export function expireBookings() {
  for (const { id } of tabs) if (expire(id)) changes.emit('tab:' + id)
}

export const queueRouter = trpcRouter({
  tabs: baseProcedure.query(() => tabs),
  uptime: baseProcedure.query(() => uptime()),
  register: baseProcedure.mutation(() => register()),
  watch: baseProcedure
    .input(z.object({ tab: tabSchema }))
    .subscription(async function* ({ input, signal }) {
      const updates = on(changes, 'tab:' + input.tab, { signal })
      try {
        yield snapshot(input.tab)
        while (!(await updates.next()).done) yield snapshot(input.tab)
      } finally {
        await updates.return?.()
      }
    }),
  join: authenticated
    .input(
      z.object({
        tab: tabSchema,
        name: nameSchema,
        estimated: z.int().min(1).max(8),
      })
    )
    .mutation(({ input }) => {
      join(input)
      changes.emit('tab:' + input.tab)
    }),
  leave: authenticated
    .input(
      z.object({
        tab: tabSchema,
        ticket: z.int().positive(),
        godmodePw: passwordSchema.optional(),
      })
    )
    .mutation(({ input }) => {
      const admin =
        process.env.GODMODE && input.godmodePw === process.env.GODMODE
      leave(input.tab, input.ticket, admin ? undefined : input.userId)
      changes.emit('tab:' + input.tab)
    }),
})
