import { round } from '../shared/play.js'
import { FirstMatch, RivalrySample } from './FirstMatch'
import { ReplyStep, useFirstReply } from './AfterReply'
import { RunWatch } from './RunWatch'
import { nextTarget } from '../shared/badges.js'
import { BadgeArt } from './Prizes'
import { MomentLink } from './MomentLink'
import { ChatButton } from './ChatEntry'
import { PlayerLink, PlayerNames, AdminMark } from './PlayerLink'
import { useState, useMemo } from 'react'
import { findScores, resultText, scoredGames, type ScoreView, type ScoreOrder } from '../shared/results'
import { hello, quip } from './SquadStyle'
import { YourTime, courtHours } from './TimeZone'
import { courtLabel } from './display.js'
import { playerCount, locale, tr, phrase } from './language'
import {
  Activity,
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Shuffle,
  Trophy,
  ThumbsUp,
  Users,
  Zap,
  X,
} from 'lucide-react'
import {
  type Game,
  type ID,
  type Group,
  active,
  available,
  confirmed,
  counts,
  hasFour,
  name,
  player,
  pretty,
  responded,
  scoreLine,
  startLabel,
  upcoming,
} from './display.js'
import { currentCup, cupGames, cupLength, rotation, needsLineup } from '../shared/rotation.js'
import { type Stats, cupPlace, leaderboard, targets } from '../shared/stats.js'
import { useClub } from './context'
import { Avatar, Ball, Stack, FormDots, Meter, Tabs, Select } from './ui.js'
import { Page } from './Club'
import { StartPoll } from './FindGame'
import { openWindows } from '../shared/windows'
import { Availability } from './Availability'
import { openPolls } from '../shared/schedule'

