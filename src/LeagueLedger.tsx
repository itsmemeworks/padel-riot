import { quantity } from './quantities'
import { useState, useMemo, useEffect, useRef, type CSSProperties } from 'react'
import { ChevronDown } from 'lucide-react'
import { name, player, counts, type Game, type Group, pretty, names, clockLabel } from './display'
import { type Stats as Line, pickLog, tips, percent, rankOrder } from '../shared/stats'
import { place as predictionPlace } from '../shared/match-story'
import { frequencies, matchRecords, months } from '../shared/season'
import { useClub } from './context'
import { tr, locale } from './language'
import { Avatar, Stack, Tabs } from './ui'
import { PlayerLink } from './PlayerLink'
import { civil } from './TimePaint'
import { weekday } from './When'
import { avatarTint } from './design'
import { StatsPage, GameRows, Faces, useBook } from './StatsDesk'
import { dec } from './RaceTrack'
import type { Answer } from './StatProof'
import './league-ledger.css'
const english = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
]
function number(n: number, upper = false) {
  const v = locale().startsWith('en') ? (english[n] ?? String(n)) : String(n)
  return upper ? v.slice(0, 1).toUpperCase() + v.slice(1) : v
}
export function RunChart({ rows }: { rows: Line[] }) {
  const { g, go } = useClub()
  const order = rows.filter((x) => x.total).sort((a, b) => b.streak - a.streak)
  const pos = Math.max(1, order[0]?.streak ?? 0),
    neg = Math.max(1, -(order.at(-1)?.streak ?? 0))
  const block = Math.min(20, 230 / Math.max(pos, neg))
  const h = 80 + pos * block,
    d = 80 + neg * block
  return (
    <div className="q-col">
      <b>{tr('Right now')}</b>
      <div className="runs-wrap" tabIndex={order.length > 8 ? 0 : undefined}>
        <div
          className="run-race"
          style={
            {
              '--players': order.length,
              '--above': h + 'px',
              '--below': d + 'px',
              '--step': block + 'px',
            } as CSSProperties
          }
        >
          {order.map((r, i) => {
            const down = r.streak < 0
            return (
              <button
                key={r.id}
                className="q-run"
                data-down={down}
                style={{ '--idx': i } as CSSProperties}
                aria-label={
                  name(g, r.id) +
                  ' · ' +
                  (r.streak === 0
                    ? tr('Draw')
                    : down
                      ? quantity('{0} defeats in a row', -r.streak)
                      : quantity('{0} wins in a row', r.streak))
                }
                type="button"
                onClick={() => go('player/' + r.id)}
              >
                <b className="night-number">{Math.abs(r.streak)}</b>
                <Avatar p={player(g, r.id)} decorative size={35} />
                {Math.abs(r.streak) > 200 ? (
                  <span className="stacked-run" style={{ height: block * Math.abs(r.streak) }} />
                ) : (
                  Array.from({ length: Math.abs(r.streak) }, (_, k) => <i key={k} />)
                )}
              </button>
            )
          })}
        </div>
      </div>
      <small className="q-note">{tr('Each block is a match. Up is winning, down isn’t.')}</small>
    </div>
  )
}
function cases(games: Game[]) {
  const r = matchRecords(games)
  const setAll = games.filter((m) => {
    const s = m.score?.sets
    return s && s.length >= 2 && (s[0][0] - s[0][1]) * (s[1][0] - s[1][1]) < 0
  })
  const reversed = games.filter((m) => {
    const c = counts(m.score!),
      w = c.winner
    const first = m.score!.sets[0]
    return w >= 0 && first[w as 0 | 1] < first[1 - w]
  })
  return [
    { title: tr('Most games in a match'), ...r.longest },
    { title: tr('Biggest win, in games'), ...r.biggest, plus: true },
    { title: tr('Most tie-breaks in a match'), ...r.most },
    { title: tr('One set all'), value: r.splits, leaders: setAll, of: true },
    { title: tr('Won from a set down'), value: r.comebacks, leaders: reversed, of: true },
  ].filter((t) => t.value)
}
export function RecordBook() {
  const { g, me } = useClub()
  const { games, rows } = useBook()
  const [open, set] = useState('')
  const special = useMemo(() => cases(games), [games])
  const values = [
    ['peak', tr('Longest winning run')],
    ['worst', tr('Longest losing run')],
    ['comebacks', tr('Comebacks from a set down')],
    ['deciders', tr('Deciding sets won')],
    ['clean', tr('Straight-set wins')],
    ['tiebreaks', tr('Tie-breaks won')],
    ['bagels', tr('Sets won 6–0')],
    ['minutes', tr('Hours booked')],
  ] as const
  const records = values.map(([key, title]) => {
    const max = Math.max(0, ...rows.map((q) => q[key]))
    return {
      key,
      title,
      best: max,
      number: max ? dec(key === 'minutes' ? max / 60 : max) : '–',
      ids: rows.filter((r) => max && r[key] === max).map((r) => r.id),
    }
  })
  const { ids, best } = records[0]
  const title = (who: (id: string) => string, mine = false) =>
    !best
      ? tr('What’s happened?')
      : ids.length > 1
        ? ids.length === 2
          ? tr('{0} in a row. Twice over.', number(best, true))
          : tr('{0} in a row. {1} share it.', number(best, true), ids.length)
        : mine && ids[0] === me
          ? tr('You won {0} in a row.', number(best))
          : tr('{0} won {1} in a row.', who(ids[0]), number(best))
  const own = rows.find((p) => p.id === me)
  const scores = useMemo(() => frequencies(games), [games])
  const total = scores.reduce((sum, [, n]) => sum + n, 0)
  const share: Answer | undefined = best
    ? {
        kind: 'record',
        focus: { type: 'record', count: best },
        title: (f) => title(f),
        words: (f) => title(f) + ' ' + ids.map(f).join(', '),
        entries: ids.map((id) => ({ id, value: String(best) })),
      }
    : undefined
  return (
    <StatsPage
      view="records"
      title={title((id) => name(g, id), true)}
      share={share}
      empty={!games.length}
      lead={
        own?.total && best
          ? tr('Nobody’s beaten it. You’re on {0} now.', Math.max(0, own.streak))
          : undefined
      }
    >
      <div className="q-split evidence-grid">
        <div className="q-col">
          <RunChart rows={rows} />
          <b>{tr('Matches worth reopening')}</b>
          <div className="night-panel flush records-reopen">
            {special.map((t) => (
              <section className="record-case" key={t.title}>
                <button
                  type="button"
                  aria-expanded={open === t.title}
                  onClick={() => set(open === t.title ? '' : t.title)}
                >
                  <span>
                    <b>{t.title}</b>
                    {t.of ? (
                      <small>{quantity('{0} of {1} matches', t.leaders.length, games.length)}</small>
                    ) : (
                      t.leaders.length > 1 && (
                        <small>{tr('{0} matches tie for it', t.leaders.length)}</small>
                      )
                    )}
                  </span>
                  <b className="night-number">
                    {'plus' in t && t.plus ? '+' : ''}
                    {t.value}
                  </b>
                  <ChevronDown size={18} />
                </button>
                {open === t.title && <GameRows games={t.leaders} first={2} />}
              </section>
            ))}
          </div>
        </div>
        <div className="q-col">
          <b>{tr('The record book')}</b>
          <div className="night-panel flush record-book">
            {records.map((r) => (
              <div key={r.key} className="record-holder">
                <span>
                  <b>{r.title}</b>
                  <small>{r.ids.map((id) => (id === me ? tr('You') : name(g, id))).join(', ')}</small>
                </span>
                <span className="record-faces">
                  {r.ids.map((id) => (
                    <PlayerLink key={id} id={id} size={31} faceOnly />
                  ))}
                </span>
                <b className="night-number">{r.number}</b>
              </div>
            ))}
          </div>
          {!!scores.length && (
            <>
              <b>{tr('How sets finish')}</b>
              <div className="night-panel q-histogram">
                {scores.map(([s, v]) => (
                  <div key={s}>
                    <b className="night-number">{s}</b>
                    <span>
                      <i style={{ width: (v * 100) / scores[0][1] + '%' }} />
                    </span>
                    <b>{v}</b>
                  </div>
                ))}
              </div>
              <p className="q-note">
                {quantity('{0} completed sets, excluding match tie-breaks', total)}
              </p>
            </>
          )}
        </div>
      </div>
    </StatsPage>
  )
}

