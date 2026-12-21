import { reveal } from '@frontend/lib/motion'
import {
  enableNotifications,
  notificationPermission,
} from '@frontend/lib/notifications'
import { languages, type Language } from '@shared/locale'
import { nameSchema, type Settings } from '@shared/queue'
import { ExternalLink } from 'lucide-react'
import * as m from 'motion/react-m'
import { useState } from 'react'
import { Dialog } from './Dialog'

export function LanguageSelect({
  t,
  change,
}: {
  t: Language
  change: (language: Settings['language']) => void
}) {
  return (
    <label>
      {t.nav.language}
      <select
        value={t.metadata.code}
        onChange={e => change(e.target.value as Settings['language'])}>
        {Object.values(languages).map(({ metadata: m }) => (
          <option value={m.code} key={m.code}>
            {m.name}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Preferences({
  settings,
  name,
  save,
  close,
}: {
  settings: Settings
  name: string
  save: (name: string, settings: Settings) => void
  close: () => void
}) {
  const [permission, setPermission] = useState(notificationPermission)
  const [pending, setPending] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [draft, set] = useState(() => ({
    ...settings,
    notifications: settings.notifications && permission === 'granted',
  }))
  async function toggleNotifications(checked: boolean) {
    if (!checked) {
      set(prev => ({ ...prev, notifications: false }))
      return
    }
    setPending(true)
    const result = await enableNotifications()
    setPermission(result)
    setDismissed(result === 'default')
    set(prev => ({ ...prev, notifications: result === 'granted' }))
    setPending(false)
  }
  const [username, rename] = useState(() => name)
  const t = languages[draft.language]
  const valid = nameSchema.safeParse(username)
  return (
    <Dialog title={t.settings} cancel={t.cancel} close={close}>
      <form
        onSubmit={event => {
          event.preventDefault()
          if (!pending && valid.success) save(valid.data, draft)
        }}>
        <label>
          {t.nav.username}
          <input
            required
            value={username}
            onChange={e => rename(e.target.value)}
          />
        </label>
        {!valid.success && <p role="alert">{t.nameRequired}</p>}
        <LanguageSelect
          t={t}
          change={language => set({ ...draft, language })}
        />
        <label className="line">
          {t.nav.audioMode}
          <input
            type="checkbox"
            checked={draft.audioMode === 'tobias'}
            onChange={e =>
              set({
                ...draft,
                audioMode: e.target.checked ? 'tobias' : 'normal',
              })
            }
          />
        </label>
        <div>
          <label className="line">
            {t.notifications}
            <input
              type="checkbox"
              aria-describedby="notification-help"
              disabled={
                pending ||
                permission === 'denied' ||
                permission === 'unsupported'
              }
              checked={draft.notifications}
              onChange={e => void toggleNotifications(e.target.checked)}
            />
          </label>
          <m.p
            key={permission + String(dismissed)}
            {...reveal}
            id="notification-help"
            role="status">
            {permission === 'denied'
              ? t.blocked
              : permission === 'unsupported'
                ? t.unsupported
                : dismissed
                  ? t.dismissed
                  : t.notificationHint}
          </m.p>
        </div>
        {(['hideLog', 'hideUptime'] as const).map(k => (
          <label key={k} className="line">
            {t.nav[k]}
            <input
              type="checkbox"
              checked={draft[k]}
              onChange={e => set({ ...draft, [k]: e.target.checked })}
            />
          </label>
        ))}
        <label>
          {t.nav.godmodePw}
          <input
            type="password"
            autoComplete="off"
            value={draft.godmodePw}
            onChange={e => set({ ...draft, godmodePw: e.target.value })}
          />
        </label>
        <button
          type="submit"
          disabled={pending || !valid.success}
          className="primary">
          <m.span key={draft.language} {...reveal}>
            {t.save}
          </m.span>
        </button>
        <a
          href="https://github.com/Releets/pluginregistrationapp/issues"
          target="_blank"
          rel="noreferrer">
          {t.nav.createIssue} <ExternalLink size={15} />
        </a>
      </form>
    </Dialog>
  )
}