export function statusOf(g: Group, m: Game, me: ID, now: number) {
  if (confirmed(m, now)) return tr('Confirmed')
  if (m.score) return m.review?.change ? tr('Correction') : tr('In review')
  if (me === g.owner && needsLineup(g, m, now)) return tr('Who played?')
  if (m.slots.length && !hasFour(m)) return tr('Needs a reserve')
  if (m.paired && m.starts <= now) return tr('Needs a score')
  if (m.paired) return m.predictions[me] ? tr('Prediction saved') : tr('Predict the score')
  if (hasFour(m)) return tr('Choose teams')
  if (available(g, m).length >= (m.secondCourt ? 8 : 4)) return tr('Draw ready')
  return tr('{0} / {1} replies', responded(g, m), active(g).length)
}
export function RSVP({ m }: { m: Game }) {
  const { decide, me, move, now, busy, g } = useClub()
  const responded = useFirstReply()
  const other = m.session && g.games.find((x) => x.id === m.session?.other)
  const ans = m.answers[me]
  if (m.score || (m.starts <= now && (m.paired || m.starts + m.minutes * 60000 <= now))) return null
  async function vote(yes: boolean) {
    if (ans === yes) return
    if (
      !yes &&
      (m.slots.includes(me) || other?.slots.includes(me)) &&
      !(await decide(
        tr('Give up my place'),
        tr(
          'Give up your place? The next reserve will step in. Rejoining puts you at the back of the queue.',
        ),
      ))
    )
      return
    if (
      await move({ type: 'answer', game: m.id, yes }, yes ? tr('You’re in!') : tr('Marked unavailable'))
    )
      responded(yes)
  }
  return (
    <div className="rsvp">
      <button
        className={'btn ' + (ans === undefined ? 'primary' : 'ghost')}
        aria-pressed={ans === true}
        disabled={busy}
        onClick={() => vote(true)}
      >
        <Check />
        {ans ? tr('You’re in') : tr('I’m in')}
      </button>
      <button
        className="btn ghost"
        aria-pressed={ans === false}
        disabled={busy}
        onClick={() => vote(false)}
      >
        <X />
        {tr('Can’t play')}
      </button>
    </div>
  )
}
export function Result({ m, location = false }: { m: Game; location?: boolean }) {
  const { g, go, me, now } = useClub()
  if (!m.score) return null
  const summary = counts(m.score)
  const ok = confirmed(m, now)
  return (
    <article className="result touch linked-match">
      <button type="button" className="side-by match-target" onClick={() => go('match/' + m.id)}>
        <small>
          {pretty(m.day)} · {m.day.slice(0, 4)}
        </small>
        {!ok ? (
          <span className="flag warn">{statusOf(g, m, me, now)}</span>
        ) : m.cup ? (
          <span className="flag">{tr('Cup')}</span>
        ) : m.imported ? (
          <small>{tr('Imported')}</small>
        ) : (
          <CheckCircle2 size={16} className="good" />
        )}
      </button>
      {location && (
        <small className="archive-place">
          <MapPin aria-hidden size={14} />
          {[m.venue, courtLabel(g, m), m.time].filter(Boolean).join(' · ')}
        </small>
      )}
      {[0, 1].map((i) => (
        <div key={i} className={'score-row ' + (summary.winner === i ? 'win' : '')}>
          <b>
            <PlayerNames ids={m.slots.slice(i * 2, i * 2 + 2)} size={25} />
          </b>
          {m.score!.sets.map((s, j) => (
            <span key={j} className={s[i] > s[1 - i] ? 'better' : ''}>
              {s[i]}
            </span>
          ))}
        </div>
      ))}
    </article>
  )
}
export function Table({
  rows,
  points = false,
  compact = false,
  click,
}: {
  rows: Stats[]
  points?: boolean
  compact?: boolean
  click?: (id: ID) => void
}) {
  const { me, g, go } = useClub()
  const [column, show] = useState('results')
  const margins = points && column === 'diff'
  const delta = (n: number) => (n > 0 ? '+' + n : String(n))
  return (
    <div
      className={
        'leader' +
        (compact ? ' smaller' : '') +
        (points ? ' cup-board' + (margins ? ' margins' : '') : '')
      }
    >
      {points && (
        <Tabs
          value={column}
          label={tr('Standings')}
          onChange={show}
          options={[
            ['results', tr('Results')],
            ['diff', tr('Tie-breaks')],
          ]}
        />
      )}
      <div className="rank-row legend">
        <span>#</span>
        <span>{tr('Player')}</span>
        <span>{tr('P')}</span>
        {points ? (
          margins ? (
            <>
              <span title={tr('Set difference')}>{tr('Sets')} ±</span>
              <span title={tr('Game difference')}>{tr('Games')} ±</span>
            </>
          ) : (
            <>
              <span>{tr('W')}</span>
              <span>{tr('D')}</span>
              <span>{tr('L')}</span>
            </>
          )
        ) : (
          <>
            <span>{tr('W')}</span>
            <span className="extra">{tr('L')}</span>
          </>
        )}
        <span title={points ? undefined : tr('Win rate')}>{points ? tr('Pts') : tr('Win %')}</span>
        <span className="form-head">{tr('Form')}</span>
      </div>
      {rows.map((s, i) => (
        <button
          key={s.id}
          data-form-player={s.id}
          className={'rank-row touch ' + (s.id === me ? 'mine' : '')}
          onClick={() => (click ? click(s.id) : go('player/' + s.id))}
        >
          <span>{points ? (rows.some((p) => p.total) ? cupPlace(rows, i) : '–') : i + 1}</span>
          <span className="person">
            <Avatar p={player(g, s.id)} size={32} decorative />
            <b>
              {name(g, s.id)}
              <AdminMark id={s.id} />
            </b>
            {(points ? cupPlace(rows, i) === 1 && !!s.total : i === 0 && !!s.wins) && (
              <Trophy size={15} />
            )}
          </span>
          <span>{s.total}</span>
          {points ? (
            margins ? (
              <>
                <span>{delta(s.setDiff)}</span>
                <span>{delta(s.gameDiff)}</span>
              </>
            ) : (
              <>
                <span>{s.wins}</span>
                <span>{s.draws}</span>
                <span>{s.losses}</span>
              </>
            )
          ) : (
            <>
              <span>{s.wins}</span>
              <span className="extra">{s.losses}</span>
            </>
          )}
          <b>{points ? s.points : s.total ? s.rate + '%' + (s.total < 5 ? '*' : '') : '—'}</b>
          <FormDots values={s.form} />
        </button>
      ))}
      {!points && rows.some((r) => r.total > 0 && r.total < 5) && (
        <small className="sample-note">* {tr('Provisional · Fewer than 5 matches')}</small>
      )}
    </div>
  )
}
export function Next({ m }: { m: Game }) {
  const { me, g, go, now } = useClub()
  const yes = available(g, m),
    locked = !!m.slots.length,
    list = locked ? m.slots : yes
  return (
    <section className="hero-card">
      <div className="court-art" aria-hidden="true">
        <div className="match-lines" />
      </div>
      <Ball className="hero-ball" />
      <button onClick={() => go('match/' + m.id)} className="hero-open">
        <span className="label">
          <Zap fill="currentColor" />
          {m.starts < now ? tr('On court') : m.cup ? tr('Cup match') : tr('Next match')}
        </span>
        <strong>{pretty(m.day, true)}</strong>
        <span>
          <Clock />
          {courtHours(m)}
        </span>
        <YourTime b={m} />
        <span>
          <MapPin />
          {[m.venue, courtLabel(g, m)].filter(Boolean).join(' · ')}
        </span>
      </button>
      <span className="hero-who">
        {!!list.length && <Stack profiles g={g} list={list} size={32} limit={5} />}
        <b>{locked ? statusOf(g, m, me, now) : tr('{0} of {1} in', yes.length, active(g).length)}</b>
      </span>
      <div className="button-row">
        {m.starts > now && <RSVP m={m} />}
        <button
          className={
            'btn ' +
            (m.answers[me] !== undefined && (locked || yes.length >= (m.secondCourt ? 8 : 4))
              ? 'primary'
              : 'ghost')
          }
          onClick={() => go('match/' + m.id)}
        >
          {me === g.owner && needsLineup(g, m, now) ? (
            <>
              <CalendarCheck />
              {tr('Who played?')}
            </>
          ) : !locked &&
            yes.length >= (m.secondCourt ? 8 : 4) &&
            (m.answers[me] || m.by === me || me === g.owner) ? (
            <>
              <Shuffle />
              {m.secondCourt ? tr('Lock both courts') : tr('Draw the four')}
            </>
          ) : locked && m.paired && m.starts > now && !m.predictions[me] ? (
            tr('Make a prediction')
          ) : (
            tr('View match')
          )}
        </button>
        <ChatButton m={m} hero />
      </div>
    </section>
  )
}
export function RotationBox({ m, full = false }: { m?: Game; full?: boolean }) {
  const { g, go } = useClub()
  const order = rotation(g, m?.starts)
  const scale = Math.max(1, ...order.map((r) => r.run))
  return (
    <section className="card rotation-panel">
      <div className="card-head">
        <h2>
          <RefreshCw />
          {tr('Rotation')}
        </h2>
        {!full && (
          <button className="plain" onClick={() => go('squad')}>
            {tr('All players')}
          </button>
        )}
      </div>
      <p className="explain">
        {phrase('Matches played since the last turn out{0}.', m ? ' ' + tr('before this booking') : '')}
      </p>
      {order.slice(0, full ? undefined : 5).map((r) => (
        <button
          type="button"
          className="rot-row touch"
          data-form-player={r.id}
          key={r.id}
          onClick={() => go('player/' + r.id)}
        >
          <Avatar p={player(g, r.id)} size={30} />
          <b>
            {name(g, r.id)}
            <AdminMark id={r.id} />
          </b>
          <Meter value={r.run / scale} />
          <strong>{r.run}</strong>
        </button>
      ))}
      {full && (
        <p className="explain">
          {tr(
            'The longest run rests first. A “can’t play” reply doesn’t count as a rest. Earlier locked bookings count towards the next rotation.',
          )}
        </p>
      )}
    </section>
  )
}
function HomeVote({ m }: { m: Game }) {
  const { move, busy, go } = useClub()
  // A challenge always opens both versions for comparison. A one-tap vote
  // must never apply to a newer score that arrived after the card rendered.
  const vote = round(m)
  return (
    <section className="home-votes card">
      <Result m={m} location />
      <div className="vote-actions">
        {!m.review?.change && (
          <button
            type="button"
            className="btn primary"
            disabled={busy}
            onClick={() =>
              move({ type: 'approve', game: m.id, change: false, round: vote }, tr('Vote saved'))
            }
          >
            <ThumbsUp />
            {tr('Approve score')}
          </button>
        )}
        <button type="button" className="btn soft" onClick={() => go('match/' + m.id)}>
          {tr('View match')}
        </button>
      </div>
    </section>
  )
}
export function Home() {
  const { g, games, now, me, go, admin, board, demo, arriving } = useClub()
  const [seed, shuffleGreeting] = useState(() => Math.floor(Math.random() * 99999))
  const lines = [
    tr('One more lob. Then you can smash it.'),
    tr('That was going out. Probably.'),
    tr('The glass is on your side. Usually.'),
    tr('Last one in brings the balls.'),
  ]
  const joke = quip(g, me, seed) || lines[seed % lines.length]
  const list = upcoming(g),
    next = list.find((m) => m.starts >= now) || list.at(-1)
  const tasks = g.games.filter(
    (m) =>
      !m.cancelled &&
      ((admin && m.id !== next?.id && needsLineup(g, m, now)) ||
        (m.slots.includes(me) &&
          ((m.score &&
            !confirmed(m, now) &&
            !m.review?.approved.includes(me) &&
            !m.review?.change?.approved.includes(me)) ||
            (!m.score && m.starts < now && m.paired && hasFour(m))))),
  )
  const vote = tasks.find((m) => m.score && m.review && m.slots.includes(me))
  const pending = tasks.filter((m) => m !== vote)
  const rows = leaderboard(active(g), games)
  const badges = targets(g, me, now)
  const target = nextTarget(badges, g.players.find((p) => p.id === me)?.pin)
  const c = currentCup(g, now)
  const count = active(g).length
  const empty =
    !g.games.some((m) => !m.cancelled) && !openPolls(g, now).length && !openWindows(g, now).length
  const choose = !empty || count < 4
  return (
    <>
      <Page
        title={hello(g, me, seed)}
        eyebrow={
          g.settings.capacity
            ? tr('{0} players', count + ' / ' + g.settings.capacity)
            : playerCount(count)
        }
        subtitle={
          <span className="club-line">
            <span key={seed} aria-live="polite">
              {joke}
            </span>
            {(g.style?.lines.length !== 1 || (g.style?.greetings.length ?? 0) > 1) && (
              <button
                type="button"
                className="shuffle-line"
                aria-label={tr('Shuffle greeting')}
                onClick={() => shuffleGreeting(seed + 1)}
              >
                <Shuffle size={16} />
              </button>
            )}
          </span>
        }
        action={
          choose && (
            <button className={empty ? 'plain' : 'btn primary'} onClick={() => go('book')}>
              <Plus />
              {tr('Add match')}
            </button>
          )
        }
        back={false}
      >
        {vote && <HomeVote key={vote.id} m={vote} />}
        {!empty && admin && count < 4 && (
          <button className="hint pending" onClick={() => go('invite')}>
            <Users />
            {phrase(
              'Invite {0} more {1} to get a match going.',
              4 - count,
              count === 3 ? tr('player') : tr('players'),
            )}
          </button>
        )}
        {admin && !demo && board.recoveryReminder && (
          <button className="hint pending" onClick={() => go('save-link')}>
            <ShieldCheck />
            {tr('Save your private link')}
          </button>
        )}
        {!admin && !demo && !arriving && !board.hasBackup && (
          <button className="hint pending" onClick={() => go('devices')}>
            <ShieldCheck />
            {tr('Keep access if you lose your phone')}
          </button>
        )}
        {!!next && <Availability first />}
        {empty && <FirstMatch />}
        {!empty && (
          <div className="dashboard">
            {next ? (
              <ReplyStep>
                <Next m={next} />
              </ReplyStep>
            ) : openPolls(g, now).length || openWindows(g, now).length ? (
              <Availability first />
            ) : (
              <section className="hero-card empty-hero">
                <div className="court-art" aria-hidden="true">
                  <div className="match-lines" />
                </div>
                <Ball className="hero-ball" />
                <span className="label">
                  <CalendarDays />
                  {tr('Next match')}
                </span>
                <h2>{games.length ? tr('Same time next week?') : tr('Get a date in.')}</h2>
                <span className="hero-who">
                  <Stack profiles g={g} list={active(g).map((p) => p.id)} size={32} limit={5} />
                  {playerCount(count)}
                </span>
                <p>
                  {games.length
                    ? tr('Book the court first. Old links, players and replies won’t carry over.')
                    : tr('Paste a booking or add the details yourself.')}
                </p>
                <div className="button-row">
                  <button
                    className="btn primary"
                    onClick={() => go(games.length ? 'rematch/' + games[0].id : 'book')}
                  >
                    {games.length ? tr('Plan a rematch') : tr('Add a match')}
                  </button>
                  <button className="btn ghost" onClick={() => go('ask')}>
                    {tr('Ask who’s free')}
                  </button>
                </div>
              </section>
            )}
            {games.length ? <RotationBox m={next} /> : <RivalrySample />}
            {!!pending.length && (
              <section className="span-all inline-tasks">
                {pending.slice(0, 3).map((m) => (
                  <button key={m.id} className="hint pending" onClick={() => go('match/' + m.id)}>
                    {m.score ? <ShieldCheck /> : <CalendarCheck />}
                    <span>
                      <b>
                        {m.score
                          ? tr('Review {0}', scoreLine(m.score))
                          : m.paired && hasFour(m)
                            ? tr('Add the score')
                            : tr('Who played?')}
                      </b>{' '}
                      · {pretty(m.day)}
                    </span>
                  </button>
                ))}
              </section>
            )}
            {!!games.length && target && (
              <div className="card target-strip span-all touch">
                <div className="mini-medal">
                  <BadgeArt index={target.art} />
                </div>
                <div>
                  <b>
                    <button
                      className="open-goal"
                      onClick={() => go('achievements/' + me + '/' + target.art)}
                    >
                      {tr(target.title)}
                    </button>
                  </b>
                  <small>{tr(target.desc, target.target)}</small>
                </div>
                <div className="goal-progress">
                  <div className="side-by">
                    <small>
                      {g.players.find((p) => p.id === me)?.pin === target.key
                        ? tr('Pinned')
                        : tr('Next badge')}
                    </small>
                    <b>
                      {target.count} / {target.target}
                    </b>
                  </div>
                  <Meter value={target.fraction} />
                </div>
                <button className="pop" onClick={() => go('achievements/' + me)}>
                  {tr('Achievements')}
                </button>
              </div>
            )}
            {!!games.length && (
              <>
                <section className="card">
                  <div className="card-head">
                    <h2>
                      <Trophy />
                      {tr('Leaderboard')}
                    </h2>
                    <button className="plain" onClick={() => go('stats')}>
                      {tr('All stats')}
                    </button>
                  </div>
                  <Table rows={rows.slice(0, 8)} compact />
                </section>
                <RecentResults />
                <RunWatch />
              </>
            )}
            <MomentLink
              scene="cup"
              title={c ? c.title : tr('Play for the Cup')}
              detail={
                c
                  ? tr(
                      '{0} / {1} matches confirmed',
                      cupGames(g, c).filter((m) => confirmed(m, now)).length,
                      cupLength(c),
                    )
                  : tr('Equal appearances. One champion.')
              }
              to="cups"
            />
          </div>
        )}
      </Page>
    </>
  )
}
const perPage = 24
type ArchiveInput = { query: string; view: ScoreView; batch?: string }
export type ArchiveSearch = [ArchiveInput, (filter: ArchiveInput) => void]
function ResultArchive({ archive }: { archive: ArchiveSearch }) {
  const { g, now, go, path } = useClub()
  const [last, save] = archive
  const language = locale()
  const [, , yearChoice, personChoice, direction, pageChoice, batchChoice] = path.split('/')
  const batch = /^[a-f0-9-]{36}$/.test(batchChoice) ? batchChoice : undefined
  const { query, view } = last.batch === batch ? last : { query: '', view: 'confirmed' as const }
  const games = useMemo(() => scoredGames(g), [g.games])
  const source = useMemo(
    () => (batch ? games.filter((m) => m.importBatch === batch) : games),
    [batch, games],
  )
  const searching = !!query.trim()
  const index = useMemo(() => {
    const text = new Map<string, string>()
    if (!searching) return text
    const format = new Intl.DateTimeFormat(language, { dateStyle: 'full', timeZone: 'UTC' })
    const short = new Intl.DateTimeFormat(language, {
      month: 'short',
      weekday: 'short',
      timeZone: 'UTC',
    })
    for (const m of source) {
      const date = new Date(m.day + 'T12:00:00Z')
      text.set(m.id, resultText(g, m, format.format(date) + ' ' + short.format(date), courtLabel(g, m)))
    }
    return text
  }, [searching, source, language, g.players])
  const years = Array.from(new Set(source.map((m) => m.day.slice(0, 4))))
  const year = years.includes(yearChoice) ? yearChoice : 'all'
  const who = g.players.some((p) => p.id === personChoice) ? personChoice : 'all'
  const order: ScoreOrder =
    direction === 'oldest' || direction === 'most' || direction === 'closest' ? direction : 'newest'
  const list = findScores(source, now, { year, who, order, view, query }, index)
  const pages = Math.ceil(list.length / perPage)
  const page = Math.max(1, Math.min(pages, Number.parseInt(pageChoice) || 1))
  const skip = (page - 1) * perPage
  const range = (n: number) =>
    (n * perPage + 1).toLocaleString(locale()) +
    '–' +
    Math.min((n + 1) * perPage, list.length).toLocaleString(locale())
  const show = (y: string, p: string, d: string, n = 1) =>
    go(['matches/results', y, p, d, n].join('/') + (batch ? '/' + batch : ''))
  const update = (query: string, view: ScoreView) => {
    save({ query, view, batch })
    if (pageChoice && pageChoice !== '1') show(year, who, order)
  }
  function reset() {
    save({ query: '', view: 'confirmed', batch })
    if (batch && source.length) show('all', 'all', 'newest')
    else if (path !== 'matches/results') go('matches/results')
  }
  if (!games.length)
    return (
      <section className="card">
        <p>{tr('No confirmed results yet.')}</p>
      </section>
    )
  return (
    <>
      {batch && (
        <div className="import-result">
          <b>
            <CheckCircle2 className="good" size={18} />
            {phrase(
              'This import · {0} {1}',
              source.length,
              source.length === 1 ? tr('result') : tr('results'),
            )}
          </b>
          <button className="plain" onClick={() => go('matches/results')}>
            {tr('Show all results')}
          </button>
        </div>
      )}
      <div className="archive-bar">
        <div className="archive-search">
          <div className="archive-field">
            <Search aria-hidden size={19} />
            <input
              type="search"
              aria-label={tr('Search results')}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
              maxLength={100}
              value={query}
              placeholder={tr('Players, club, date or score')}
              onChange={(e) => update(e.target.value, view)}
            />
            {query && (
              <button
                type="button"
                className="icon-btn"
                aria-label={tr('Clear search')}
                onClick={(e) => {
                  update('', view)
                  e.currentTarget.parentElement?.querySelector('input')?.focus()
                }}
              >
                <X size={18} />
              </button>
            )}
          </div>
          {(view !== 'confirmed' || year !== 'all' || order !== 'newest' || who !== 'all') && (
            <button type="button" className="plain" onClick={reset}>
              {tr('Clear filters')}
            </button>
          )}
        </div>
        <div className="archive-filters">
          <Select
            label={tr('Results year')}
            value={year}
            options={[['all', tr('All years')], ...years.map((y) => [y, y] as const)]}
            onChange={(y) => show(y, who, order)}
          />
          <Select
            label={tr('Results player')}
            value={who}
            options={[['all', tr('All players')], ...g.players.map((p) => [p.id, p.name] as const)]}
            onChange={(p) => show(year, p, order)}
          />
          <Select
            label={tr('Score status')}
            value={view}
            options={[
              ['confirmed', tr('Confirmed')],
              ['all', tr('All scores')],
              ['review', tr('In review')],
              ['correction', tr('Corrections')],
              ['imported', tr('Imported')],
            ]}
            onChange={(v) => update(query, v as ScoreView)}
          />
          <Select
            label={tr('Result order')}
            value={order}
            options={[
              ['newest', tr('Newest first')],
              ['oldest', tr('Oldest first')],
              ['closest', tr('Closest scores')],
              ['most', tr('Most games')],
            ]}
            onChange={(d) => show(year, who, d)}
          />
        </div>
        <div className="archive-jump">
          <small role="status">
            {list.length ? tr('{0} of ', range(page - 1)) : ''}
            {list.length.toLocaleString(locale())} {list.length === 1 ? tr('result') : tr('results')}
          </small>
          {pages > 1 && (
            <Select
              label={tr('Jump to results')}
              value={String(page)}
              options={Array.from(
                { length: pages },
                (_, i) =>
                  [
                    String(i + 1),
                    tr('{0} of {1}', range(i), list.length.toLocaleString(locale())),
                  ] as const,
              )}
              onChange={(n) => show(year, who, order, Number(n))}
            />
          )}
        </div>
      </div>
      <section className="list-grid">
        {list.slice(skip, skip + perPage).map((m) => (
          <div className="card" key={m.id}>
            <Result m={m} location />
          </div>
        ))}
      </section>
      {!list.length && (
        <div className="card stack">
          <p>{tr('Nothing in the book for this selection.')}</p>
          {batch && !source.length && (
            <button className="plain" onClick={reset}>
              {tr('Clear filters')}
            </button>
          )}
        </div>
      )}
      {pages > 1 && (
        <nav className="result-pager" aria-label={tr('Result pages')}>
          <button
            className="btn soft compact"
            disabled={page === 1}
            onClick={() => show(year, who, order, page - 1)}
          >
            {tr('Previous')}
          </button>
          <Select
            label={tr('Results page')}
            value={String(page)}
            options={Array.from(
              { length: pages },
              (_, i) => [String(i + 1), i + 1 + ' / ' + pages] as const,
            )}
            onChange={(n) => show(year, who, order, Number(n))}
          />
          <button
            className="btn soft compact"
            disabled={page === pages}
            onClick={() => show(year, who, order, page + 1)}
          >
            {tr('Next')}
          </button>
        </nav>
      )}
    </>
  )
}
function RecentResults({ wide = false }: { wide?: boolean }) {
  const { games, go } = useClub()
  if (!games.length) return null
  return (
    <section aria-label={tr('Recent results')} className={wide ? 'desktop-results' : 'card'}>
      <div className="card-head">
        <h2>
          <Activity />
          {tr('Recent results')}
        </h2>
        <button className="plain" onClick={() => go('matches/results')}>
          {tr('View all')}
        </button>
      </div>
      <div className={wide ? 'list-grid' : undefined}>
        {games.slice(0, 3).map((m) =>
          wide ? (
            <div className="card" key={m.id}>
              <Result m={m} location />
            </div>
          ) : (
            <Result m={m} key={m.id} />
          ),
        )}
      </div>
    </section>
  )
}

