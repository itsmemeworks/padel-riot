import { quantity } from './quantities'
import { useMemo, useState, type CSSProperties } from 'react'
import { FileSpreadsheet, ArrowUpRight } from 'lucide-react'
import { confirmed, localTime, name, player, pretty } from './display'
import {
  currentRanks,
  rankFrames,
  record,
  leaderboard,
  rankOrder,
  type RankRow,
  type Stats as Line,
} from '../shared/stats'
import { ledger, type Unit } from '../shared/season'
import { nextTarget } from '../shared/badges'
import { useClub } from './context'
import { tr } from './language'
import { Avatar, Stack, px, stash, Tabs, Toggle } from './ui'
import {
  StatsPage,
  useBook,
  useLeagueAnswers,
  choices,
  Export,
  StatsEmpty as BlankTable,
} from './StatsDesk'
import { Dossier, LastGames, Scrub, Form, rate, pc, usePlayback } from './RaceTrack'
import { NightSheet } from './NightSheet'
import { PlayerLink } from './PlayerLink'
import { Medal, useHonours } from './ClubMedal'
import { avatarTint } from './design'
import type { Answer } from './StatProof'

function Lane({
  q,
  place,
  focus,
  review,
  choose,
}: {
  q: RankRow
  place: number
  focus: boolean
  review: boolean
  choose: () => void
}) {
  const { g, me, go } = useClub()
  const who = player(g, q.id)
  const title = name(g, q.id)
  const v = rate(q.wins, q.total)
  const wide = q.total ? Math.max(9, Math.min(100, v / 0.78)) : 0
  const description = review
    ? tr('in review')
    : q.total < 5
      ? quantity('{0} played', q.total)
      : tr('{0} of {1}', q.wins, q.total)
  const out = wide <= 42
  const click = () => (window.matchMedia('(min-width: 768px)').matches ? choose() : go('player/' + q.id))
  return (
    <button
      type="button"
      className="lane"
      style={
        {
          '--place': place - 1,
          '--person': avatarTint(who?.colour ?? who?.avatar),
          '--rate': wide + '%',
        } as CSSProperties
      }
      data-place={q.rank || undefined}
      data-played={q.total}
      data-early={q.total < 5 || undefined}
      data-out={out || undefined}
      aria-pressed={focus}
      aria-description={q.id === me ? title : undefined}
      aria-label={
        q.total
          ? (q.rank ? q.rank + '. ' : '') +
            (q.id === me ? tr('You') : title) +
            ', ' +
            pc(v) +
            '%, ' +
            description
          : (q.id === me ? tr('You') : title) + ', ' + tr('Yet to play')
      }
      onClick={click}
    >
      <span className="night-number">{q.rank || '–'}</span>{' '}
      <span className="lane-main">
        <span className="lane-meter">
          <b>{q.id === me ? tr('You') : title}</b> <Avatar p={who} size={36} decorative />
        </span>
      </span>
      <span className="lane-info">
        {q.total ? (
          <>
            <strong className="night-number">
              {pc(v)}
              <small>%</small>
            </strong>
            <small>{description}</small>
          </>
        ) : (
          <small>{tr('Yet to play')}</small>
        )}
      </span>
    </button>
  )
}
const unitNames = () =>
  [
    ['matches', tr('Matches')],
    ['sets', tr('Sets')],
    ['games', tr('Games')],
  ] as const
