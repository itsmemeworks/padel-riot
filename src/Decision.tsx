import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AlertTriangle, ArrowRight, Undo2, X } from 'lucide-react'
import { tr } from './language'
import './decision.css'

type Copy = string | { title: string; detail: string }
export type Decide = (
  action: string,
  message: Copy,
  destructive?: boolean,
  cancel?: string,
  layout?: 'compact',
) => Promise<boolean>
type Question = {
  destructive: boolean
  action: string
  message: Copy
  cancel?: string
  layout?: 'compact'
  answer: (accepted: boolean) => void
}

// The native dialog supplies the focus trap and makes everything behind it inert.
// Only one question can own a pending action. Leaving this screen cancels it.
export function useDecision(scope: string) {
  const [question, set] = useState<Question>()
  const active = useRef<Question | undefined>(undefined)
  const source = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    // Safari does not focus buttons on pointer activation. Remember the
    // actual trigger so Escape can put a keyboard user back on it.
    function capture(e: MouseEvent) {
      if (!active.current && e.target instanceof Element)
        source.current = e.target.closest('button,[role="switch"]')
    }
    document.addEventListener('click', capture, true)
    return () => {
      source.current = null
      document.removeEventListener('click', capture, true)
    }
  }, [scope])
  useLayoutEffect(
    () => () => {
      const previous = active.current
      active.current = undefined
      previous?.answer(false)
      if (previous) set(undefined)
    },
    [scope],
  )
  const decide: Decide = (action, message, destructive = false, cancel, layout) => {
    if (active.current) return Promise.resolve(false)
    return new Promise<boolean>((answer) => {
      if (document.activeElement === document.body && source.current?.isConnected)
        source.current.focus({ preventScroll: true })
      source.current = null
      const prompt = { action, message, answer, destructive, cancel, layout }
      active.current = prompt
      set(prompt)
    })
  }
  function finish(accepted: boolean) {
    if (!question || active.current !== question) return
    active.current = undefined
    set(undefined)
    question.answer(accepted)
  }
  return { decide, question: question && <QuestionBox prompt={question} done={finish} /> }
}

export function QuestionBox({
  prompt,
  done,
  locked,
}: {
  prompt: Omit<Question, 'answer'>
  done: (accepted: boolean) => void
  locked?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector('button')?.focus({ preventScroll: true })
    return () => el.close()
  }, [])
  const { message, action } = prompt
  // Older callers supply a combined question and consequence. A statement
  // on its own is the detail, never the large title.
  const text = typeof message === 'string' ? message : ''
  const at = text.search(/\?(?:\s|$)/u)
  const title =
    typeof message !== 'string'
      ? message.title
      : at >= 0
        ? text.slice(0, at + 1)
        : action.endsWith('?')
          ? action
          : tr('{0}?', action)
  const detail =
    typeof message !== 'string' ? message.detail : at >= 0 ? text.slice(at + 1).trim() : text
  return (
    <dialog
      ref={ref}
      className="decision"
      data-layout={prompt.layout}
      role="alertdialog"
      aria-label={prompt.action}
      aria-describedby="decision-copy"
      onCancel={(e) => {
        e.preventDefault()
        done(false)
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return
        const rect = e.currentTarget.getBoundingClientRect()
        if (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        )
          done(false)
      }}
    >
      <div className="decision-symbol">
        <AlertTriangle aria-hidden />
      </div>
      <div id="decision-copy">
        <h2>{title}</h2>
        {detail && <p>{detail}</p>}
      </div>
      <div className="decision-actions">
        <button type="button" className="btn ghost" onClick={() => done(false)}>
          {prompt.cancel ?? tr('Cancel')}
        </button>
        <button
          type="button"
          disabled={locked}
          className={prompt.destructive ? 'btn primary danger' : 'btn primary'}
          onClick={() => done(true)}
        >
          {prompt.action}
          {!prompt.destructive && <ArrowRight aria-hidden />}
        </button>
      </div>
    </dialog>
  )
}