function MatchReplies({ m }: { m: Game }) {
  const { g, now, go } = useClub()
  if (m.starts <= now)
    return (
      <aside className="card stack match-replies">
        <h2>
          <CalendarDays />
          {tr('Same time next week?')}
        </h2>
        <button className="btn soft" onClick={() => go('find')}>
          {tr('Find a time')}
        </button>
      </aside>
    )
  const members = active(g)
  const pending = members.filter((p) => typeof m.answers[p.id] !== 'boolean')
  const present = available(g, m)
  const out = members.filter((p) => m.answers[p.id] === false)
  const ids = pending.length ? pending.map((p) => p.id) : out.length ? out.map((p) => p.id) : present
  return (
    <aside className="card stack match-replies">
      <div className="card-head">
        <h2>
          {pending.length ? <Clock /> : <CheckCircle2 />}
          {pending.length ? tr('Still to reply') : out.length ? tr('Unavailable') : tr('Available')}
        </h2>
        <small>{tr('{0} / {1} replies', responded(g, m), members.length)}</small>
      </div>
      <Meter value={responded(g, m) / Math.max(1, members.length)} />
      <div className="button-row">
        {ids.map((id) => (
          <PlayerLink id={id} key={id} size={32} showForm />
        ))}
      </div>
    </aside>
  )
}

