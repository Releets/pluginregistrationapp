import * as z from 'zod'

export const HOUR = 3_600_000
export const CAPACITY = 5
// Legacy settings allowed names outside the registration form limits.
export const nameSchema = z.string().trim().min(1)
export const loginNameSchema = nameSchema.min(2).max(8)
export const credentialsSchema = z.object({
  userId: z.uuid(),
  privateKey: z.uuid(),
})
export const identitySchema = credentialsSchema.extend({
  name: z.string().trim(),
})
export type Identity = z.infer<typeof identitySchema>

// eslint-disable-next-line zod/prefer-string-schema-with-trim -- Passwords are exact.
export const passwordSchema = z.string()
export const settingsSchema = z.object({
  language: z.enum(['en', 'nb', 'nl']).catch('en'),
  audioMode: z.enum(['normal', 'tobias']).catch('tobias'),
  notifications: z.boolean().catch(false),
  hideLog: z.boolean().catch(false),
  hideUptime: z.boolean().catch(true),
  godmodePw: passwordSchema.catch(''),
})
export type Settings = z.infer<typeof settingsSchema>

export function parseTabs(raw: string) {
  const tabs = new Map<string, string>()
  for (const label of raw.split(',').map(s => s.trim())) {
    const id = label.toLowerCase()
    if (id && !tabs.has(id)) tabs.set(id, label)
  }
  if (!tabs.size) throw new Error('TABS requires at least one queue')
  return Array.from(tabs, ([id, label]) => ({ id, label }))
}
