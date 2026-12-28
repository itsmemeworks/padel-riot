import { unopened } from './matchReveal'
import { useState, type ReactNode } from 'react'
import { ChevronRight, Gavel, CalendarX2 } from 'lucide-react'
import {
  type Cup,
  type Game,
  confirmed,
  hasTwoScores,
  finalResult,
  pretty,
  scoreLine,
  hasFour,
  active,
  startLabel,
} from './display'
import { place } from '../shared/match-story'
import { tips } from '../shared/stats'
import { tr, phrase, locale } from './language'
import { useClub } from './context'
import { Tabs, Stack } from './ui'
import { useCancelBooking, mayChange } from './ChangeBooking'
import { PlayerLink, PlayerNames } from './PlayerLink'
import { Calls } from './Picks'
import { wordsFor } from './quantities'
import { weekday } from './When'
import { StatCard } from './StatCard'
import { Row } from './FirstHome'

export function CupCalls({ c, games }: { c: Cup; games: Game[] }) {
  const { g, me, now, go } = useClub()
  const [view, set] = useState('all'),
    bench = view === 'bench'
  const next = games.find((m) => m.starts > now && m.paired && hasFour(m) && !m.score)
  const hidden = next && unopened(next, me, now)
  const played = games.filter((m) => m.starts <= now && confirmed(m, now))
  const rows = tips(
    g.players.filter((p) => c.roster.includes(p.id)),
    played,
    bench,
  )
  const table = rows
    .map((r) => ({ ...r, rank: place(rows, r.id, true) }))
    .sort((a, b) => Number(!a.total) - Number(!b.total))
  const top = table[0],
    tied = table.filter((r) => r.rank === 1).length,
    perfect = top.total && top.correct === top.total
  return (
    <div className="season-flow">
      <h1 className="night-title">
        {!top.total
          ? bench
            ? tr('Nobody sitting out has made a call yet.')
            : tr('Nobody’s called one yet.')
          : !top.points
            ? tr('No points yet.')
            : tied > 1
              ? tr('{0} share the lead.', tied)
              : perfect
                ? phrase('{0} hasn’t missed yet.', <PlayerLink id={top.id} />)
                : tr('Cup predictions')}
      </h1>
      <p className="night-lead">
        {tr('Three points for the right winner. Two more for the exact score.')}
      </p>
      <Tabs
        label={tr('Cup predictions')}
        value={view}
        options={[
          ['all', tr('Everyone')],
          ['bench', tr('Only when resting')],
        ]}
        onChange={set}
      />
      <div className="night-panel season-flow predictions-table">
        <table className="season-results season-tips">
          <thead>
            <tr>
              <th scope="col" className="season-identity">
                {tr('Player')}
              </th>
              <th scope="col">{tr('Right')}</th>
              <th scope="col">{tr('Exact')}</th>
              <th scope="col">{tr('Pts')}</th>
            </tr>
          </thead>
          <tbody>
            {table.map((r) => (
              <tr key={r.id} aria-current={r.id === me ? 'true' : undefined}>
                <th className="season-identity" scope="row">
                  <div>
                    <b className="night-number season-place">{r.rank ?? '–'}</b>
                    <PlayerLink id={r.id} size={32} />
                  </div>
                </th>
                <td>{tr('{0} of {1}', r.correct, r.total)}</td>
                <td>{r.exact}</td>
                <td>
                  <b className="night-number">{r.points}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!!top.total && (
          <StatCard
            subject={bench ? tr('From the bench') : tr('Cup predictions')}
            ids={table.map((r) => r.id)}
            places={table.map((r) => r.rank)}
            scores={table.map((r) => tr('{0} pts', r.points))}
            figure=""
            detail={c.title}
          />
        )}
      </div>
      <div className="night-panel season-history">
        <Calls heading="h2" games={played} bench={bench} key={me + view} />
      </div>
      {next && (
        <div className="season-foot">
          <button
            className="btn primary"
            onClick={() => go('match/' + next.id + (hidden ? '' : '/call'))}
          >
            {hidden ? tr('Watch the draw') : tr('Call {0}’s', weekday(next.day))}
          </button>
        </div>
      )}
    </div>
  )
}
function Status({ m }: { m: Game }) {
  const { now } = useClub()
  return (
    <span className="season-status">
      {m.score
        ? confirmed(m, now)
          ? tr('Final')
          : tr('Being agreed')
        : !hasFour(m)
          ? tr('One place open')
          : m.paired
            ? tr('Teams are out')
            : tr('Four in')}
    </span>
  )
}
function Ticket({ m, live }: { m: Game; live: boolean }) {
  const { go, now, admin, me } = useClub()
  const cancel = useCancelBooking(m)
  return (
    <section
      className="season-ticket season-flow"
      data-stage={m.score ? 'agree' : m.paired ? 'teams' : 'find'}
    >
      <div className="season-buttons">
        <button type="button" className="night-number" onClick={() => go('match/' + m.id)}>
          {pretty(m.day)} · {startLabel(m)}
          <ChevronRight size={18} aria-hidden />
        </button>
        <Status m={m} />
      </div>
      <div>
        {unopened(m, me, now) ? (
          <button type="button" className="btn soft" onClick={() => go('match/' + m.id)}>
            {tr('Watch the draw')}
          </button>
        ) : (
          <PlayerNames ids={m.slots.filter(Boolean)} size={32} separator=", " />
        )}
      </div>
      {m.score && (
        <b>
          {hasTwoScores(m, now)
            ? tr('Two scores. One match.')
            : tr('{0}, not final', scoreLine(m.score).replaceAll('  ', ', '))}
        </b>
      )}
      {live && admin && !m.score && (
        <div className="season-buttons">
          {mayChange(m, admin, me, now) && (
            <button type="button" className="btn soft" onClick={() => go('edit/' + m.id)}>
              {tr('Move it')}
            </button>
          )}
          {cancel && (
            <button type="button" className="btn soft" onClick={() => void cancel(() => {})}>
              {tr('Cancel it')}
            </button>
          )}
        </div>
      )}
    </section>
  )
}

// Count the two clauses independently. In several languages both the
// article and the verb change when there is one match left.
function fixtureTitle(played: number, total: number, live: boolean) {
  const count = (n: number) => (n < 10 ? wordsFor(n) : n.toLocaleString(locale()))
  if (!live)
    return played === 1
      ? tr('One of {0} played', count(total))
      : tr('{0} of {1} played', count(played), count(total))
  const left = total - played
  if (played === 1)
    return left === 1 ? tr('One down. One to go.') : tr('One down. {0} to go.', count(left))
  return left === 1
    ? tr('{0} down. One to go.', count(played))
    : tr('{0} down. {1} to go.', count(played), count(left))
}

function FixturePair({ players }: { players: string[] }) {
  return (
    <>
      <PlayerLink inSentence id={players[0]} />
      {' & '}
      <PlayerLink inSentence id={players[1]} />
    </>
  )
}

function Fixture({ m }: { m: Game }) {
  const { g, go, now, me } = useClub()
  const result = m.score && confirmed(m, now) ? finalResult(m.slots, m.score) : undefined
  const four = unopened(m, me, now) ? [] : m.slots.filter(Boolean)
  return (
    <div className="season-fixture">
      <button
        type="button"
        className="season-result"
        aria-label={
          (result ? tr('Final') + ' · ' + scoreLine(result.score) + ' · ' : '') +
          tr('View match') +
          ' · ' +
          pretty(m.day) +
          ' · ' +
          startLabel(m)
        }
        onClick={() => go('match/' + m.id)}
      >
        {result ? (
          <strong className="night-number">{scoreLine(result.score)}</strong>
        ) : (
          <ChevronRight aria-hidden size={20} />
        )}
      </button>
      <div>
        {result ? (
          <>
            <div className="fixture-pair">
              <span aria-hidden>
                <Stack g={g} list={result.slots.slice(0, 2)} size={26} />
              </span>
              <b>
                <FixturePair players={result.slots.slice(0, 2)} />
              </b>
            </div>
            <small>
              {pretty(m.day)}, <FixturePair players={result.slots.slice(2)} />
            </small>
          </>
        ) : (
          <>
            {four.length ? (
              <Stack profiles g={g} list={four} size={28} />
            ) : (
              <b>{tr('Watch the draw')}</b>
            )}
            <small>
              {pretty(m.day)} · {startLabel(m)}
            </small>
          </>
        )}
        {!result && <Status m={m} />}
      </div>
    </div>
  )
}

export function CupSchedule({
  c,
  games,
  live,
  played,
  total,
  book,
  compact = false,
}: {
  c: Cup
  games: Game[]
  live: boolean
  played: number
  total: number
  book: ReactNode
  compact?: boolean
}) {
  const { g, go, now } = useClub()
  const [limit, more] = useState(10)
  // Lead with the next booked night, ahead of older results still being agreed.
  const pending = games
    .filter((m) => !confirmed(m, now))
    .sort(
      (a, b) =>
        Number(a.starts < now || !!a.score) - Number(b.starts < now || !!b.score) || a.starts - b.starts,
    )
  const final = games.filter((m) => confirmed(m, now)).reverse()
  if (compact)
    return (
      <section className="night-panel season-fixtures">
        <div className="season-board-label">
          <b>{tr('Matches')}</b>
          <button type="button" className="season-line" onClick={() => go('cups/' + c.id + '/fixtures')}>
            {tr('All of them')}
          </button>
        </div>
        {!games.length && (
          <p>
            {live ? tr('It counts towards the Cup when the four are picked.') : tr('No matches yet')}
          </p>
        )}
        {[...pending, ...final].slice(0, 4).map((m) => (
          <Fixture key={m.id} m={m} />
        ))}
      </section>
    )
  const earlier = g.games.filter(
    (m) =>
      m.starts >= c.at &&
      m.starts <= (c.closed ?? Infinity) &&
      !m.cup &&
      !m.cancelled &&
      m.records[0]?.at < c.at,
  )
  const guests = active(g).filter((p) => !c.roster.includes(p.id))
  const cap = (list: Game[], n: number) =>
    c.format === 'full' ? list.slice(0, Math.max(0, limit - n)) : list
  return (
    <div className="season-flow">
      <h1 className="night-title">{fixtureTitle(played, total, live)}</h1>
      {live && (
        <p className="night-lead">
          {tr('Any line-up locked now counts, if all four have a Cup match left.')}
        </p>
      )}
      {cap(pending, 0).map((m) => (
        <Ticket key={m.id} live={live} m={m} />
      ))}
      {cap(final, pending.length).length > 0 && (
        <section className="night-panel season-fixtures">
          <b>{tr('Played')}</b>
          {cap(final, pending.length).map((m) => (
            <Fixture key={m.id} m={m} />
          ))}
        </section>
      )}
      {c.format === 'full' && games.length > limit && (
        <button type="button" className="btn soft" onClick={() => more((n) => n + 10)}>
          {tr('Show more')} · {tr('{0} of {1}', limit, games.length)}
        </button>
      )}
      {!!(earlier.length || guests.length) && (
        <section className="night-panel season-flow">
          <h2>{tr('Not in this Cup')}</h2>
          {earlier.map((m) => (
            <Row
              key={m.id}
              to={'match/' + m.id}
              title={pretty(m.day) + ' · ' + startLabel(m)}
              detail={tr('The four were picked before this Cup started.')}
            />
          ))}
          {guests.map((p) => (
            <PlayerLink key={p.id} id={p.id} size={36} caption={tr('Joined after the Cup started')} />
          ))}
        </section>
      )}
      {book && <div className="season-foot">{book}</div>}
    </div>
  )
}
export function CupLog({ c }: { c: Cup }) {
  const { g } = useClub()
  const rows = (c.decisions ?? []).slice().sort((a, b) => b.at - a.at)
  const cancelled = g.games.filter((m) => m.cup === c.id && m.cancelled && !m.score)
  const authors = new Set(rows.map((r) => r.by))
  return (
    <div className="season-flow">
      <h1 className="night-title">
        {authors.size === 1
          ? phrase('What {0} changed.', <PlayerLink id={rows[0].by} />)
          : tr('Decisions')}
      </h1>
      <p className="night-lead">
        {tr('Every Cup score the organiser has set or voided. Everyone can read this.')}
      </p>
      {rows.length + cancelled.length === 0 && (
        <div className="night-panel">{tr('No decisions yet.')}</div>
      )}
      {rows.map((r, i) => {
        const m = g.games.find((m) => m.id === r.game)
        return (
          <section className="night-panel season-flow season-ruling" key={r.game + '-' + i}>
            <div className="season-buttons">
              <Gavel aria-hidden />
              <b>
                {r.after
                  ? phrase('{0} set the score for {1}', <PlayerLink id={r.by} />, pretty(r.day))
                  : phrase('{0} voided {1} on {2}.', <PlayerLink id={r.by} />, r.before, pretty(r.day))}
              </b>
              <PlayerLink faceOnly id={r.by} size={36} />
            </div>
            <time dateTime={new Date(r.at).toISOString()}>
              {new Date(r.at).toLocaleString(locale(), {
                timeZone: g.settings.timeZone,
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </time>
            <div className="night-number">
              <del>{r.before}</del> {r.after || tr('Voided')}
            </div>
            {r.challenge && <span>{tr('Suggested score · {0}', r.challenge)}</span>}
            {m && hasFour(m) && (
              <span>
                {m.slots.includes(r.by)
                  ? phrase('{0} played in this one.', <PlayerLink id={r.by} />)
                  : phrase('{0} didn’t play in this one.', <PlayerLink id={r.by} />)}
              </span>
            )}
          </section>
        )
      })}
      {cancelled.map((m) => (
        <Row key={m.id} title={pretty(m.day)} icon={CalendarX2} detail={tr('Cancelled · not played')} />
      ))}
    </div>
  )
}
