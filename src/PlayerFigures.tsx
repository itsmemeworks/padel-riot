import { unopened } from './matchReveal'
import { quantity } from './quantities'
import { useMemo, useState, type CSSProperties } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useClub } from './context'
import { tr, locale } from './language'
import { Avatar, Tabs } from './ui'
import { courtName, player, name, pretty, upcoming, type Game, type Player } from './display'
import { side } from '../shared/rotation'
import { type Stats, record, rankFrames, outcome } from '../shared/stats'
import { connections, scoreSplits } from '../shared/season'
import { useBook, GameRows, PeriodPick } from './StatsDesk'
import { Form, Rolling, dec, rate } from './RaceTrack'
import { avatarTint } from './design'
import { AdminMark } from './PlayerLink'

export const shadeOf = (p?: Player) => avatarTint(p?.colour ?? p?.avatar)
export const whoColour = (p: Player) => ({ '--player-paint': shadeOf(p) }) as CSSProperties
export function place(index: number) {
  if (!locale().startsWith('en')) return String(index)
  return (
    index + (['th', 'st', 'nd', 'rd'][index % 100 >= 11 && index % 100 <= 13 ? 0 : index % 10] ?? 'th')
  )
}

export function leagueFigure(p: Player, rank?: number): [string, string] {
  if (rank) return [place(rank), tr('in the league')]
  return ['–', p.retired ? tr('Former player') : tr('needs five')]
}
export function SeasonCard({ p, r, rank }: { p: Player; r: Stats; rank?: number }) {
  const [position, explanation] = leagueFigure(p, rank)
  const code = p.courtName || p.name
  const phrase = p.alias || p.phrases?.[0]
  const { g } = useClub()
  return (
    <section className="pass-card" aria-label={tr('Player stats')} style={whoColour(p)}>
      <svg
        className="pass-lines"
        aria-hidden="true"
        viewBox="0 0 360 240"
        preserveAspectRatio="xMidYMid slice"
      >
        <path
          d="M-30 268 96 -20M396 262 244 -20M-20 168H380M24 66H336M174 -20 190 270"
          fill="none"
          strokeWidth="5"
          stroke="currentColor"
        />
      </svg>
      <div className="pass-identity">
        <div>
          <h1
            style={
              { '--letters': Math.max(3, Array.from(code.normalize('NFC')).length) } as CSSProperties
            }
          >
            {code}
          </h1>
          <b>
            {p.name} <AdminMark id={p.id} />
            {p.id === g.owner && <span className="sr-only">{tr('Organiser')}</span>}
          </b>
          {phrase && <span>{phrase}</span>}
        </div>
        <Avatar p={p} size={150} decorative />
      </div>
      {r.total > 0 && (
        <>
          <div className="pass-figures">
            <div>
              <b>{position}</b>
              <small>{explanation}</small>
            </div>
            <div>
              <b>{dec(rate(r.wins, r.total))}%</b>
              <small>{tr('won')}</small>
            </div>
            <div>
              <b>
                {r.wins}–{r.losses}
              </b>
              <small>{tr('won and lost')}</small>
            </div>
          </div>
          <div className="q-line spread">
            <div className="pass-form">
              <Form row={r} />
            </div>
            <PeriodPick />
          </div>
        </>
      )}
    </section>
  )
}

