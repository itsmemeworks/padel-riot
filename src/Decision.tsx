import { useLayoutEffect, useRef, useState } from 'react'
import { AlertTriangle, ArrowRight, Undo2, X } from 'lucide-react'
import { tr } from './language'
import './decision.css'

export type Decide = (
  action: string,
  message: string,
  destructive?: boolean,
  cancel?: string,
  layout?: 'compact',
) => Promise<boolean>
type Question = {
  destructive: boolean
  action: string
  message: string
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

function QuestionBox({ prompt, done }: { prompt: Question; done: (accepted: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector('button')?.focus({ preventScroll: true })
    return () => el.close()
  }, [])
  const at = prompt.message.indexOf('? ')
  const title = at < 0 ? prompt.message : prompt.message.slice(0, at + 1)
  const detail = at < 0 ? '' : prompt.message.slice(at + 2)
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
          className={prompt.destructive ? 'btn primary danger' : 'btn primary'}
          onClick={() => done(true)}
        >
          {prompt.action}
          <ArrowRight aria-hidden />
        </button>
      </div>
    </dialog>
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
