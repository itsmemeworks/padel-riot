import { unopened } from './matchReveal'
import { quantity } from './quantities'
import {
  useState,
  useRef,
  useMemo,
  useEffect,
  useLayoutEffect,
  type ReactNode,
  type KeyboardEvent,
} from 'react'
import {
  CalendarSearch,
  Check,
  ChevronRight,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  Upload,
  X,
  ArrowRight,
} from 'lucide-react'
import { useClub } from './context'
import {
  active,
  available,
  confirmed,
  hasTwoScores,
  counts,
  courtLabel,
  pretty,
  name,
  player,
  scoreLine,
  startLabel,
  upcoming,
  type Game,
  type ID,
  type Poll,
} from './display'
import { locale, tr, phrase } from './language'
import { rotation } from '../shared/rotation'
import { resultText, scoredGames, type ScoreView, type ScoreOrder } from '../shared/results'
import { windowResults } from '../shared/windows'
import { PlayerLink, PlayerNames } from './PlayerLink'
import { NightSheet } from './NightSheet'
import { CourtScene, useNight } from './NightHero'
import { Stack, Avatar, Select } from './ui'
import { FirstMatches } from './FirstMatch'
import { Proposal } from './Availability'
import { PollPreview, slotTitle } from './FindGame'
import { Nudge } from './MatchActions'
import { RSVP, statusOf, reserveLabel } from './Home'
import { useMediaQuery, useWidth } from './useWidth'
import {
  courts,
  emptyFilters,
  readFilters,
  filterCount,
  refine,
  nightsFor,
  guidesFirstMatch,
  resultAddress,
  type Filters,
  type Ticket,
} from './calendar-list'
import { courtHours, YourTime } from './TimeZone'
import './nights.css'

type Saved = {
  query: string
  batch?: string
  path?: string
  count?: number
  choice?: string
  restore?: boolean
}
export type ArchiveSearch = [Saved, (value: Saved) => void]

function stamp(day: string, format: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale(), { ...format, timeZone: 'UTC' }).format(
    new Date(day + 'T12:00:00Z'),
  )
}

