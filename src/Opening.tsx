import { useState, useEffect, useRef, type KeyboardEvent } from 'react'
import {
  ArrowRight,
  Clipboard,
  Check,
  Ellipsis,
  Languages,
  Globe2,
  HandHelping,
  ShieldCheck,
  Database,
  Server,
  RefreshCw,
} from 'lucide-react'
import { changeLanguage, languages, tr, useLanguage } from './language'
import { useTheme, useDark, changeTheme, followsDevice } from './Theme'
import { Brand } from './ui'
import { Door, DoorTop } from './Door'
import { NightCourt } from './NightCourt'
import { NightSheet } from './NightSheet'
import { OfflineSchedule, QuietCourt } from './OfflineSchedule'
import { EmptyCourt } from './EmptyCourt'
import { lastSchedule } from './offline'
import { cloud, sitePrefix } from './edition'
import { parseSecret } from '../shared/protocol'
import { replaceRoute } from './navigation'
import type { Player } from './display'
import type { Moment, Turf } from './court-layout'
import ball from '../design/assets/ball.webp'
import cup from '../design/assets/cup.webp'
import './opening.css'

// Same fictional portraits as the local demo. Don't start a session to show a court.
const people: Player[] = ['Maya', 'Finn', 'Jay', 'Ruby', 'Liv', 'Nico', 'Zoe', 'Max'].map((name, i) => ({
  id: 'story-' + i,
  avatar: i,
  name,
  colour: i,
}))
const lineup = [0, 1, 2, 6].map((i) => people[i])
const moments: Moment[] = ['five', 'replies', 'draw', 'teams', 'agree', 'draw']
const turfs: Turf[] = ['blue', 'blue', 'clay', 'blue', 'blue', 'violet']
export function MatchBall() {
  return (
    <span className="opening-ball" aria-hidden>
      <img alt="" src={ball} />
    </span>
  )
}