export function TableMetric({ unit, set }: { unit: Unit; set: (v: Unit) => void }) {
  return <Tabs label={tr('Count')} value={unit} onChange={set} options={unitNames()} />
}
function Totals({ onForm, onExport }: { onForm: (s: Line) => void; onExport: () => void }) {
  const { rows, places } = useBook()
  const { g } = useClub()
  const [unit, set] = useState<Unit>('matches')
  const order = rows
    .filter((r) => r.total && !player(g, r.id)?.retired)
    .map((r) => ({ r, ...ledger(r, unit) }))
  if (unit !== 'matches') order.sort((a, b) => rate(b.won, b.total) - rate(a.won, a.total))
  const ties = unit === 'matches' && rows.some((r) => r.draws)
  return (
    <>
      <section className="night-panel q-log">
        <TableMetric unit={unit} set={set} />
        <table aria-label={tr('Overall scores')} className="q-units">
          <thead>
            <tr>
              <th aria-label={tr('Place')}>#</th>
              <th>{tr('Player')}</th>
              {[
                [tr('P'), tr('Played')],
                [tr('W'), tr('Won')],
                [tr('L'), tr('Lost')],
                ...(ties ? [[tr('D'), tr('Draw')]] : []),
              ].map(([a, b]) => (
                <th key={b} aria-label={b}>
                  <span>{a}</span>
                  <b>{b}</b>
                </th>
              ))}
              <th>+/−</th>
              <th aria-label={tr('Win rate')}>%</th>
            </tr>
          </thead>
          <tbody>
            {order.map(({ r, won, lost, total, diff, rate: v }) => (
              <tr key={r.id}>
                <td>{places.get(r.id) ?? '–'}</td>
                <th scope="row">
                  <div className="q-line">
                    <Avatar p={player(g, r.id)} size={31} decorative />
                    <div>
                      <PlayerLink id={r.id} />
                      <button
                        className="q-form"
                        type="button"
                        aria-label={tr('{0}’s last five', name(g, r.id))}
                        onClick={() => onForm(r)}
                      >
                        <Form row={r} />
                      </button>
                    </div>
                  </div>
                </th>
                <td aria-label={tr('Played')}>{total}</td>
                <td aria-label={tr('Won')}>{won}</td>
                <td aria-label={tr('Lost')}>{lost}</td>
                {ties && <td aria-label={tr('Draw')}>{r.draws}</td>}
                <td aria-label="+/−" data-up={Math.sign(diff)}>
                  {px(diff)}
                </td>
                <td aria-label={tr('Win rate')}>{total ? v : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="q-note">
          {unit === 'matches'
            ? tr('Ranked by win rate, then wins, then set difference, then game difference.')
            : unit === 'sets'
              ? tr('A match tie-break counts as a set.')
              : tr('Match tie-break points aren’t games, so they’re left out.')}
        </p>
      </section>
      <button type="button" className="btn soft" onClick={onExport}>
        <FileSpreadsheet />
        {tr('Take it to a spreadsheet')}
      </button>
    </>
  )
}
export function LeagueExtras() {
  const { g, now, me, go } = useClub()
  const { badges, owners } = useHonours(me)
  const next = nextTarget(badges, player(g, me)?.pin)
  const year = localTime(now, g.settings.timeZone).day.slice(0, 4)
  return (
    <div className="q-gifts">
      <button type="button" className="q-gift" onClick={() => go('wrapped')}>
        <span className="night-ticket">{tr('Your {0}, Wrapped.', year)}</span>
        <b>{tr('Your year in numbers. One of them’s flattering.')}</b>
        <span className="q-cards" aria-hidden>
          <i />
          <i />
          <i>{year.slice(-2)}</i>
        </span>
      </button>
      <button type="button" className="q-bag night-panel" onClick={() => go('achievements/' + me)}>
        <span>
          <strong className="night-ticket">
            {tr('{0} of {1}', badges.filter((x) => x.earned).length, badges.length)}
          </strong>{' '}
          <b>{tr('Your badges')}</b>
          {next && <small>{tr(next.desc, next.target)}</small>}
        </span>
        <span aria-hidden>
          {badges
            .filter((x) => x.earned)
            .slice(-3)
            .concat(next ? [next] : [])
            .slice(-3)
            .map((v, i) => (
              <Medal key={i} size={50} goal={v} holders={owners[v.art].length} />
            ))}
        </span>
      </button>
    </div>
  )
}
function Answers() {
  const { g, go } = useClub()
  const { checked, members } = useBook()
  const answers = useLeagueAnswers()
  const facts = useMemo(() => {
    const { rivals, pairs, lifts, tips, runs } = answers
    const own = rivals[0],
      pair = pairs[0],
      lift = lifts[0],
      tip = tips[0],
      run = runs[0]
    const from = lift?.carrier,
      other = from && from === lift.a.id ? lift.b.id : lift?.a.id
    const rivalsTied = rivals.filter((r) => r.total === own.total && r.wins === own.wins)
    const pairsTied = pairs.filter((r) => r.total === pair.total && r.wins === pair.wins)
    const liftsTied = lifts.filter(
      (r) => Math.max(r.liftA, r.liftB) === Math.max(lift.liftA, lift.liftB),
    )
    const tipsTied = tips.filter((r) => r.points === tip.points)
    const runsTied = runs.filter((r) => r.peak === run.peak)
    const early = tr('Early days')
    const list: {
      id: string
      tone: string
      people: string[]
      value: string
      unit?: string
      text: string
    }[] = [
      {
        id: 'rivals',
        tone: 'orange',
        people: own ? [own.id, own.other] : [],
        value: own ? own.wins + '–' + own.losses : '',
        text: !own
          ? early
          : own.wins === own.losses
            ? rivalsTied.length > 1
              ? tr('{0} rivalries are level.', rivalsTied.length)
              : tr('{0} and {1}. Dead level.', name(g, own.id), name(g, own.other))
            : rivalsTied.length > 1
              ? tr('{0} pairs share the lead.', rivalsTied.length)
              : tr('{0} over {1}', name(g, own.id), name(g, own.other)),
      },
      {
        id: 'pairs',
        tone: 'mint',
        people: pair ? [pair.id, pair.partner] : [],
        value: pair ? pair.rate + '%' : '',
        unit: pair && tr('from {0}', pair.total),
        text:
          pairsTied.length > 1
            ? tr('{0} pairs share the lead.', pairsTied.length)
            : pair
              ? name(g, pair.id) + ' & ' + name(g, pair.partner)
              : early,
      },
      {
        id: 'carry',
        tone: 'lime',
        people: from ? [from, other] : [],
        value: from ? px(Math.max(lift.liftA, lift.liftB)) : '',
        unit: from ? tr('points') : '',
        text:
          liftsTied.length > 1
            ? tr('{0} pairs share the lead.', liftsTied.length)
            : from
              ? tr('{0} lifts {1}', name(g, from), name(g, other))
              : early,
      },
      {
        id: 'guess',
        tone: 'pink',
        people: tip?.points ? tipsTied.map((r) => r.id) : [],
        value: tip?.total ? String(tip.points) : '',
        unit: tip?.total ? tr('points') : '',
        text: !tip?.total
          ? tr('No predictions yet')
          : !tip.points
            ? tr('No points yet.')
            : tipsTied.length > 1
              ? tr('{0} share the lead.', tipsTied.length)
              : quantity('{0}, {1} exact', name(g, tip.id), tip.exact),
      },
      {
        id: 'records',
        tone: 'deep',
        people: run?.peak ? runsTied.map((r) => r.id) : [],
        value: run?.peak ? String(run.peak) : '',
        unit: run?.peak ? tr('in a row') : '',
        text: run?.peak
          ? runsTied.length > 1
            ? tr('{0} share the record.', runsTied.length)
            : tr('{0}, the longest yet', name(g, run.id))
          : early,
      },
    ]
    return list
  }, [g, answers])
  const month = useMemo(() => {
    if (!checked.length) return []
    const latest = checked[0].day.slice(0, 7)
    const results = checked.filter((m) => m.day.startsWith(latest))
    const sorted = leaderboard(members, results).filter((r) => r.total)
    return sorted.filter((r) => !rankOrder(r, sorted[0]))
  }, [checked, members])
  const high = month[0]
  return (
    <section className="q-col">
      <div className="q-line spread">
        <h2>{tr('Settle something else')}</h2>
        <button className="q-text" type="button" onClick={() => go('stats/months')}>
          {tr('Month by month')}
        </button>
      </div>
      <div className="q-suggestions">
        {facts.map(({ id, tone, people, value, unit, text }) => (
          <button
            key={id}
            type="button"
            onClick={() =>
              go('stats/' + id + (id === 'rivals' && people.length === 2 ? '/' + people.join('/') : ''))
            }
            data-tone={tone}
          >
            <b>{choices[id]()}</b>
            <span>
              <Stack g={g} list={people} size={34} limit={3} />
            </span>
            <span className="q-line">
              <span className="night-number">{value}</span>
              <small>{unit}</small>
            </span>
            <small>{text}</small>
          </button>
        ))}
        <button type="button" onClick={() => go('stats/months')} data-tone="last">
          <b>{tr('Whose month was it?')}</b>
          {high ? (
            <>
              <span>
                <Stack g={g} list={month.map((r) => r.id)} size={34} limit={3} />
              </span>
              <span className="night-ticket">
                {month.length > 1 ? tr('{0} share the lead.', month.length) : name(g, high.id)}
              </span>
              <small>{tr('{0} of {1}', high.wins, high.total)}</small>
            </>
          ) : (
            <ArrowUpRight />
          )}
        </button>
      </div>
    </section>
  )
}
function UnderReview() {
  const { reviews, toggle, preview } = useBook()
  if (!reviews.length) return null
  const count = reviews[0].review?.approved.length ?? 0
  return (
    <section className="night-panel q-review">
      <Toggle on={preview} onChange={toggle}>
        <b>{tr('Count results still in review')}</b>
        <small>
          {reviews.length === 1
            ? tr(
                '{0} of four have agreed it. Official places, badges and prediction points wait until it’s final.',
                count,
              )
            : tr(
                '{0} results in review. Official places, badges and prediction points wait until they’re final.',
                reviews.length,
              )}
        </small>
      </Toggle>
    </section>
  )
}
export function LeagueRace() {
  const { g, me, go, now } = useClub()
  const b = useBook()
  const { games, members, rows, period, preview } = b
  const key = 'league:' + g.id
  const [view, setView] = useState<'race' | 'table'>(() => (stash(key) === 'table' ? 'table' : 'race'))
  const [sel, pick] = useState(me),
    [peek, form] = useState<string>(),
    [exporting, emit] = useState(false)
  const { frames, current } = useMemo(() => {
    const active = members.filter((p) => !p.retired)
    if (view === 'table') return { frames: [], current: currentRanks(active, games) }
    const frames = rankFrames(active, games)
    return { frames, current: frames.at(-1) ?? [] }
  }, [games, members, view])
  const n = games.length
  const frame = usePlayback(g.id + period + preview + view, n)
  const i = frame.i,
    l = view === 'table' ? current : (frames[i] ?? [])
  const end = i === n - 1,
    top = l[0],
    rival = l[1]?.rank ? l[1] : undefined
  const gap = top && rival ? rate(top.wins, top.total) - rate(rival.wins, rival.total) : 0
  const early = !top?.rank
  const leaders = l.filter((row) => row.rank === 1)
  const tied = leaders.length > 1
  const narrow = gap < 0.05
  const prefix = useMemo(() => (end ? games : games.slice(-i - 1)), [games, end, i])
  const marking = preview
    ? new Set(prefix.filter((m) => !confirmed(m, now)).flatMap((m) => m.slots))
    : new Set<string>()
  const focused = l.find((x) => x.id === sel) ?? top
  const chosen = focused
    ? end
      ? rows.find((x) => x.id === focused.id)!
      : record(prefix, focused.id)
    : undefined
  const other = rival ? name(g, rival.id) : ''
  const mine = top?.id === me
  const leader = top ? name(g, top.id) : ''
  const first = (person: string, they: boolean) => {
    if (!top) return tr('Nothing played yet')
    if (early) return tr('Too early to call.')
    if (tied)
      return marking.size
        ? tr('{0} share the lead, if it stands.', leaders.length)
        : end
          ? tr('{0} share the lead.', leaders.length)
          : tr('{0} shared the lead.', leaders.length)
    if (marking.size)
      return they ? tr('You’re top. If it stands.') : tr('{0}’s top, if it stands.', person)
    if (!end) return they ? tr('You were top.') : tr('{0} was top.', person)
    if (!rival || narrow) return they ? tr('You’re top.') : tr('{0}’s top.', person)
    if (they) return tr('You’re top. Tell {0}.', other)
    return gap < 1
      ? tr('{0}’s top. Just.', person)
      : gap < 6
        ? tr('{0}’s top.', person)
        : tr('{0}’s miles clear.', person)
  }
  const lead = () => {
    if (!top) return undefined
    // Each replay sentence already supplies the stop after its date.
    const matchDay = () => pretty(prefix[0].day).replace(/\.$/, '')
    if (early)
      return tr('A place means nothing until you’ve played five. Match {0}, {1}.', i + 1, matchDay())
    if (tied || !rival || narrow)
      return tr('Ranked by win rate, then wins, then set difference, then game difference.')
    const margin = pc(gap)
    if (end)
      return rival.id === me
        ? quantity('{0} points clear of you. Win rate decides it.', margin)
        : quantity('{0} points clear of {1}. Win rate decides it.', margin, other)
    const day = matchDay()
    return rival.id === me
      ? quantity('After match {0}, on {1}. {2} was {3} points ahead of you.', i + 1, day, leader, margin)
      : quantity(
          'After match {0}, on {1}. {2} {4} points ahead of {3}.',
          i + 1,
          day,
          mine ? tr('You were') : tr('{0} was', leader),
          other,
          margin,
        )
  }
  const colors = useMemo(() => {
    const map = new Map(members.map((p) => [p.id, avatarTint(p.colour ?? p.avatar)]))
    return frames.map((f) =>
      f[0]?.rank && f[1]?.rank !== 1 ? (map.get(f[0]?.id) ?? 'var(--pr-c-lilac)') : 'var(--pr-c-lilac)',
    )
  }, [members, frames])
  const share: Answer | undefined = top
    ? {
        kind: 'table',
        title: (who) => first(who(top.id), false),
        words: (who) => first(who(top.id), false),
        frame: tr('Match {0} of {1}', i + 1, n),
        review: marking.size > 0,
        entries: l
          .filter((r) => r.total)
          .map((r) => ({
            id: r.id,
            place: r.rank,
            value: pc(rate(r.wins, r.total)) + '%',
            ratio: r.wins / r.total,
          })),
      }
    : undefined
  const last = rows.find((r) => r.id === peek && r.total > 0)
  return (
    <StatsPage
      view="top"
      title={first(leader, mine)}
      lead={lead()}
      share={share}
      tools={
        n > 0 && (
          <Tabs
            label={tr('Show as')}
            value={view}
            options={[
              ['race', tr('Race')],
              ['table', tr('Table')],
            ]}
            onChange={(v) => {
              stash(key, v)
              setView(v)
            }}
          />
        )
      }
    >
      <div className="q-split">
        <div className="q-col">
          <UnderReview />
          {!n ? (
            <BlankTable />
          ) : view === 'table' ? (
            <Totals onForm={(q) => form(q.id)} onExport={() => emit(true)} />
          ) : (
            <section className="night-panel flush q-race" aria-label={tr('Ranking replay')}>
              <div className="lanes" style={{ '--players': l.length } as CSSProperties}>
                {l.map((r, k) => (
                  <Lane
                    key={r.id}
                    q={r}
                    place={k + 1}
                    review={marking.has(r.id)}
                    focus={sel === r.id}
                    choose={() => pick(r.id)}
                  />
                ))}
              </div>
              <Scrub
                frame={frame}
                game={prefix[0]}
                label={tr('Rankings after match')}
                winner={early ? '' : tied ? tr('{0} share the lead.', leaders.length) : leader}
                colours={colors}
              />
              <div className="q-led">
                <span>{tr('Matches spent top')}</span>
                {current
                  .filter((r) => r.leads)
                  .sort((a, b) => b.leads - a.leads)
                  .map((q) => (
                    <PlayerLink key={q.id} size={24} id={q.id}>
                      {name(g, q.id) + ' ' + q.leads}
                    </PlayerLink>
                  ))}
              </div>
            </section>
          )}
        </div>
        {chosen && <Dossier line={chosen} history={focused} selectedGames={prefix} />}
      </div>
      {n > 0 && (
        <>
          <Answers />
          <LeagueExtras />
        </>
      )}
      {last && (
        <NightSheet
          close={() => form(undefined)}
          title={last.id === me ? tr('Your last five') : tr('{0}’s last five', name(g, last.id))}
          foot={
            <button className="btn primary" onClick={() => go('player/' + last.id)}>
              {last.id === me
                ? tr('Everything about you')
                : tr('Everything about {0}', name(g, last.id))}
            </button>
          }
        >
          <LastGames line={last} />
        </NightSheet>
      )}
      {exporting && <Export close={() => emit(false)} />}
    </StatsPage>
  )
}