// A message can outlive the page that raised it. Keep the notice above the
// current actions, including when a translated label wraps. A dialog has
// its own controls and sits above the message.
const pictureOptions = [
  '.poster-export .poster-tools > small',
  '.result-share .proof-menu > *',
  '.proof-privacy',
  '.proof-adjust',
  '.proof-rail',
].join(',')
const admissionOptions = [
  '.gate-card',
  '.gate-card > .gate-box',
  '.gate-card > .photo-choice',
  '.gate-card > .mail-check',
].join(',')
const guestOptions = '.gate-arrival .landing-options > *, .gate-arrival .door-dock'
const actionBars = [
  guestOptions,
  admissionOptions,
  '.gate-actions',
  '.season-foot',
  '.champion-skip',
  '.confirm-played',
  '.door-dock',
  '.setting-foot',
  '.ask-act',
  '.match-primary',
  '.signal-actions',
  '.pair-submit',
  '.send-score.ready',
  pictureOptions,
  '.poster-output',
  '.proof-output',
  '.proof-output > .btn',
  '.proof-foot',
  '.unlock-note',
  '.call-back',
  '.book-end .score-foot',
  '.ticket-fix .ticket-panel > .btn',
].join(',')

function clearActions(message: HTMLElement) {
  const root = message.closest('.app')
  if (!root) return
  const bars = new Set<Element>()
  let scrolls = false
  function place() {
    scrolls = false
    let height = 0
    const rows: DOMRect[] = []
    const options: DOMRect[] = []
    const admission: DOMRect[] = []
    // Keep both the guest picker and its disclosure clear, independently
    // of the organiser's next request. The dock can already be offscreen.
    const photo = root?.classList.contains('gate-arrival')
      ? root.querySelector<HTMLElement>('.welcome-photo')
      : null
    for (const bar of bars) {
      if (bar.closest('dialog')) continue
      const { position, bottom } = getComputedStyle(bar)
      const picture = bar.matches(pictureOptions)
      const request = bar.matches(admissionOptions)
      // Admission and share actions scroll with the page. On small screens
      // the match picture uses display: contents above its sticky save row.
      if (
        picture ||
        request ||
        (photo && bar.matches(guestOptions)) ||
        bar.matches('.gate-actions, .proof-output > .btn') ||
        (bar.matches('.setting-foot, .poster-output, .proof-output') && position === 'static')
      ) {
        scrolls = true
        const rect = bar.getBoundingClientRect()
        const visible = request ? admission : picture ? options : rows
        if (rect.height && rect.bottom > 0 && rect.top < innerHeight) visible.push(rect)
        continue
      }
      if ((position !== 'sticky' && position !== 'fixed') || bottom === 'auto') continue
      const box = bar.getBoundingClientRect()
      if (box.height) height = Math.max(height, box.height + parseFloat(bottom))
    }
    message.style.setProperty('--message-floor', Math.ceil(height) + 'px')
    if (!rows.length && !options.length && !admission.length) return
    const notice = message.querySelector('.toast, .undo-notice')
    if (!notice) return
    const box = notice.getBoundingClientRect()
    const gap = parseFloat(getComputedStyle(message).getPropertyValue('--pr-space-3')) || 0
    const share = root?.querySelector<HTMLElement>('.result-share')
    const reserve = share ?? photo
    const room = Math.ceil(box.height + 2 * gap)
    const dock = photo && root?.querySelector('.door-dock')
    if (
      photo &&
      dock &&
      !photo.style.getPropertyValue('--notice-room') &&
      photo.getBoundingClientRect().bottom - dock.getBoundingClientRect().top + room > innerHeight
    ) {
      // Reserve before the first scroll so the chooser never moves away from a tap.
      photo.style.setProperty('--notice-room', room + 'px')
      place()
      return
    }
    // The choices can be on screen before any of the static save actions.
    // Walk up through each row, including panels that run above the viewport.
    let edge = box.bottom
    for (const row of [...rows, ...options, ...admission].sort((a, b) => b.top - a.top)) {
      if (row.right < box.left || row.left > box.right) continue
      if (row.top >= edge || row.bottom <= edge - box.height) continue
      // Prefer the space above a request. If the name has scrolled past,
      // still clear the identity and photo rows without losing Close.
      if (admission.includes(row) && row.top < box.height + 2 * gap) continue
      if (reserve && row.top < box.height + 2 * gap) {
        // When a column fills the screen, leave a real gap in the controls
        // for the notice. Keep document scrolling and the sticky save button.
        if ((parseFloat(reserve.style.getPropertyValue('--notice-room')) || 0) < room) {
          reserve.style.setProperty('--notice-room', room + 'px')
          place()
          return
        }
        continue
      }
      edge = row.top - gap
    }
    if (reserve) edge = Math.max(edge, box.height + gap)
    if (edge !== box.bottom)
      message.style.setProperty('--message-floor', Math.ceil(innerHeight - edge - gap) + 'px')
  }
  const sizes = new ResizeObserver(place)
  sizes.observe(message)
  const onScroll = () => {
    if (scrolls) place()
  }
  const find = () => {
    const next = new Set(root.querySelectorAll(actionBars))
    for (const bar of bars)
      if (!next.has(bar)) {
        sizes.unobserve(bar)
        bars.delete(bar)
      }
    for (const bar of next)
      if (!bars.has(bar)) {
        sizes.observe(bar)
        bars.add(bar)
      }
    place()
  }
  find()
  // Panels may arrive after the frame while a bundle or a match loads.
  const changes = new MutationObserver((records) => {
    if (
      records.some((r) =>
        [...r.addedNodes, ...r.removedNodes].some(
          (n) => n instanceof Element && (n.matches(actionBars) || n.querySelector(actionBars)),
        ),
      )
    )
      find()
  })
  changes.observe(root, { childList: true, subtree: true })
  window.addEventListener('scroll', onScroll, { capture: true, passive: true })
  window.addEventListener('resize', place)
  return () => {
    window.removeEventListener('scroll', onScroll, true)
    window.removeEventListener('resize', place)
    root.querySelector<HTMLElement>('.result-share')?.style.removeProperty('--notice-room')
    sizes.disconnect()
    changes.disconnect()
  }
}

