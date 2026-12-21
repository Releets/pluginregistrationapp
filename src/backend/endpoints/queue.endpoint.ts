import { baseProcedure, trpcRouter } from '@backend/api/trpc'
import { finalizeEvent } from '@backend/logging/event.logger'
import {
  authorized,
  expire,
  join,
  leave,
  register,
  snapshot,
} from '@database/sources/queue.source'
import { uptime } from '@database/sources/uptime.source'
import { startEvent, type WideEvent } from '@shared/lib/event'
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

function changed(
  event: WideEvent,
  tab: string,
  ticket: number,
  action: 'joined' | 'left' | 'removed' | 'expired'
) {
  event.customDimensions = { tab, ticket, action }
  event.message = `Ticket ${ticket} ${action} in ${tab}`
  changes.emit('tab:' + tab)
}

export async function expireBookings() {
  for (const { id } of tabs) {
    const ticket = expire(id)
    if (ticket === undefined) continue
    const event = startEvent({ eventName: 'queue.expire' })
    changed(event, id, ticket, 'expired')
    await finalizeEvent(event)
  }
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
    .mutation(({ input, ctx }) => {
      const ticket = join(input)
      changed(ctx.event, input.tab, ticket, 'joined')
    }),
  leave: authenticated
    .input(
      z.object({
        tab: tabSchema,
        ticket: z.int().positive(),
        godmodePw: passwordSchema.optional(),
      })
    )
    .mutation(({ input, ctx }) => {
      const admin =
        process.env.GODMODE && input.godmodePw === process.env.GODMODE
      leave(input.tab, input.ticket, admin ? undefined : input.userId)
      changed(ctx.event, input.tab, input.ticket, admin ? 'removed' : 'left')
    }),
})
