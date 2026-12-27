import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { Smartphone, Bell, ChevronRight, MonitorDown } from 'lucide-react'
import { useClub } from './context'
import { player, type Board } from './display'
import { civil } from './TimePaint'
import { standalone } from './edition'
import { NightSheet } from './NightSheet'
import { LockFace } from './LockFace'
import { NightCourt } from './NightCourt'
import { tr } from './language'
import { alertSupport, browserSubscription } from './browserAlerts'
import { requestInstall, watchInstall } from './installPrompt'
import { InstallView, installMethod, installLabel } from './InstallView'
import './after-reply.css'

const Responded = createContext<(yes: boolean, game: string) => void>(() => undefined)
export const useFirstReply = () => useContext(Responded)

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
  const { g, me, demo, board, path, busy, status } = useClub()
  const [day, open] = useState<string>()
  const [reply, wait] = useState<{ game: string; path: string }>()
  const game = reply && g.games.find((m) => m.id === reply.game)
  const accepted = game && !game.cancelled && game.answers[me] ? game.day : undefined
  const offer = useEffectEvent((date: string) => {
    wait(undefined)
    if (
      busy ||
      status === 'offline' ||
      document.hidden ||
      document.querySelector('dialog[open]') ||
      document.activeElement?.matches('input,textarea,select,[contenteditable]')
    )
      return
    onPrompt()
    open(date)
  })
  useEffect(() => {
    if (!reply) return
    if (!accepted || reply.path !== path) {
      wait(undefined)
      return
    }
    // The new coin can arrive later than the response, or immediately with
    // reduced motion. Give the player two clear seconds after it lands.
    let timer = 0,
      cancelled = false
    const frame = requestAnimationFrame(async () => {
      const coins = document.querySelectorAll(
        '.court-scene.arrivals .court-spot:not(.vacant) .court-aim',
      )
      const falling = Array.from(coins)
        .flatMap((coin) => coin.getAnimations?.() ?? [])
        .filter((a) => 'animationName' in a && a.animationName === 'coin-arrival')
      await Promise.allSettled(falling.map((a) => a.finished))
      if (!cancelled) timer = window.setTimeout(() => offer(accepted), 2000)
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      clearTimeout(timer)
    }
  }, [reply, accepted, path])

  function responded(yes: boolean, game: string) {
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
    if (!canAsk(board) && !installMethod() && !mayAddCall(person)) return
    wait({ game, path })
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
  const [method] = useState(installMethod)
  const desktop = method === 'desktop' || method === 'mac'
  const phone = useSyncExternalStore(watchInstall, installMethod)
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
    if (step === 'phrase' && !canShout) close()
    if (!phone && step === 'alerts' && !alerts) next()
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
  function install() {
    if (method === 'android') requestInstall()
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
  if (step === 'phone' && method) return <InstallView method={method} close={next} />
  const title =
    step === 'phrase'
      ? tr('What do you shout?')
      : alerts
        ? tr('You’re in. Want the draw?')
        : tr('You’re in for {0}', civil(day, { weekday: 'long' }))
  const heading = method && desktop ? installLabel(method) : tr('Put it on your home screen')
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
      kind={'reply-prompt ' + (step === 'phrase' ? 'reply-shout' : '')}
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
              {desktop ? <MonitorDown /> : <Smartphone />}
              <span>
                <b>{heading}</b>
                {!desktop && (
                  <small>
                    {apple
                      ? tr('Opens like an app. Needed for alerts on iPhone')
                      : tr('Opens like an app.')}
                  </small>
                )}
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
      {offline ? (
        <p role="status">{tr('Trying to reconnect…')}</p>
      ) : (
        error && <p role="alert">{error}</p>
      )}
    </NightSheet>
  )
}

export function PhoneInstall() {
  const { demo } = useClub()
  const method = useSyncExternalStore(watchInstall, installMethod)
  const [selected, open] = useState<ReturnType<typeof installMethod>>()
  if (demo || (!selected && !method)) return null
  const guide = selected ?? method!
  return (
    <>
      <button type="button" className="plain" onClick={() => open(guide)}>
        {guide === 'mac' || guide === 'desktop' ? <MonitorDown /> : <Smartphone />}
        {installLabel(guide)}
      </button>
      {selected && <InstallView method={selected} close={() => open(undefined)} />}
    </>
  )
}
