import { domMax, LazyMotion, MotionConfig } from 'motion/react'
import { useSyncExternalStore, type ReactNode } from 'react'

const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
function subscribe(update: () => void) {
  preference.addEventListener('change', update)
  return () => preference.removeEventListener('change', update)
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const reduced = useSyncExternalStore(subscribe, () => preference.matches)
  return (
    <MotionConfig
      reducedMotion="user"
      skipAnimations={reduced}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}>
      <LazyMotion features={domMax} strict>
        {children}
      </LazyMotion>
    </MotionConfig>
  )
}
