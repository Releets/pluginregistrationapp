import { tryCatchAsync } from '@shared/lib/trycatch'
import type { Settings } from '@shared/queue'
import free from '../audio/queue_free.mp3'
import freeTobias from '../audio/queue_free_tob.mp3'
import kick from '../audio/queue_kick.mp3'
import kickTobias from '../audio/queue_kick_tob.mp3'
import { showNotification } from './notifications'

const sounds = {
  normal: { free, kick },
  tobias: { free: freeTobias, kick: kickTobias },
}
export function notify(
  previous: string | undefined,
  current: string | undefined,
  user: string,
  settings: Settings,
  label: string
) {
  if (!previous || previous === current) return
  const sound = previous === user ? 'kick' : current === user ? 'free' : null
  if (!sound) return
  void tryCatchAsync(showNotification(sound, settings, label))
  void new Audio(sounds[settings.audioMode][sound]).play().catch(() => {
    /* browser autoplay policy */
  })
}