export function Turnout({ r }: { r: Stats }) {
  const { games } = useBook()
  const groups = new Set<string>()
  const events: { m: Game; k: 'W' | 'L' | 'D' | 'away' | 'rest' }[] = []
  // One row per booking. On a double booking, count a game played on
  // either court before considering the shared waiting list.
  const all = [...games].reverse()
  const joined = new Set(
    all
      .filter((m) => m.slots.includes(r.id))
      .map((m) => (m.session && !m.session.lead ? m.session.other : m.id)),
  )
  for (const m of all) {
    if (m.slots.includes(r.id)) {
      events.push({ m, k: outcome(m, r.id) })
      continue
    }
    const key = m.session && !m.session.lead ? m.session.other : m.id
    if (groups.has(key) || joined.has(key)) continue
    const k = m.rested.includes(r.id) ? 'rest' : m.answers[r.id] === false ? 'away' : null
    if (k) {
      groups.add(key)
      events.push({ m, k })
    }
  }
  const rest = events.filter((n) => n.k === 'rest')
  const away = events.filter((n) => n.k === 'away')
  const last = rest.at(-1)?.m
  return (
    <section className="night-panel q-col player-turns">
      <div className="q-line spread">
        <b>{tr('Every match in this period')}</b>
        <small>{tr('{0} in all', events.length)}</small>
      </div>
      <div className="turn-shapes" aria-hidden>
        {events.map((e) => (
          <i key={e.m.id} data-played={e.k} title={pretty(e.m.day)} />
        ))}
      </div>
      <div className="turn-key">
        <small>
          <i data-played="W" />
          {tr('{0} won', r.wins)}
        </small>
        <small>
          <i data-played="L" />
          {tr('{0} lost', r.losses)}
        </small>
        {!!r.draws && (
          <small>
            <i data-played="D" />
            {tr('{0} drawn', r.draws)}
          </small>
        )}
        <small>
          <i data-played="rest" />
          {tr('{0} sat out, by the rota', rest.length)}
        </small>
        <small>
          <i data-played="away" />
          {tr('{0} couldn’t make it', away.length)}
        </small>
      </div>
      {last && (
        <small className="q-note">
          {quantity(
            'Last sat out on {0}. {1} hours booked on court.',
            pretty(last.day),
            dec(r.minutes / 60),
          )}
        </small>
      )}
    </section>
  )
}

