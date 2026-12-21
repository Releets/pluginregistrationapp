import { tryCatch } from '@shared/lib/trycatch'
import { identitySchema, settingsSchema, type Settings } from '@shared/queue'

function read(key: string): unknown {
  return tryCatch(
    () => JSON.parse(localStorage.getItem(key) ?? 'null') as unknown
  ).data
}
export function readIdentity() {
  return identitySchema.safeParse(read('userIdentity')).data
}
export function readSettings() {
  const settings = settingsSchema.safeParse(read('userSettings'))
  if (settings.success) return settings.data
  const lang = Intl.DateTimeFormat().resolvedOptions().locale.split('-')[0]
  return settingsSchema.parse({
    language: lang === 'no' || lang === 'nn' ? 'nb' : lang,
  })
}
export function saveSettings(value: Settings) {
  localStorage.setItem('userSettings', JSON.stringify(value))
}
export function preferredTab(tabs: { id: string }[]) {
  const params = new URLSearchParams(location.search)
  return (
    [params.get('tab'), localStorage.getItem('lastActiveTab')].find(id =>
      tabs.some(t => t.id === id)
    ) ?? tabs[0]?.id
  )
}