function advance(e: KeyboardEvent) {
  if (
    !['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key) ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.shiftKey
  )
    return
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[data-night]'))
  const pos = items.indexOf(e.target as HTMLButtonElement)
  if (pos < 0) return
  e.preventDefault()
  const i =
    e.key === 'Home'
      ? 0
      : e.key === 'End'
        ? items.length - 1
        : Math.min(items.length - 1, Math.max(0, pos + (e.key === 'ArrowUp' ? -1 : 1)))
  items[i]?.focus({ preventScroll: true })
  items[i]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

function MatchSwitch({ results }: { results: boolean }) {
  const { go } = useClub()
  return (
    <div className="first-switch" role="group" aria-label={tr('Match list')}>
      <button aria-pressed={!results} onClick={() => go('matches')}>
        {tr('Coming up')}
      </button>
      <button aria-pressed={results} onClick={() => go('matches/results')}>
        {tr('Results')}
      </button>
    </div>
  )
}

export function TurnOrder({ m }: { m?: Game }) {
  const { g, go, back, now } = useClub()
  const next = m ?? upcoming(g).find((x) => !x.slots.length && x.starts > now)
  const list = rotation(g, next?.starts)
  const primary = list.find((p) => next?.answers[p.id] === true)
  return (
    <NightSheet title={tr('Who’s next for a rest')} close={back} kind="order-sheet">
      <p>
        {tr(
          'Whoever’s played most since a rest sits out first. Saying you can’t play doesn’t count as a rest.',
        )}
      </p>
      <ol className="turn-order">
        {list.map((p, i) => {
          const reply = next?.answers[p.id]
          const first = p.id === primary?.id
          return (
            <li key={p.id}>
              <button
                data-form-player={p.id}
                className="night-row"
                data-next={first || undefined}
                onClick={() => go('player/' + p.id)}
              >
                <strong>{i + 1}</strong>
                <Avatar p={player(g, p.id)} size={36} decorative />
                <span className="grow">
                  <b>{name(g, p.id)}</b>
                  <small>
                    {p.run
                      ? tr('{0} since a rest', p.run)
                      : p.last
                        ? tr('Sat out last')
                        : tr('Yet to play')}
                  </small>
                </span>
                {next && (
                  <small className={'turn-state' + (reply ? ' in' : '')}>
                    {reply ? tr('In') : reply === false ? tr('Can’t play') : tr('No reply')}
                  </small>
                )}
                <ChevronRight size={16} />
              </button>
            </li>
          )
        })}
      </ol>
      <p>{tr('Level? Whoever last sat out longest ago goes first, then whoever’s played most.')}</p>
    </NightSheet>
  )
}

export function RotationLink({ m }: { m?: Game }) {
  const { go, g, path } = useClub()
  if (active(g).length < 5 && !m) return null
  return (
    <button
      className="night-row turn-shortcut"
      onClick={() =>
        go(
          path === 'squad'
            ? 'squad/rotation'
            : path.startsWith('matches')
              ? 'matches/rotation'
              : path.startsWith('match/')
                ? 'match/' + m?.id + '/rotation'
                : 'rotation',
        )
      }
    >
      <span className="grow">
        <b>{tr('Who’s next for a rest')}</b>
      </span>
      <ChevronRight size={18} />
    </button>
  )
}

function PickTime({ p }: { p: Poll }) {
  const { me, busy, move, status } = useClub()
  return (
    <div className="rsvp">
      {[true, false].map((yes) => (
        <button
          key={String(yes)}
          aria-pressed={p.votes[me] === yes}
          disabled={busy || status === 'offline'}
          onClick={() => {
            if (p.votes[me] !== yes)
              void move(
                { type: 'vote', poll: p.id, yes },
                yes ? tr('I’m free') : tr('Marked unavailable'),
              )
          }}
        >
          {p.votes[me] === yes && <Check size={16} />} {yes ? tr('I can') : tr('I can’t')}
        </button>
      ))}
    </div>
  )
}
function fixturePath(t: Ticket) {
  return (t.kind === 'match' ? 'match/' : t.kind === 'times' ? 'find/' : 'ask/detail/') + t.id
}
function TicketCard({
  t,
  choose,
  chosen,
  wide,
}: {
  t: Ticket
  choose: (id: string) => void
  chosen: boolean
  wide: boolean
}) {
  const { g, go, now, me } = useClub()
  let hue = 'lilac',
    heading,
    sub,
    faces: ID[] = [],
    act: ReactNode
  if (t.kind === 'times') {
    const r = windowResults(g, t.times, now)
    hue = 'orange'
    heading = tr('Which nights?')
    sub =
      tr('{0}’s poll', name(g, t.times.by)) +
      (r.best[0]
        ? ' · ' + slotTitle(r.best[0]) + ' · ' + tr('{0} available', r.best[0].players.length)
        : '')
    faces = active(g)
      .filter((p) => t.times.votes[p.id]?.length)
      .map((p) => p.id)
    act = (
      <button className="ticket-action" onClick={() => go(fixturePath(t))}>
        {tr('Pick times')}
      </button>
    )
  } else if (t.kind === 'ask') {
    const p = t.poll
    faces = active(g)
      .filter((m) => p.votes[m.id] === true)
      .map((p) => p.id)
    heading = p.by === me ? tr('You’re asking') : tr('{0}’s asking', name(g, p.by))
    sub = [startLabel(p), p.venue, tr('No court booked yet'), tr('{0} available', faces.length)]
      .filter(Boolean)
      .join(' · ')
    act = <PickTime p={p} />
  } else {
    const m = t.game
    const reserve = reserveLabel(m, me)
    const sealed = unopened(m, me, now)
    const cup = g.cups.find((c) => c.id === m.cup)
    const yes = available(g, m),
      cap = m.secondCourt ? 8 : 4
    const full = !m.slots.length && yes.length > cap
    hue = m.score ? 'lime' : full ? 'pink' : cup ? 'violet' : 'lilac'
    heading = m.score
      ? hasTwoScores(m, now)
        ? tr('Two scores. One match.')
        : scoreLine(m.score).replaceAll('  ', ', ') + '?'
      : full
        ? cap === 4 && yes.length === 5
          ? tr('Five for four places')
          : tr('{0} in. {1} places.', yes.length, cap)
        : reserve?.title || cup?.title || statusOf(g, m, me, now)
    sub = [
      startLabel(m),
      m.venue,
      courtLabel(g, m),
      m.score
        ? statusOf(g, m, me, now)
        : full
          ? cup?.title
          : m.slots.length
            ? ''
            : tr('{0} available', yes.length),
    ]
      .filter(Boolean)
      .join(', ')
    faces = sealed ? [] : m.slots.length ? m.slots.filter(Boolean) : yes
    act =
      sealed && !reserve ? (
        <button className="ticket-action" onClick={() => go(fixturePath(t))}>
          {tr('Watch the draw')}
        </button>
      ) : m.score ? (
        <button className="ticket-action" onClick={() => go(fixturePath(t))}>
          {m.slots.includes(me) ? tr('Check it') : tr('Open the match')}
        </button>
      ) : m.answers[me] !== undefined || m.paired || m.starts <= now ? (
        <button className="ticket-mark" onClick={() => go(fixturePath(t))}>
          {reserve ? (
            reserve.detail
          ) : m.answers[me] === true ? (
            <>
              <Check />
              {tr('You’re in')}
            </>
          ) : m.answers[me] === false ? (
            tr('Can’t play')
          ) : (
            tr('Open the match')
          )}
        </button>
      ) : (
        <RSVP m={m} compact ticket />
      )
  }
  const click = () => go(fixturePath(t))
  const span = t.kind === 'times' && t.times.to !== t.day
  const end = t.kind === 'times' ? t.times.to : t.day
  const day = (s: string) => stamp(s, { weekday: 'short' })
  return (
    <article className={'night-ticket-row t-' + hue} data-picked={(wide && chosen) || undefined}>
      <button
        className="ticket-top"
        data-night={t.id}
        onClick={click}
        onFocus={() => choose(t.id)}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') choose(t.id)
        }}
      >
        <span
          className="ticket-day"
          aria-label={span ? pretty(t.day) + ' – ' + pretty(end) : pretty(t.day)}
        >
          <b>
            {Number(t.day.slice(-2))}
            {span && '–' + Number(end.slice(-2))}
          </b>
          <small>{span ? day(t.day) + ' – ' + day(end) : day(t.day)}</small>
        </span>
        <span className="grow">
          <strong>{heading}</strong>
          <small>{sub}</small>
          {t.kind !== 'times' && <YourTime b={t.kind === 'ask' ? t.poll : t.game} />}
        </span>
        <ChevronRight size={18} />
      </button>
      <div className="ticket-foot">
        <Stack g={g} list={faces} limit={6} size={34} />
        {act}
      </div>
    </article>
  )
}