// Use elapsed time, not a fresh four seconds every time a long poll
// completes. Keyboard users can stay on an action for as long as they need.
export function Feedback({
  message,
  bad,
  action,
  close,
  children,
}: {
  message: object
  bad?: boolean
  action: boolean
  close: () => void
  children: import('react').ReactNode
}) {
  const node = useRef<HTMLDivElement>(null)
  const end = useRef(close)
  useLayoutEffect(() => {
    if (node.current) return clearActions(node.current)
  }, [])
  useLayoutEffect(() => {
    end.current = close
  })
  useEffect(() => {
    const bar = node.current
    if (!bar || bad) return
    let start = 0,
      remaining = action ? 8000 : 4000
    let timer: number | undefined
    function update() {
      if (timer !== undefined) {
        window.clearTimeout(timer)
        remaining -= performance.now() - start
        timer = undefined
      }
      if (document.hidden || bar?.contains(document.activeElement)) return
      start = performance.now()
      timer = window.setTimeout(() => end.current(), Math.max(0, remaining))
    }
    const after = () =>
      queueMicrotask(() => {
        if (bar?.isConnected) update()
      })
    bar.addEventListener('focusin', update)
    bar.addEventListener('focusout', after)
    document.addEventListener('visibilitychange', update)
    update()
    return () => {
      window.clearTimeout(timer)
      bar.removeEventListener('focusin', update)
      bar.removeEventListener('focusout', after)
      document.removeEventListener('visibilitychange', update)
    }
  }, [message, bad, action])
  return (
    <div ref={node} className="one-message">
      {children}
    </div>
  )
}

export function UndoNotice({
  label,
  undo,
  close,
  disabled,
}: {
  label: string
  undo: () => void
  close: () => void
  disabled: boolean
}) {
  return (
    <div className="undo-notice" role="status">
      <b>{label}</b>
      <button type="button" className="btn soft compact" disabled={disabled} onClick={undo}>
        <Undo2 aria-hidden />
        {tr('Undo')}
      </button>
      <button type="button" className="icon-btn" aria-label={tr('Close')} onClick={close}>
        <X aria-hidden />
      </button>
    </div>
  )
}
