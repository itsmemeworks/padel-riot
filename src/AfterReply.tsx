import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Link2, Smartphone, Megaphone, X } from 'lucide-react'
import { useClub } from './context'
import { player } from './display'
import { tr } from './language'
import { Share } from './ui'
import { deepUrl } from './api'
import { alertSupport } from './browserAlerts'
import { alreadyAdded, requestInstall } from './installPrompt'
import type { KeyResult } from '../shared/protocol'
import './after-reply.css'

const Responded = createContext<(yes: boolean) => void>(() => undefined)
export const useFirstReply = () => useContext(Responded)

function onPhone() {
  const { installed, apple } = alertSupport()
  return !installed && !alreadyAdded() && (apple || /Android/.test(navigator.userAgent))
}

// Use the replies we already have, not another record of who has said yes.
// Keep this outside the buttons, which disappear on Home after a reply.
export function ReplyStep({ children }: { children: ReactNode }) {
  const { g, me, busy, demo, move } = useClub()
  const [shout, showShout] = useState(false)
  const [phone, showPhone] = useState(false)
  const p = player(g, me)
  const choose = shout && p && !p.alias && !p.phrases?.length && !p.limited
  function responded(yes: boolean) {
    if (demo) return
    if (!g.games.some((m) => m.answers[me] !== undefined)) showShout(true)
    if (yes && onPhone() && !g.games.some((m) => m.answers[me] === true)) showPhone(true)
    if (!yes) showPhone(false)
  }
  return (
    <Responded.Provider value={responded}>
      {children}
      {choose && (
        <section className="card stack reply-shout">
          <div className="card-head">
            <h2>
              <Megaphone />
              {tr('What do you shout when you win?')}
            </h2>
            <button type="button" className="plain" onClick={() => showShout(false)}>
              {tr('Skip')}
            </button>
          </div>
          <p>{tr('Your squad will see it at the next draw.')}</p>
          <div className="shout-picks">
            {[tr('Vamos!'), tr('My point!'), tr('Off glass!')].map((alias) => (
              <button
                type="button"
                key={alias}
                className="btn soft compact"
                disabled={busy}
                onClick={async () => {
                  if (
                    await move(
                      { type: 'profile', name: p.name, alias, phrases: { before: [''], values: [] } },
                      tr('Profile saved'),
                    )
                  )
                    showShout(false)
                }}
              >
                {alias}
              </button>
            ))}
          </div>
        </section>
      )}
      {phone && <PhoneInstall dismiss={() => showPhone(false)} />}
    </Responded.Provider>
  )
}

function SafariSteps({ create }: { create: boolean }) {
  const { g, now, busy, send } = useClub()
  const [link, setLink] = useState<KeyResult>()
  const usable = link?.until && link.until > now
  return (
    <>
      <p>
        {tr(
          'Copy a private link first. It replaces your last device link, works once and expires in ten minutes. Never share it.',
        )}
      </p>
      {create &&
        (usable && link ? (
          <Share copy text={deepUrl(g.id, link.kind, link.value)} label={tr('Copy link')} />
        ) : (
          <button
            type="button"
            className="btn primary"
            disabled={busy}
            onClick={async () => {
              const reply = await send({ op: 'issue', kind: 'link' })
              if (reply?.token) setLink(reply.token)
            }}
          >
            <Link2 />
            {tr('Create device link')}
          </button>
        ))}
      <ol>
        <li>{tr('In Safari, tap Share, then Add to Home Screen. Tap More if needed.')}</li>
        <li>{tr('Turn on Open as Web App if shown, then tap Add.')}</li>
        <li>{tr('Open the new icon. If asked, paste your link and tap Link this device.')}</li>
      </ol>
    </>
  )
}

export function PhoneInstall({ dismiss }: { dismiss?: () => void }) {
  const { demo } = useClub()
  const { apple } = alertSupport()
  const [available, setAvailable] = useState(onPhone)
  const [expanded, open] = useState(false)
  useEffect(() => {
    const check = () => setAvailable(onPhone())
    const mode = matchMedia('(display-mode: standalone)')
    window.addEventListener('appinstalled', check)
    mode.addEventListener('change', check)
    return () => {
      window.removeEventListener('appinstalled', check)
      mode.removeEventListener('change', check)
    }
  }, [])
  if (demo || !available) return null
  const close = () => {
    open(false)
    dismiss?.()
  }
  return (
    <section className="card stack phone-install">
      <div className="card-head">
        {expanded ? (
          <h2>
            <Smartphone />
            {tr('Add to your phone')}
          </h2>
        ) : (
          <button
            type="button"
            className="plain install-tap"
            onClick={() => {
              if (!apple) {
                try {
                  const requested = requestInstall()
                  if (requested) {
                    void requested.then(
                      () => open(!alreadyAdded()),
                      () => open(true),
                    )
                    return
                  }
                } catch {
                  /* Fall through to the browser menu. */
                }
              }
              open(true)
            }}
          >
            <Smartphone />
            {tr('Add to your phone')}
          </button>
        )}
        {(dismiss || expanded) && (
          <button type="button" className="icon-btn" aria-label={tr('Close')} onClick={close}>
            <X />
          </button>
        )}
      </div>
      {expanded &&
        (apple ? (
          <SafariSteps create={!!dismiss} />
        ) : (
          <p>{tr('Open your browser menu and choose Install app or Add to Home screen.')}</p>
        ))}
    </section>
  )
}
