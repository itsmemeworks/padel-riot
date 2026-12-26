import { useRef, useEffect, useState, type ReactNode } from 'react'
import {
  Check,
  ChevronRight,
  KeyRound,
  Laptop,
  RotateCcw,
  Server,
  Smartphone,
  UserPlus,
} from 'lucide-react'
import { type DeepLink, type Reply, recoveryProof } from '../shared/protocol'
import { Problem, request } from './api'
import { Door, DoorTop } from './Door'
import { tr, problemText } from './language'
import { cloud } from './edition'
import { useDark } from './Theme'
import { NightCourt } from './NightCourt'
import ball from '../design/assets/ball.webp'
import './return-pass.css'

type Confirmed = NonNullable<Reply['recoveryPreview']>
type ProblemStep = 'missing' | 'retry' | 'limit'
function Hint({
  title,
  note,
  icon,
  href,
}: {
  title: string
  note?: string
  icon: ReactNode
  href?: string
}) {
  const body = (
    <>
      <span>{icon}</span>
      <div>
        <b>{title}</b>
        {note && <small>{note}</small>}
      </div>
      {href && <ChevronRight aria-hidden="true" />}
    </>
  )
  return href ? (
    <a className="return-row" href={href}>
      {body}
    </a>
  ) : (
    <div className="return-row">{body}</div>
  )
}

function TwoScreens({ busy, done }: { busy: boolean; done?: string }) {
  return (
    <div className="return-panel">
      <div className="return-pair" aria-live="polite">
        <b>
          <span className="ready">
            <Smartphone aria-hidden="true" />
          </span>
          {tr('Already you')}
        </b>
        <img className={busy ? 'return-spin' : ''} src={ball} alt="" />
        <b>
          <span className={done ? 'ready' : undefined}>
            <Laptop aria-hidden="true" />
          </span>
          {done ? tr('Also you') : tr('This one')}
        </b>
      </div>
      <Hint
        title={done || (cloud ? 'Padel Riot Cloud' : location.host)}
        note={tr('One link, for one player in one squad')}
        icon={<Server aria-hidden="true" />}
      />
    </div>
  )
}

