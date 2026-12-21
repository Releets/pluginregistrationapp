import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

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
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog ref={ref} onCancel={close} aria-labelledby="dialog-title">
      <div className="line">
        <h2 id="dialog-title">{title}</h2>
        <button className="icon" onClick={close} aria-label={cancel}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}
