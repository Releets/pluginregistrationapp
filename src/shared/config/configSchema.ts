import * as z from 'zod'
import { eventRetentionSchema } from './eventRetentionSchema'

export const configSchema = z.object({
  eventRetention: eventRetentionSchema,
})

export type ServerConfig = z.infer<typeof configSchema>
