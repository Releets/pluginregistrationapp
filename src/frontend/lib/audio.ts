import type { Settings } from '@shared/queue'
import free from '../audio/queue_free.mp3'
import freeTobias from '../audio/queue_free_tob.mp3'
import kick from '../audio/queue_kick.mp3'
import kickTobias from '../audio/queue_kick_tob.mp3'

const sounds = {
  normal: { free, kick },
  tobias: { free: freeTobias, kick: kickTobias },
}
export function notify(
  previous: string | undefined,
  current: string | undefined,
  user: string,
  mode: Settings['audioMode']
) {
  if (!previous || previous === current) return
  const sound = previous === user ? 'kick' : current === user ? 'free' : null
  if (sound)
    void new Audio(sounds[mode][sound]).play().catch(() => {
      /* browser autoplay policy */
    })
}