function ScoreSides({ m, summary = false }: { m: Game; summary?: boolean }) {
  const { g, now } = useClub()
  const disputed = hasTwoScores(m, now)
  const score = disputed ? undefined : m.score
  const win = score && counts(score).winner
  return (
    <div className="set-lines">
      {summary && disputed && <strong>{tr('Two scores. One match.')}</strong>}
      {[0, 1].map((n) => {
        const pair = m.slots.slice(n * 2, n * 2 + 2)
        return (
          <div className="set-side" data-won={n === win || undefined} key={n}>
            <Stack g={g} list={pair} size={20} />
            <span className="grow">{pair.map((id) => name(g, id)).join(' & ')}</span>
            {score?.sets.map((s, i) => (
              <b key={i}>{s[n]}</b>
            ))}
          </div>
        )
      })}
    </div>
  )
}
function Brief({ m }: { m: Game }) {
  const { g, go, now, me, games } = useClub()
  const { headline, declined, unanswered, bench } = useNight(m)
  const old = !!m.score,
    final = old && confirmed(m, now)
  const included = m.slots.includes(me)
  const sides = [m.slots.slice(0, 2), m.slots.slice(2, 4)]
  const match = 'match/' + m.id
  const win = old ? counts(m.score!).winner : -1
  return (
    <aside className="night-brief night-panel">
      <h2>
        {final && win >= 0
          ? tr('{0} and {1} took it.', name(g, sides[win][0]), name(g, sides[win][1]))
          : headline}
      </h2>
      <CourtScene m={m} />
      {old && <ScoreSides m={m} />}
      <button className="night-row" onClick={() => go(match)}>
        <MapPin />
        <span className="grow">
          <b>{[m.venue, courtLabel(g, m)].filter(Boolean).join(', ')}</b>
          <small>
            {pretty(m.day, true)} · {courtHours(m)}
          </small>
        </span>
        <ChevronRight />
      </button>
      {old ? (
        sides.map((pair, i) => {
          const together = games.filter(
            (x) =>
              pair.every((id) => x.slots.includes(id)) &&
              Math.floor(x.slots.indexOf(pair[0]) / 2) === Math.floor(x.slots.indexOf(pair[1]) / 2),
          )
          const wins = together.filter(
            (x) => counts(x.score!).winner === Math.floor(x.slots.indexOf(pair[0]) / 2),
          ).length
          return (
            <div className="night-row" key={i}>
              <span>
                <PlayerNames ids={pair} />
                {!!together.length && (
                  <small>{quantity('{0} wins from {1} together.', wins, together.length)}</small>
                )}
              </span>
            </div>
          )
        })
      ) : (
        <>
          {!!unanswered.length && (
            <div className="night-row">
              <span className="grow">
                <b>{tr('Still to reply')}</b> <PlayerNames ids={unanswered.map((p) => p.id)} />
              </span>
            </div>
          )}
          <Nudge m={m} />
          {!!declined.length && (
            <div className="night-row">
              <span className="grow">
                <b>{tr('Can’t play')}</b> <PlayerNames ids={declined.map((p) => p.id)} />
              </span>
            </div>
          )}
          {bench && (
            <div className="night-row">
              {phrase('{0}’s due a rest.', <PlayerLink inSentence id={bench.id} />)}
            </div>
          )}
          <RotationLink m={m} />
        </>
      )}
      <button className="btn soft" onClick={() => go(match)}>
        {final ? tr('Open the result') : old && included ? tr('Check it') : tr('Open the match')}
      </button>
    </aside>
  )
}
function AddNight() {
  const { go } = useClub()
  return (
    <div className="calendar-add">
      <button className="btn primary" onClick={() => go('find')}>
        <CalendarSearch />
        {tr('Find a night')}
      </button>
      <button className="btn soft" onClick={() => go('book')}>
        <Plus />
        {tr('Got a court')}
      </button>
    </div>
  )
}

