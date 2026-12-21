import { X } from 'lucide-react'
import { useIsPresent } from 'motion/react'
import * as m from 'motion/react-m'
import { useLayoutEffect, useRef, type ReactNode } from 'react'

export function Dialog({
  title,
  close,
  cancel,
  children,
}: {
  title: string
  close: () => void
  cancel: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const present = useIsPresent()
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    // Keep the native focus trap through the exit, then restore the opener.
    return () => dialog?.close()
  }, [])
  return (
    <m.dialog
      ref={ref}
      aria-labelledby="dialog-title"
      inert={!present}
      onCancel={event => {
        event.preventDefault()
        close()
      }}
      initial={{ opacity: 0, scale: 0.94, y: 22 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{
        type: 'spring',
        visualDuration: 0.28,
        bounce: 0.12,
        opacity: { duration: 0.16 },
      }}
      exit={{
        opacity: 0,
        scale: 0.97,
        y: 12,
        transition: { duration: 0.16, ease: 'easeIn' },
      }}>
      <div className="line">
        <h2 id="dialog-title">{title}</h2>
        <button className="icon" onClick={close} aria-label={cancel}>
          <X />
        </button>
      </div>
      {children}
    </m.dialog>
  )
}
