import { unopened } from './matchReveal'
import { departure, reservePosition } from '../shared/standby'
import { useFirstReply } from './AfterReply'
import { RunWatch } from './RunWatch'
import { ChatButton } from './ChatEntry'
import { PlayerNames, AdminMark } from './PlayerLink'
import { useState } from 'react'
import { YourTime, courtHours } from './TimeZone'
import { courtLabel } from './display.js'
import { tr, phrase } from './language'
import { quantity } from './quantities'
import {
  Activity,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  RefreshCw,
  Shuffle,
  Trophy,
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
} from './display.js'
import { rotation, needsLineup } from '../shared/rotation.js'
import { type Stats, cupPlace, leaguePlaces } from '../shared/stats.js'
import { useClub } from './context'
import { Avatar, Ball, Stack, FormDots, Meter, Tabs } from './ui.js'

// A yes is availability, not a place on court. Only the original draw
// records a rotation rest. A late yes can join the same reserve queue.
export function reserveLabel(m: Game, id: ID) {
  const place = !m.score && reservePosition(m, id)
  if (!place) return
  const label = tr('Reserve {0}', place)
  return {
    label,
    title: m.rested.includes(id) ? tr('You’re resting this one.') : label,
    detail: place === 1 ? tr('You’re first in reserve.') : label,
  }
}
export function statusOf(g: Group, m: Game, me: ID, now: number) {
  if (unopened(m, me, now)) return m.paired ? tr('The teams are out.') : tr('The draw’s done.')
  if (confirmed(m, now)) return tr('Confirmed')
  if (m.score) return m.review?.change ? tr('Correction') : tr('In review')
  if (me === g.owner && needsLineup(g, m, now)) return tr('Who played?')
  if (m.slots.length && !hasFour(m)) return tr('Needs a reserve')
  if (m.paired && m.starts <= now) return tr('Needs a score')
  if (m.paired) return m.predictions[me] ? tr('Prediction saved') : tr('Predict the score')
  if (hasFour(m)) return tr('Choose teams')
  if (available(g, m).length >= (m.secondCourt ? 8 : 4)) return tr('Draw ready')
  return quantity('{0} / {1} replies', responded(g, m), active(g).length)
}
export function useMatchReply(m: Game) {
  const { decide, me, move, now, busy, g, status, offerUndo, toast } = useClub()
  const responded = useFirstReply()
  const [sending, setSending] = useState<boolean>()
  const other = m.session && g.games.find((x) => x.id === m.session?.other)
  const ans = m.answers[me]
  const giveUp = departure(m, me, now, other)
  async function vote(yes: boolean) {
    if (ans === yes || busy || status === 'offline') return
    if (!yes && (m.slots.includes(me) || other?.slots.includes(me))) {
      const text =
        giveUp?.kind === 'replace'
          ? tr('{0} is first reserve and takes it straight away.', name(g, giveUp.next))
          : giveUp?.kind === 'ask'
            ? tr('{0} gets asked first. Nobody moves until a reserve says yes.', name(g, giveUp.next))
            : giveUp?.kind === 'empty'
              ? tr('Nobody’s in reserve, so they’ll be one short.')
              : giveUp?.kind === 'idle'
                ? tr('Nobody’s on standby. Your place stays open.')
                : giveUp?.kind === 'closed'
                  ? tr('The standby window has closed. Your place stays open.')
                  : tr('A reserve needs to say yes before taking the place.')
      if (
        !(await decide(
          tr('Give it up'),
          tr('Give up your place?') +
            ' ' +
            text +
            ' ' +
            tr(
              'Come back later and you join the end of the queue. The others keep their places. Every score call is wiped.',
            ),
          true,
          tr('Stay in'),
          'compact',
        ))
      )
        return
    }
    const late = yes && !!m.slots.length
    setSending(yes)
    const reply = await move(
      { type: 'answer', game: m.id, yes },
      late ? undefined : yes ? tr('You’re in!') : tr('Marked unavailable'),
    ).finally(() => setSending(undefined))
    if (reply) {
      const updated = reply.board?.group.games.find((game) => game.id === m.id)
      const reserve = updated && reserveLabel(updated, me)
      if (late)
        toast(reserve?.detail ?? (updated?.slots.includes(me) ? tr('You’re in!') : tr('Available')))
      if (typeof ans === 'boolean' && !m.slots.length && !m.paired && !m.session && m.starts > now)
        offerUndo({ type: 'reply', game: m.id, me, squad: g.id, current: yes, prior: ans })
      if (!late) responded(yes, m.id)
    }
  }

  return { giveUp, vote, ans, now, busy, status, sending, reserve: reserveLabel(m, me) }
}
export function RSVP({
  m,
  compact = false,
  ticket = false,
  arrival,
}: {
  m: Game
  compact?: boolean
  ticket?: boolean
  arrival?: string
}) {
  const { vote, ans, now, busy, status, reserve, sending } = useMatchReply(m)
  if (m.score || (m.starts <= now && (m.paired || m.starts + m.minutes * 60000 <= now))) return null
  return (
    <div
      className={ticket || arrival ? 'rsvp' : 'rsvp rsvp-panel'}
      data-sending={sending !== undefined || undefined}
    >
      <button
        className={ticket ? 'btn' : ans === undefined ? 'btn primary' : 'btn ghost'}
        aria-pressed={ans === true}
        aria-busy={sending === true}
        disabled={busy || status === 'offline'}
        onClick={() => vote(true)}
      >
        {sending !== true && !arrival && !reserve && (!compact || ans === true) && <Check />}
        {sending === true ? (
          <span role="status">{tr('Sending')}</span>
        ) : ans ? (
          (reserve?.label ?? tr('You’re in'))
        ) : arrival ? (
          tr('I’m in for {0}', arrival)
        ) : ticket ? (
          tr('I can')
        ) : (
          tr('I’m in')
        )}
      </button>
      <button
        className={ticket ? 'btn' : 'btn ghost'}
        aria-pressed={ans === false}
        aria-busy={sending === false}
        disabled={busy || status === 'offline'}
        onClick={() => vote(false)}
      >
        {sending !== false && !arrival && (!compact || ans === false) && <X />}
        {sending === false ? (
          <span role="status">{tr('Sending')}</span>
        ) : arrival ? (
          tr('Can’t make it')
        ) : ticket ? (
          tr('I can’t')
        ) : compact ? (
          tr('Can’t')
        ) : (
          tr('Can’t play')
        )}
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
  const places = !points ? leaguePlaces(g.players, rows) : undefined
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
          <span>{points ? (s.total ? cupPlace(rows, i) : '–') : (places?.get(s.id) ?? '–')}</span>
          <span className="person">
            <Avatar p={player(g, s.id)} size={32} decorative />
            <b>
              {name(g, s.id)}
              <AdminMark id={s.id} />
            </b>
            {(points ? cupPlace(rows, i) === 1 && !!s.total : places?.get(s.id) === 1) && (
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
    list = unopened(m, me, now) ? [] : locked ? m.slots : yes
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
          <button className="plain" onClick={() => go('rotation')}>
            {tr('All players')}
          </button>
        )}
      </div>
      <p className="explain">
        {phrase('Matches since a rest{0}.', m ? ' ' + tr('before this booking') : '')}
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
            'Whoever’s played most since a rest sits out first. Saying you can’t play isn’t a rest. Earlier locked bookings count towards the next rotation.',
          )}
        </p>
      )}
    </section>
  )
}
export { NightHome as Home } from './NightHome'
export function NightRecap() {
  return (
    <>
      <RecentResults />
      <RunWatch />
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