function DateBook() {
  const { path, g, now, go } = useClub()
  const [choice, choose] = useState('')
  const list = nightsFor(g, now)
  const first = list.find((t) => t.id === choice) || list[0]
  const wide = useWidth(1180)
  const portrait = useMediaQuery(
    '(min-width: 700px) and (max-width: 1079px) and (orientation: portrait)',
  )
  const due = list.filter((t) => t.kind === 'match' && !!t.game.score).length
  const soon = list.length - due
  const label = due
    ? due === 1 && soon === 3
      ? tr('One to settle. Three to come.')
      : tr('{0} to settle. {1} to come.', due, soon)
    : soon === 4
      ? tr('Four nights on the go.')
      : soon === 1
        ? tr('One night on the go.')
        : soon
          ? tr('{0} nights on the go.', soon)
          : tr('Nobody’s booked a court.')
  return (
    <div className="night-book">
      <div className="dates-list">
        <header className="date-heading">
          <h1 className="night-shout">{label}</h1>
          <MatchSwitch results={false} />
          <AddNight />
        </header>
        <div className="calendar-feed" onKeyDown={advance}>
          {list.map((t) => (
            <TicketCard key={t.id} t={t} choose={choose} chosen={t.id === first?.id} wide={wide} />
          ))}
        </div>
        <div className="calendar-extras">
          <button className="plain" onClick={() => go('ask')}>
            {tr('Who’s free?')}
          </button>
          <RotationLink m={first?.kind === 'match' ? first.game : undefined} />
        </div>
      </div>
      {(wide || portrait) &&
        first &&
        (first.kind === 'match' ? (
          <Brief m={first.game} />
        ) : (
          <aside className="night-brief">
            {first.kind === 'ask' ? <Proposal p={first.poll} /> : <PollPreview p={first.times} />}
          </aside>
        ))}
      {path === 'matches/rotation' && <TurnOrder />}
    </div>
  )
}

