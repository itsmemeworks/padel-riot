import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link2, Smartphone, Bell, ChevronRight, X } from 'lucide-react'
import { useClub } from './context'
import { player, type Board } from './display'
import { civil } from './TimePaint'
import { standalone } from './edition'
import { NightSheet } from './NightSheet'
import { LockFace } from './LockFace'
import { NightCourt } from './NightCourt'
import { tr } from './language'
import { PrivateCopy } from './PrivateCopy'
import { deepUrl } from './api'
import { alertSupport, browserSubscription } from './browserAlerts'
import { alreadyAdded, requestInstall } from './installPrompt'
import type { KeyResult } from '../shared/protocol'
import './after-reply.css'

const Responded = createContext<(yes: boolean, day: string) => void>(() => undefined)
export const useFirstReply = () => useContext(Responded)

function onPhone() {
  const { installed, apple } = alertSupport()
  return !installed && !alreadyAdded() && (apple || /Android/.test(navigator.userAgent))
}

// The first yes belongs to the squad. Dismissal belongs to this browser and
// carries no member identifier, booking, or device credential.
const requested = 'riot:first-yes'
const dismissedHere = new Set<string>()
function firstOnDevice(squad: string) {
  if (dismissedHere.has(squad)) return false
  try {
    return (
      localStorage.getItem(requested) !== '1' && localStorage.getItem(requested + ':' + squad) !== '1'
    )
  } catch {
    return true
  }
}
function remember(squad: string) {
  dismissedHere.add(squad)
  try {
    localStorage.setItem(requested + ':' + squad, '1')
  } catch {
    /* This visit still remembers. */
  }
}
type Prompt = 'alerts' | 'phone' | 'phrase'
function canAsk(board: Board) {
  const { capable, apple, installed } = alertSupport()
  return (
    !standalone &&
    capable &&
    !!board.vapid &&
    (!apple || installed) &&
    Notification.permission !== 'denied' &&
    !board.devices.some((d) => d.current && d.push)
  )
}

export function ReplyStep({ children, onPrompt }: { children: ReactNode; onPrompt: () => void }) {
  const { g, me, demo, board } = useClub()
  const [day, open] = useState<string>()
  function responded(yes: boolean, date: string) {
    if (
      standalone ||
      !yes ||
      demo ||
      !firstOnDevice(g.id) ||
      g.games.some((m) => m.answers[me] === true)
    )
      return
    remember(g.id)
    const person = player(g, me)
    if (!canAsk(board) && !onPhone() && !mayAddCall(person)) return
    // A modal makes a toast behind it both invisible to assistive technology and
    // impossible to dismiss. The first-yes sheet includes the confirmation.
    onPrompt()
    open(date)
  }
  return (
    <Responded.Provider value={responded}>
      {children}
      {!standalone && day && <FirstYes day={day} alerts={canAsk(board)} close={() => open(undefined)} />}
    </Responded.Provider>
  )
}

function mayAddCall(p: ReturnType<typeof player>) {
  return p && !p.alias && !p.phrases?.length && !p.limited
}

