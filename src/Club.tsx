import { quantity } from './quantities'
import { MatchSplash, usePlayerEntry } from './CourtMotion'
import { useWidth } from './useWidth'
import { Mates, LocalNight } from './PlayAlong'
import { readSlate, writeSlate } from './pencil'
import { FirstSend } from './FirstSend'
import { firstNight } from './first-night'
import { useReturnFromClub } from './FirstHome'
import { FirstStats, FirstSquad, FirstCup, FirstBadges } from './FirstMatch'
import { rematch } from '../shared/schedule'
import { windowBooking } from '../shared/windows'
import { ConfirmName, useCourtPrompt } from './Names'
import { clearMessages } from './chatDraft'
import { endEdits } from './deviceEdits'
import { homeGame, gameStage, stageFor } from './stage'
import { homeChampion } from '../shared/finish'
import { SquadLinks } from './SquadLinks'
import { sitePrefix } from './edition'
import { Finish, useFinish } from './Finish'
import { Unlock } from './Unlock'
import { FormHint } from './FormHint'
import { NewPoll, PollPage, PollClosed } from './FindGame'
import { openWindows, windowResults } from '../shared/windows'
import { useTheme, changeTheme } from './Theme'
import { cloudSite } from '../shared/source'
import { showcase } from './edition'
import { language, shortLabel, problemText, resetTitle, tr, phrase } from './language'
import {
  Activity,
  useCallback,
  useLayoutEffect,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from 'react'
import {
  Bell,
  ChartNoAxesColumn,
  Check,
  CircleAlert,
  CalendarDays,
  House,
  Trophy,
  Users,
  X,
  ChevronLeft,
  WifiOff,
  MailPlus,
} from 'lucide-react'
import { active, player, history, confirmed, name, courtLabel, type RecordOfDraw } from './display.js'
import { dayTitle } from './TimePaint'
import { courtHours } from './TimeZone'
import { replyStillReversible } from './last-word'
import { Feedback, useDecision, UndoNotice } from './Decision'
import {
  Session,
  useClub,
  type Reversal,
  type AppState,
  type ClubProps,
  type DraftEditor,
} from './context'
import { SquadMark, SquadStyle } from './SquadStyle'
import { Avatar, stash } from './ui.js'
import { Draw, enableSound, ping } from './Draw'
import { actionCue, useVoices } from './useVoices'
import type { Action } from '../shared/schema.js'
import { goto } from './navigation'
import { Home } from './Home'
import { Matches, TurnOrder, type ArchiveSearch } from './Nights'
import { AskOrBook, Question } from './Question'
import { HistoryPage } from './PastGames'
import { BookingPage } from './Booking'
import { ChangeBooking } from './ChangeBooking'
import { MatchCard } from './ShareProof'
import { Match } from './Match'
import { sealedDraw } from './matchReveal'
import { rememberDraw } from './offline'
import { AuditTrail } from './MatchAudit'
import { Stats } from './Stats'
import { Achievements } from './Achievements'
import { Wrapped } from './Wrapped'
import { Cups } from './Cups'
import { currentCup, cupGames, cupLength } from '../shared/rotation'
import { standalone } from './edition'
import { EmptyCourt } from './EmptyCourt'
import { NetworkStrip } from './OfflineSchedule'
import { HostUpdate } from './HostUpdate'
import { Arrival } from './Arrival'
import { Inbox, useOpened } from './Inbox'
import { ReplyStep } from './AfterReply'
import { Welcome } from './Welcome'
import { pruneDrafts } from './scoreDraft'
import { Account, Alerts } from './Controls'
import { Squad } from './Squad'
import { Safety, Report } from './Safety'
import { Organiser } from './Organiser'
import { Filling, HouseRules, WayBack } from './StayIn'
import { InviteGate } from './InviteGate'
import { ConfirmRequests } from './SquadAccess'

const nav = () =>
  [
    ['', tr('Home'), House],
    ['matches', tr('Matches'), CalendarDays, shortLabel('Matches')],
    ['cups', tr('Cup'), Trophy],
    ['stats', tr('Stats'), ChartNoAxesColumn, shortLabel('Stats')],
    ['squad', tr('Squad'), Users],
  ] as const
const roots = ['', 'matches', 'stats', 'cups', 'squad']
function TabBar({ section }: { section: string }) {
  const { go, g, me, now } = useClub()
  const rail = useWidth(1100)
  const requests = g.games.filter(
    (m) => !m.cancelled && !m.score && m.starts > now && m.answers[me] === undefined,
  ).length
  useEffect(() => {
    if (!rail) return
    const shortcut = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.isComposing ||
        document.querySelector('dialog[open],[role="dialog"],[inert],.set-stage,.book-end')
      )
        return
      if (
        e.target instanceof HTMLElement &&
        (e.target.isContentEditable ||
          e.target.closest('input,textarea,select,[role=slider],[role=spinbutton]'))
      )
        return
      if (!/^[1-5]$/.test(e.key)) return
      e.preventDefault()
      go(nav()[Number(e.key) - 1][0])
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [go, rail])
  const selected = [
    'book',
    'history',
    'match',
    'chat',
    'receipts',
    'edit',
    'score',
    'rematch',
    'poll',
    'find',
    'ask',
  ].includes(section)
    ? 'matches'
    : ['compare', 'achievements', 'wrapped', 'player'].includes(section)
      ? 'stats'
      : [
            'admin',
            'style',
            'invite',
            'requests',
            'account',
            'settings',
            'devices',
            'alerts',
            'order',
          ].includes(section)
        ? 'squad'
        : section
  return (
    <nav aria-label={tr('Clubhouse')} className="tab-bar">
      {nav().map(([path, title, Icon, short], index) => (
        <button
          key={path}
          aria-label={
            short && !title.toLowerCase().includes(short.toLowerCase()) ? short + ' · ' + title : title
          }
          aria-keyshortcuts={rail ? String(index + 1) : undefined}
          aria-description={
            path === 'matches' && requests ? quantity('{0} matches waiting', requests) : undefined
          }
          title={title}
          data-key={index + 1}
          aria-current={path === selected ? 'page' : undefined}
          onClick={() => go(path)}
        >
          <i>
            <Icon />
            {path === 'matches' && requests > 0 && <em aria-hidden>{requests}</em>}
          </i>
          {short && short !== title ? (
            <>
              <span className="tab-wide">{title}</span>
              <span className="tab-short">{short}</span>
            </>
          ) : (
            <span>{title}</span>
          )}
        </button>
      ))}
    </nav>
  )
}
export function Page({
  title,
  eyebrow,
  children,
  action,
  subtitle,
  back = true,
}: {
  title: string
  eyebrow?: string
  children: ReactNode
  action?: ReactNode
  subtitle?: ReactNode
  back?: boolean
}) {
  const ctx = useClub()
  return (
    <>
      <div className="page-title">
        {back && (
          <button className="icon-btn return" aria-label={tr('Back')} onClick={ctx.back}>
            <ChevronLeft />
          </button>
        )}
        <div>
          {eyebrow && <small className="club-intro">{eyebrow}</small>}
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action && <div className="page-action">{action}</div>}
      </div>
      {children}
    </>
  )
}
function DemoInvitation({ show }: { show: boolean }) {
  const [hidden, hide] = useState(false)
  if (!showcase || !show || hidden) return null
  return (
    <div className="demo-invitation">
      <a
        className="btn primary compact"
        rel="noreferrer"
        href={cloudSite + '?lang=' + language() + '&from=demo#create'}
      >
        {tr('Start my squad · first month free')}
      </a>
      <button className="plain" onClick={() => hide(true)}>
        {tr('Play on')}
      </button>
    </div>
  )
}
function matchPicture(panel: string, demo: boolean) {
  return panel === 'share' || (demo && ['share-anon', 'share-night', 'share-anon-night'].includes(panel))
}
function Content({ archive }: { archive: ArchiveSearch }) {
  const { path, g, admin, go, back, board, demo, status, demoIntro } = useClub()
  const [section, id, sub] = path.split('/')
  const m = g.games.find((x) => x.id === id && !x.cancelled)
  if (!demo && m && ['match', 'chat', 'receipts', 'edit'].includes(section) && board.detail !== m.id)
    return (
      <Page title={tr('Match')}>
        <p role="status">
          {status === 'offline' ? tr('Reconnecting to the squad…') : tr('Opening match…')}
        </p>
      </Page>
    )
  switch (section) {
    case 'look':
      if (demo && demoIntro) return demoIntro
      break
    case 'requests':
      if (admin)
        return (
          <Page title={tr('At the gate')}>
            <ConfirmRequests hero />
          </Page>
        )
      break
    case 'first':
      if (id === 'next') {
        const recent = g.games.find((q) => q.id === sub && confirmed(q, board.now))
        if (recent)
          return (
            <BookingPage
              seed={{
                ...rematch(recent, board.now),
                venue: g.settings.venue,
                court: '',
                link: '',
                minutes: 90,
              }}
            />
          )
      }
      if (id === 'slot') {
        const times = firstNight(board).times
        const slot = times?.slots.find((row) => row.key === sub)
        return <BookingPage seed={times && slot ? windowBooking(g, times.p, slot) : undefined} />
      }
      if (id === 'send' && admin && !demo)
        return (
          <>
            <Home />
            <FirstSend night={sub === 'night'} />
          </>
        )
      return <Home />
    case '':
      return <Home />
    case 'rotation':
      return (
        <>
          <Home />
          <TurnOrder />
        </>
      )
    case 'matches':
      return <Matches archive={archive} />
    case 'match':
      if (m && matchPicture(sub, !!demo))
        return (
          <MatchCard
            key={m.id + sub}
            m={m}
            anonymous={sub.startsWith('share-anon')}
            night={sub.endsWith('-night')}
          />
        )
      if (m && sub === 'again' && !m.score && m.starts > board.now)
        return <BookingPage key={'next-' + id} seed={rematch(m, board.now)} />
      if (m)
        return (
          <Match key={m.id + (sub === 'pick' || sub === 'manual' ? '-' + sub : '')} m={m} tab={sub} />
        )
      break
    case 'chat':
      if (m && sub === 'report')
        return (
          <Report
            key={path}
            id=""
            m={m}
            post={path.split('/')[3] || ''}
            behind={<Match key={m.id} m={m} tab="chat" />}
          />
        )
      if (m) return <Match key={m.id} m={m} tab="chat" review={sub} />
      break
    case 'receipts':
      if (m) {
        const log = <AuditTrail m={m} detail={sub} />
        return sealedDraw(m, board.me, board.now) ? (
          <Match key={board.me + '/' + m.id} m={m} afterReveal={log} />
        ) : (
          log
        )
      }
      break
    case 'edit':
      if (m) return <ChangeBooking key={m.id} m={m} />
      break
    case 'rematch':
      if (m && confirmed(m, board.now)) return <BookingPage key={'again-' + id} again={m} />
      break
    case 'find': {
      if (!id) return <NewPoll />
      const p = openWindows(g, board.now).find((x) => x.id === id)
      if (!p) return <PollClosed />
      const slot = sub && windowResults(g, p, board.now).slots.find((s) => s.key === sub)
      if (slot && (admin || p.by === board.me))
        return <AskOrBook key={id + sub} windowChoice={{ p, slot }} />
      return <PollPage key={id} p={p} />
    }
    case 'poll': {
      const p = g.polls?.find((x) => x.id === id && x.starts > board.now)
      return p && (admin || p.by === board.me) ? <AskOrBook key={p.id} p={p} /> : <PollClosed />
    }
    case 'ask': {
      if (id !== 'detail') return <AskOrBook key="new-question" />
      const p = g.polls?.find((x) => x.id === sub && x.starts > board.now)
      return p ? <Question key={p.id} p={p} /> : <PollClosed />
    }
    case 'book':
      return <BookingPage />
    case 'history':
      if (admin || g.settings.history) return <HistoryPage key={id} />
      break
    case 'stats':
      if (!id && !g.games.some((q) => confirmed(q, board.now) && q.slots.includes(board.me)))
        return <FirstStats />
      return <Stats tab={id} />
    case 'player':
      if (player(g, id)) return <Stats tab="player" id={id} />
      break
    case 'achievements':
      if (!id && !g.games.some((q) => confirmed(q, board.now) && q.slots.includes(board.me)))
        return <FirstBadges />
      return <Achievements id={id} badge={sub} />
    case 'wrapped':
      return <Wrapped />
    case 'cups':
      if (sub === 'book' && admin) {
        const cup = currentCup(g, board.now)
        if (cup && cup.id === id && cupGames(g, cup).length < cupLength(cup))
          return <BookingPage key={cup.id} cup={cup} />
      }
      if (!id && active(g).length < 3 && !g.cups?.length) return <FirstCup />
      return <Cups id={id} panel={sub} />
    case 'squad':
      if (id === 'safety') return <Safety key={sub} id={sub} />
      if (id === 'report') return <Report key={path} id={sub} photo={path.split('/')[3] === 'photo'} />
      if (id === 'report-organiser') return <Report key={path} id={g.owner} />
      if (id === 'rotation')
        return (
          <>
            <Squad />
            <TurnOrder />
          </>
        )
      if (!id && !g.games.some((m) => confirmed(m, board.now))) return <FirstSquad />
      return <Squad />
    case 'account':
    case 'devices':
    case 'settings':
      return <Account />
    case 'style':
      if (admin) return <SquadStyle />
      break
    case 'organiser':
    case 'admin':
      return <Organiser />
    case 'invite':
      if (admin) return <InviteGate />
      break
    case 'alerts':
      return <Alerts />
    case 'inbox':
      return <Inbox />
  }
  // Never distinguish a private URL from an unknown one. Only use a
  // cancellation that this member can already see in the returned squad.
  const off =
    ['match', 'chat', 'edit', 'receipts'].includes(section) &&
    g.games.find((x) => x.id === id && x.cancelled)
  return (
    <EmptyCourt
      kind={off ? 'cancelled' : 'missing'}
      back={back}
      title={off ? tr('This one’s off.') : tr('That’s gone, or never was.')}
      reason={
        off
          ? [
              [dayTitle(off.day), courtHours(off, true), off.venue, courtLabel(g, off)]
                .filter(Boolean)
                .join(' · ') + '.',
              off.cancelledBy && tr('{0} called it off.', name(g, off.cancelledBy)),
              !off.score && tr('The court itself stays booked with the club.'),
              tr('It won’t count in anyone’s stats.'),
            ]
              .filter(Boolean)
              .join(' ')
          : tr('The page has moved, or it isn’t yours to see. The link can’t tell us which.')
      }
    >
      <button className="btn primary" onClick={() => go(off ? 'find' : '')}>
        {off ? tr('Find another night') : tr('Go Home')}
      </button>
      {off && (
        <button className="btn soft" onClick={() => go('matches')}>
          {tr('See what’s left')}
        </button>
      )}
    </EmptyCourt>
  )
}
// Keep the chat composer and score controls inside the visible space left
// by live connection, update and approval notices. Their copy can wrap.
function useMatchSpace(path: string) {
  const task = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const page = task.current,
      main = page?.parentElement
    if (!page || !main || !/^(match|chat)\//.test(path)) return
    const measure = () => {
      const used = Math.max(
        0,
        Math.ceil(page.getBoundingClientRect().top - main.getBoundingClientRect().top),
      )
      page.style.setProperty('--match-notices', used + 'px')
    }
    const resize = new ResizeObserver(measure)
    const observe = () => {
      resize.disconnect()
      for (const strip of main.children) {
        if (strip === page) break
        resize.observe(strip)
      }
      measure()
    }
    const changes = new MutationObserver(observe)
    changes.observe(main, { childList: true })
    observe()
    return () => {
      changes.disconnect()
      resize.disconnect()
      page.style.removeProperty('--match-notices')
    }
  }, [path])
  return task
}
// An in-page player link should not throw away an unsaved form, a comparison or
// the current Cup preview. Keep one source page for this member only. Hidden
// Activity content stops effects and can't be focused or read by assistive tech.
// It stays in the DOM. Scope :has() rules that shape the header or dock to
// the current section so a hidden Cup, score or chat never hides player tools.
function ClubPage() {
  const session = useClub()
  const { path } = session
  const task = useMatchSpace(path)
  const profile = path.startsWith('player/')
  // Keep typed results searches in this player's in-memory view. Opening a
  // match and going back should not lose the filters or expose them in a URL.
  const archive = useState<ArchiveSearch[0]>({ query: '' })
  const [source, setSource] = useState(path)
  if (!profile && source !== path) setSource(path)
  const keepSource =
    profile &&
    /^(cups|book|rematch|edit|history|devices|settings|account|admin|stats|find|style|wrapped|achievements|ask|poll|matches|match|chat|receipts|squad)(\/|$)/.test(
      source,
    )
  const primary = keepSource ? source : path
  return (
    <>
      <Activity
        key={
          ['admin/setup', 'admin/zone', 'organiser/setup', 'organiser/zone'].includes(primary)
            ? 'admin/setup'
            : primary.startsWith('admin/members')
              ? 'admin/members'
              : primary.split('/')[0] === 'style'
                ? 'studio'
                : ['account', 'settings'].includes(primary.split('/')[0])
                  ? 'account'
                  : primary === 'rotation'
                    ? ''
                    : primary === 'matches/rotation'
                      ? 'matches'
                      : primary.startsWith('squad/')
                        ? 'squad'
                        : primary.startsWith('matches/results')
                          ? 'matches/results'
                          : primary.split('/')[0] === 'wrapped'
                            ? 'wrapped'
                            : primary.split('/')[0] === 'achievements'
                              ? 'achievements'
                              : primary.split('/')[0] === 'stats'
                                ? 'stats'
                                : primary
                                    .replace(/^(match\/[^/]+\/share[^/]*)\/style$/, '$1')
                                    .replace(/^(receipts\/[^/]+)\/[^/]+$/, '$1')
        }
        mode={keepSource ? 'hidden' : 'visible'}
      >
        <Session.Provider value={keepSource ? { ...session, path: primary } : session}>
          <div className="app-section" ref={task}>
            <Content archive={archive} />
          </div>
        </Session.Provider>
      </Activity>
      {keepSource && (
        <div className="app-section" key={path}>
          <Content archive={archive} />
        </div>
      )}
    </>
  )
}
function pageHeading() {
  return Array.from(document.querySelectorAll<HTMLElement>('main .app-section h1')).find(
    (h) => h.getClientRects().length,
  )
}
export default function Club(props: ClubProps) {
  useCourtPrompt(props)
  const desk = useWidth(1080)
  const { board, path, run, status } = props,
    { group: g, me, now } = board,
    admin = g.owner === me
  const dark = useTheme()
  const { decide, question } = useDecision(JSON.stringify([g.id, me, path]))
  const [undo, offerUndo] = useState<Reversal>()
  // Keep the recovery reminder off the entire first visit, including the
  // first trip Home after a reply. A new page load starts the next visit.
  const [arriving] = useState(path === 'start')
  const [revealed, didReveal] = useState(false)
  const [busy, setBusy] = useState(false),
    saving = useRef(false)
  const [flying, setDraw] = useState<{ r: RecordOfDraw; offset: number; live?: boolean }>()
  const [msg, setMsg] = useState<{
    s: string
    bad: boolean
    path: string
    simulatedCup?: boolean
    editor?: DraftEditor
  }>()
  const drafts = useRef({ profile: 0, prefs: 0 })
  const [preferences, prefs] = useState(() => ({
    quiet: stash('quiet') === '1',
    sound: stash('sound') === '1',
  }))
  const base = props.demo ? 'demo' : 's/' + g.id,
    [section, panel, detail] = path.split('/')
  // Keep ceremonies queued, including a server-side result claim, until
  // the player is clear of a sensitive conversation or account decision.
  const privatePage =
    section === 'support' ||
    (['account', 'settings', 'devices'].includes(section) &&
      ['pass', 'host', 'help', 'sign-out', 'delete', 'recovery', 'device-add'].includes(panel)) ||
    (section === 'squad' && ['safety', 'report', 'report-organiser'].includes(panel)) ||
    (['admin', 'organiser'].includes(section) && ['reports', 'delete'].includes(panel)) ||
    (section === 'chat' && detail === 'report')
  // Awards open a picture in place. Hold celebrations through both views
  // so a download or a change to the privacy switch cannot be interrupted.
  const sharing =
    (section === 'cups' && ['awards', 'share'].includes(detail)) ||
    (section === 'match' && matchPicture(detail, !!props.demo))
  const voices = useVoices(g, me, preferences.sound, admin && section === 'style', props.loadAudio)
  const lastY = useRef(0)
  const tabOffsets = useRef<Record<string, number>>({})
  const tabKey = [g.id, me].join('/')
  const triggers = useRef(new Map<string, HTMLElement>())
  useEffect(() => {
    const remember = (event: Event) => {
      const button =
        event.target instanceof Element ? event.target.closest('button,a,[role=button]') : null
      takeCoin(button)
      if (button instanceof HTMLElement && button.closest('main')) triggers.current.set(path, button)
    }
    document.addEventListener('click', remember, true)
    return () => document.removeEventListener('click', remember, true)
  }, [path])
  const freshVisit = useRef<string | null>(null)
  const go = useCallback(
    (p = '', options?: { fresh?: boolean }) => {
      freshVisit.current = options?.fresh ? p : null
      if (p === path) {
        window.scrollTo({ top: 0 })
        return
      }
      lastY.current = window.scrollY
      goto(
        base === 'demo' ? (p === 'look' ? 'demo' : 'demo/' + (p || 'home')) : base + (p ? '/' + p : ''),
      )
    },
    [base, path],
  )
  useReturnFromClub(board, path, go)
  const trail = useRef<{ path: string; y: number }[]>([])
  const previous = useRef(path)
  useLayoutEffect(() => {
    const from = previous.current
    const last = trail.current.at(-1)
    const returning = last && last.path === path
    // An edited result can deliberately reopen a previous route with new
    // content. Its old scroll offset and trigger no longer describe the page.
    const fresh = freshVisit.current === path
    freshVisit.current = null
    if (fresh) triggers.current.delete(path)
    if (returning) {
      trail.current.pop()
    } else if (from !== path) {
      if (roots.includes(path) && roots.includes(from)) trail.current = []
      else trail.current.push({ path: from, y: lastY.current })
    }
    previous.current = path
    // The table already confirmed the simulation. A quick Skip or reduced
    // motion can show the final award before that notice would time out.
    if (section === 'cups' && detail === 'champions')
      setMsg((prior) => (prior?.simulatedCup ? undefined : prior))
    if (roots.includes(from) && from !== path) {
      tabOffsets.current[from] = lastY.current
      try {
        window.history.replaceState(
          { ...window.history.state, riotTab: tabKey, riotOffsets: tabOffsets.current },
          '',
        )
      } catch {
        /* Local file viewers may not support history state. */
      }
    }
    const remembered =
      window.history.state?.riotTab === tabKey ? window.history.state.riotOffsets?.[path] : 0
    lastY.current = fresh
      ? 0
      : returning
        ? last.y
        : roots.includes(path)
          ? (tabOffsets.current[path] ?? remembered ?? 0)
          : 0
    if (from.split('/')[0] === 'squad' && path.split('/')[0] === 'squad' && !returning)
      lastY.current = window.scrollY
    if (from.split('/')[0] === 'wrapped' && path.split('/')[0] === 'wrapped' && !returning)
      lastY.current = window.scrollY
    if (
      from.split('/')[0] === 'achievements' &&
      path.split('/')[0] === 'achievements' &&
      from.split('/')[1] === path.split('/')[1] &&
      !returning
    )
      lastY.current = window.scrollY
    window.scrollTo(0, lastY.current)
    let reset = 0
    const trigger = triggers.current.get(path)
    if (returning && trigger?.isConnected) {
      reset = requestAnimationFrame(() => {
        if (trigger.isConnected) trigger.focus({ preventScroll: true })
      })
      triggers.current.delete(path)
    }
    const observe = () => {
      lastY.current = window.scrollY
    }
    window.addEventListener('scroll', observe, { passive: true })
    return () => {
      cancelAnimationFrame(reset)
      window.removeEventListener('scroll', observe)
    }
  }, [path, g.id])
  const takeCoin = usePlayerEntry(path, preferences.quiet)
  // Activity keeps the previous screen mounted, so ignore hidden headings.
  const locale = language()
  useLayoutEffect(() => {
    const heading = pageHeading()
    const label =
      section === 'first'
        ? tr('Your first match')
        : nav().find(([route]) => route === path)?.[1] || heading?.textContent || tr('Squad')
    document.title = label + ' · ' + g.name
    return resetTitle
  }, [path, g.name, locale])
  useLayoutEffect(() => {
    const heading = pageHeading()
    if (
      !heading ||
      document.querySelector('dialog[open]') ||
      (heading.closest('.app-section')?.contains(document.activeElement) &&
        document.activeElement?.matches('input, textarea, select'))
    )
      return
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
  }, [path, g.id, me])
  useEffect(() => {
    if (!props.demo) {
      pruneDrafts(g.id, me, g.games, now)
      clearMessages(
        g.id,
        me,
        g.games.filter((m) => m.cancelled || !g.settings.chat).map((m) => m.id),
      )
    }
  }, [g, me, now, !!props.demo])
  const back = () => {
    const [, cup, page] = path.split('/')
    const fresh =
      section === 'alerts' && cup
        ? 'alerts'
        : (section === 'admin' || section === 'organiser') && cup
          ? page && ['members', 'reconnect', 'handover', 'remove'].includes(cup)
            ? 'admin/members'
            : cup === 'zone'
              ? 'admin/setup'
              : cup === 'storage' && page
                ? 'admin/storage'
                : 'admin'
          : (section === 'settings' || section === 'account') && cup
            ? ['photo', 'phrases'].includes(cup)
              ? 'account/profile'
              : cup === 'device-add'
                ? 'account/devices'
                : 'account'
            : section === 'squad' && cup
              ? 'squad'
              : section === 'wrapped' && cup
                ? 'wrapped'
                : section === 'cups' && cup && page
                  ? 'cups/' + cup
                  : section === 'achievements' && cup && page
                    ? 'achievements/' + cup
                    : ''
    go(trail.current.at(-1)?.path ?? fresh)
  }
  const toast = (s: string, bad = false, simulatedCup = false) => {
    setMsg({ s, bad, path, simulatedCup })
    offerUndo(undefined)
  }
  // Each edit retires just this form's receipt, including one still in flight.
  const editDraft: AppState['editDraft'] = (editor) => {
    const version = ++drafts.current[editor]
    setMsg((previous) => (previous?.editor === editor ? undefined : previous))
    return (s) => {
      if (version !== drafts.current[editor]) return false
      setMsg({ s, bad: false, path, editor })
      offerUndo(undefined)
      return true
    }
  }
  useEffect(() => {
    if (props.alreadyJoined) toast(tr('You’re already in {0}.', g.name))
    const original = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => {
      window.history.scrollRestoration = original
    }
  }, [])
  // Keep a background receipt in the write order without disabling the
  // composer. A deliberate action takes the busy lock immediately, then
  // waits for this receipt (including its refresh) before using the revision.
  const receipt = useRef<Promise<void> | undefined>(undefined)
  const send: AppState['send'] = async (body, success, before, handled) => {
    if (saving.current) return
    if (body.op === 'action' && (body.action as Action).type === 'seen') {
      if (receipt.current) return
      const sent = run(body)
      receipt.current = sent.then(
        () => undefined,
        () => undefined,
      )
      try {
        return await sent
      } catch (e) {
        toast(problemText((e as Error).message), true)
      } finally {
        receipt.current = undefined
      }
      return
    }
    saving.current = true
    setBusy(true)
    if (preferences.sound) enableSound()
    try {
      if (receipt.current) await receipt.current
      const reply = await run(body, before)
      offerUndo(undefined)
      setMsg(undefined)
      if (reply.signedOut && !props.demo) endEdits(g.id, me)
      const action = body.op === 'action' ? (body.action as Action) : undefined
      const cue = action && actionCue(action)
      const voiced =
        cue && voices.play(cue, undefined, action?.type === 'react' ? action.emoji : undefined)
      if (success && (typeof success === 'string' || success())) {
        if (typeof success === 'string') toast(success)
        if (preferences.sound && !voiced) ping()
      }
      return reply
    } catch (e) {
      if (!handled?.(e)) toast(problemText((e as Error).message), true)
    } finally {
      saving.current = false
      setBusy(false)
    }
  }
  const move: AppState['move'] = async (action, success) => send({ op: 'action', action }, success)
  const demo: AppState['demo'] = props.demo
    ? (cmd, id) => {
        try {
          props.demo!(cmd, id)
          if (cmd === 'decade') toast(tr('944 more results. Still calling it a friendly?'))
          const simulatedCup = cmd === 'cup' || cmd === 'round'
          if (simulatedCup || cmd === 'approve') toast(tr('Demo results updated'), false, simulatedCup)
          if (cmd === 'reset') toast(tr('Fresh demo ready'))
        } catch (e) {
          toast(problemText((e as Error).message), true)
        }
      }
    : undefined
  const pref: AppState['pref'] = (key, value) => {
    if (key === 'dark') {
      changeTheme(value)
      return
    }
    stash(key, value ? '1' : '0')
    prefs((prev) => ({ ...prev, [key]: value }))
    if (key === 'sound' && value) {
      enableSound()
      ping(true)
    }
  }
  const played = useRef<Set<string> | undefined>(undefined)
  useEffect(() => {
    const records = !props.demo
      ? board.latestDraw
        ? [board.latestDraw]
        : []
      : g.games
          .filter((m) => !m.cancelled && !m.score)
          .flatMap((m) => m.records)
          .filter(
            (r) =>
              ['lottery', 'shuffle', 'mix', 'closer'].includes(r.kind) ||
              (r.kind === 'rotation' && !!r.queue.length),
          )
          .sort((a, b) => b.at - a.at)
    const r = records.find((x) => played.current && !played.current.has(x.id))
    played.current = new Set(records.map((x) => x.id))
    if (!r || now - r.at > 8000) return
    setDraw({ r, offset: Math.max(0, now - r.at), live: true })
  }, [board.revision])
  const [invite, holdInvite] = useState<import('../shared/protocol').KeyResult>()
  useEffect(() => {
    if (demo) return
    if (!admin || invite?.until !== board.inviteUntil) holdInvite(undefined)
    writeSlate(board, readSlate(board))
  }, [
    board.revision,
    board.inviteUntil,
    admin,
    me,
    g.id,
    board.group.games.some((m) => confirmed(m, now)),
  ])
  const shelf = useOpened(g, me)
  const [dismissedCup, dismissCup] = useState('')
  const winner = !path || path === 'rotation' ? homeChampion(g, now) : undefined
  const cupKey = winner ? 'cup-home/' + [g.id, me, winner.cup].join('/') : ''
  const court = winner && homeGame(g, me, now)
  // Live courts, revealed teams and any score to settle have priority.
  const champion =
    winner &&
    dismissedCup !== cupKey &&
    stash(cupKey) !== '1' &&
    (!court || ['replies', 'five'].includes(gameStage(g, court, me, now)))
      ? {
          ...winner,
          dismiss: () => {
            stash(cupKey, '1')
            dismissCup(cupKey)
            requestAnimationFrame(() => pageHeading()?.focus({ preventScroll: true }))
          },
        }
      : undefined
  const ctx: AppState = {
    shelf,
    champion,
    holdInvite,
    invite: admin && invite?.until === board.inviteUntil ? invite : undefined,
    ...props,
    decide,
    offerUndo,
    ...preferences,
    dark,
    voices,
    demo,
    pref,
    base,
    g,
    admin,
    arriving,
    me,
    now,
    games: history(g, now),
    move,
    send,
    busy,
    toast,
    editDraft,
    go,
    back,
    watched: (r) => rememberDraw(r, board, props.lastRead),
    replay: (r) => {
      if (preferences.sound) enableSound()
      setDraw({ r, offset: 0 })
    },
  }
  const finish = useFinish(
    props,
    !!flying ||
      privatePage ||
      sharing ||
      busy ||
      [
        'first',
        'kickoff',
        'welcome',
        'start',
        'tour',
        'book',
        'edit',
        'style',
        'history',
        'wrapped',
      ].includes(section),
  )
  useEffect(() => {
    if (finish.game) setMsg((previous) => (previous?.bad ? previous : undefined))
  }, [finish.game?.id])
  const unseen = g.notices.filter(shelf.fresh).length
  // A reversal is only valid for the change we made. Never replace a
  // newer squad style or withdraw a different handover.
  useEffect(() => {
    if (!undo) return
    if (undo.type === 'reply') {
      if (
        !replyStillReversible(
          g.games.find((x) => x.id === undo.game),
          undo,
          g.id,
          me,
          now,
        ) ||
        status === 'offline'
      )
        offerUndo(undefined)
      return
    }
    if (
      !admin ||
      (undo.type === 'style'
        ? g.styleAt !== undo.action.stamp || g.name !== undo.action.original
        : board.handover?.to !== undo.player)
    )
      offerUndo(undefined)
  }, [admin, undo, g.styleAt, g.name, board.handover?.to, status, g.games, g.id, me, now])
  const cancelUndo = () => {
    setMsg(undefined)
    offerUndo(undefined)
    props.resetUndo?.discard()
  }
  const revert = async () => {
    if (busy) return
    if (props.resetUndo) props.resetUndo.restore()
    else if (undo?.type === 'reply') {
      if (
        status !== 'offline' &&
        replyStillReversible(
          g.games.find((x) => x.id === undo.game),
          undo,
          g.id,
          me,
          now,
        )
      )
        await send(
          { op: 'action', action: { type: 'answer', game: undo.game, yes: undo.prior } },
          undo.prior ? tr('You’re in!') : tr('Marked unavailable'),
          board.revision,
        )
    } else if (undo?.type === 'style') await move(undo.action, tr('Squad style saved'))
    else if (undo?.type === 'handover' && board.handover?.to === undo.player)
      await send({ op: 'cancel', kind: 'handover' }, tr('Offer cancelled'))
    offerUndo(undefined)
  }
  const notice =
    !finish.game && (undo || props.resetUndo) && !msg?.bad ? (
      <UndoNotice
        label={
          props.resetUndo
            ? tr('Fresh demo ready')
            : undo?.type === 'reply'
              ? undo.current
                ? tr('You’re in!')
                : tr('Marked unavailable')
              : undo?.type === 'style'
                ? tr('Squad style reset')
                : tr('Handover offered')
        }
        undo={revert}
        close={cancelUndo}
        disabled={busy}
      />
    ) : (
      msg &&
      !finish.game && (
        <div role={msg.bad ? 'alert' : 'status'}>
          <button
            type="button"
            className={'toast' + (msg.bad ? ' bad' : '')}
            onClick={() => setMsg(undefined)}
            aria-label={msg.s + ' · ' + tr('Close')}
          >
            {msg.bad ? <CircleAlert aria-hidden="true" /> : <Check aria-hidden="true" />}
            {msg.s}
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )
    )
  const signal = undo ?? msg ?? props.resetUndo
  const feedback = signal && notice && (!msg?.bad || msg.path === path) && (
    <Feedback message={signal} action={!!(undo || props.resetUndo)} close={cancelUndo} bad={msg?.bad}>
      {notice}
    </Feedback>
  )
  if (
    path === 'first/practice' ||
    path === 'first/taste' ||
    (path === 'first/mates' && admin && !demo && !ctx.games.length)
  ) {
    return (
      <Session.Provider value={ctx}>
        {path !== 'first/mates' ? <LocalNight key={path} /> : <Mates />}
      </Session.Provider>
    )
  }
  const gate =
    !demo && (path === 'save-link' || (props.recovery && !props.recovery.creating)) ? (
      <WayBack />
    ) : !admin ? null : path === 'invite' && !desk ? (
      <InviteGate />
    ) : demo ? null : path === 'start/finish' ? (
      <HouseRules />
    ) : path === 'kickoff' || path === 'welcome' ? (
      <Filling />
    ) : null
  if (gate)
    return (
      <Session.Provider value={ctx}>
        {gate}
        {question}
        {feedback}
      </Session.Provider>
    )
  if (path === 'tour' || (path === 'start' && demo))
    return (
      <Session.Provider value={ctx}>
        <Welcome>
          {question}
          {feedback}
        </Welcome>
      </Session.Provider>
    )
  if (path === 'start' && !demo)
    return (
      <Session.Provider value={ctx}>
        <Arrival key={g.id + ':' + me} onPrompt={() => setMsg(undefined)} feedback={feedback} />
        {question}
      </Session.Provider>
    )
  if (path === 'account/court-name')
    return (
      <Session.Provider value={ctx}>
        <div data-theme="day">
          <div
            className={'app door' + (preferences.quiet ? ' reduced' : '')}
            data-section="confirm-name"
            data-moment="agree"
            data-keep=""
          >
            <ConfirmName />
          </div>
        </div>
      </Session.Provider>
    )
  const moment =
    champion || (props.demo && section === 'look')
      ? 'draw'
      : (!path || section === 'first') && !ctx.games.some((n) => n.slots.includes(me))
        ? firstNight(board).moment
        : path === 'achievements' && !ctx.games.some((q) => q.slots.includes(me))
          ? 'draw'
          : (section === 'requests' || section === 'invite') && admin
            ? 'five'
            : stageFor(g, path, me, now)
  return (
    <Session.Provider value={ctx}>
      <div
        data-moment={moment}
        data-section={section || 'home'}
        data-stale={status === 'offline' || undefined}
        data-squad-mark={g.style?.palette}
        className={'app club ' + (dark ? '' : 'day ') + (preferences.quiet ? 'reduced' : '')}
      >
        {(!path || section === 'match') && !dark && (
          <MatchSplash key={tabKey + '/' + path} moment={moment} quiet={preferences.quiet} />
        )}
        {question}
        <div inert={!!flying}>
          <header className="club-header">
            <div className="bounds">
              <span id="screen-name" />
              <div className="squad-top">
                <SquadMark label={g.name} style={g.style} href={'#' + base} />
                <SquadLinks />
              </div>
              <div className="tab-dock">
                <a className="rail-art" href={'#' + base} aria-label={tr('Padel Riot home')}>
                  <img src={sitePrefix + '/wordmark-line-on-dark.svg'} alt="" />
                </a>
                <TabBar section={demo && section === 'look' ? '' : section} />
                <SquadLinks rail />
              </div>
              <div className="head-tools">
                <span id="screen-tools" />
                {demo && showcase && (
                  <a href="#hosting" className="btn primary compact demo-start">
                    {tr('Start free')}
                  </a>
                )}
                {status === 'offline' && (
                  <span className="live-pill offline">
                    <WifiOff size={14} />
                    {tr('Offline')}
                  </span>
                )}
                <button
                  className="icon-btn alarm"
                  aria-label={tr('Notifications, {0} unread', unseen)}
                  onClick={() => go('inbox')}
                >
                  <Bell />
                  {unseen > 0 && (
                    <i aria-hidden className="notice-dot">
                      {unseen}
                    </i>
                  )}
                </button>
                <button
                  className="account-btn"
                  aria-label={tr('My account')}
                  onClick={() => go('account')}
                >
                  <Avatar p={player(g, me)} size={37} />
                </button>
              </div>
            </div>
          </header>
          {feedback}
          <main className="bounds main-body">
            {!standalone && !demo && <HostUpdate />}
            {props.demoBar}
            {demo && (
              <DemoInvitation
                show={
                  revealed ||
                  section === 'wrapped' ||
                  (section === 'match' &&
                    g.games.some((m) => m.id === path.split('/')[1] && confirmed(m, now)))
                }
              />
            )}
            {status === 'offline' && (
              <NetworkStrip updated={props.lastRead ?? board.now} message={props.networkNote} />
            )}
            {!!(
              admin &&
              board.pending.length &&
              !!section &&
              !['admin', 'inbox', 'alerts', 'support', 'invite', 'requests', 'first'].includes(section)
            ) && (
              <button className="hint pending" onClick={() => go('requests')}>
                <MailPlus />
                {phrase('{0} waiting to join · Review requests', board.pending.length)}
              </button>
            )}
            {board.handover?.to === me && path !== 'admin/handover' && (
              <div className="hint">
                {tr('You’ve been offered the organiser role.')}
                <button className="btn primary compact" onClick={() => go('admin/handover')}>
                  {tr('View offer')}
                </button>
              </div>
            )}
            <ReplyStep key={g.id + ':' + me} onPrompt={() => setMsg(undefined)}>
              <ClubPage />
            </ReplyStep>
          </main>
        </div>
        {finish.game && (
          <Finish key={finish.game.id} game={finish.game} more={finish.more} close={finish.close} />
        )}
        {!flying && !finish.game && <FormHint />}
        <Unlock
          result={finish.game?.id}
          key={g.id + ':' + me}
          paused={
            !!flying ||
            privatePage ||
            sharing ||
            finish.holding ||
            !!champion ||
            (section === 'cups' && detail === 'champions') ||
            !!msg ||
            ['book', 'chat', 'edit', 'wrapped', 'style', 'history'].includes(section)
          }
        />
        {flying && (
          <Draw
            key={flying.r.id}
            record={flying.r}
            offset={flying.offset}
            live={flying.live}
            close={() => {
              ctx.watched(flying.r)
              didReveal(true)
              setDraw(undefined)
            }}
          />
        )}
      </div>
    </Session.Provider>
  )
}
