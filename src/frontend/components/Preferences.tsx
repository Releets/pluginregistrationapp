import { languages, type Language } from '@shared/locale'
import { nameSchema, type Settings } from '@shared/queue'
import { ExternalLink } from 'lucide-react'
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
  const [draft, set] = useState(settings)
  const [username, rename] = useState(() => name)
  const t = languages[draft.language]
  const valid = nameSchema.safeParse(username)
  return (
    <Dialog title={t.settings} cancel={t.cancel} close={close}>
      <form
        onSubmit={event => {
          event.preventDefault()
          if (valid.success) save(valid.data, draft)
        }}>
        <label>
          {t.nav.username}
          <input
            required
            maxLength={8}
            value={username}
            onChange={e => rename(e.target.value)}
          />
        </label>
        {!valid.success && <p role="alert">{t.invalid}</p>}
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
        <button type="submit" disabled={!valid.success} className="primary">
          {t.save}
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