export function Matches({ archive }: { archive: ArchiveSearch }) {
  const { path, go, g, me, now, admin } = useClub()
  const tab = path.split('/')[1] || 'next'
  if (!g.games.some((m) => !m.cancelled) && !openPolls(g, now).length && !openWindows(g, now).length)
    return (
      <Page
        back={false}
        title={tr('Matches')}
        action={
          active(g).length < 4 && (
            <button className="plain" onClick={() => go('book')}>
              <Plus />
              {tr('Add match')}
            </button>
          )
        }
      >
        <FirstMatch matches />
      </Page>
    )
  const next = upcoming(g)
  const review = g.games.filter((m) => !m.cancelled && m.score && !confirmed(m, now))
  return (
    <Page
      title={tr('Matches')}
      back={false}
      action={
        <button className="btn primary" onClick={() => go('book')}>
          <Plus />
          {tr('Add match')}
        </button>
      }
    >
      <div className="toolbar">
        <Tabs
          label={tr('Match list')}
          options={[
            ['next', tr('Open · {0}', next.length)],
            ['review', tr('Review · {0}', review.length)],
            ['results', tr('Results')],
          ]}
          value={tab}
          onChange={(t) => go('matches/' + t)}
        />
        <div className="button-row">
          <StartPoll />
          {(admin || g.settings.history) && (
            <button className="plain" onClick={() => go('history')}>
              {tr('Add past results')}
            </button>
          )}
        </div>
      </div>
      {tab === 'next' && <Availability />}
      {tab === 'results' ? (
        <ResultArchive archive={archive} />
      ) : (
        <section className="list-grid">
          {(tab === 'review' ? review : next).map((m) =>
            m.score ? (
              <div key={m.id} className="card">
                <Result m={m} />
              </div>
            ) : (
              <section className="card stack" key={m.id}>
                <div className="stack touch fixture linked-match">
                  <button
                    type="button"
                    className="side-by match-target"
                    onClick={() => go('match/' + m.id)}
                  >
                    <b>
                      {pretty(m.day)} · {startLabel(m)}
                    </b>
                    <span className="flag">{statusOf(g, m, me, now)}</span>
                  </button>
                  <p>{[m.venue, courtLabel(g, m)].filter(Boolean).join(' · ')}</p>
                  <div className="flex">
                    <Stack profiles g={g} list={m.slots.length ? m.slots : available(g, m)} />
                    {m.paired ? (
                      <b>
                        <PlayerNames ids={m.slots.slice(0, 2)} /> <span>vs</span>{' '}
                        <PlayerNames ids={m.slots.slice(2)} />
                      </b>
                    ) : (
                      tr('{0} available', available(g, m).length)
                    )}
                  </div>
                </div>
                <div className="button-row">
                  <button className="btn soft" onClick={() => go('match/' + m.id)}>
                    {tr('View match')}
                  </button>
                  <ChatButton m={m} count={false} />
                </div>
              </section>
            ),
          )}
          {tab === 'next' && next.length === 1 && !next[0].score && <MatchReplies m={next[0]} />}
          {!(tab === 'review' ? review : next).length && (
            <div className="card">
              <p>
                {tab === 'review'
                  ? tr('You’re all caught up.')
                  : tr('No open matches. Add your next booking.')}
              </p>
            </div>
          )}
        </section>
      )}
      {tab === 'next' && <RecentResults wide />}
    </Page>
  )
}