export function Finishes({ r }: { r: Stats }) {
  const [revealed, toggle] = useState('')
  const [sets, games, opening, ahead, behind, ties, third] = scoreSplits(r)
  const all = games.scorecards
  const stat = (e: typeof games, label = tr(e.label)) => ({
    label,
    number: tr('{0} of {1}', e.won, e.total),
    matches: e.scorecards,
  })
  const wash = (m: Game, other: boolean) =>
    m.score!.sets.some(
      ([x, y]) => [x, y][other ? 1 - side(m, r.id) : side(m, r.id)] === 0 && Math.max(x, y) === 6,
    )
  const list = [
    {
      label: tr('Won in straight sets'),
      number: String(r.clean),
      matches: all.filter(
        (m) =>
          m.score!.sets.length >= 2 &&
          outcome(m, r.id) === 'W' &&
          m.score!.sets.every((s) => s[side(m, r.id)] >= s[1 - side(m, r.id)]),
      ),
    },
    stat(ahead, tr('Won the first set, won the match')),
    stat(behind, tr('Lost the first set, won anyway')),
    stat(third),
    stat(ties),
    {
      label: tr('6–0 sets handed out'),
      number: String(r.bagels),
      matches: all.filter((m) => wash(m, true)),
    },
    {
      label: tr('6–0 sets received'),
      number: String(r.bagelsAgainst),
      matches: all.filter((m) => wash(m, false)),
    },
    stat(opening),
    stat(sets),
    stat(games),
  ]
  return (
    <div className="night-panel flush player-finishes">
      <div className="q-trio">
        <div>
          <small>{tr('Sets')}</small>
          <b className="night-number">
            {r.setsFor}–{r.setsAgainst}
          </b>
        </div>
        <div>
          <small>{tr('Games')}</small>
          <b className="night-number">
            {r.gamesFor}–{r.gamesAgainst}
          </b>
        </div>
        <div>
          <small>{tr('Worst run')}</small>
          <span>
            <b className="night-number">{r.worst}</b> {r.worst === 1 ? tr('loss') : tr('losses')}
          </span>
        </div>
      </div>
      {list.map(({ label, number, matches }) => (
        <section className="player-split record-case" key={label}>
          <button
            type="button"
            disabled={!matches.length}
            aria-expanded={revealed === label}
            onClick={() => toggle(revealed === label ? '' : label)}
          >
            <span>{label}</span>
            <b>{number}</b>
            <ChevronDown size={16} aria-hidden />
          </button>
          {revealed === label && <GameRows who={r.id} games={matches} first={3} />}
        </section>
      ))}
    </div>
  )
}
export function Duel({ id }: { id: string }) {
  const { g, me, go, games: all } = useClub()
  const { games } = useBook()
  const a = record(games, me, id, 'against'),
    b = record(games, me, id)
  const rival = name(g, id)
  if (!all.some((q) => q.slots.includes(me)) || (!a.total && !b.total)) return null
  const tied = a.wins === a.losses
  const heading = !a.total
    ? tr('With {0}', rival)
    : tied
      ? tr('Level at {0}–{1}.', a.wins, a.losses)
      : a.wins > a.losses
        ? tr('You lead {0}–{1}.', a.wins, a.losses)
        : tr('{0} leads {1}–{2}.', rival, a.losses, a.wins)
  const recent = a.played.at(-1)
  const last = recent && outcome(recent, me)
  const recap = recent
    ? last === 'W'
      ? tr('You won the last, on {0}.', pretty(recent.day))
      : last === 'L'
        ? tr('{0} won the last, on {1}.', rival, pretty(recent.day))
        : tr('The last was a draw, on {0}.', pretty(recent.day))
    : ''
  return (
    <section className="night-panel q-col player-duel">
      <h2 className="night-number">{heading}</h2>
      {!!a.total && (
        <div className="duel-track" aria-hidden>
          <Avatar decorative p={player(g, me)} size={40} />
          <div>
            {a.played.map((m) => (
              <i
                key={m.id}
                style={{
                  backgroundColor:
                    outcome(m, me) === 'D'
                      ? 'var(--pr-c-quiet)'
                      : shadeOf(player(g, outcome(m, me) === 'W' ? me : id)),
                }}
              />
            ))}
          </div>
          <Avatar decorative p={player(g, id)} size={40} />
        </div>
      )}
      <small>
        {!!a.total && quantity('{0} meetings, oldest first.', a.total)} {recap}{' '}
        {!!b.total && tr('Together you’ve won {0} of {1}.', b.wins, b.total)}
      </small>
      <div className="duel-actions">
        <button type="button" className="btn soft" onClick={() => go('stats/rivals/' + me + '/' + id)}>
          {tr('Against {0}', rival)}
        </button>
        <button type="button" className="btn soft" onClick={() => go('stats/pair/' + me + '/' + id)}>
          {tr('With {0}', rival)}
        </button>
      </div>
    </section>
  )
}
export function People({ id }: { id: string }) {
  const { g, me, go } = useClub()
  const { games, members } = useBook()
  const [withMe, select] = useState(true)
  const { rows, highlight: top, minimum } = connections(games, members, id, withMe)
  function visit(other: string) {
    go((withMe ? 'stats/pair/' : 'stats/rivals/') + id + '/' + other)
  }
  return (
    <section className="q-col connections">
      <Tabs
        label={tr('Partners or rivals')}
        options={[
          ['on', tr('Same side')],
          ['off', tr('Other side')],
        ]}
        value={withMe ? 'on' : 'off'}
        onChange={(v) => select(v === 'on')}
      />
      {top && (
        <button
          className="night-panel player-main"
          type="button"
          data-opponent={top.other}
          onClick={() => visit(top.other)}
        >
          <Avatar p={player(g, top.other)} size={74} decorative />
          <span>
            <small>
              {top.total < minimum
                ? tr('Early days')
                : withMe
                  ? tr('Best with')
                  : top.wins < top.losses
                    ? tr('Hates seeing')
                    : tr('Other side')}
            </small>
            <b className="night-number">{name(g, top.other)}</b>
            <small>{quantity('{0} wins from {1}', top.wins, top.total)}</small>
          </span>
          <b className="night-number">{top.rate}%</b>
        </button>
      )}
      {rows.length > 1 && (
        <div className="night-panel flush k-list">
          {rows
            .filter((r) => r.other !== top?.other)
            .map((q) => (
              <button type="button" key={q.other} data-opponent={q.other} onClick={() => visit(q.other)}>
                <Avatar size={34} p={player(g, q.other)} decorative />
                <span>
                  <b>{me === q.other ? tr('You') : name(g, q.other)}</b>
                  <small>
                    {q.total < minimum
                      ? quantity('Only {0} matches', q.total)
                      : quantity('{0} wins from {1}', q.wins, q.total)}
                  </small>
                </span>
                <b className="night-number">{q.rate}%</b>
                <ChevronRight size={16} />
              </button>
            ))}
        </div>
      )}
    </section>
  )
}
export function Recent({ r }: { r: Stats }) {
  const { members, games } = useBook()
  const first = useMemo(
    () =>
      rankFrames(members, games)
        .at(-1)
        ?.find((v) => v.id === r.id)?.leads,
    [r.id, members, games],
  )
  return (
    <section className="night-panel q-col player-form">
      <div className="q-trio">
        <div>
          <small>{tr('Best run')}</small>
          <span>
            <b className="night-number">{r.peak}</b> {r.peak === 1 ? tr('win') : tr('wins')}
          </span>
        </div>
        <div>
          <small>{tr('Matches top')}</small>
          <b className="night-number player-leads">{r.total < 5 ? '–' : (first ?? 0)}</b>
        </div>
        <div>
          <small>{tr('Hours booked')}</small>
          <b className="night-number">{dec(r.minutes / 60)}</b>
        </div>
      </div>
      <Rolling line={r} />
    </section>
  )
}
export function NextMatch({ r }: { r: Stats }) {
  const { g, go, now, me } = useClub()
  const { period, label } = useBook()
  const [more, set] = useState(false)
  const next = upcoming(g).filter(
    (m) =>
      m.starts > now &&
      (m.slots.includes(r.id) ||
        m.rested.includes(r.id) ||
        m.waiting.includes(r.id) ||
        m.answers[r.id] === true),
  )
  return (
    <div className="player-plans">
      {next.slice(0, more ? next.length : 1).map((m) => {
        const inGame = m.slots.includes(r.id),
          a = side(m, r.id)
        const mate = inGame && m.paired ? m.slots.find((p) => p !== r.id && side(m, p) === a) : undefined
        return (
          <button type="button" className="pass-ticket" key={m.id} onClick={() => go('match/' + m.id)}>
            <b>
              {pretty(m.day)} · {m.time}
            </b>
            <b className="night-number">
              {unopened(m, me, now)
                ? tr('Watch the draw')
                : mate
                  ? tr('With {0}', name(g, mate))
                  : inGame
                    ? tr('Playing')
                    : m.rested.includes(r.id)
                      ? tr('Sitting out')
                      : m.waiting.includes(r.id)
                        ? tr('Reserve {0}', m.waiting.indexOf(r.id) + 1)
                        : tr('Available')}
            </b>
            <small>{[m.venue, courtName(m.court)].filter(Boolean).join(' · ')}</small>
          </button>
        )
      })}
      <div className="night-panel player-range">
        <small>{tr('Counting')}</small>
        <b className="night-number">{label}</b>
        <small>{quantity('{0} matches', r.total)}</small>
        <PeriodPick key={period} />
      </div>
      {next.length > 1 && (
        <button type="button" className="q-text" onClick={() => set(!more)}>
          {more ? tr('Show less') : tr('Show {0} more', next.length - 1)}
        </button>
      )}
    </div>
  )
}
