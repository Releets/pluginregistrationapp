import { LanguageSelect, Preferences } from '@frontend/components/Preferences'
import { Queue } from '@frontend/components/Queue'
import { reveal } from '@frontend/lib/motion'
import {
  preferredTab,
  readIdentity,
  readSettings,
  saveSettings,
} from '@frontend/lib/preferences'
import { useTRPC } from '@frontend/lib/trpc'
import { languages } from '@shared/locale'
import { loginNameSchema, type Identity, type Settings } from '@shared/queue'
import { useMutation, useQuery } from '@tanstack/react-query'
import { PlugZap, Settings2 } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useState } from 'react'

export default function Home() {
  const [settings, setSettings] = useState(readSettings)
  const [identity, setIdentity] = useState(readIdentity)
  const [open, show] = useState(false)
  const [name, rename] = useState(identity?.name ?? '')
  const trpc = useTRPC()
  const register = useMutation(trpc.queue.register.mutationOptions())
  const t = languages[settings.language]
  useEffect(() => {
    document.documentElement.lang = t.metadata.code
    document.title = t.main.title
  }, [t])

  function updateUser(value: Identity) {
    localStorage.setItem('userIdentity', JSON.stringify(value))
    setIdentity(value)
  }
  function updateSettings(value: Settings) {
    saveSettings(value)
    setSettings(value)
  }
  return (
    <>
      <m.header {...reveal}>
        <div className="wrap line">
          <div className="brand">
            <span>
              <PlugZap size={24} />
            </span>
            Plugin Registration
          </div>
          {identity && (
            <m.button
              {...reveal}
              className="user"
              aria-label={t.settings}
              onClick={() => show(true)}>
              <m.span key={identity.name} {...reveal}>
                {identity.name}
              </m.span>
              <Settings2 size={20} />
            </m.button>
          )}
        </div>
      </m.header>
      <main className="wrap">
        {identity ? (
          <>
            <Board
              identity={identity}
              settings={settings}
              login={() => {
                localStorage.removeItem('userIdentity')
                setIdentity(undefined)
              }}
            />
            <AnimatePresence>
              {open && (
                <Preferences
                  settings={settings}
                  name={identity.name}
                  close={() => show(false)}
                  save={(next, draft) => {
                    updateUser({ ...identity, name: next })
                    updateSettings(draft)
                    show(false)
                  }}
                />
              )}
            </AnimatePresence>
          </>
        ) : (
          <m.div className="login" {...reveal}>
            <form
              onSubmit={e => {
                e.preventDefault()
                const valid = loginNameSchema.safeParse(name)
                if (valid.success)
                  register.mutate(undefined, {
                    onSuccess: keys =>
                      updateUser({ ...keys, name: valid.data }),
                  })
              }}>
              <h1>{t.login.title}</h1>
              <p>{t.loginIntro}</p>
              <label>
                {t.nav.yourName}
                <input
                  required
                  minLength={2}
                  maxLength={8}
                  autoComplete="nickname"
                  value={name}
                  onChange={e => rename(e.target.value)}
                />
              </label>
              {name && !loginNameSchema.safeParse(name).success && (
                <p role="alert">{t.invalid}</p>
              )}
              <button
                type="submit"
                className="primary"
                disabled={
                  register.isPending || !loginNameSchema.safeParse(name).success
                }>
                <m.span key={String(register.isPending)} {...reveal}>
                  {register.isPending ? t.login.loggingIn : t.login.submit}
                </m.span>
              </button>
              {register.error && <p role="alert">{t.errors.loginFailed}</p>}
              <LanguageSelect
                t={t}
                change={language => updateSettings({ ...settings, language })}
              />
            </form>
          </m.div>
        )}
      </main>
    </>
  )
}

function Board({
  identity,
  settings,
  login,
}: {
  identity: Identity
  settings: Settings
  login: () => void
}) {
  const trpc = useTRPC()
  const tabs = useQuery(trpc.queue.tabs.queryOptions())
  const [choice, choose] = useState<string>()
  const list = tabs.data ?? []
  const tab = list.find(t => t.id === choice)?.id ?? preferredTab(list)
  const t = languages[settings.language]
  useEffect(() => {
    if (!tab) return
    localStorage.setItem('lastActiveTab', tab)
    const url = new URL(location.href)
    url.searchParams.set('tab', tab)
    history.replaceState(null, '', url)
  }, [tab])
  if (tabs.error)
    return (
      <p role="alert">
        {t.alerts.tabsLoadFailed}{' '}
        <button onClick={() => tabs.refetch()}>{t.retry}</button>
      </p>
    )
  if (!tab)
    return (
      <p role="status">
        <span className="loading loading-spinner" aria-hidden="true" />{' '}
        {t.loading}
      </p>
    )
  return (
    <>
      <m.nav layoutScroll {...reveal}>
        {list.map(({ id, label }) => (
          <button
            aria-current={id === tab ? 'page' : undefined}
            key={id}
            onClick={() => choose(id)}>
            {label}
            {id === tab && (
              <m.span
                aria-hidden="true"
                className="tab-indicator"
                layoutId="active-queue"
              />
            )}
          </button>
        ))}
      </m.nav>
      <Queue
        key={tab}
        label={list.find(item => item.id === tab)?.label ?? tab}
        tab={tab}
        identity={identity}
        settings={settings}
        login={login}
      />
    </>
  )
}