export function Launch({
  retry,
  failed,
  id,
  server,
}: {
  retry?: () => void
  failed?: boolean
  id?: string
  server?: boolean
}) {
  const dark = useTheme()
  const saved = id ? lastSchedule(id) : undefined
  const [state, set] = useState<'start' | 'ball' | 'slow' | 'late' | 'saved'>('start')
  useEffect(() => {
    if (state === 'saved' || failed) return
    const timers = [
      setTimeout(() => set('ball'), 200),
      setTimeout(() => set('slow'), 4000),
      setTimeout(() => set('late'), 12000),
    ]
    return () => timers.forEach((t) => clearTimeout(t))
  }, [state === 'saved', failed])
  const broken = failed || state === 'late'
  const again = () => {
    set('start')
    if (retry) retry()
    else location.reload()
  }
  if (state === 'saved') return <OfflineSchedule id={id} retry={again} />
  if (id && !broken) {
    if (saved?.games.length)
      return <OfflineSchedule id={id} retry={again} opening slow={state === 'slow'} />
    return (
      <div data-theme={dark ? 'night' : 'day'}>
        <main
          className={'app offline-schedule reading-squad' + (dark ? '' : ' day')}
          data-moment="replies"
        >
          <div className="offline-wrap">
            <header>
              <img
                src={sitePrefix + (dark ? '/racket-on-dark.svg' : '/racket-on-light.svg')}
                width="24"
                alt=""
              />
              <b>{saved?.squad ?? 'Padel Riot'}</b>
            </header>
            <div role="status" className={state === 'slow' ? 'signal-strip' : 'sr'}>
              {state === 'slow' ? tr('Slow connection. Still trying.') : tr('Opening your clubhouse…')}
            </div>
            <div aria-busy="true" className="reading-slate" data-show={state !== 'start' || undefined}>
              <div className="reading-stage">
                <div className="reading-head" aria-hidden>
                  <i />
                  <i />
                </div>
                <QuietCourt loading />
                <i />
              </div>
              <div className="reading-side" aria-hidden>
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>
          </div>
        </main>
      </div>
    )
  }
  if (broken)
    return (
      <div data-theme={dark ? 'night' : 'day'}>
        <main className={'app break-in-play' + (dark ? '' : ' day')} data-moment="work">
          <header>
            <img
              src={sitePrefix + (dark ? '/racket-on-dark.svg' : '/racket-on-light.svg')}
              width="24"
              alt=""
            />
            <b>{saved?.squad ?? 'Padel Riot'}</b>
          </header>
          <EmptyCourt
            title={server ? tr('That’s us, not you.') : tr('The server isn’t answering.')}
            kind={server ? 'server' : 'host'}
            reason={
              server
                ? tr(
                    'Something broke at our end. Nothing you’ve saved is lost. Try again, and if it keeps happening, tell us.',
                  )
                : tr('Try again in a minute.')
            }
          >
            <button className="btn primary" onClick={again}>
              <RefreshCw />
              {tr('Try again')}
            </button>
            <a href="#help" className="btn soft">
              {tr('Help')}
            </a>
            {saved && (
              <button className="btn soft" onClick={() => set('saved')}>
                {tr('Show what’s saved')}
              </button>
            )}
          </EmptyCourt>
        </main>
      </div>
    )
  return (
    <div data-theme="night">
      <main className="app kick-off" data-moment="court" aria-busy={state !== 'slow'}>
        {state !== 'start' && (
          <div>
            <NightCourt layout="empty" moment="court" night>
              <MatchBall />
            </NightCourt>
            <img
              className="opening-logo"
              src={sitePrefix + '/wordmark-line-on-dark.svg'}
              alt="Padel Riot"
            />
            <p className="night-lead" role="status">
              {state === 'slow'
                ? tr('Still looking for your squad. The signal isn’t great here.')
                : null}
            </p>
            {state === 'slow' && (
              <button className="btn soft" onClick={() => set('saved')}>
                {tr('Show what’s saved')}
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

export function LanguageList({ done }: { done: () => void }) {
  const lang = useLanguage()
  const [failed, fail] = useState(''),
    [pending, set] = useState<string>()
  const selection = useRef(0)
  return (
    <>
      {failed && (
        <p className="door-help" role="alert">
          <strong>{tr('{0} didn’t download.', failed)}</strong>
          {tr('You’re still in {0}. Choose it again to have another go.', languages[lang])}
        </p>
      )}
      <div className="language-list" role="group" aria-label={tr('Language')} aria-busy={!!pending}>
        {Object.entries(languages).map(([k, label]) => (
          <button
            key={k}
            type="button"
            className="night-row"
            aria-pressed={k === lang}
            disabled={pending === k}
            onClick={async () => {
              fail('')
              const attempt = ++selection.current
              set(k)
              try {
                await changeLanguage(k as keyof typeof languages)
                if (attempt === selection.current) done()
              } catch {
                if (attempt === selection.current) fail(label)
              } finally {
                if (attempt === selection.current) set(undefined)
              }
            }}
          >
            <span lang={k}>{label}</span>
            {k === lang && <Check aria-hidden />}
          </button>
        ))}
      </div>
      <p className="language-foot">{tr('Names and anything your mates have typed stay as they are.')}</p>
    </>
  )
}

export function Appearance() {
  const dark = useDark()
  const [choice, choose] = useState(() => followsDevice())
  useEffect(() => {
    const sync = () => choose(followsDevice())
    window.addEventListener('storage', sync)
    window.addEventListener('riot:appearance', sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('riot:appearance', sync)
    }
  }, [])
  return (
    <div className="opening-looks">
      <b>{tr('Appearance')}</b>
      <div role="group" aria-label={tr('Appearance')}>
        {[tr('Automatic'), tr('Day'), tr('Night')].map((text, i) => (
          <button
            type="button"
            className="btn compact"
            key={i}
            aria-pressed={(choice ? 0 : dark ? 2 : 1) === i}
            onClick={() => changeTheme(i === 0 ? null : i === 2)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

function WelcomeTop() {
  const [panel, set] = useState<'more' | 'lang' | 'language'>()
  const close = () => set(undefined)
  const lang = useLanguage()
  return (
    <header className="door-top opening-top">
      <Brand href={cloud ? '#top' : '#start'} />
      <div className="door-tools">
        <button
          type="button"
          onClick={() => set('lang')}
          aria-label={languages[lang] + ' · ' + tr('Language')}
        >
          <Globe2 aria-hidden />
          <span lang={lang}>{languages[lang]}</span>
        </button>
        <button
          type="button"
          data-preferences=""
          aria-label={tr('Appearance') + ' · ' + tr('Before you start')}
          onClick={() => set('more')}
        >
          <Ellipsis aria-hidden />
          <span>{tr('Appearance')}</span>
        </button>
        <a className="launch-help" href={cloud ? '#help' : '#about'}>
          {tr('Help')}
        </a>
      </div>
      {panel && (
        <NightSheet
          key={panel}
          kind="guest-tools"
          title={panel === 'more' ? tr('Before you start') : tr('Language')}
          close={close}
          back={panel === 'language' ? () => set('more') : undefined}
        >
          {panel !== 'more' ? (
            <LanguageList done={close} />
          ) : (
            <>
              <Appearance />
              <div className="entry-links">
                <button className="night-row" onClick={() => set('language')}>
                  <Languages />
                  <b>{tr('Language')}</b>
                  <span lang={lang}>{languages[lang]}</span>
                </button>
                <a href={cloud ? '#help' : '#about'} className="night-row">
                  <HandHelping />
                  {tr('Help without signing in')}
                </a>
                <a href="#about" className="night-row">
                  <ShieldCheck />
                  {tr('Privacy and playing fair')}
                </a>
                {cloud && (
                  <a href="#install" className="night-row">
                    <Database />
                    {tr('Run it on your own server')}
                  </a>
                )}
              </div>
            </>
          )}
        </NightSheet>
      )}
    </header>
  )
}

function FirstStory({ beat }: { beat: number }) {
  const night = useDark()
  const cast =
    beat === 1 ? [null, ...lineup.slice(1)] : beat === 5 ? [3, 4, 5, 7].map((i) => people[i]) : lineup
  return (
    <NightCourt
      players={cast}
      night={night}
      moment={moments[beat]}
      turf={night ? undefined : turfs[beat]}
      scale={2.1}
      layout={beat === 4 ? 'wall' : 'partners'}
      label={beat === 2 ? undefined : () => ''}
      inscription={beat === 4 ? tr('The table') : undefined}
      marker={(p, i) =>
        beat === 1 && p ? (
          <Check aria-hidden className="opening-yes" />
        ) : beat === 3 && (i === 0 || i === 2) ? (
          <span className="opening-say">{i === 0 ? tr('Who has balls?') : tr('Left side.')}</span>
        ) : null
      }
    >
      {beat === 0 && <MatchBall />}
      {beat === 5 && <img className="opening-cup" alt="" src={cup} />}
    </NightCourt>
  )
}
export function FirstOpen({
  offline,
  retry,
  host,
}: {
  offline?: boolean
  retry: () => void
  host?: 'fresh' | 'claimed'
}) {
  const beats = [
    [
      tr('The squad'),
      tr('Good mates. Bad losers.'),
      tr('A private padel league for your group, and nobody else.'),
    ],
    [
      tr('The night'),
      tr('Who’s in Thursday?'),
      tr('Everyone answers in one press. If five say yes, it works out who’s due a rest.'),
    ],
    [
      tr('The draw'),
      tr('Who’s with who?'),
      tr('The app draws the teams, once. Nobody gets to ask for another go.'),
    ],
    [
      tr('The chat'),
      tr('It starts in the chat.'),
      tr('Every match gets its own, and your catchphrase comes with you.'),
    ],
    [
      tr('The table'),
      tr('Who’s carrying who?'),
      tr('Once all four agree the score, it counts. Then you can look up the answer.'),
    ],
    [
      tr('The Cup'),
      tr('One of you wins the Cup.'),
      tr('Swap partners every match, keep your own points. Bragging rights included.'),
    ],
  ]
  const [i, set] = useState(0)
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const first = useRef(true)
  const night = useDark()
  const next = (n: number, focus = false) => {
    const ix = (n + beats.length) % beats.length
    first.current = false
    set(ix)
    if (focus) refs.current[ix]?.focus({ preventScroll: true })
  }
  const keys = (e: KeyboardEvent) => {
    const ix = refs.current.indexOf(document.activeElement as HTMLButtonElement)
    const start = ix < 0 ? i : ix
    const at =
      e.key === 'ArrowRight'
        ? start + 1
        : e.key === 'ArrowLeft'
          ? start - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? beats.length - 1
              : undefined
    if (at !== undefined) {
      e.preventDefault()
      next(at, ix >= 0)
    }
  }
  const fresh = host === 'fresh'
  const heading = host
    ? fresh
      ? tr('A court with nobody on it.')
      : tr('This court’s taken.')
    : beats[i][1]
  const lead = offline
    ? tr('You’re offline, so squads will have to wait. The demo works without a signal.')
    : host
      ? fresh
        ? tr('Your server’s running. If you installed it, set up the first squad now.')
        : tr(
            'There’s already a squad on this server. You’ll need an invite, or a link from a device that’s signed in.',
          )
      : beats[i][2]
  const [touched, stop] = useState(false)
  return (
    <Door
      kind={'opening' + (first.current ? ' curtain' : '') + (touched ? ' taken' : '')}
      moment={fresh ? 'find' : moments[i]}
      top={<WelcomeTop />}
    >
      <div className="opening-body" onPointerDown={() => stop(true)} onKeyDown={() => stop(true)}>
        <div key={i} className="opening-words" aria-live="polite" aria-atomic>
          <h1 className={i || host ? 'night-title' : 'night-shout'}>{heading}</h1>
          <p className="night-lead">{lead}</p>
        </div>
        <div className="opening-stage">
          {host ? (
            <>
              <NightCourt
                players={fresh ? [null, null, null, null] : []}
                layout={fresh ? 'baseline' : 'empty'}
                moment={fresh ? 'find' : 'five'}
                night={night}
                turf={night ? undefined : 'blue'}
                inscription={fresh ? undefined : tr('Members only')}
              >
                {fresh && <MatchBall />}
              </NightCourt>
              <div className="opening-server">
                <Server aria-hidden />
                <div>
                  <b>{location.host}</b>
                  <p>
                    {fresh
                      ? tr('Your own server, not Padel Riot Cloud')
                      : tr('Run by somebody in the squad')}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                className="opening-hit"
                aria-label={tr('Next')}
                onKeyDown={keys}
                onClick={() => next(i + 1)}
              >
                <FirstStory key={i} beat={i} />
              </button>
              <div
                className="opening-guide"
                role="group"
                aria-label={tr('What it does')}
                onKeyDown={keys}
              >
                {beats.map(([name], at) => (
                  <button
                    type="button"
                    key={at}
                    aria-pressed={at === i}
                    aria-label={name}
                    ref={(b) => {
                      refs.current[at] = b
                    }}
                    onClick={() => next(at)}
                  >
                    <span>{name}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="opening-actions">
          {offline ? (
            <>
              <a className="btn primary" href="#demo">
                {tr('Look round the demo')}
              </a>
              <button type="button" className="btn soft" onClick={retry}>
                <RefreshCw />
                {tr('Try again')}
              </button>
            </>
          ) : host === 'claimed' ? (
            <>
              <a className="btn primary" href="#enter">
                {tr('I’ve got a link')}
              </a>
              <a className="btn soft" href="#demo">
                {tr('Look round the demo')}
              </a>
            </>
          ) : (
            <>
              <a href="#create" className="btn primary">
                {host ? tr('Set up the first squad') : tr('Start a squad')}
              </a>
              <a href="#enter" className="btn soft">
                {tr('I’ve been invited')}
              </a>
              {!host && (
                <a href="#demo" className="btn soft">
                  {tr('Look round first')}
                </a>
              )}
            </>
          )}
        </div>
      </div>
    </Door>
  )
}

export function EnterLink({
  open,
  previous = false,
}: {
  open: (link: string) => void
  previous?: boolean
}) {
  const night = useDark()
  const [draft, set] = useState(''),
    [invalid, bad] = useState(false),
    [pasteOk, can] = useState(true)
  const input = useRef<HTMLTextAreaElement>(null)
  const check = (text: string) => {
    const deep = parseSecret(text)
    const code = text.match(/#setup\/([A-Za-z0-9_-]{43})(?![\w-])/)
    if (deep || code) {
      set('')
      bad(false)
      if (deep?.kind === 'join') replaceRoute('join/' + deep.group + '/' + deep.token)
      else open(deep ? '#' + deep.kind + '/' + deep.group + '/' + deep.token : code![0])
    } else {
      set(text)
      bad(!!text.trim())
    }
  }
  return (
    <Door moment="five" top={<DoorTop exit={previous ? '#app' : '#start'} />}>
      <div className="door-flow">
        <div className="door-story">
          <h1 className="night-title">{tr('Got a link?')}</h1>
          <p className="night-lead">
            {tr('Opening it on this device is all it takes. Or paste it here, whole message and all.')}
          </p>
        </div>
        <div className="door-court">
          <NightCourt
            night={night}
            layout="gate"
            moment="five"
            label={() => ''}
            players={[null, null, null, null, { id: 'question', name: '?', colour: 1 }]}
          />
        </div>
        <div className="door-form">
          <label className="door-field">
            {tr('Your private link')}
            <textarea
              ref={input}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              rows={2}
              value={draft}
              onChange={(e) => check(e.target.value)}
              placeholder={tr('Paste the link or the whole message')}
            />
          </label>
          {invalid && (
            <p role="alert">
              {tr('There’s no Padel Riot link in that. Copy the whole message and try again.')}
            </p>
          )}
          {pasteOk && navigator.clipboard?.readText && (
            <button
              className="btn soft"
              onClick={async () => {
                try {
                  const value = await navigator.clipboard.readText()
                  if (input.current) check(value)
                } catch {
                  can(false)
                  input.current?.focus()
                }
              }}
            >
              <Clipboard />
              {tr('Paste from the clipboard')}
            </button>
          )}
          <a href="#returning" className="night-row">
            {tr('Played here before?')}
            <ArrowRight />
          </a>
        </div>
      </div>
    </Door>
  )
}
