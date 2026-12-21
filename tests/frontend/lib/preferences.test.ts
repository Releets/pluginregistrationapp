import { notify } from '@frontend/lib/audio'
import {
  preferredTab,
  readIdentity,
  readSettings,
  saveSettings,
} from '@frontend/lib/preferences'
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
  saveSettings(settings)
  expect(readSettings()).toEqual(settings)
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
  notify(undefined, 'me', 'me', 'normal')
  notify('me', 'me', 'me', 'normal')
  notify('a', 'b', 'me', 'normal')
  expect(played).toEqual([])
  notify('a', 'me', 'me', 'normal')
  notify('me', undefined, 'me', 'tobias')
  expect(played[0]).toEndWith('queue_free.mp3')
  expect(played[1]).toEndWith('queue_kick_tob.mp3')
})