export function ReturnPass({
  link,
  online,
  loadError,
  reconnect,
  restored,
}: {
  link: DeepLink
  online: boolean
  loadError: string
  reconnect: () => void
  restored: (key: NonNullable<Reply['token']>) => void
}) {
  const dark = useDark()
  const recovering = link.kind === 'recover'
  const [who, show] = useState<Confirmed>()
  const [mine, check] = useState(false)
  const [problem, stop] = useState<ProblemStep>()
  const [error, say] = useState('')
  const [attempt, retry] = useState(0)
  const [busy, work] = useState(false)
  const [attached, done] = useState('')
  const posting = useRef(false)
  const title = useRef<HTMLHeadingElement>(null)
  const { group, token } = link
  useEffect(() => {
    if (!recovering || !online) return
    let ctl: AbortController | undefined
    async function preview() {
      if (posting.current) return
      ctl?.abort()
      check(false)
      show(undefined)
      stop(undefined)
      say('')
      if (document.hidden) return
      const run = new AbortController()
      ctl = run
      try {
        const proof = await recoveryProof(token)
        if (run.signal.aborted) return
        const result = await request({ op: 'previewRecovery', group, proof }, '', run.signal)
        if (!run.signal.aborted) {
          if (result.recoveryPreview) show(result.recoveryPreview)
          else stop('retry')
        }
      } catch (e) {
        if (!run.signal.aborted) {
          stop(e instanceof Problem && e.code === 'access' ? 'missing' : 'retry')
          if (!(e instanceof Problem && ['access', 'network', 'server'].includes(e.code)))
            say(problemText((e as Error).message))
        }
      }
    }
    void preview()
    document.addEventListener('visibilitychange', preview)
    return () => {
      ctl?.abort()
      document.removeEventListener('visibilitychange', preview)
    }
  }, [recovering, group, token, online, attempt])

  const fault = !online && loadError ? 'retry' : problem
  const checking = !fault && (!online || (recovering && !who))
  const bad = fault === 'missing' || fault === 'limit'
  const full = fault === 'limit'
  const heading = attached
    ? tr('Same you. Second screen.')
    : fault === 'retry'
      ? tr('We couldn’t check it.')
      : full
        ? tr('That’s eight devices already.')
        : bad
          ? tr('That link’s out of date.')
          : recovering
            ? checking
              ? tr('Finding your profile.')
              : tr('Is this you?')
            : tr('Add this browser?')
  const lead = attached
    ? tr('You’re signed in to {0} here too. Your other device still is as well.', attached)
    : fault === 'retry'
      ? tr('Nothing’s changed, and your link still works. Try again when you’ve got signal.')
      : full
        ? tr('Eight is the most you can have in one squad. Sign out an old one, then open a new link.')
        : bad
          ? recovering
            ? tr(
                'Only your newest private link works. If you can’t find it, your organiser can reconnect you.',
              )
            : tr('Device links work once, for ten minutes. Make another on the device that’s signed in.')
          : recovering
            ? checking
              ? tr('We show you who it belongs to before anything changes.')
              : tr('This brings your profile back on this device.')
            : tr('You’ll be signed in here as well as there. It doesn’t make a second you.')
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [heading])
  async function accept() {
    if (posting.current || checking || fault || attached || (recovering && (!mine || !who))) return
    posting.current = true
    work(true)
    say('')
    try {
      const result = await request({ op: link.kind, group, token }, '?sync=2')
      if (recovering && result.token) restored(result.token)
      else if (!recovering) done(result.board?.group.name || tr('Your squad'))
      else stop('missing')
    } catch (e) {
      if (e instanceof Problem && e.code === 'access') {
        stop('missing')
        check(false)
        show(undefined)
      } else if (
        !recovering &&
        (e as Error).message === 'Sign out an old device before linking another.'
      )
        stop('limit')
      else say(problemText((e as Error).message))
    } finally {
      posting.current = false
      work(false)
    }
  }

  return (
    <Door moment="work" kind="return-pass" top={<DoorTop exit={busy ? undefined : '#app'} />}>
      <form
        className="door-flow"
        onSubmit={(e) => {
          e.preventDefault()
          void accept()
        }}
      >
        <div className="door-story">
          <h1 className="night-title" ref={title} tabIndex={-1}>
            {heading}
          </h1>
          <p className="night-lead">{lead}</p>
        </div>
        {who && !fault ? (
          <div className="door-court recovery-preview" role="status">
            <span aria-hidden="true">{Array.from(who.player)[0]}</span>
            <h2>{who.player}</h2>
            <div>{who.squad}</div>
          </div>
        ) : (
          <div className={'door-court return-court' + (attached ? ' complete' : '')}>
            <NightCourt
              night={dark}
              moment="work"
              camera="side"
              turf="blue"
              layout={fault || recovering ? 'empty' : 'partners'}
              players={fault || recovering ? [] : [null, null, null, null]}
              label={() => ''}
            />
          </div>
        )}
        <div className="door-form">
          {checking ? (
            <p role="status">
              <img className="return-spin" src={ball} width="28" height="28" alt="" />
              {recovering ? tr('Checking your private link') : tr('Checking this device…')}
            </p>
          ) : bad ? (
            <div className="return-panel">
              {recovering ? (
                <Hint
                  title={tr('Still signed in somewhere?')}
                  note={tr('A device link is quicker')}
                  icon={<Smartphone />}
                  href="#returning"
                />
              ) : (
                <Hint
                  title={tr('On your signed-in device')}
                  note={
                    full
                      ? tr('Account, My devices, then sign out one you don’t use')
                      : tr('Account, My devices, Add a device')
                  }
                  icon={<Smartphone />}
                />
              )}
              <Hint
                href="#returning"
                title={tr('No other device?')}
                note={tr('Use your private link, or ask your organiser')}
                icon={<KeyRound />}
              />
              {cloud && (
                <Hint href="#help" title={tr('Get help without signing in')} icon={<RotateCcw />} />
              )}
            </div>
          ) : fault ? null : who ? (
            <>
              <div className="return-panel">
                <Hint
                  icon={<Smartphone />}
                  title={tr('Your other devices are signed out')}
                  note={tr('Handy if one’s been lost or stolen')}
                />
                <Hint
                  icon={<KeyRound />}
                  title={tr('You get a new private link')}
                  note={tr('This one stops working')}
                />
                <Hint
                  icon={<UserPlus />}
                  title={tr('If you’re the organiser, the invite and anyone waiting are cleared')}
                  note={tr('So is any offer to hand the squad over')}
                />
              </div>
              <label className="return-tick">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={mine}
                  onChange={(e) => check(e.currentTarget.checked)}
                />
                <span aria-hidden="true">{mine && <Check />}</span>
                {tr('This is my profile')}
              </label>
            </>
          ) : (
            <TwoScreens busy={busy} done={attached} />
          )}
          {!recovering && !fault && !attached && (
            <small>
              {tr(
                'Only do this on a device you trust. If you didn’t make this link yourself, stop here.',
              )}
            </small>
          )}
          {(error || loadError) && (
            <p role="alert" className="error">
              {error || loadError}
            </p>
          )}
        </div>
        {!checking && (
          <div className="door-dock">
            {attached ? (
              <a className="btn primary" href={'#s/' + group}>
                {tr('Go to the squad')}
              </a>
            ) : fault === 'retry' ? (
              <button
                type="button"
                className="btn primary"
                onClick={() => (online ? retry((n) => n + 1) : reconnect())}
              >
                <RotateCcw />
                {tr('Try again')}
              </button>
            ) : bad ? (
              <a className="btn primary" href="#enter">
                {recovering ? tr('Paste a newer one') : tr('Paste a new link')}
              </a>
            ) : (
              <>
                <button type="submit" className="btn primary" disabled={busy || (recovering && !mine)}>
                  {busy
                    ? tr('Signing you in')
                    : recovering
                      ? tr('Bring my profile back')
                      : tr('Yes, this is mine')}
                </button>
                {!busy && (
                  <a href="#app" className="btn soft">
                    {recovering ? tr('That’s not me') : tr('No, stop')}
                  </a>
                )}
              </>
            )}
          </div>
        )}
      </form>
    </Door>
  )
}