function FirstYes({ day, alerts, close }: { day: string; alerts: boolean; close: () => void }) {
  const { g, me, busy, send, move, status, board, toast } = useClub()
  const { apple } = alertSupport()
  const p = player(g, me)
  const canShout = p && mayAddCall(p)
  const [phone, offer] = useState(onPhone)
  const [step, show] = useState<Prompt>(alerts || phone ? 'alerts' : 'phrase')
  const [waiting, wait] = useState(false)
  const [error, warn] = useState('')
  const [choice, pick] = useState(0)
  const asking = useRef(false)
  const alive = useRef(true)
  const words = [tr('Vamos'), tr('My point'), tr('Off glass'), tr('Mine')]
  const next = () => {
    warn('')
    if (canShout) show('phrase')
    else close()
  }
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  useEffect(() => {
    if (!phone) return
    const check = () => offer(onPhone())
    const mode = matchMedia('(display-mode: standalone)')
    window.addEventListener('appinstalled', check)
    mode.addEventListener('change', check)
    return () => {
      window.removeEventListener('appinstalled', check)
      mode.removeEventListener('change', check)
    }
  }, [phone])
  useEffect(() => {
    if (step === 'phrase' && !canShout) close()
    if (!phone && (step === 'phone' || (step === 'alerts' && !alerts))) next()
  }, [step, phone, canShout, alerts])
  async function ask() {
    if (asking.current || !board.vapid || !canAsk(board)) return
    asking.current = true
    wait(true)
    warn('')
    try {
      if ((await Notification.requestPermission()) !== 'granted') {
        toast(tr('No alerts, then. It’s all in the inbox.'))
        close()
        return
      }
      if (!alive.current) return
      const subscription = await browserSubscription(board.vapid)
      if (!alive.current) return
      const r = await send({ op: 'push', subscription: subscription.toJSON() }, tr('Alerts ready'))
      if (r) next()
      else warn(tr('Alerts could not be enabled. Check browser permissions and try again.'))
    } catch {
      warn(tr('Alerts could not be enabled. Check browser permissions and try again.'))
    } finally {
      asking.current = false
      wait(false)
    }
  }
  async function install() {
    warn('')
    if (!apple) {
      try {
        const request = requestInstall()
        if (request) await request
      } catch {
        /* Menu instructions also work if Chrome has dismissed the offer. */
      }
      if (!onPhone()) {
        next()
        return
      }
    }
    show('phone')
  }
  const offline = status === 'offline'
  const disabled = offline || waiting || busy
  const useCall = async () => {
    if (!canShout || disabled) return
    const alias = words[choice]
    if (
      await move(
        { type: 'profile', name: p.name, alias, phrases: { before: [''], values: [] } },
        tr('Profile saved'),
      )
    )
      close()
    else warn(tr('Check your connection and try again.'))
  }
  const title =
    step === 'phone'
      ? tr('Put it with your other apps')
      : step === 'phrase'
        ? tr('What do you shout?')
        : alerts
          ? tr('You’re in. Want the draw?')
          : tr('You’re in for {0}', civil(day, { weekday: 'long' }))
  const heading = tr('Put it on your home screen')
  const nextButton = (text: string) => (
    <button
      type="button"
      className="btn soft"
      disabled={waiting}
      onClick={step === 'phrase' ? close : next}
    >
      {text}
    </button>
  )
  const foot =
    step === 'alerts' ? (
      <>
        {alerts && (
          <button
            type="button"
            className="btn primary"
            disabled={disabled || !canAsk(board)}
            onClick={ask}
          >
            <Bell />
            {tr('Tell me')}
          </button>
        )}
        {nextButton(tr('Not now'))}
      </>
    ) : step === 'phone' ? (
      <button type="button" className="btn primary" onClick={next}>
        {tr('Done')}
      </button>
    ) : (
      <>
        <button type="button" className="btn primary" disabled={disabled} onClick={useCall}>
          {tr('That’s mine')}
        </button>
        {nextButton(tr('Skip'))}
      </>
    )
  return (
    <NightSheet
      key={step}
      title={title}
      close={close}
      kind={
        'reply-prompt ' + (step === 'phrase' ? 'reply-shout' : step === 'phone' ? 'phone-install' : '')
      }
      foot={foot}
    >
      {step === 'alerts' && (
        <>
          {alerts && (
            <div className="alerts-option">
              <p>
                {tr(
                  'We can tell you when the teams are out, if the booking moves, and when there’s a score to check.',
                )}
              </p>
              <LockFace type="teams" />
              <small>{tr('We’ll only ask here once. It’s in Alerts if you change your mind.')}</small>
            </div>
          )}
          {phone && (
            <button type="button" className="reply-home" onClick={install} disabled={waiting}>
              <Smartphone />
              <span>
                <b>{heading}</b>
                <small>
                  {apple
                    ? tr('Opens like an app. Needed for alerts on iPhone')
                    : tr('Opens like an app.')}
                </small>
              </span>
              <ChevronRight />
            </button>
          )}
        </>
      )}
      {step === 'phrase' && canShout && (
        <>
          {!alerts && !phone && (
            <strong className="reply-confirmed" role="status">
              {tr('You’re in for {0}', civil(day, { weekday: 'long' }))}
            </strong>
          )}
          <p>{tr('It pops up next to you in the draw. Ten letters, two words at most.')}</p>
          <div className="shout-picks">
            {words.map((word, i) => (
              <button type="button" key={i} onClick={() => pick(i)} aria-pressed={i === choice}>
                {word}
              </button>
            ))}
          </div>
          <NightCourt
            layout="net"
            players={[p]}
            label={() => words[choice]}
            scale={2.6}
            moment="court"
            motion={false}
          />
        </>
      )}
      {step === 'phone' &&
        (apple ? (
          <>
            <p>{tr('Three presses in Safari, then it’s there for good.')}</p>
            <SafariSteps create quick />
          </>
        ) : (
          <>
            <p>{tr('Two presses in Chrome, then it’s there for good.')}</p>
            <ol>
              <li>{tr('Open the menu at the top right')}</li>
              <li>{tr('Choose Add to Home screen')}</li>
            </ol>
            <small>{tr('Open your browser menu and choose Install app or Add to Home screen.')}</small>
          </>
        ))}
      {offline ? (
        <p role="status">{tr('Trying to reconnect…')}</p>
      ) : (
        error && <p role="alert">{error}</p>
      )}
    </NightSheet>
  )
}

function SafariSteps({ create, quick = false }: { create: boolean; quick?: boolean }) {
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
          <PrivateCopy text={deepUrl(g.id, link.kind, link.value)} label={tr('Copy link')} />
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
      {quick ? (
        <ol>
          <li>{tr('Press Share at the bottom of Safari')}</li>
          <li>{tr('Choose Add to Home Screen')}</li>
          <li>{tr('Press Add')}</li>
        </ol>
      ) : (
        <ol>
          <li>{tr('In Safari, tap Share, then Add to Home Screen. Tap More if needed.')}</li>
          <li>{tr('Turn on Open as Web App if shown, then tap Add.')}</li>
          <li>{tr('Open the new icon. If asked, paste your link and tap “Yes, this is mine”.')}</li>
        </ol>
      )}
      {quick && (
        <small>{tr('Open the new icon. If asked, paste your link and tap “Yes, this is mine”.')}</small>
      )}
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