export function MonthsPage() {
  const { g, me } = useClub(),
    { checked, members } = useBook()
  const history = useMemo(
    () =>
      months(checked, members)
        .reverse()
        .map((m) => {
          const rows = m.rows.filter((r) => r.total)
          // Keep the chart's physical rows distinct while sharing the
          // monthly place of everyone level on all the tie-breaks.
          const places = rows.map((r) => rows.findIndex((p) => !rankOrder(r, p)) + 1)
          const leaders = rows.filter((_, i) => places[i] === 1)
          return { ...m, rows, places, leaders }
        }),
    [members, checked],
  )
  const [at, choose] = useState('')
  const [id, follow] = useState(me)
  const selected = history.find((m) => m.month === at) ?? history.at(-1)
  const list = members.filter((p) => history.some((m) => m.rows.some((r) => r.id === p.id)))
  const winners = list
    .map((p) => ({
      id: p.id,
      total: history.filter((m) => m.leaders.some((r) => r.id === p.id)).length,
    }))
    .sort((a, b) => b.total - a.total)
  const wins = winners.find((x) => x.id === id)?.total ?? 0
  const top = winners[0]
  const shared = winners.filter((p) => p.total === top.total).length
  const grid = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (grid.current && !at) grid.current.scrollLeft = grid.current.scrollWidth
  }, [at, checked.length])
  const title = (f: (id: string) => string, you = false) =>
    !wins
      ? tr('Month by month')
      : you && id === me
        ? wins === 1
          ? tr('One month was yours.')
          : tr('{0} months were yours.', number(wins, true))
        : wins === 1
          ? tr('One month was {0}’s.', f(id))
          : tr('{0} months were {1}’s.', number(wins, true), f(id))
  const who = (key: string) => (key === me ? tr('You') : name(g, key))
  const sub =
    shared > 1
      ? tr('{0} tied for most months on top, with {1} each.', shared, top.total)
      : history.length === 1
        ? tr('One month, one table. Win rate that month, whoever played.')
        : top
          ? tr(
              '{0} months, {1} tables. Win rate that month, whoever played. {2} topped the most, with {3}.',
              number(history.length, true),
              number(history.length),
              who(top.id),
              top.total,
            )
          : undefined
  const multiYear = history[0]?.month.slice(0, 4) !== history.at(-1)?.month.slice(0, 4)
  const years = history.map((x, i) =>
    Number(multiYear && i > 0 && x.month.slice(0, 4) !== history[i - 1].month.slice(0, 4)),
  )
  const seats = history.map((m) => m.rows.findIndex((x) => x.id === id))
  const size = Math.max(1, ...history.map((m) => m.rows.length))
  const share: Answer | undefined = selected
    ? {
        kind: 'table',
        title: (f) =>
          civil(selected.month + '-01', { month: 'long', year: 'numeric' }) +
          ' · ' +
          (selected.leaders.length > 1
            ? tr('{0} share the lead.', selected.leaders.length)
            : f(selected.rows[0].id)),
        words: (f) => title(f) + ' ' + civil(selected.month + '-01', { month: 'long', year: 'numeric' }),
        entries: selected.rows.map((r, i) => ({
          id: r.id,
          place: selected.places[i],
          value: r.rate + '%',
          ratio: r.rate / 100,
          detail: tr('{0} of {1}', r.wins, r.total),
        })),
      }
    : undefined
  return (
    <StatsPage
      view="months"
      on="top"
      period={false}
      title={title((p) => name(g, p), true)}
      lead={sub}
      empty={!history.length}
      share={share}
    >
      <Faces ids={list.map((p) => p.id)} selected={id} pick={follow} detail />
      {selected && (
        <div className="q-split month-view">
          <div className="night-panel months-scroll" ref={grid}>
            <div className="months-grid" style={{ '--n': history.length, '--h': size } as CSSProperties}>
              <div className="q-month-rank" aria-hidden>
                <span />
                {Array.from({ length: size }, (_, i) => (
                  <small key={i}>{selected.places[i]}</small>
                ))}
              </div>
              {history.map((m, i) => {
                const date = m.month + '-01'
                const place = seats[i]
                const short = civil(date, { month: 'short' })
                const key = short + ' ' + m.month.slice(0, 4)
                const result = place >= 0 ? m.rows[place] : undefined
                return (
                  <button
                    type="button"
                    key={m.month}
                    data-month={m.month}
                    data-year={years[i] === 1}
                    aria-pressed={selected.month === m.month}
                    aria-label={
                      key +
                      ' · ' +
                      (result
                        ? name(g, id) +
                          ' · #' +
                          m.places[place] +
                          ' · ' +
                          result.rate +
                          '% · ' +
                          quantity('{0} matches', result.total)
                        : tr('{0} hasn’t played yet.', name(g, id)))
                    }
                    onKeyDown={(e) => {
                      const offset = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
                      if (offset) {
                        e.preventDefault()
                        grid.current
                          ?.querySelectorAll<HTMLButtonElement>('button[data-month]')
                          [i + offset]?.focus()
                      }
                    }}
                    onClick={() => choose(m.month)}
                  >
                    <b>
                      {short}
                      {multiYear && <small>{m.month.slice(0, 4)}</small>}
                    </b>
                    {m.rows.map((r, j) => {
                      const diff = seats[i + 1] - j
                      return (
                        <span
                          key={r.id}
                          data-on={r.id === id}
                          title={
                            name(g, r.id) + ' · ' + r.rate + '% · ' + quantity('{0} matches', r.total)
                          }
                        >
                          {place === j && seats[i + 1] >= 0 && (
                            <svg
                              aria-hidden
                              preserveAspectRatio="none"
                              viewBox={diff < 0 ? '0 -10 1 10' : '0 0 1 10'}
                              style={{
                                height: diff ? Math.abs(diff) * 100 + '%' : 4,
                                bottom: diff < 0 ? '50%' : undefined,
                                top: diff < 0 ? undefined : diff ? '50%' : 'calc(50% - 2px)',
                              }}
                            >
                              <line
                                x1={0}
                                x2={1}
                                y1={diff ? 0 : 5}
                                y2={diff < 0 ? -10 : diff ? 10 : 5}
                                stroke="currentColor"
                                vectorEffect="non-scaling-stroke"
                                strokeWidth="4"
                              />
                            </svg>
                          )}
                          <Avatar size={36} p={player(g, r.id)} decorative />
                        </span>
                      )
                    })}
                    {m.rows.length < size &&
                      Array.from({ length: size - m.rows.length }, (_, k) => <i key={k} />)}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="q-col">
            <b>
              {quantity(
                '{0}, {1} matches',
                civil(selected.month + '-01', {
                  month: 'long',
                  year: multiYear ? 'numeric' : undefined,
                }),
                selected.games.length,
              )}
            </b>
            <div className="night-panel flush k-list">
              {selected.rows.map((r, i) => (
                <MonthRow key={r.id} r={r} place={selected.places[i]} on={r.id === id} follow={follow} />
              ))}
            </div>
            <div className="night-panel">
              <GameRows key={selected.month} games={selected.games} />
            </div>
          </div>
        </div>
      )}
    </StatsPage>
  )
}
function MonthRow({
  r,
  place,
  on,
  follow,
}: {
  r: Line
  place: number
  on: boolean
  follow: (id: string) => void
}) {
  const { g, me } = useClub()
  return (
    <button type="button" aria-pressed={on} className="month-row" onClick={() => follow(r.id)}>
      <small>{place}</small>
      <Avatar p={player(g, r.id)} size={32} decorative />
      <span>
        <b>{r.id === me ? tr('You') : name(g, r.id)}</b>
        <small>{tr('{0} of {1}', r.wins, r.total)}</small>
      </span>
      <b className="night-number">{r.rate}%</b>
    </button>
  )
}

export function setWords(g: Group, m: Game, pair: number[], actual = false) {
  const won = pair[0] === pair[1] ? -1 : pair[0] > pair[1] ? 0 : 1
  if (won < 0) return tr('Draw') + ' ' + pair.join('–')
  const team = names(g, m.slots.slice(won * 2, won * 2 + 2))
  const score = won === 0 ? pair.join('–') : [...pair].reverse().join('–')
  return actual ? tr('{0} won {1}', team, score) : tr('{0} to win {1}', team, score)
}
export function CallsStrip({ id, rest = false }: { id: string; rest?: boolean }) {
  const { g, me, go, now } = useClub(),
    { checked } = useBook()
  const [k, more] = useState(10)
  const { calls, best, run } = useMemo(() => pickLog(checked, id, rest, now), [checked, id, rest, now])
  const last = calls.slice(0, 40).reverse()
  const correct = calls.filter((q) => q.points > 0).length
  const exact = calls.filter((q) => q.points === 5).length
  return (
    <section className="q-col">
      <b>{id === me ? tr('Your calls') : tr('{0}’s calls', name(g, id))}</b>
      <div className="night-panel q-col">
        <div className="q-trio">
          <div>
            <small>{tr('Right in a row')}</small>
            <b className="night-number">{calls.length ? run : '–'}</b>
          </div>
          <div>
            <small>{tr('Best run')}</small>
            <b className="night-number">{calls.length ? best : '–'}</b>
          </div>
          <div>
            <small>{tr('Got right')}</small>
            <b className="night-number">{calls.length ? percent(correct, calls.length) + '%' : '–'}</b>
          </div>
        </div>
        {calls.length ? (
          <>
            <div
              className="q-tips-chart"
              role="img"
              aria-label={quantity('{0} calls, {1} right, {2} exact', calls.length, correct, exact)}
            >
              {last.map(({ game, points }) => (
                <i key={game.id} data-p={points} />
              ))}
            </div>
            <small className="q-note">
              {last.length === 1
                ? tr('Last call. Tall is exact, half is the winner, flat is wrong.')
                : tr('The last {0}. Tall is exact, half is the winner, flat is wrong.', last.length)}
            </small>
          </>
        ) : (
          <p className="q-note">{tr('No predictions yet')}</p>
        )}
      </div>
      {calls.length > 0 && (
        <div className="night-panel flush k-list">
          {calls.slice(0, k).map(({ game: m, predicted, actual, points }) => (
            <button key={m.id} type="button" onClick={() => go('match/' + m.id + '/call')}>
              <Stack list={m.slots} g={g} size={25} />
              <span>
                <b>{setWords(g, m, predicted)}</b>
                <small>
                  {pretty(m.day)} · {setWords(g, m, actual, true)}
                </small>
              </span>
              <b className="q-label" data-right={!!points}>
                {points ? '+' + points : 0}
              </b>
            </button>
          ))}
          {calls.length > k && (
            <button type="button" className="q-text" onClick={() => more(k + 10)}>
              {tr('Show {0} more', Math.min(10, calls.length - k))}
            </button>
          )}
        </div>
      )}
    </section>
  )
}

export function PredictionLeague() {
  const { g, me, go, now } = useClub()
  const { period, select, checked, members } = useBook()
  const [selected, pick] = useState(me)
  const [bench, set] = useState(false)
  const rows = useMemo(
    () => tips(members, checked, bench).filter((r) => r.total),
    [members, checked, bench],
  )
  const top = rows[0]
  const tied = rows.filter((r) => r.points === top.points).length > 1
  const noLeader = !top?.points || tied
  const next = g.games
    .filter(
      (m) =>
        m.paired &&
        m.slots.length === 4 &&
        !m.score &&
        !m.cancelled &&
        !m.imported &&
        m.starts > now &&
        (!bench || m.rested.includes(me)),
    )
    .sort((a, b) => a.starts - b.starts)[0]
  const first = (person: string, you: boolean) =>
    !top
      ? tr('Nobody’s guessed a thing.')
      : !top.points
        ? tr('No points yet.')
        : tied
          ? tr('{0} share the lead.', rows.filter((r) => r.points === top.points).length)
          : bench
            ? you
              ? tr('You’re best from the bench.')
              : tr('{0}’s best from the bench.', person)
            : you
              ? tr('You saw it coming.')
              : tr('{0} saw it coming.', person)
  const title = first(top ? name(g, top.id) : '', top?.id === me)
  const lead = top
    ? noLeader || top.total === 1
      ? tr('Three points for the right winner. Two more for the exact score.')
      : bench
        ? tr('Only the calls you made while sitting out. {0} points from {1}.', top.points, top.total)
        : tr(
            '{0} points from {1} calls. Three for the winner, two more for the exact sets.',
            top.points,
            top.total,
          )
    : bench
      ? tr('Nobody sitting out has made a call in this period.')
      : tr('No calls in this period.')
  const share: Answer | undefined = top
    ? {
        kind: 'guess',
        focus: noLeader ? undefined : { type: 'guess', total: top.points },
        fact:
          noLeader || top.total === 1
            ? undefined
            : quantity('{0} calls, {1} right, {2} exact', top.total, top.correct, top.exact),
        title: (f) => first(f(top.id), false),
        words: (f) => first(f(top.id), false) + ' ' + lead,
        entries: rows.map((r) => ({
          id: r.id,
          value: String(r.points),
          place: predictionPlace(rows, r.id),
          detail: tr('{0} right, {1} exact', r.correct, r.exact),
          ratio: r.points / (top.points || 1),
        })),
      }
    : undefined
  return (
    <StatsPage
      view="guess"
      title={title}
      lead={lead}
      share={share}
      tools={
        <Tabs
          label={tr('Whose calls count')}
          value={bench ? 'rest' : 'all'}
          options={[
            ['all', tr('Everybody')],
            ['rest', tr('Sitting out')],
          ]}
          onChange={(v) => set(v === 'rest')}
        />
      }
    >
      {next && (
        <button
          type="button"
          className="q-chip guess-next"
          onClick={() => go('match/' + next.id + '/call')}
        >
          {tr('Call the score')} · {weekday(next.day)} · {clockLabel(next.starts, g.settings.timeZone)}
        </button>
      )}
      {top ? (
        <div className="q-split q-guesses">
          <div className="q-col">
            <div className="night-panel flush k-list prediction-lines">
              {rows.map((r) => {
                const p = player(g, r.id)
                const full = top.points || 1
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={selected === r.id}
                    onClick={() => pick(r.id)}
                  >
                    <small>{predictionPlace(rows, r.id)}</small>
                    <Avatar p={p} decorative size={35} />
                    <span>
                      <span className="q-line spread">
                        <b>{r.id === me ? tr('You') : name(g, r.id)}</b>
                        <small>{tr('{0} right, {1} exact', r.correct, r.exact)}</small>
                      </span>
                      <span
                        className="q-sealed-points"
                        style={{
                          width: (r.points * 100) / full + '%',
                          color: avatarTint(p?.colour ?? p?.avatar),
                        }}
                      >
                        <i style={{ flex: r.exact * 5 }} />
                        <i style={{ flex: (r.correct - r.exact) * 3 }} />
                      </span>
                    </span>
                    <b className="night-number">{r.points}</b>
                  </button>
                )
              })}
            </div>
            <small className="q-note">
              {tr('Solid is exact scores, five points each. Striped is the right winner, three.')}
            </small>
          </div>
          <CallsStrip key={[selected, period, bench].join('/')} id={selected} rest={bench} />
        </div>
      ) : (
        period !== 'all' && (
          <button type="button" className="btn soft" onClick={() => select('all')}>
            {tr('Show all time')}
          </button>
        )
      )}
    </StatsPage>
  )
}
