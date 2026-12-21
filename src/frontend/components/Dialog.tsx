import { X } from 'lucide-react'
import { useIsPresent } from 'motion/react'
import * as m from 'motion/react-m'
import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react'

// Native dialogs receive backdrop clicks on the dialog itself, just like padding.
function onBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false
  const { left, right, top, bottom } =
    event.currentTarget.getBoundingClientRect()
  return (
    event.clientX < left ||
    event.clientX > right ||
    event.clientY < top ||
    event.clientY > bottom
  )
}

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
  const startedOutside = useRef(false)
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
      onPointerDown={event => {
        startedOutside.current = onBackdrop(event)
      }}
      onClick={event => {
        if (startedOutside.current && onBackdrop(event)) close()
        startedOutside.current = false
      }}
      onCancel={event => {
        event.preventDefault()
        close()
      }}
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.12, ease: 'easeOut' }}
      exit={{
        opacity: 0,
        scale: 0.99,
        transition: { duration: 0.09, ease: 'easeOut' },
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
