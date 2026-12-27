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
  beside,
  page = false,
}: {
  title: string
  kind?: string
  back?: () => void
  close: () => void
  children: ReactNode
  foot?: ReactNode
  wide?: boolean
  page?: boolean
  beside?: HTMLElement | null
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
  useLayoutEffect(() => {
    if (!beside) return
    const node = ref.current!
    const menu = kind === 'more-match'
    const desktop = matchMedia('(min-width: 700px) and (pointer: fine)')
    function position() {
      node.style.removeProperty('--menu-left')
      node.style.removeProperty('--menu-top')
      if ((!desktop.matches && !menu) || !beside?.isConnected) return
      const r = beside.getBoundingClientRect()
      const gap = parseFloat(getComputedStyle(node).getPropertyValue('--pr-space-3')) || 0
      const x = menu
        ? r.right - node.offsetWidth
        : r.left > innerWidth / 2
          ? r.left - gap - node.offsetWidth
          : r.right + gap
      const y = menu ? r.bottom + gap : r.top + (r.height - node.offsetHeight) / 2
      node.style.setProperty(
        '--menu-left',
        Math.max(gap, Math.min(x, innerWidth - node.offsetWidth - gap)) + 'px',
      )
      node.style.setProperty(
        '--menu-top',
        Math.max(gap, Math.min(y, innerHeight - node.offsetHeight - gap)) + 'px',
      )
    }
    const observer = new ResizeObserver(position)
    observer.observe(node)
    position()
    window.addEventListener('resize', position)
    return () => {
      window.removeEventListener('resize', position)
      observer.disconnect()
    }
  }, [beside, kind])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={
        'night-sheet' +
        (beside ? ' by-message' : '') +
        (wide ? ' wide-sheet' : '') +
        (kind ? ' ' + kind : '')
      }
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
        <button
          className="door-round"
          type="button"
          onClick={close}
          aria-label={page ? tr('Back') : tr('Close')}
        >
          {page ? <ChevronLeft /> : <X />}
        </button>
      </header>
      <div className="sheet-scroll">{children}</div>
      {foot && <footer>{foot}</footer>}
    </dialog>
  )
}
