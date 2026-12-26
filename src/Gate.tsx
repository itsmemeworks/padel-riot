import { useState, useEffect, type ReactNode } from 'react'
import { ChevronRight, ShieldCheck } from 'lucide-react'
import { NightSheet } from './NightSheet'
import { tr } from './language'
import { Share } from './ui'
import './gate.css'

export function GateRow({
  icon,
  title,
  note,
  open,
}: {
  icon: ReactNode
  title: string
  note?: string
  open: () => void
}) {
  return (
    <button type="button" className="gate-row" onClick={open}>
      {icon}
      <span>
        <strong>{title}</strong>
        {note && <small>{note}</small>}
      </span>
      <ChevronRight aria-hidden />
    </button>
  )
}

export function NumberCheck({
  code,
  person,
  guest = false,
  compact = false,
}: {
  code: string
  person: string
  guest?: boolean
  compact?: boolean
}) {
  const [open, toggle] = useState(false)
  const [seen, set] = useState(false)
  useEffect(() => {
    if (!open) return
    const reset = () => set(false)
    window.addEventListener('pagehide', reset)
    document.addEventListener('visibilitychange', reset)
    return () => {
      window.removeEventListener('pagehide', reset)
      document.removeEventListener('visibilitychange', reset)
    }
  }, [open])
  const close = () => {
    toggle(false)
    set(false)
  }
  return (
    <>
      {compact ? (
        <button type="button" className="plain check-in-place" onClick={() => toggle(true)}>
          {tr('Not sure it’s {0}?', person)}
        </button>
      ) : (
        <GateRow
          icon={<ShieldCheck aria-hidden />}
          title={guest ? tr('{0} not sure it’s you?', person) : tr('Not sure it’s {0}?', person)}
          note={guest ? tr('You’ve got a check number for that') : tr('Check with them privately first')}
          open={() => toggle(true)}
        />
      )}
      {open && (
        <NightSheet
          title={guest ? tr('{0} wants to be sure it’s you', person) : tr('Is it really {0}?', person)}
          close={close}
        >
          <p>
            {guest
              ? tr('Send {0} these four digits in a private message. Never in the group chat.', person)
              : tr(
                  'Message {0} privately and ask for their check number. If it’s the same as this one, it’s them.',
                  person,
                )}
          </p>
          <div className="check-number">
            <strong>{guest ? tr('Your check number') : tr('{0}’s check number', person)}</strong>
            {seen ? (
              <strong className={guest ? 'big-code' : 'confirm-code'}>{code}</strong>
            ) : (
              <b aria-hidden>● ● ● ●</b>
            )}
          </div>
          <button type="button" className="plain" aria-pressed={seen} onClick={() => set(!seen)}>
            {seen ? tr('Hide it') : tr('Show it')}
          </button>
          {guest ? (
            <Share copy text={code} label={tr('Copy the number')} />
          ) : (
            <small>{tr('Don’t send this number to anyone.')}</small>
          )}
        </NightSheet>
      )}
    </>
  )
}
