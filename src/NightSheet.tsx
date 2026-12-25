import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { X, ChevronLeft } from 'lucide-react'
import { tr } from './language'
import './sheet.css'
export function NightSheet({
  title,
  kind,
  back,
  close,
  children,
  foot,
  wide,
}: {
  title: string
  kind?: string
  back?: () => void
  close: () => void
  children: ReactNode
  foot?: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useLayoutEffect(() => {
    const node = ref.current!
    const last = document.activeElement
    if (!node.open) node.showModal()
    ;(node.querySelector<HTMLElement>('[data-focus-first]') ?? node.querySelector('h2'))?.focus({
      preventScroll: true,
    })
    return () => {
      node.close()
      if (last instanceof HTMLElement && last.isConnected) last.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={'night-sheet' + (wide ? ' wide-sheet' : '') + (kind ? ' ' + kind : '')}
      onCancel={(e) => {
        // React propagates a nested dialog's native cancel to its outer sheet.
        e.stopPropagation()
        if (e.target !== ref.current) return
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if ((e.target as Element).closest('dialog') !== ref.current) return
        if (e.target === ref.current) {
          const b = e.currentTarget.getBoundingClientRect()
          if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
            close()
        }
      }}
    >
      <header>
        {back && (
          <button type="button" className="icon-btn" onClick={back} aria-label={tr('Back')}>
            <ChevronLeft />
          </button>
        )}
        <h2 tabIndex={-1} id={id}>
          {title}
        </h2>
        <button className="door-round" type="button" onClick={close} aria-label={tr('Close')}>
          <X />
        </button>
      </header>
      <div className="sheet-scroll">{children}</div>
      {foot && <footer>{foot}</footer>}
    </dialog>
  )
}
