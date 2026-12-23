import { paint, backdrop } from './design'
import { NightWordmark } from './BrandArt'
import { stepView, useMode } from './Plan'
import { LanguagePicker, tr, phrase, languageQuery } from './language'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cloud, standalone, sourceUrl, deployment, showcase } from './edition'
import { upstream, website, cloudSite } from '../shared/source'
import { GitHubMark } from './GitHubMark'
import {
  ChevronRight,
  Cloud,
  Server,
  Bell,
  CalendarDays,
  Gauge,
  Medal,
  Palette,
  Share2,
  ChartNoAxesColumn,
  Check,
  CircleCheck,
  Flame,
  House,
  LockKeyhole,
  Menu,
  MessagesSquare,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react'
import { exampleGroup, examples, sampleHistory } from '../shared/demo.js'
import { counts, player, name, names, type Group, type Game } from './display.js'
import { leaderboard, duos, predictPoints, record, targets, type Stats } from '../shared/stats.js'
import { scoreSplits } from '../shared/season.js'
import { shuffle } from '../shared/rotation.js'
import { Avatar, Ball, Brand, Burst, FormDots, Stack, useReducedMotion } from './ui.js'
import { PhoneShow, Theatre, ShowStage, useLoop, useVisible } from './Theatre'
import { MatchDay } from './MatchDay'
import { TimeSample, type EarlyPoll } from './TimeSample'
import { SetReplay } from './SetReplay'
import { ThursdayChat, sampleLink } from './ThursdayChat'
import { BadgeArt, GoldCup } from './Prizes'
import { cupSample } from './cupSample'
import { projection, sampleScores } from '../shared/cup-race'
import { scoreLine } from '../shared/model'
import { Replay, type EarlyReplay } from './Replay'
import { RivalryGrid, type Versus } from './Rivalries'
import { beat, enableSound } from './sound'
// Carry only the selected language. Private links and setup codes stay in their original tab.
function hostedLink(site: string, page: 'app' | 'create' | 'hosting') {
  return site + languageQuery() + (page === 'app' ? '' : '#' + page)
}
const demoTime = 1797508800000
const club = sampleHistory(demoTime)
const table = leaderboard(club.players, club.games)
const recent = club.games[0]
const duets = duos(club.players, club.games)
const quick = () => [
  tr('Find a time'),
  tr('Fair rotation'),
  tr('Team draws'),
  tr('Match chat'),
  tr('Live stats'),
  tr('Prediction league'),
  tr('Season cups'),
  tr('“Let it bounce”'),
  tr('Personal bests'),
  tr('“Both of us said yours”'),
  tr('Squad Wrapped'),
]
function Highlights() {
  const tape = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const bar = tape.current!
    const group = bar.firstElementChild!
    const small = matchMedia('(max-width: 820px), (pointer: coarse)')
    // Keep a steady reading speed as the font, language or viewport changes.
    const measure = () => {
      const speed = small.matches ? 32 : 46
      bar.style.setProperty('--lap', group.getBoundingClientRect().width / speed + 's')
    }
    const observer = new ResizeObserver(measure)
    observer.observe(group)
    let release = 0
    let resumeFrame = 0
    let touching = false
    const cancelResume = () => {
      clearTimeout(release)
      cancelAnimationFrame(resumeFrame)
    }
    const rest = () => {
      if (!small.matches && !bar.hasAttribute('data-scrolling')) return
      cancelResume()
      if (!bar.hasAttribute('data-scrolling')) {
        // WebKit can paint a few more compositor frames after a CSS pause.
        // Hold both copies at the same physical pixel until scrolling settles.
        const scale = devicePixelRatio || 1
        const offset = group.getBoundingClientRect().left - bar.getBoundingClientRect().left
        bar.style.setProperty('--hold-x', Math.round(offset * scale) / scale + 'px')
        bar.setAttribute('data-scrolling', '')
      }
      if (touching) return
      release = window.setTimeout(() => {
        // A pending scroll event runs before the next frame and cancels this.
        resumeFrame = requestAnimationFrame(() => {
          bar.removeAttribute('data-scrolling')
          bar.style.removeProperty('--hold-x')
        })
      }, 185)
    }
    const touch = (e: TouchEvent) => {
      touching = e.touches.length > 0
      rest()
    }
    const events = ['touchstart', 'touchend', 'touchcancel'] as const
    window.addEventListener('scroll', rest, { passive: true })
    window.addEventListener('touchmove', rest, { passive: true })
    for (const event of events) window.addEventListener(event, touch, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', rest)
      window.removeEventListener('touchmove', rest)
      for (const event of events) window.removeEventListener(event, touch)
      cancelResume()
    }
  }, [])
  return (
    <div className="tape" aria-hidden="true" ref={tape} dir="ltr">
      {[0, 1].map((i) => (
        <div key={i}>
          {quick().map((label) => (
            <span key={label} dir="auto">
              <Zap fill="currentColor" />
              {label}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

function CTA({ secondary = true }: { secondary?: boolean }) {
  return (
    <div className="cta">
      <a className="btn primary tall" href="#demo">
        <Play fill="currentColor" size={19} />
        {tr('Try the demo')}
      </a>
      {secondary && (
        <a
          className="btn ghost tall"
          href={showcase ? '#hosting' : standalone ? '#demo/admin' : '#create'}
        >
          {showcase ? tr('Compare plans') : standalone ? tr('Try admin') : tr('Create a squad')}
        </a>
      )}
    </div>
  )
}
function Phone({ paused }: { paused: boolean }) {
  return (
    <div className="phone-stage" aria-label={tr('Example result and standings')}>
      <div className="phone-case">
        <div className="phone-glass">
          <PhoneShow g={club} paused={paused} />
          <div className="phone-status">
            <b>9:41</b>
            <i />
            <span>
              <svg viewBox="0 0 67 15" width="63" fill="currentColor">
                <path d="M0 9h3v5H0zm5-2h3v7H5zm5-3h3v10h-3zm5-3h3v13h-3zM24 5Q33-3 42 5l-2 2Q33 1 26 7zM27 8Q33 3 39 8l-2 2Q33 7 29 10zm3 3q3-3 6 0l-3 3Z" />
                <rect x="46" y="2" width="19" height="11" rx="3" fill="none" stroke="currentColor" />
                <rect x="48" y="4" width="15" height="7" rx="1" />
              </svg>
            </span>
          </div>
          <div className="phone-top">
            <span>
              <NightWordmark />
            </span>
            <Bell size={19} />
            <Avatar p={examples[0]} size={31} />
          </div>
          <div className="phone-feature">
            <div className="side-by">
              <b>
                <CircleCheck size={15} strokeWidth={2.8} /> {tr('FINAL SCORE')}
              </b>
              <span>{tr('Court 2')}</span>
            </div>
            <div className="phone-teams">
              {[0, 1].map((i) => (
                <div className={'side-by ph-team team' + i} key={i}>
                  <Stack g={club} list={recent.slots.slice(i * 2, i * 2 + 2)} size={33} />
                  <b>{names(club, recent.slots.slice(i * 2, i * 2 + 2))}</b>
                  {recent.score!.sets.map((s, j) => (
                    <strong className={s[i] > s[1 - i] ? 'won' : ''} key={j}>
                      {s[i]}
                    </strong>
                  ))}
                </div>
              ))}
            </div>
            <div className="ph-reactions">
              <span>🔥 4</span>
              <span>👏 2</span>
              <span>😮‍💨 1</span>
            </div>
          </div>
          <div className="phone-row">
            <Trophy size={18} />
            {tr('Leaderboard')}
          </div>
          <div className="phone-table">
            {table.slice(0, 5).map((s, i) => (
              <div key={s.id}>
                <small>{i + 1}</small>
                <Avatar p={player(club, s.id)} size={29} />
                <b>{name(club, s.id)}</b>
                <FormDots values={s.form} />
                <b>{s.rate}%</b>
              </div>
            ))}
          </div>
          <div className="ph-nav">
            <House />
            <CalendarDays />
            <i>
              <Plus />
            </i>
            <ChartNoAxesColumn />
            <Users />
          </div>
          <div className="ph-end" />
        </div>
      </div>
    </div>
  )
}
function Exhibition({ paused }: { paused: boolean }) {
  return (
    <div className="exhibit" aria-label={tr('Thursday Club demo')}>
      <div className="court-paint" aria-hidden="true">
        <svg viewBox="0 0 1100 1000" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="courtFill" x1="0" y1="1" x2="1" y2="0">
              <stop stopColor={backdrop.edge} />
              <stop offset=".42" stopColor={backdrop.inside} />
              <stop offset=".75" stopColor={backdrop.paint} />
              <stop offset="1" stopColor={backdrop.gleam} />
            </linearGradient>
            <pattern id="fineNet" width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M8 0H0V8" stroke={backdrop.grid} fill="none" />
            </pattern>
          </defs>
          <g transform="rotate(25 570 500)">
            <path d="M139-150 H935 V1400 H139Z" fill="url(#courtFill)" />
            <path
              d="M182 -320V1500 M899 -200V1500 M186 100H899 M186 826H899 M540 58V876"
              stroke={backdrop.net}
              opacity=".76"
              strokeWidth="4"
              fill="none"
            />
            <path fill={backdrop.shadow} d="M137 470H940V555H137Z" opacity=".45" />
            <path fill={backdrop.lip} d="M137 403H940V475H137Z" />
            <path d="M137 403H940V475H137Z" fill="url(#fineNet)" />
            <path d="M137 403H940" stroke={paint.white} strokeWidth="6" />
            <path d="M139-150V1250M934-150V1250" stroke={backdrop.accent} strokeWidth="9" />
          </g>
        </svg>
      </div>
      <div className="velocity" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="hero-mobile">
        <Phone paused={paused} />
      </div>
      <div className="streak-sticker" aria-hidden="true">
        <div>
          <Flame strokeWidth={2.5} />
          <span>
            {tr('7 WIN')}
            <br />
            {tr('STREAK!')}
          </span>
        </div>
      </div>
      <div className="points-sticker">
        <span>
          <Avatar p={examples[1]} size={43} />
          <Check size={16} />
        </span>
        <div>
          {tr('Exact score!')}
          <strong>{tr('+5 PTS')}</strong>
        </div>
        <Zap size={26} fill="currentColor" />
      </div>
      <div className="flight" aria-hidden="true">
        <Ball size={215} />
      </div>
    </div>
  )
}
export function Landing({
  linkedPair,
  draw,
  early,
  earlyReplay,
}: {
  linkedPair?: Versus
  draw?: 'teams' | 'bench'
  early?: EarlyPoll
  earlyReplay?: EarlyReplay
}) {
  const [paused, setPaused] = useState(false),
    [menu, setMenu] = useState(false)
  const mode = useMode()
  useEffect(() => {
    stepView('welcome')
  }, [])
  const [size, setSize] = useState(5),
    [order, pick] = useState<string[]>([]),
    [film, watch] = useState<'' | 'bench' | 'teams'>('')
  const [sound, audio] = useState(false)
  const [played, reveal] = useState<string[]>([])
  const [round, setRound] = useState<Game>()
  const [duel, setDuel] = useState<Versus>(linkedPair || { a: 'p0', b: 'p2', partners: false })
  useEffect(() => {
    if (linkedPair) setDuel(linkedPair)
  }, [linkedPair])
  function choosePair(value: Versus) {
    setDuel(value)
    if (linkedPair) {
      const a = player(club, value.a)
      const b = player(club, value.b)
      if (a && b) history.replaceState(history.state, '', sampleLink(a, b, value.partners))
    }
  }
  const openedBy = useRef<HTMLElement | null>(null)
  const clubNow = { ...club, ...exampleGroup(size), games: club.games }
  function resize(n: number) {
    setSize(n)
    setRound(undefined)
    pick([])
    reveal([])
  }
  function start(mode: 'bench' | 'teams') {
    if (!film) openedBy.current = document.activeElement as HTMLElement | null
    if (!order.length) pick(shuffle(clubNow.order))
    if (sound) enableSound()
    watch(size === 4 ? 'teams' : mode)
  }
  function focusSection(selector: string) {
    // The drawer restores focus after unmount. Hand it on to the chosen
    // example once the page is interactive again.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const panel = document.querySelector<HTMLElement>(selector)
        panel?.focus({ preventScroll: true })
        panel?.scrollIntoView({ block: 'center', behavior: 'instant' })
      }),
    )
  }
  function followDraw() {
    // Choose the sample result BEFORE the visitor predicts. The same
    // line-up always returns to the same fixture and the same outcome.
    if (!round) {
      const score = shuffle(club.games)[0].score!
      setRound({
        ...recent,
        id: 'sample-' + order.join('-'),
        slots: order.slice(0, 4),
        rested: order.slice(4),
        score,
      })
    }
    close()
    focusSection('#picks .pick-box')
  }
  function compare(value: Versus) {
    choosePair(value)
    focusSection('#numbers .heat-cell[aria-pressed="true"]')
  }
  function close() {
    if (film) reveal((v) => (v.includes(film) ? v : [...v, film]))
    watch('')
    const opener = openedBy.current
    requestAnimationFrame(() => {
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    })
  }
  const frozen = paused || !!film
  useEffect(() => {
    const visible = new IntersectionObserver(
      (items) => {
        for (const item of items)
          if (item.isIntersecting) {
            item.target.classList.add('revealed')
            visible.unobserve(item.target)
          }
      },
      { threshold: 0.07 },
    )
    document.querySelectorAll('.arrive').forEach((el) => {
      el.classList.add('watch')
      visible.observe(el)
    })
    return () => visible.disconnect()
  }, [])
  return (
    <>
      <div inert={!!film} className={'site' + (frozen ? ' stopped' : '')} id="top">
        <header className="site-header">
          <div className={'frame site-nav' + (showcase ? ' public-nav' : '')}>
            <Brand />
            <nav
              aria-label={tr('Website')}
              id="links"
              className={menu ? 'show' : ''}
              onClick={() => setMenu(false)}
            >
              <a href="#draw">{tr('The draws')}</a>
              <a href="#find-time">{tr('Find a time')}</a>
              <a href="#numbers">{tr('Rivalries')}</a>
              <a href="#replay">{tr('Replay')}</a>
              <a href="#cup">{tr('The Cup')}</a>
              {showcase && <a href="#hosting">{tr('Pricing')}</a>}
              <a href="#faq">{tr('FAQs')}</a>
            </nav>
            <LanguagePicker />
            {showcase ? (
              <div className="site-launch">
                <a
                  className="site-git"
                  href={upstream}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                  title={tr('Padel Riot on GitHub')}
                >
                  <GitHubMark />
                  <span>GitHub</span>
                </a>
                <a
                  className="btn top-open app-link"
                  href={hostedLink(cloudSite, 'app')}
                  rel="noreferrer"
                >
                  {tr('Open app')}
                </a>
              </div>
            ) : (
              <a className="btn top-open" href={standalone ? '#demo' : '#app'}>
                {standalone ? tr('Open demo') : tr('Open app')}
              </a>
            )}
            <button
              className="hamburger icon-btn"
              aria-label={tr('Navigation')}
              aria-controls="links"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </header>
        <main>
          <section className="splash">
            <div className="frame front">
              <div className="lead">
                <div className="label hero-label">
                  <span className="speed-mark">
                    <i />
                    <i />
                    <i />
                  </span>
                  {cloud
                    ? mode === 'beta'
                      ? tr('CLOUD · FREE BETA')
                      : 'PADEL RIOT CLOUD'
                    : tr('PADEL FOR FRIENDS')}
                </div>
                <h1>
                  {tr('Good mates.')}
                  <br />
                  <em>{tr('Bad losers.')}</em>
                </h1>
                <p>
                  {tr(
                    'A private padel league for your mates. Draw teams, track scores and find your best partner. Ideally someone who’ll talk you out of that smash.',
                  )}
                </p>
                <div className="cta">
                  {cloud || showcase ? (
                    <a
                      className="btn primary tall new-squad"
                      href={showcase ? hostedLink(cloudSite, 'create') : '#create'}
                      rel="noreferrer"
                    >
                      <Users />
                      {tr('Create a squad')}
                    </a>
                  ) : (
                    <button
                      className="btn primary tall"
                      onClick={() => start(size === 4 ? 'teams' : 'bench')}
                    >
                      <Play fill="currentColor" />
                      {tr('Play the draw')}
                    </button>
                  )}
                  <a className="btn ghost tall" href="#demo">
                    {showcase && <Play size={17} fill="currentColor" />}
                    {tr('Try the demo')}
                  </a>
                </div>
                {!showcase && (
                  <div className="micro">
                    <Users size={18} />
                    {cloud ? tr('No squad size limit') : tr('4–16 players')} <i />{' '}
                    {cloud && mode === 'beta' ? tr('No card needed') : tr('1–2 courts')} <i />{' '}
                    {tr('No download')}
                  </div>
                )}
                {cloud && (
                  <div className="launch-terms">
                    <b>
                      {mode === 'beta'
                        ? tr('Free beta. No automatic charges.')
                        : tr('£1.49 per player per month.')}
                    </b>{' '}
                    {mode === 'beta'
                      ? tr('After the beta, £1.49 per player per month.')
                      : tr(
                          'Set up and book for free. Only the four on court need a pass to record a score.',
                        )}{' '}
                    <a href={hostedLink(website, 'hosting')} rel="noreferrer">
                      {tr('Compare plans')}
                    </a>
                  </div>
                )}
              </div>
              <Exhibition paused={frozen} />
              <button
                className="motion-control"
                aria-label={paused ? tr('Play page animations') : tr('Pause page animations')}
                onClick={() => setPaused(!paused)}
              >
                {paused ? <Play /> : <Pause />}
              </button>
            </div>
          </section>
          <Highlights />
          <DrawSample
            linked={draw}
            group={clubNow}
            start={start}
            resize={resize}
            played={played}
            order={order}
            paused={frozen}
          />
          <TimeSample paused={frozen} early={early} />
          <Rivals duel={duel} set={choosePair} paused={frozen} />
          <Numbers paused={frozen} early={earlyReplay} />
          <Predictions
            key={round?.id || 'original'}
            sound={sound}
            game={round || recent}
            g={round ? clubNow : club}
            drawn={!!round}
            compare={compare}
            paused={paused}
          />
          <MatchDay g={club} m={recent} />
          <Season paused={frozen} />
          <BadgeChallenge sound={sound} paused={frozen} />
          {showcase && <Hosting />}
          <FAQ />
          <section className="close-out">
            <div className="frame">
              <div className="label">{tr('Same time Thursday?')}</div>
              <h2>
                {tr('WHO’S')} <em>{tr('IN?')}</em>
              </h2>
              <CTA />
            </div>
          </section>
        </main>
        <footer className="frame site-foot">
          <Brand />
          {cloud ? (
            <a href="/about.html">{mode === 'beta' ? tr('About the beta') : tr('Your player pass')}</a>
          ) : (
            <span>{standalone && !showcase ? tr('Offline demo') : tr('Open source')}</span>
          )}
          <a href="#faq">{tr('FAQs')}</a>
          {showcase && <a href="#hosting">{tr('Pricing')}</a>}
          {standalone && !showcase ? (
            <a href="#demo/setup">{tr('Try setup')}</a>
          ) : (
            <a href={cloud ? hostedLink(website, 'hosting') : '#install'}>{tr('Self-host')}</a>
          )}
          <a href="#demo">{tr('Demo')}</a>
          {standalone ? (
            <a href="#demo/admin">{tr('Try admin')}</a>
          ) : (
            <a href="#app">{tr('Open app')}</a>
          )}
          {showcase && (
            <a href={upstream + '/blob/main/CONTRIBUTING.md'} target="_blank" rel="noreferrer">
              {tr('Contribute')}
            </a>
          )}
          {sourceUrl ? (
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
              {tr('Source code')}
            </a>
          ) : (
            !standalone && (
              <a href={upstream} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            )
          )}
        </footer>
      </div>
      {film && (
        <Theatre
          key={film}
          g={clubNow}
          plan={{
            teams: film === 'teams',
            four: order.slice(0, 4),
            queue: order.slice(4),
            eligible: clubNow.order,
          }}
          sound={sound}
          setSound={audio}
          close={close}
          nextText={film === 'bench' ? tr('Draw teams') : tr('Call the score')}
          next={() => {
            if (film === 'bench') {
              reveal((v) => (v.includes('bench') ? v : [...v, 'bench']))
              start('teams')
            } else followDraw()
          }}
          byline={tr('Sample draw · Replay keeps the same result')}
        />
      )}
    </>
  )
}

function DrawSample({
  linked,
  group: g,
  start,
  resize,
  played,
  order,
  paused,
}: {
  group: Group
  linked?: 'teams' | 'bench'
  start: (s: 'teams' | 'bench') => void
  resize: (s: number) => void
  played: string[]
  order: string[]
  paused: boolean
}) {
  const size = g.order.length
  const [choice, choose] = useState<'bench' | 'teams'>(linked ?? 'bench')
  useEffect(() => {
    if (linked) choose(linked)
  }, [linked])
  const mode = size === 4 ? 'teams' : choice,
    team = mode === 'teams'
  const hasRun = !!order.length
  const ref = useRef<HTMLDivElement>(null),
    seen = useVisible(ref)
  const reduced = useReducedMotion()
  const t = useLoop(!paused && seen && !reduced && !(hasRun && played.includes(mode)), 8000)
  const plan = useMemo(
    () => ({
      four: hasRun ? order.slice(0, 4) : ['p0', 'p2', 'p1', 'p3'],
      queue: hasRun ? order.slice(4) : g.order.slice(4),
      eligible: g.order,
      teams: team,
    }),
    [hasRun, order, g.order, team],
  )
  const preview = hasRun && played.includes(mode)
  return (
    <section className="feature frame draw-sample arrive" id="draw">
      <div className="sell">
        <div className="label">
          <Shuffle />
          {tr('The draws')}
        </div>
        <h2>
          {tr('Who’s in?')}
          <br />
          <em>{tr('Who’s out?')}</em>
        </h2>
        <p>{tr('For three days you couldn’t get a fourth. Now you’ve got seven.')}</p>
        <p>
          {tr(
            'Take turns sitting out or let the draw pick the four. Then choose the pairs or draw those too. Everyone sees the same reveal.',
          )}
        </p>
        <div className="one-shot">
          <LockKeyhole size={17} />
          {tr('Replay it all you like. Same four. Same pairs.')}
        </div>
      </div>
      <div className="draw-box" ref={ref}>
        <div className="side-by">
          <strong>{tr('Try the draw')}</strong>
          <small className="sample-flag">{tr('Sample')}</small>
        </div>
        <div className="draw-switch">
          <button disabled={size === 4} aria-pressed={!team} onClick={() => choose('bench')}>
            {tr('Who sits out?')}
          </button>
          <button id="teams" aria-pressed={team} onClick={() => choose('teams')}>
            {tr('Who plays with who?')}
          </button>
        </div>
        <div className="draw-court preview-film">
          <ShowStage
            g={g}
            plan={plan}
            time={preview || reduced ? 8500 : team ? 3000 + t * 0.84 : 2410 + (t % 4000) * 0.75}
            speed={0.84}
            paused={paused || !seen}
          />
          <button
            type="button"
            aria-label={tr('Play {0}', team ? tr('team draw') : tr('sit-out draw'))}
            className="film-watch"
            onClick={() => start(mode)}
          >
            <span>
              <Play fill="currentColor" size={16} />
            </span>
          </button>
        </div>
        <div className="sample-controls">
          <div className="stepper">
            <button
              aria-label={tr('Remove a sample player')}
              disabled={size === 4}
              onClick={() => resize(size - 1)}
            >
              <Minus />
            </button>
            <b>{phrase('{0} players', size)}</b>
            <button
              aria-label={tr('Add a sample player')}
              disabled={size === 16}
              onClick={() => resize(size + 1)}
            >
              <Plus />
            </button>
          </div>
          <button className="btn primary" onClick={() => start(mode)}>
            {preview ? <RotateCcw /> : <Play fill="currentColor" />}
            {preview ? tr('Replay') : team ? tr('Draw teams') : tr('Draw sit-out')}
          </button>
        </div>
        {hasRun && (
          <button className="plain reset" onClick={() => resize(size)}>
            {tr('Reset example')}
          </button>
        )}
      </div>
    </section>
  )
}

function Rivals({ duel, set, paused }: { duel: Versus; set: (value: Versus) => void; paused: boolean }) {
  return (
    <section className="rival-section" id="numbers">
      <div className="frame arrive">
        <div className="label">
          <Zap />
          {tr('Head-to-head')}
        </div>
        <div className="number-head">
          <h2>
            {tr('Who owns')} <em>{tr('who?')}</em>
          </h2>
          <p>
            {tr(
              'Pick a square to see how close “about even” is. Switch to Partners to find out who’s carrying who.',
            )}
          </p>
        </div>
        <RivalryGrid
          g={club}
          games={club.games}
          members={club.players}
          value={duel}
          select={set}
          afterComparison={({ a, b, partners }) => (
            <ThursdayChat a={player(club, a)!} b={player(club, b)!} partners={partners} />
          )}
          paused={paused}
        />
      </div>
    </section>
  )
}
function ReplayProfile({ row }: { row: Stats }) {
  const tie = scoreSplits(row).find((stat) => stat.label === 'Tie-breaks won')!
  return (
    <div className="replay-profile">
      <div>
        <span>{tr('Tie-breaks won')}</span>
        <b>{tie.total ? tie.won + ' / ' + tie.total : '–'}</b>
        <strong>{tie.rate === null ? '–' : tie.rate + '%'}</strong>
      </div>
      <div className="replay-meter" aria-hidden="true">
        <span style={{ width: (tie.rate ?? 0) + '%' }} />
      </div>
      <a className="btn compact" href={'#demo/player/' + row.id}>
        {phrase('Explore {0}’s stats', name(club, row.id))}
        <ChevronRight aria-hidden />
      </a>
    </div>
  )
}

function Numbers({ paused, early }: { paused: boolean; early?: EarlyReplay }) {
  return (
    <section className="numbers" id="replay">
      <div className="frame arrive">
        <div className="label">
          <ChartNoAxesColumn />
          {tr('Ranking replay')}
        </div>
        <div className="number-head">
          <h2>
            {tr('Race to')} <em>{tr('the top.')}</em>
          </h2>
          <p>
            {tr(
              'Follow a mate through 96 matches. You can almost pinpoint the week they stopped sending screenshots of the table.',
            )}
          </p>
        </div>
        <Replay
          g={club}
          games={club.games}
          members={club.players}
          auto
          paused={paused}
          focus="p0"
          early={early}
          profile={(row) => <ReplayProfile row={row} />}
        />
        <div className="stats-trail">
          {(
            [
              [ChartNoAxesColumn, tr('By month'), '#demo/stats'],
              [Users, tr('Team matchups'), '#demo/stats/teams'],
              [Gauge, tr('Who’s carrying who?'), '#demo/stats/carry'],
              [Flame, tr('Squad records'), '#demo/stats/records'],
            ] as const
          ).map(([Icon, title, href]) => (
            <a href={href} key={href}>
              <Icon aria-hidden size={19} />
              <b>{title}</b>
              <ChevronRight aria-hidden size={16} />
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

const predictions: [number, number][] = [
  [2, 0],
  [2, 1],
  [0, 2],
  [1, 2],
]
const cheers = () => [
  ['🔥', tr('Fire')],
  ['😂', tr('Laugh')],
  ['👏', tr('Clap')],
  ['👀', tr('Eyes')],
]
// The example keeps the same result on reset. The bench remembers too.
function replyFromClub(points: number, seenScore: boolean, emoji: string, speaker: string) {
  if (emoji === '👀') return tr('I’ve got the screenshot if you need it.')
  if (emoji === '😂')
    return points === 5 ? tr('Oh, you’re going to be unbearable.') : tr('At least you’ve taken it well.')
  if (emoji === '👏')
    return points === 0 ? tr('Very sporting of you.') : tr('Clapping your own prediction. Lovely.')
  if (emoji === '🔥')
    return points === 0 ? tr('Burning the evidence?') : tr('We’ll never hear the end of this.')
  if (seenScore) {
    if (points === 5) return tr('Knowing the score does help.')
    if (points === 3) return tr('You had the score in front of you.')
    return tr('You’ve seen the result and still backed them.')
  }
  if (points === 5)
    return speaker === 'Finn'
      ? tr('Go on then. What time am I turning up?')
      : tr('Go on then. What time will Finn turn up?')
  if (points === 3) return tr('I’d leave the score off the screenshot.')
  return tr('Want me to delete that before they see it?')
}

function Predictions({
  sound,
  game,
  g,
  drawn,
  compare,
  paused,
}: {
  sound: boolean
  game: Game
  g: Group
  drawn: boolean
  compare: (value: Versus) => void
  paused: boolean
}) {
  const [playing, play] = useState(false)
  const reduced = useReducedMotion()
  const teams = [game.slots.slice(0, 2), game.slots.slice(2)]
  const fan = drawn
    ? player(g, game.rested[0] ?? game.slots[0])!
    : examples.find((p) => !game.slots.includes(p.id))!
  const rivals = teams[0]
    .flatMap((a) => teams[1].map((b) => ({ a, b, partners: false })))
    .filter(({ a, b }) => club.order.includes(a) && club.order.includes(b))
    .sort(
      (l, r) =>
        record(club.games, r.a, r.b, 'against').total - record(club.games, l.a, l.b, 'against').total,
    )[0]
  const card = useRef<HTMLDivElement>(null)
  function keepFocus() {
    requestAnimationFrame(() => card.current?.focus({ preventScroll: true }))
  }
  const [pick, setPick] = useState<number>(),
    [final, setFinal] = useState(false),
    [emoji, react] = useState('')
  const [burst, send] = useState(0)
  const [seenScore, remember] = useState(false)
  const sets = predictions[pick ?? 0],
    points = predictPoints(game, { sets, winner: sets[0] > sets[1] ? 0 : 1 })
  const left = names(g, teams[0]),
    right = names(g, teams[1])
  const verdict = points === 5 ? tr('Bang on!') : points === 3 ? tr('Right winner!') : tr('Unlucky!')
  const result = counts(game.score!)
  function show() {
    if (sound) enableSound()
    if (reduced || paused) finish()
    else {
      play(true)
      keepFocus()
    }
  }
  function finish() {
    if (sound && !document.hidden) {
      if (points > 0) beat('payoff')
      else beat('land')
    }
    play(false)
    setFinal(true)
    keepFocus()
  }
  return (
    <section className="feature frame tips-sample arrive" id="picks">
      <div className="sell">
        <div className="label">
          <Zap />
          {tr('Prediction league')}
        </div>
        <h2>
          {tr('Sitting out?')}
          <br />
          <em>{tr('Call it.')}</em>
        </h2>
        <p>{tr('“I said it’d be 2–1” means a bit more if you say it before it’s 2–1.')}</p>
        <p>
          {tr(
            'Three points for the winner, five for the exact score in sets. Picks stay hidden until the match starts. The bench gets its own table.',
          )}
        </p>
        <a className="match-demo" href="#demo/match/predict">
          {tr('Try a prediction in the demo')} <ChevronRight size={18} />
        </a>
      </div>
      <div
        ref={card}
        tabIndex={-1}
        role="group"
        aria-label={
          final ? tr('Prediction result') : playing ? tr('Set highlights') : tr('Predict the score')
        }
        className={'pick-box' + (final ? ' paid' : '')}
      >
        {playing ? (
          <SetReplay g={g} game={game} sound={sound} skip={paused || reduced} finish={finish} />
        ) : !final ? (
          <div className="prediction-slip">
            <div className="side-by">
              <b>{tr('Who takes it?')}</b>
              <small className="sample-flag">{drawn ? tr('Your draw') : tr('Sample')}</small>
            </div>
            <div className="pick-face">
              {[left, right].map((team, i) => (
                <span key={i} className={pick !== undefined && Number(pick > 1) === i ? 'backed' : ''}>
                  <Stack g={g} size={56} list={teams[i]} />
                  <b>{team}</b>
                  {drawn && (
                    <small>
                      {(() => {
                        const r = record(club.games, teams[i][0], teams[i][1])
                        return r.total ? tr('{0}% wins together', r.rate) : tr('First outing')
                      })()}
                    </small>
                  )}
                </span>
              ))}
              <em>VS</em>
            </div>
            <div className="pred-opts">
              {predictions.map(([a, b], i) => (
                <button key={i} aria-pressed={i === pick} onClick={() => setPick(i)}>
                  {a}–{b}
                </button>
              ))}
            </div>
            <span className="call-text" aria-live="polite">
              {pick === undefined
                ? tr('Predict the final score in sets.')
                : tr(
                    'You’re backing {0} to win {1}–{2}.',
                    pick < 2 ? left : right,
                    Math.max(...sets),
                    Math.min(...sets),
                  )}
            </span>
            <button className="btn primary" onClick={show} disabled={pick === undefined}>
              {tr('Reveal the result')}
            </button>
          </div>
        ) : (
          <div
            className={'ticket-payoff' + (points === 5 ? ' perfect' : points === 3 ? ' close' : ' miss')}
          >
            <div className="side-by">
              <small>{phrase('YOUR PICK · {0}–{1}', sets[0], sets[1])}</small>
              <button
                className="plain"
                onClick={() => {
                  setPick(undefined)
                  setFinal(false)
                  remember(true)
                  react('')
                  keepFocus()
                }}
              >
                <RotateCcw /> {tr('Reset')}
              </button>
            </div>
            <div className="result-flare" role="status">
              <b>
                {verdict} <strong>{phrase('+{0} pts', points)}</strong>
              </b>
              {points > 0 && <Burst count={45} />}
            </div>
            <div className="end-score">
              <b>{left}</b>
              <span>{result.sets.join('–')}</span>
              <b>{right}</b>
            </div>
            <div className="sideline">
              <div>
                <Avatar p={fan} size={36} />
                <div>
                  <small>{phrase('{0} · Match chat', fan.name)}</small>
                  <b aria-live="polite">
                    <span className="chat-reply" key={emoji}>
                      {replyFromClub(points, seenScore, emoji, fan.name)}
                    </span>
                  </b>
                </div>
              </div>
              <div className="quick-fire">
                {cheers().map(([reaction, word]) => (
                  <button
                    key={reaction}
                    aria-pressed={emoji === reaction}
                    aria-label={word}
                    onClick={() => {
                      react(emoji === reaction ? '' : reaction)
                      send((n) => n + 1)
                      if (sound) {
                        enableSound()
                        beat('tick', 4)
                      }
                    }}
                  >
                    {reaction}
                    {emoji === reaction && (
                      <span key={burst} className="reaction-pop" aria-hidden="true">
                        {reaction}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
            <button
              className="rival-next"
              onClick={() => compare(rivals || { a: 'p0', b: 'p2', partners: false })}
            >
              {rivals
                ? tr('See {0} vs {1}', name(club, rivals.a), name(club, rivals.b))
                : tr('Explore rivalries')}{' '}
              <ChevronRight size={17} />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
// A seven-player example with three different champions. A draw gives the Cup
// to the player on the bench. Use the identical scoring and tie breaks to the app.
const finalIds = examples.slice(0, 7).map((p) => p.id)
const roundSix = cupSample(finalIds, 'mini', 6)
const finalists = cupSample(finalIds, 'mini', 7).last.slots
const finalistsById = (id: string) => examples.find((p) => p.id === id)!
const outcomes = sampleScores.map(
  (score) =>
    projection(
      roundSix.rows.map((p) => ({ ...p, left: 4 - p.total })),
      finalists,
      score,
    )[0],
)
function Season({ paused }: { paused: boolean }) {
  const [page, set] = useState(0)
  const [result, predict] = useState(0)
  const winner = finalistsById(outcomes[result].id)
  const [rolling, roll] = useState(true)
  const ref = useRef<HTMLDivElement>(null)
  const visible = useVisible(ref, 0.28)
  const reduced = useReducedMotion()
  const on = rolling && visible && !paused && !reduced
  function next() {
    if (on) set((n) => (n + 1) % 3)
  }
  return (
    <section className="season" id="cup">
      <div className="frame season-inner arrive">
        <div className="sell">
          <div className="label">
            <Trophy /> {tr('Season mode')}
          </div>
          <h2>
            {tr('One more')}
            <br />
            <em>{tr('for the cup.')}</em>
          </h2>
          <p>
            {tr(
              'Try a season before you start one. Four matches each in a Mini Cup, twelve in a Full Cup. Watch who checks the table first after claiming they’re “not bothered”.',
            )}
          </p>
          <p>
            {tr(
              'See who could take the lead before you play. At the end, the whole squad finds out who got the wooden spoon.',
            )}
          </p>
          <div className="last-round">
            <b>{tr('Last match · Pick a result')}</b>
            <div className="last-teams">
              {[0, 1].map((team) => (
                <div key={team}>
                  <b>{team ? 'B' : 'A'}</b>
                  <span>
                    {finalists
                      .slice(team * 2, team * 2 + 2)
                      .map((id) => finalistsById(id).name)
                      .join(' & ')}
                  </span>
                  <strong>{sampleScores[result].sets.map((set) => set[team]).join('  ')}</strong>
                </div>
              ))}
            </div>
            <div className="last-buttons" role="group" aria-label={tr('What if?')}>
              {[tr('A wins'), tr('Draw'), tr('B wins')].map((label, i) => (
                <button
                  key={i}
                  aria-pressed={result === i}
                  onClick={() => {
                    predict(i)
                    set(0)
                    roll(false)
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="last-winner" role="status" aria-atomic="true" key={result}>
              <Trophy size={18} />
              <Avatar p={winner} size={27} />
              <b>
                {winner.name} · {tr('{0} pts', outcomes[result].points)}
              </b>
              <small>{scoreLine(sampleScores[result])}</small>
            </div>
          </div>
          <a className="match-demo" href="#demo/cups">
            {tr('Preview the table and play a season')} <ChevronRight size={18} />
          </a>
        </div>
        <div className={'showcase' + (visible ? '' : ' awaiting')} ref={ref}>
          <div className="stories" aria-live={on ? 'off' : 'polite'}>
            {page === 0 ? (
              <div className="poster trophy-poster" key={'t' + result}>
                <div className="poster-light" />
                <small>{tr('THURSDAY CLUB · MINI CUP')}</small>
                <GoldCup />
                <Burst />
                <span>{tr('CHAMPION')}</span>
                <b>
                  <Avatar p={winner} size={38} />
                  {winner.name} · {tr('{0} pts', outcomes[result].points)}
                </b>
              </div>
            ) : page === 1 ? (
              <div className="poster streak-poster" key="s">
                <small>{tr('PERSONAL BEST · MAYA')}</small>
                <BadgeArt index={3} />
                <Burst />
                <span>{tr('HOT HANDS')}</span>
                <b>
                  <Check /> {tr('Win three in a row')}
                </b>
              </div>
            ) : (
              <div className="poster end-poster" key="e">
                <small>{tr('THURSDAY CLUB · WRAPPED')}</small>
                <div className="poster-avatars">
                  <Avatar p={examples[0]} size={97} />
                  <Avatar p={examples[2]} size={97} />
                  <div className="pair-star">
                    <Zap fill="currentColor" />
                  </div>
                </div>
                <span>{tr('POWER PAIR')}</span>
                <b>{phrase('Maya & Jay · {0} wins together', duets[0].wins)}</b>
              </div>
            )}
          </div>
          <div className={'story-nav' + (on ? '' : ' paused')}>
            {[tr('Cup'), tr('Badges'), tr('Wrapped')].map((n, i) => (
              <button
                key={i}
                aria-pressed={page === i}
                onClick={() => {
                  set(i)
                  roll(false)
                }}
              >
                {n}
                {page === i && rolling && <i onAnimationEnd={next} />}
              </button>
            ))}
            <button
              className="story-toggle"
              aria-label={rolling ? tr('Pause highlights') : tr('Play highlights')}
              onClick={() => roll(!rolling)}
            >
              {rolling ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
const faqs = () => [
  [
    tr('Do we all need to install the app?'),
    tr(
      'No. Open the invite on a phone or laptop and choose a nickname. Your organiser checks your code and lets you in. You can add Padel Riot to your home screen for quicker access.',
    ),
  ],
  [
    tr('What if nobody can do Thursday?'),
    tr(
      'Open Matches → Find a game. Pick a week and let everyone tap their free mornings, afternoons and evenings. You’ll see which times work for four and who’s still to reply. Once you book a court, everyone confirms the exact time.',
    ),
  ],
  [
    tr('How do we book a court?'),
    tr(
      'Book as usual. In Playtomic, choose Share → Share externally and copy the whole message. A private link alone can leave out the time and score. You can also use a calendar file, read the time from a screenshot or enter it yourself. Nothing syncs back to Playtomic.',
    ),
  ],
  [
    tr('What happens if eleven people say yes?'),
    tr(
      'Check you’ve got the right date. On one court, four play and seven are reserves. Book two courts for a friendly and eight play, with three on standby. Choose rotation or a random draw.',
    ),
  ],
  [
    tr('Can we draw the teams again?'),
    tr(
      'You can watch it again. You’ll still be playing with Finn. If someone actually drops out, the next reserve takes their place and the other three keep theirs.',
    ),
  ],
  [
    tr('Can we argue about the score?'),
    tr(
      'Best done while you can still remember who served. All four players can approve the score or suggest a correction. An unchallenged score counts after 12 hours. A correction pauses the clock until all four agree.',
    ),
  ],
  [
    tr('Who can see our results?'),
    standalone
      ? tr(
          'This demo uses fictional players. Changes stay in this browser. Reset the demo under My account before handing the device to anyone else.',
        )
      : tr(
          'Each squad has its own players, matches and results. New players need an invite and approval from the organiser. Everyone you see in the demo is fictional.',
        ),
  ],
  [
    tr('Can I run my own version?'),
    standalone && !showcase
      ? tr(
          'Yes. One organiser sets up the squad and the rest join by invite. You can try all five steps with sample players here.',
        )
      : deployment
        ? tr(
            'Yes. Deploy a copy to your Cloudflare account and open the organiser setup. Your friends only need an invite.',
          )
        : tr(
            'Yes. A single organiser can host the squad on Cloudflare. Try a practice run to see how setup and invites work.',
          ),
  ],
]
function PlanComparison() {
  const [gameplay, setGame] = useState(false)
  const hosting = [
    [tr('Squad size'), tr('No squad size limit'), tr('4–16 players')],
    [tr('Membership'), tr('Play in multiple squads'), tr('One squad per installation')],
    [tr('Hosting'), tr('We run it for you'), tr('Your Cloudflare account')],
    [tr('Upgrades'), tr('Unlimited, installed automatically'), tr('You install each release')],
    [tr('Backups'), tr('Managed by Padel Riot'), tr('You manage and restore them')],
    [tr('Support'), tr('Private support and replies in the app'), 'GitHub Discussions'],
    [
      tr('After the beta'),
      tr('£1.49 a month per player across linked squads'),
      tr('No Padel Riot subscription.'),
    ],
  ] as const
  const features = [
    tr('Find a time'),
    tr('Playtomic imports, bookings and availability'),
    tr('Sit-out rotation and live team draws'),
    tr('Two courts, reserves and standby'),
    tr('Balanced pairs and Social eight'),
    tr('Match chat, reactions and predictions'),
    tr('Score approval and corrections'),
    tr('WhatsApp scorecards and rematches'),
    tr('Partner stats, form and head-to-head'),
    tr('Cups, achievements and Wrapped'),
    tr('Device linking and match alerts'),
    tr('Squad colours, logo and sounds'),
    tr('Match history and CSV export'),
  ]
  return (
    <section className="plan-comparison" aria-labelledby="compare-title">
      <div className="comparison-top">
        <h3 id="compare-title">{tr('Compare plans')}</h3>
        <div role="group" aria-label={tr('Compare plans')}>
          <button type="button" aria-pressed={!gameplay} onClick={() => setGame(false)}>
            {tr('Hosting')}
          </button>
          <button type="button" aria-pressed={gameplay} onClick={() => setGame(true)}>
            {tr('Match features')}
          </button>
        </div>
      </div>
      <table aria-label={gameplay ? tr('Match features') : tr('Hosting')}>
        <thead>
          <tr>
            <th scope="col">{gameplay ? tr('Match features') : tr('Hosting')}</th>
            <th scope="col">
              <Cloud size={18} aria-hidden="true" /> Cloud
            </th>
            <th scope="col">
              <Server size={18} aria-hidden="true" /> {tr('Self-host')}
            </th>
          </tr>
        </thead>
        <tbody>
          {gameplay
            ? features.map((label) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {['cloud', 'own'].map((type) => (
                    <td key={type}>
                      <Check role="img" aria-label={tr('Included in both')} size={20} />
                    </td>
                  ))}
                </tr>
              ))
            : hosting.map(([label, managed, own]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{managed}</td>
                  <td>{own}</td>
                </tr>
              ))}
        </tbody>
      </table>
    </section>
  )
}
function Hosting() {
  const included = [
    [CalendarDays, tr('Find a time'), '#find-time'],
    [Shuffle, tr('Fair rotation'), '#draw'],
    [Users, tr('Team draws'), '#teams'],
    [ChartNoAxesColumn, tr('Head-to-head'), '#numbers'],
    [Zap, tr('Prediction league'), '#picks'],
    [MessagesSquare, tr('Match chat'), '#demo/chat/next'],
    [Share2, tr('WhatsApp preview'), '#match-day'],
    [Gauge, tr('Ranking replay'), '#replay'],
    [Trophy, tr('Season cups'), '#cup'],
    [Medal, tr('Achievements'), '#demo/achievements/p0'],
    [Flame, tr('Wrapped'), '#demo/wrapped'],
    [Palette, tr('Squad style'), '#demo/style'],
    [ChartNoAxesColumn, tr('Overall scores'), '#demo/stats'],
    [Users, tr('Team matchups'), '#demo/stats/teams'],
    [Gauge, tr('Who’s carrying who?'), '#demo/stats/carry'],
    [Medal, tr('Squad records'), '#demo/stats/records'],
  ] as const
  return (
    <section className="frame hosting arrive" id="hosting" aria-labelledby="hosting-heading">
      <div className="plan-heading">
        <div className="label">
          <Server /> {tr('Hosting & pricing')}
        </div>
        <h2 id="hosting-heading">
          {tr('Your squad.')} <em>{tr('Your call.')}</em>
        </h2>
        <p>{tr('We can run it for you, or you can host it yourself. Your mates just tap an invite.')}</p>
      </div>
      <div className="host-choices">
        <article className="host-future">
          <header>
            <Cloud aria-hidden="true" />
            <h3>Padel Riot Cloud</h3>
            <span>{tr('Free beta')}</span>
          </header>
          <div className="host-price">
            <strong>{tr('£0')}</strong>
            <p>
              {tr('Free beta. No automatic charges.')}
              <br />
              {tr('No card needed')}
            </p>
          </div>
          <ul>
            <li>
              <Check />
              {tr('We host your squad and handle updates. No Cloudflare account needed.')}
            </li>
            <li>
              <Check />
              {tr('No squad size limit')}
            </li>
            <li>
              <Check />
              {tr('Private support and replies in the app')}
            </li>
          </ul>
          <div className="host-terms-box">
            <strong>{tr('After the beta, £1.49 per player per month.')}</strong>
            <p>
              {tr(
                'Setup and bookings stay free. Each of the four on court needs their own pass to record results. One pass covers the whole month.',
              )}
            </p>
          </div>
          <div className="plan-links">
            <a className="btn primary tall" href={hostedLink(cloudSite, 'create')} rel="noreferrer">
              {tr('Create a squad')} <ChevronRight size={18} />
            </a>
          </div>
        </article>
        <article className="self-choice">
          <header>
            <Server aria-hidden="true" />
            <h3>{tr('Free self-hosting')}</h3>
            <span>{tr('Open source')}</span>
          </header>
          <div className="host-price">
            <strong>{tr('£0')}</strong>
            <p>
              {tr('No Padel Riot subscription.')}
              <br />
              {tr('4–16 players')}
            </p>
          </div>
          <ul>
            <li>
              <Check />
              {tr('Deploy one squad in your Cloudflare account. Your data stays there.')}
            </li>
            <li>
              <Check />
              {tr('You manage updates and backups.')}
            </li>
            <li>
              <Check /> {tr('Community help on GitHub')}
            </li>
          </ul>
          <div className="host-terms-box">
            <strong>{tr('One-click Cloudflare install')}</strong>
            <p>
              {tr(
                'Use the code on GitHub or start the one-click Cloudflare installer. You’ll confirm your account and enter a private setup code.',
              )}
            </p>
            <p>
              {tr('The software is free. Your provider’s usage limits and charges apply.')}{' '}
              <a
                href="https://developers.cloudflare.com/workers/platform/pricing/"
                rel="noreferrer"
                target="_blank"
              >
                {tr('Cloudflare usage limits')}
              </a>
            </p>
          </div>
          <div className="plan-links install-routes">
            <a className="btn tall" href={upstream} target="_blank" rel="noreferrer">
              <GitHubMark /> {tr('View on GitHub')}
            </a>
            <a className="btn tall setup-cloudflare" href="#install">
              <Cloud size={19} />
              {tr('Deploy to Cloudflare')}
            </a>
          </div>
        </article>
      </div>
      <div className="plan-included">
        <strong>{tr('Included in both')}</strong>
        <div>
          {included.map(([Icon, label, url]) => (
            <a key={label} href={url}>
              <Icon size={17} />
              {label}
            </a>
          ))}
        </div>
      </div>
      <PlanComparison />
      <div className="project-links">
        <a className="project-link host-rehearsal" href="#install/practice">
          <Play size={18} /> {tr('Practise first')}
        </a>
        <a className="project-link" href={upstream + '/discussions/5'} target="_blank" rel="noreferrer">
          <MessagesSquare size={20} aria-hidden="true" /> {tr('Join the discussion')}
        </a>
      </div>
    </section>
  )
}

function FAQ() {
  return (
    <section className="frame faq arrive" id="faq">
      <h2>
        {tr('Quick')} <em>{tr('answers.')}</em>
      </h2>
      <div>
        {faqs().map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus />
            </summary>
            <p>
              {a}
              {q === tr('Can I run my own version?') && (
                <>
                  {' '}
                  <a className="faq-link" href={standalone && !showcase ? '#demo/setup' : '#install'}>
                    {standalone && !showcase ? tr('Try organiser setup') : tr('Set up on Cloudflare')}
                  </a>
                </>
              )}
            </p>
          </details>
        ))}
      </div>
    </section>
  )
}

// A local what-if based on the same confirmed matches and targets as the
// interactive demo. It never writes to a squad or awards a badge.
function BadgeChallenge({ sound, paused }: { sound: boolean; paused: boolean }) {
  const goals = useMemo(() => targets(club, club.owner, demoTime), [])
  const goal = goals.find((b) => b.key === 'nemesis-15')!
  const [winner, pick] = useState('')
  const reduced = useReducedMotion()
  const hero = player(club, club.owner)!,
    opponent = player(club, goal.partner!)!
  const won = winner === hero.id
  const n = won ? goal.target : goal.count
  function choose(id: string) {
    pick(id)
    if (sound && !paused) beat(id === hero.id ? 'payoff' : 'land')
  }
  return (
    <section className="badge-challenge frame arrive" id="targets" aria-labelledby="next-badge">
      <div className="challenge-copy">
        <div className="label">
          <Medal />
          {tr('Personal bests')}
        </div>
        <h2 id="next-badge">{tr('One win away.')}</h2>
        <p>
          {tr(
            'Maya has beaten Liv {0} times. One more win earns her a badge. Who wins the next match?',
            goal.count,
          )}
        </p>
        <a href="#demo/achievements/p0" className="match-demo">
          {tr('Explore all {0} badges', goals.length)}
          <ChevronRight aria-hidden size={18} />
        </a>
      </div>
      <div className="challenge-play" data-state={won ? 'win' : winner ? 'miss' : 'ready'}>
        <div className="challenge-worthy">
          <div className="challenge-award" key={winner}>
            <BadgeArt index={goal.art} />
            {won && !paused && !reduced && <Burst count={22} />}
          </div>
          <div>
            <small>{tr(goal.family)}</small>
            <h3>{tr(goal.title)}</h3>
            <div className="challenge-count">
              <span aria-hidden>
                {Array.from({ length: goal.target }, (_, i) => (
                  <i key={i} className={i < n ? 'on' : ''} />
                ))}
              </span>
              <b>
                {n} / {goal.target}
              </b>
            </div>
            <div className="challenge-caption" role="status">
              {won ? (
                <>
                  <Check size={18} />
                  {tr('Badge unlocked')}
                </>
              ) : winner ? (
                tr('Liv wins. The badge can wait.')
              ) : (
                tr(goal.desc, goal.target)
              )}
            </div>
          </div>
        </div>
        <div className="challenge-vote">
          {[hero, opponent].map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={winner === p.id}
              onClick={() => (winner === p.id ? pick('') : choose(p.id))}
            >
              <Avatar p={p} decorative size={35} />
              {p.name}
              {winner === p.id && <Check aria-hidden size={17} />}
            </button>
          ))}
          <button type="button" aria-label={tr('Reset')} disabled={!winner} onClick={() => pick('')}>
            <RotateCcw size={18} />
          </button>
        </div>
      </div>
    </section>
  )
}
