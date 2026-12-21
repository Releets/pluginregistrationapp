import { notify } from '@frontend/lib/audio'
import {
  enableNotifications,
  notificationPermission,
} from '@frontend/lib/notifications'
import {
  preferredTab,
  readIdentity,
  readSettings,
  saveSettings,
} from '@frontend/lib/preferences'
import { languages } from '@shared/locale'
import { settingsSchema } from '@shared/queue'
import { expect, test } from 'bun:test'

test('keeps legacy browser identity, settings and URL-first tab selection', () => {
  const memory = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => memory.set(k, v),
    },
  })
  const identity = {
    name: 'Longer name',
    userId: crypto.randomUUID(),
    privateKey: crypto.randomUUID(),
  }
  memory.set('userIdentity', JSON.stringify(identity))
  expect(readIdentity()).toEqual(identity)
  const settings = {
    language: 'nl',
    hideLog: true,
    hideUptime: false,
    audioMode: 'normal',
    godmodePw: ' test ',
  } as const
  memory.set('userSettings', JSON.stringify(settings))
  expect(readSettings().notifications).toBe(false)
  saveSettings({ ...settings, notifications: true })
  expect(readSettings()).toEqual({ ...settings, notifications: true })
  memory.set('userSettings', '{')
  memory.set('userIdentity', '{')
  expect(readSettings().hideUptime).toBe(true)
  expect(readIdentity()).toBeUndefined()
  const tabs = [{ id: 'one' }, { id: 'two' }]
  const location = { search: '?tab=one' }
  Object.defineProperty(globalThis, 'location', {
    value: location,
    configurable: true,
  })
  memory.set('lastActiveTab', 'two')
  expect(preferredTab(tabs)).toBe('one')
  location.search = '?tab=gone'
  expect(preferredTab(tabs)).toBe('two')
  memory.clear()
  expect(preferredTab(tabs)).toBe('one')
})

test('only plays the chosen sound for a holder change involving me', () => {
  const played: string[] = []
  Object.defineProperty(globalThis, 'Audio', {
    configurable: true,
    value: class {
      constructor(readonly src: string) {}
      play() {
        played.push(this.src)
        return played.length === 1
          ? Promise.resolve()
          : Promise.reject(new Error('Autoplay blocked'))
      }
    },
  })
  const normal = settingsSchema.parse({ audioMode: 'normal' })
  const tobias = settingsSchema.parse({})
  notify(undefined, 'me', 'me', normal, 'Demo')
  notify('me', 'me', 'me', normal, 'Demo')
  notify('a', 'b', 'me', normal, 'Demo')
  expect(played).toEqual([])
  notify('a', 'me', 'me', normal, 'Demo')
  notify('me', undefined, 'me', normal, 'Demo')
  notify('a', 'me', 'me', tobias, 'Demo')
  notify('me', 'b', 'me', tobias, 'Demo')
  expect(played[0]).toEndWith('queue_free.mp3')
  expect(played[1]).toEndWith('queue_kick.mp3')
  expect(played[2]).toEndWith('queue_free_tob.mp3')
  expect(played[3]).toEndWith('queue_kick_tob.mp3')
})

test('browser notifications require opt-in and permission and follow personal queue transitions', async () => {
  const shown: string[] = []
  const played: string[] = []
  let requests = 0
  class BrowserNotification {
    static permission: NotificationPermission = 'default'
    onclick = null
    static requestPermission() {
      requests++
      BrowserNotification.permission = 'granted'
      return Promise.resolve(BrowserNotification.permission)
    }
    constructor(title: string, options: NotificationOptions) {
      shown.push(title + ' ' + (options.body ?? ''))
    }
  }
  Object.defineProperties(globalThis, {
    isSecureContext: { configurable: true, value: false },
    Notification: { configurable: true, value: BrowserNotification },
    Audio: {
      configurable: true,
      value: class {
        constructor(readonly src: string) {}
        play() {
          played.push(this.src)
          return Promise.reject(new Error('Playback unavailable'))
        }
      },
    },
  })
  expect(await enableNotifications()).toBe('unsupported')
  Object.defineProperty(globalThis, 'isSecureContext', { value: true })
  const options = settingsSchema.parse({ language: 'nb', notifications: true })
  notify('other', 'me', 'me', options, 'Demo')
  expect(notificationPermission()).toBe('default')
  expect(requests).toBe(0)
  expect(await enableNotifications()).toBe('granted')
  expect(requests).toBe(1)
  notify('other', 'me', 'me', { ...options, notifications: false }, 'Demo')
  notify(undefined, 'me', 'me', options, 'Demo')
  notify('other', 'third', 'me', options, 'Demo')
  notify('me', 'me', 'me', options, 'Demo')
  expect(shown).toEqual([])
  notify('other', 'me', 'me', options, 'Demo')
  notify('me', undefined, 'me', options, 'Demo')
  BrowserNotification.permission = 'denied'
  expect(await enableNotifications()).toBe('denied')
  expect(requests).toBe(1)
  notify('me', 'other', 'me', options, 'Demo')
  expect(shown).toEqual(['Det er din tur Demo', 'Turen din er over Demo'])
  expect(played).toHaveLength(5)
  expect(played.at(-1)).toEndWith('queue_kick_tob.mp3')
})

test('formats the queue duration, time left and uptime for all languages', () => {
  for (const [t, hour, remaining, uptime] of [
    [languages.en, '2 hours', '1 h 5 min left', '95.0% uptime'],
    [languages.nb, '2 timer', '1 t 5 min igjen', '95.0% oppetid'],
    [languages.nl, '2 uur', '1 u 5 min over', '95.0% uptime'],
  ] as const) {
    expect(t.queueDisplay.hourEstimate(2)).toBe(hour)
    expect(t.remaining(1, 5)).toBe(remaining)
    expect(t.remaining(0, 5)).toStartWith('5 min')
    expect(t.uptimeDisplay.percentLine(95)).toBe(uptime)
  }
})

test('uses a worker where notifications cannot be constructed on the page', async () => {
  const { showNotification } = await import('@frontend/lib/notifications')
  const delivered: unknown[] = []
  const href = 'https://example.org/?tab=demo'
  class MobileNotification {
    onclick = null
    static permission = 'granted'
    static requestPermission() {
      return Promise.resolve('granted')
    }
    constructor() {
      throw new TypeError('Use ServiceWorkerRegistration')
    }
  }
  const serviceWorker = {
    register: (path: string) => {
      delivered.push(path)
      return Promise.resolve()
    },
    ready: Promise.resolve({
      showNotification: (title: string, options: NotificationOptions) => {
        delivered.push(title, options)
        return Promise.resolve()
      },
    }),
  }
  Object.defineProperties(globalThis, {
    isSecureContext: { configurable: true, value: true },
    Notification: { configurable: true, value: MobileNotification },
    navigator: { configurable: true, value: { serviceWorker } },
    location: { configurable: true, value: { href } },
  })
  await showNotification(
    'free',
    settingsSchema.parse({ notifications: true }),
    'Demo'
  )
  expect(delivered).toEqual([
    '/notifications.js',
    'It’s your turn',
    {
      tag: 'plugin-queue-Demo',
      silent: true,
      body: 'Demo',
      data: href,
    },
  ])
})