function Limits({
  initial,
  source,
  apply,
  index,
}: {
  initial: Filters
  source: Game[]
  apply: (choice: Filters) => void
  index: Map<string, string>
}) {
  const { g, now, me, back } = useClub()
  const [d, pick] = useState(initial)
  const list = refine(source, d, me, now, g.settings.timeZone, index)
  const people = g.players.filter((p) => !p.retired || source.some((m) => m.slots.includes(p.id)))
  const years = [...new Set(source.map((m) => m.day.slice(0, 4)))].sort().reverse()
  const places = [...courts(g).keys()].sort((a, b) => a.localeCompare(b, locale()))
  const options = (prop: 'year' | 'venue', values: string[][]) => (
    <div className="filter-choices">
      {values.map(([value, label]) => (
        <button
          type="button"
          key={value}
          aria-pressed={d[prop] === value}
          onClick={() => pick({ ...d, [prop]: value })}
        >
          {label}
        </button>
      ))}
    </div>
  )
  return (
    <NightSheet
      title={tr('Find a match')}
      close={back}
      kind="night-filters"
      foot={
        <>
          <button className="btn primary" onClick={() => apply(d)}>
            {list.length === 1 ? tr('Show 1 match') : tr('Show {0} matches', list.length)}
          </button>
          <button className="btn soft" onClick={() => pick({ ...emptyFilters, batch: d.batch })}>
            {tr('Clear them all')}
          </button>
        </>
      }
    >
      <fieldset>
        <legend>{tr('Who played')}</legend>
        <div className="face-choice">
          {people.map((p) => {
            const active = d.people.includes(p.id)
            return (
              <button
                aria-pressed={active}
                key={p.id}
                onClick={() =>
                  pick({
                    ...d,
                    people: active ? d.people.filter((x) => x !== p.id) : [...d.people, p.id],
                  })
                }
              >
                <Avatar p={p} size={40} decorative />
                {p.id === me ? tr('You') : name(g, p.id)}
              </button>
            )
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend>{tr('When')}</legend>
        {options('year', [
          ['all', tr('Any time')],
          ...years.map((y) => [y, y]),
          ['recent', tr('Last 30 days')],
        ])}
      </fieldset>
      <fieldset>
        <legend>{tr('Where')}</legend>
        {options('venue', [['', tr('Anywhere')], ...places.map((s) => [s, s])])}
      </fieldset>
      <div className="date-advanced">
        <b>{tr('Score status')}</b>
        <Select
          label={tr('Score status')}
          value={d.view}
          options={[
            ['confirmed', tr('Confirmed')],
            ['all', tr('All scores')],
            ['review', tr('In review')],
            ['correction', tr('Corrections')],
            ['imported', tr('Imported')],
          ]}
          onChange={(v) => pick({ ...d, view: v as ScoreView })}
        />
        <b>{tr('Result order')}</b>
        <Select
          label={tr('Result order')}
          value={d.order}
          options={[
            ['newest', tr('Newest first')],
            ['oldest', tr('Oldest first')],
            ['closest', tr('Closest scores')],
            ['most', tr('Most games')],
          ]}
          onChange={(order) => pick({ ...d, order: order as ScoreOrder })}
        />
      </div>
    </NightSheet>
  )
}
function yourScore(m: Game, me: ID, now: number) {
  if (!confirmed(m, now)) return '?'
  if (!m.slots.includes(me)) return ''
  const w = counts(m.score!).winner
  return w === -1 ? 'D' : w === Math.floor(m.slots.indexOf(me) / 2) ? 'W' : 'L'
}

function Monthly({
  rows,
  month,
  choose,
  selected,
  open,
}: {
  rows: Game[]
  month: string
  choose: (m: Game) => void
  selected?: ID
  open: (m: Game) => void
}) {
  const { g, me, now } = useClub()
  const mine = rows.filter((m) => m.slots.includes(me)).length
  const text = rows.length === 1 ? tr('1 match') : quantity('{0} matches', rows.length)
  const outcomes = { W: tr('Won'), L: tr('Lost'), D: tr('Draw'), '?': tr('In review'), '': '' }
  return (
    <section className="night-month">
      {month && (
        <div className="month-label">
          <h2>{month}</h2>
          <small>
            {mine !== rows.length
              ? tr('{0}, {1} yours', text, mine)
              : mine === 1
                ? tr('You’ve played {0} match.', mine)
                : tr('{0}, all yours', text)}
          </small>
        </div>
      )}
      <div className="set-list">
        {rows.map((m) => {
          const out = yourScore(m, me, now)
          return (
            <button
              key={m.id}
              className="set-row match-target"
              data-night={m.id}
              aria-current={selected === m.id || undefined}
              onFocus={() => choose(m)}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') choose(m)
              }}
              onClick={() => open(m)}
            >
              <span className="ticket-day">
                <b>{Number(m.day.slice(-2))}</b>
                <small>
                  {stamp(m.day, month ? { weekday: 'short' } : { month: 'short', year: '2-digit' })}
                </small>
              </span>
              <ScoreSides m={m} summary />
              <span className="set-outcome" data-end={out}>
                {out}
              </span>
              <span className="date-sr">
                {stamp(m.day, { dateStyle: 'full' })} · {m.venue} {courtLabel(g, m)} {outcomes[out]}
                {m.imported && <span>{tr('Imported')}</span>}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function Scores({ archive }: { archive: ArchiveSearch }) {
  const { g, me, go, now, path, admin } = useClub()
  const wide = useWidth(1180)
  const input = useRef<HTMLInputElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const load = useRef<HTMLButtonElement>(null)
  const [last, save] = archive
  const reading = path.startsWith('matches/results/filter')
  const original = useMemo(() => readFilters(g, path), [path, g.games, g.players])
  const { batch } = original
  const query = last.batch === batch ? last.query : ''
  const f = {
    ...original,
    query,
    view: path.startsWith('matches/review') ? ('review' as const) : original.view,
  }
  const count = filterCount(f)
  const restored = last.path === path
  const [focus, setFocus] = useState(restored ? last.choice : '')
  const [n, more] = useState(
    restored
      ? last.count || 24
      : Math.min(24 * Number(path.split('/')[5] || 1) || 24, Math.max(g.games.length, 24)),
  )
  const source = useMemo(
    () => scoredGames(g).filter((m) => !batch || m.importBatch === batch),
    [g.games, batch],
  )
  const language = locale()
  const searching = !!query.trim()
  const index = useMemo(() => {
    const text = new Map<string, string>()
    if (!searching) return text
    const full = new Intl.DateTimeFormat(language, { dateStyle: 'full', timeZone: 'UTC' })
    const short = new Intl.DateTimeFormat(language, {
      month: 'short',
      weekday: 'short',
      timeZone: 'UTC',
    })
    for (const m of source) {
      const date = new Date(m.day + 'T12:00:00Z')
      text.set(m.id, resultText(g, m, full.format(date) + ' ' + short.format(date), courtLabel(g, m)))
    }
    return text
  }, [source, language, searching, g.players])
  const list = refine(source, f, me, now, g.settings.timeZone, index)
  const skip = Math.max(n, 24)
  const rows = list.slice(0, skip)
  const selected = rows.find((m) => m.id === focus) || rows[0]
  const next = () => more((total) => Math.min(list.length, total + 24))
  const key = resultAddress(g, f)
  useLayoutEffect(() => {
    const button = load.current
    if (!button || reading || !('IntersectionObserver' in window)) return
    // A queued intersection can arrive after disconnect, even when the new
    // search has exactly as many results and reuses the same button.
    let listening = true
    const obs = new IntersectionObserver(
      ([e]) => {
        if (!listening || !e.isIntersecting || load.current !== button) return
        listening = false
        obs.disconnect()
        more((total) => (total === skip ? Math.min(list.length, skip + 24) : total))
      },
      { rootMargin: '0px 0px 64px' },
    )
    obs.observe(button)
    return () => {
      listening = false
      obs.disconnect()
    }
  }, [skip, reading, list.length, key, query])
  useEffect(() => {
    if (reading) return
    function jump(e: globalThis.KeyboardEvent) {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.defaultPrevented ||
        document.querySelector('dialog[open]')
      )
        return
      if (
        e.target instanceof Element &&
        e.target.closest('input,textarea,select,[contenteditable=true]')
      )
        return
      if (e.key === '/') {
        e.preventDefault()
        input.current?.focus({ preventScroll: true })
        input.current?.scrollIntoView({ block: 'center', behavior: 'instant' })
      }
    }
    document.addEventListener('keydown', jump)
    return () => document.removeEventListener('keydown', jump)
  }, [reading])
  useLayoutEffect(() => {
    if (!reading && last.restore && last.path === path) {
      const target = [...(root.current?.querySelectorAll<HTMLButtonElement>('[data-night]') ?? [])].find(
        (x) => x.dataset.night === last.choice,
      )
      const id = requestAnimationFrame(() => {
        target?.focus({ preventScroll: true })
        save({ ...last, restore: false })
      })
      return () => cancelAnimationFrame(id)
    }
  }, [path, reading])
  const update = (v: Filters) => {
    const path = resultAddress(g, v)
    setFocus('')
    more(24)
    save({ query: v.query, batch: v.batch, path })
    go(path)
  }
  const search = (query: string) => {
    save({ query, batch, path })
    more(24)
    setFocus('')
  }
  const open = (m: Game) => {
    save({ query, batch, path, choice: m.id, count: skip, restore: true })
    go('match/' + m.id)
  }
  const chips: Array<[Filters['quick'], string, string?]> = [
    ['all', tr('Everything')],
    ['mine', tr('I played')],
    ['won', tr('I won')],
    ['lost', tr('I lost')],
  ]
  const partner =
    f.partner ||
    source
      .find((m) => m.slots.includes(me) && confirmed(m, now))
      ?.slots.find((id, i, a) => id !== me && Math.floor(i / 2) === Math.floor(a.indexOf(me) / 2))
  if (partner) chips.push(['with', tr('With {0}', name(g, partner)), partner])
  const grouped = f.order === 'oldest' || f.order === 'newest'
  const many = source[0]?.day.slice(0, 4) !== source.at(-1)?.day.slice(0, 4)
  const months = new Map<string, Game[]>()
  for (const m of rows) {
    const month = grouped ? m.day.slice(0, 7) : ''
    if (!months.has(month)) months.set(month, [])
    months.get(month)!.push(m)
  }
  const matchCount = list.length
  const heading =
    !matchCount && source.length
      ? tr('Never happened.')
      : f.view === 'review' && matchCount === 1
        ? tr('One still to agree.')
        : f.quick === 'mine'
          ? quantity('You’ve played {0}.', matchCount)
          : f.quick === 'won'
            ? quantity('You’ve won {0}.', matchCount)
            : f.quick === 'lost'
              ? quantity('You’ve lost {0}.', matchCount)
              : f.quick === 'with'
                ? tr('You and {0}: {1}.', name(g, f.partner), matchCount)
                : f.view === 'review' || f.view === 'correction'
                  ? tr('In review')
                  : matchCount === 96
                    ? tr('Ninety-six played.')
                    : matchCount
                      ? quantity('{0} played.', matchCount)
                      : tr('The evidence goes here.')
  return (
    <div className="night-book past-book">
      <div className="dates-list">
        <header className="date-heading">
          <h1 className="night-shout">{heading}</h1>
          <MatchSwitch results />
        </header>
        {batch && (
          <div className="import-result">
            <b>
              {phrase(
                'This import · {0} {1}',
                source.length,
                source.length === 1 ? tr('result') : tr('results'),
              )}
            </b>
            <button className="plain" onClick={() => update(emptyFilters)}>
              {tr('Show all results')}
            </button>
          </div>
        )}
        <div className="find-night archive-bar">
          <div className="archive-field">
            <Search size={19} />
            <input
              type="search"
              aria-label={tr('Search results')}
              ref={input}
              placeholder={tr('A name, a club, a score')}
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  root.current?.querySelector<HTMLButtonElement>('[data-night]')?.focus()
                }
              }}
            />
            {query ? (
              <button
                className="icon-btn"
                aria-label={tr('Clear search')}
                onClick={() => {
                  search('')
                  input.current?.focus()
                }}
              >
                <X size={18} />
              </button>
            ) : wide ? (
              <kbd>/</kbd>
            ) : null}
          </div>
          <button
            className="round-filters"
            aria-label={tr('More filters')}
            onClick={() => go(resultAddress(g, f, true))}
          >
            <SlidersHorizontal />
            {!!count && <span>{count}</span>}
          </button>
          <small className="date-sr" role="status">
            {matchCount ? tr('{0} of ', '1–' + rows.length) : ''}
            {matchCount.toLocaleString(language)} {matchCount === 1 ? tr('result') : tr('results')}
          </small>
        </div>
        <div className="quick-picks">
          {chips.map(([quick, label, partner]) => (
            <button
              key={quick}
              aria-pressed={f.quick === quick && f.view !== 'review'}
              onClick={() =>
                update({
                  ...f,
                  quick,
                  partner: partner || '',
                  view: f.view === 'review' ? 'confirmed' : f.view,
                })
              }
            >
              {label}
            </button>
          ))}
          {source.some((m) => !confirmed(m, now)) && (
            <button
              className="pending-dates"
              aria-pressed={f.view === 'review'}
              onClick={() =>
                update({ ...f, view: f.view === 'review' ? 'confirmed' : 'review', quick: 'all' })
              }
            >
              {tr('Still to agree')}
              <ArrowRight size={18} />
            </button>
          )}
          {(count > 0 || !!query) && (
            <button className="clear-dates" onClick={() => update({ ...emptyFilters, batch })}>
              <X size={16} />
              {tr('Clear filters')}
            </button>
          )}
        </div>
        {rows.length === 0 && (
          <div className="night-panel stack">
            <b>{source.length ? tr('No matches found.') : tr('No confirmed results yet.')}</b>
            {!!source.length && (
              <button className="btn soft" onClick={() => update({ ...emptyFilters, batch })}>
                {tr('Clear them all')}
              </button>
            )}
          </div>
        )}
        <div className="past-feed" onKeyDown={advance} ref={root}>
          {[...months].map(([month, rows]) => (
            <Monthly
              key={month}
              rows={rows}
              month={
                month
                  ? stamp(month + '-01', {
                      month: 'long',
                      year: many || !!batch ? 'numeric' : undefined,
                    })
                  : ''
              }
              choose={(m) => setFocus(m.id)}
              selected={wide ? selected?.id : undefined}
              open={open}
            />
          ))}
        </div>
        {(admin || g.settings.history) && active(g).length >= 4 && (
          <button className="btn soft past-link" onClick={() => go('history')}>
            <Upload />
            {tr('Bring in old results')}
          </button>
        )}
        {rows.length < matchCount && (
          <button ref={load} className="btn soft" onClick={next}>
            {tr('Load more')}
          </button>
        )}
      </div>
      {wide && selected && <Brief m={selected} />}
      {reading && <Limits key={key} initial={f} source={source} index={index} apply={update} />}
    </div>
  )
}
export function Matches({ archive }: { archive: ArchiveSearch }) {
  const { g, now, path } = useClub()
  const scoring = path.startsWith('matches/results') || path.startsWith('matches/review')
  if (guidesFirstMatch(g, now, path)) return <FirstMatches results={scoring} />
  return scoring ? <Scores archive={archive} /> : <DateBook />
}
