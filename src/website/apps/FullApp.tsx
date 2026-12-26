// The app full screen, on a real phone. The court itself moves in, the page
// behind goes quiet, and the phone's own Back button closes it.
import { useCallback, useLayoutEffect, useRef, type Dispatch } from 'react'
import { createPortal } from 'react-dom'
import { tr } from '../../language'
import { director } from '../director'
import { useStage } from '../world/current'
import type { Action, Evening } from './evening'
import { Phone } from './Phone'
import type { PhoneCamera } from './phoneWorld'

/** Each opening gets its own history entry, and only answers to that one. */
let openings = Date.now()
const isEntry = (id: number) => (history.state as { rwApp?: number } | null)?.rwApp === id

export function FullApp({
  evening,
  send,
  camera,
  from,
  onClosed,
}: {
  evening: Evening
  send: Dispatch<Action>
  camera: PhoneCamera
  /** What opened it, to give the focus back to. */
  from: HTMLElement | null
  onClosed: () => void
}) {
  const stage = useStage()
  const dialog = useRef<HTMLDialogElement>(null)
  const court = useRef<HTMLDivElement>(null)
  const starting = useRef(false)
  const start = useCallback(() => {
    starting.current = true
    dialog.current?.close()
  }, [])

  useLayoutEffect(() => {
    const el = dialog.current!
    const id = ++openings
    const page = document.documentElement
    const y = window.scrollY
    const overflow = page.style.overflow
    el.showModal()
    el.focus({ preventScroll: true })
    page.style.overflow = 'hidden'
    try {
      history.pushState({ ...history.state, rwApp: id }, '')
    } catch {
      /* Some file viewers disallow history changes. Close and Escape still work. */
    }
    // Back from the browser: the entry has already gone, so just close.
    const onPop = () => {
      if (!isEntry(id)) el.close()
    }
    window.addEventListener('popstate', onPop)
    // The on-screen keyboard covers a fixed dialog unless it makes room.
    const seen = window.visualViewport
    const fit = () => {
      if (!seen) return
      el.style.setProperty('--seen', seen.height + 'px')
      el.style.setProperty('--seen-top', seen.offsetTop + 'px')
    }
    fit()
    seen?.addEventListener('resize', fit)
    seen?.addEventListener('scroll', fit)
    return () => {
      window.removeEventListener('popstate', onPop)
      seen?.removeEventListener('resize', fit)
      seen?.removeEventListener('scroll', fit)
      page.style.overflow = overflow
      const settle = () => {
        window.scrollTo({ top: y, behavior: 'instant' })
        from?.focus({ preventScroll: true })
        // The page takes it from here, once it's running again.
        if (starting.current) setTimeout(() => document.querySelector<HTMLElement>('.rw-start')?.click())
      }
      // Closed from inside: take our history entry with us.
      if (isEntry(id)) {
        window.addEventListener('popstate', settle, { once: true })
        history.back()
      }
      settle()
    }
  }, [from])

  // Whoever opened it paused the page.
  useLayoutEffect(() => () => director.resume(), [])
  useLayoutEffect(() => {
    stage.pane(null)
    stage.onFrame(null)
    stage.afterFrame(null)
    stage.stiff(5.5)
    stage.drift(0.5)
    stage.mount(court.current!)
    return () => stage.onResize(null)
  }, [stage])

  return createPortal(
    <dialog
      ref={dialog}
      className="rw-app"
      tabIndex={-1}
      aria-label={tr('Padel Riot demo')}
      onClose={onClosed}
    >
      <div className="rw-app-court" ref={court} aria-hidden="true" />
      <Phone
        full
        live
        evening={evening}
        send={send}
        camera={camera}
        onClose={() => dialog.current?.close()}
        start={start}
      />
    </dialog>,
    document.querySelector('.rw') ?? document.body,
  )
}
