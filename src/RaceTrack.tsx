import { quantity } from './quantities'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { ChevronRight, Pause, Play } from 'lucide-react'
import { useClub } from './context'
import { tr } from './language'
import { Avatar, Ball, FormDots, useReducedMotion } from './ui'
import { player, name, pretty, type Game } from './display'
import { outcome, record, type Stats as Line } from '../shared/stats'
import { side } from '../shared/rotation'
import { connections } from '../shared/season'
import { PlayerLink } from './PlayerLink'
import { GameRows, useBook } from './StatsDesk'

import { rate, pc, dec } from './leagueNumbers'
export { rate, pc, dec }
export function usePlayback(key: string, n: number) {
  const reduced = useReducedMotion(),
    { quiet } = useClub()
  const [frame, move] = useState({ key, n, i: Math.max(n - 1, 0), run: false })
  const end = Math.max(0, n - 1)
  const i = frame.key === key && frame.n === n ? Math.min(frame.i, end) : end
  const run = frame.key === key && frame.n === n && frame.run && i < end
  if (frame.key !== key || frame.n !== n) move({ key, n, i: end, run: false })
  useEffect(() => {
    if (!run) return
    const pause = () => {
      if (document.hidden) move((v) => ({ ...v, run: false }))
    }
    // Never hold a render's index in the timer. This still advances after a
    // live refresh, reordering the lanes or a frame slower than one tick.
    const timer = setInterval(
      () =>
        move((old) => {
          if (!old.run || old.key !== key || old.n !== n) return old
          const next = Math.min(end, old.i + 1)
          return { ...old, i: next, run: next !== end }
        }),
      quiet || reduced ? 400 : 110,
    )
    document.addEventListener('visibilitychange', pause)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [n, end, run, quiet, reduced, key])
  return {
    i,
    n,
    run,
    seek: (at: number) => move({ key, n, i: Math.min(end, Math.max(0, at)), run: false }),
    play: () => move({ key, n, i: !run && i === end ? 0 : i, run: !run && end > 0 }),
  }
}
export function Scrub({
  frame,
  colours,
  game,
  label,
  winner,
  playLabel,
  caption,
}: {
  frame: ReturnType<typeof usePlayback>
  colours: string[]
  game: Game
  label: string
  winner?: string
  playLabel?: string
  caption?: string
}) {
  const { i, n, seek, play, run } = frame
  const words = caption ?? tr('Match {0} of {1}', i + 1, n)
  const ribbon = useMemo(() => {
    const spans: { colour: string; total: number }[] = []
    for (const colour of colours) {
      const last = spans.at(-1)
      if (last?.colour === colour) last.total++
      else spans.push({ colour, total: 1 })
    }
    return (
      <span aria-hidden className="q-ribbon">
        {spans.map(({ colour, total }, k) => (
          <i key={k} style={{ flex: total, backgroundColor: colour }} />
        ))}
      </span>
    )
  }, [colours])
  return (
    <div className="q-scrub">
      <div className="q-line">
        <button
          type="button"
          className="q-tool"
          disabled={n < 2}
          aria-label={run ? tr('Pause') : (playLabel ?? tr('Play the season'))}
          onClick={play}
        >
          {run ? <Pause size={19} fill="currentColor" /> : <Play fill="currentColor" size={19} />}
        </button>
        <span className="q-drag">
          {ribbon}
          <i className="q-ball" style={{ '--travel': n === 1 ? 1 : i / (n - 1) } as CSSProperties}>
            <Ball size={38} />
          </i>
          <input
            type="range"
            min={1}
            max={n}
            step="1"
            value={i + 1}
            disabled={n < 2}
            aria-label={label}
            aria-valuetext={[pretty(game.day), words, winner].filter(Boolean).join(', ')}
            onChange={(e) => seek(Number(e.currentTarget.value) - 1)}
          />
        </span>
      </div>
      <div className="q-line spread">
        <b>{caption ?? pretty(game.day)}</b>
        <span className="q-note">{caption ? pretty(game.day) : words}</span>
      </div>
    </div>
  )
}
export function Form({ row }: { row: Line }) {
  return row.form.length ? <FormDots values={row.form} /> : null
}
// Pointer moves only change the selected match. Keep the full curve and every
// result marker together until the player or their match list changes.
function formSeries(gs: Game[], id: string) {
  const last = gs.length - 1
  const results = gs.map((m) => outcome(m, id))
  let won = 0
  const path = results.map((v, k) => {
    if (v === 'W') won++
    if (k >= 10 && results[k - 10] === 'W') won--
    return rate(won, Math.min(k + 1, 10))
  })
  const x = (k: number) => (last ? 6 + (380 * k) / last : 196),
    y = (v: number) => 110 - v
  const plot = (
    <>
      <path
        d={path.map((v, k) => (k ? 'L' : 'M') + x(k) + ' ' + y(v)).join(' ')}
        stroke="var(--pr-c-lime)"
        strokeWidth="3"
        strokeLinejoin="round"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
      {results.map((r, k) => (
        <rect
          key={k}
          x={x(k) - Math.min(5, 145 / gs.length)}
          y={r === 'W' ? 121 : r === 'L' ? 135 : 128}
          width={Math.min(10, 290 / gs.length)}
          height={r === 'D' ? 5 : 11}
          rx={1}
          fill={r === 'W' ? 'var(--pr-c-lime)' : r === 'L' ? 'var(--pr-c-orange)' : 'var(--pr-c-quiet)'}
        />
      ))}
    </>
  )
  return { results, path, x, y, plot }
}
export function Rolling({ line }: { line: Line }) {
  const { g, go } = useClub()
  const [mark, set] = useState<number>()
  const [pinned, pin] = useState<string>()
  const gs = line.played
  const { results, path, x, y, plot } = useMemo(() => formSeries(gs, line.id), [gs, line.id])
  if (!gs.length) return null
  const last = gs.length - 1,
    chosen = pinned ? gs.findIndex((m) => m.id === pinned) : -1,
    at = Math.min(mark ?? (chosen < 0 ? last : chosen), last)
  const select = (index: number) => {
    set(undefined)
    pin(gs[index]?.id)
  }
  const m = gs[at],
    n = path[at],
    s = side(m, line.id),
    mate = m.slots.find((v) => v !== line.id && side(m, v) === s)!
  const foes = m.slots.slice(2 - 2 * s, 4 - 2 * s).map((id) => name(g, id))
  const detail =
    results[at] === 'W'
      ? tr('Beat {0} & {1} with {2}.', foes[0], foes[1], name(g, mate))
      : results[at] === 'L'
        ? tr('Lost to {0} & {1} with {2}.', foes[0], foes[1], name(g, mate))
        : tr('Drew with {0} & {1}.', foes[0], foes[1])
  return (
    <section className="q-rolling">
      <div className="q-line spread">
        <div className="q-line">
          <b className="night-number">{dec(n)}%</b>
          <b>{at === 0 ? tr('first match') : at < 9 ? tr('first {0}', at + 1) : tr('last ten')}</b>
        </div>
        <small>{pretty(m.day)}</small>
      </div>
      <div className="q-chart">
        <svg viewBox="0 0 392 149" aria-hidden preserveAspectRatio="none">
          {[0, 50, 100].map((level) => (
            <line
              key={level}
              x1={0}
              x2={392}
              y1={y(level)}
              y2={y(level)}
              stroke="currentColor"
              opacity=".28"
              strokeDasharray="3 3"
            />
          ))}
          {plot}
          <line x1={x(at)} x2={x(at)} y1={5} y2={148} stroke="currentColor" strokeDasharray="3 4" />
          <circle
            cx={x(at)}
            cy={y(n)}
            r={6}
            stroke="var(--pr-c-night)"
            fill="var(--pr-c-lime)"
            strokeWidth={2}
          />
        </svg>
        <input
          type="range"
          min={1}
          max={gs.length}
          value={at + 1}
          aria-label={tr('{0}’s form, match by match', name(g, line.id))}
          aria-valuetext={
            tr('Match {0} of {1}', at + 1, gs.length) +
            ' · ' +
            pretty(m.day) +
            ', ' +
            dec(n) +
            '%. ' +
            detail
          }
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse' || e.buttons) return
            const rect = e.currentTarget.getBoundingClientRect()
            set(Math.round(last * Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))))
          }}
          onPointerLeave={() => set(undefined)}
          onPointerCancel={() => set(undefined)}
          onPointerDown={(e) => {
            // A mouse can click exactly the previewed point without a change event.
            if (e.pointerType === 'mouse' && e.button === 0 && mark !== undefined) select(mark)
          }}
          onChange={(e) => select(Number(e.currentTarget.value) - 1)}
        />
        <div aria-hidden>
          <span>100%</span>
          <span>50%</span>
          <span>0%</span>
        </div>
      </div>
      <button
        type="button"
        className="q-note q-line"
        aria-label={tr('View match') + ' · ' + pretty(m.day) + '. ' + detail}
        onClick={() => go('match/' + m.id)}
      >
        <span>{detail}</span>
        <ChevronRight size={16} aria-hidden />
      </button>
    </section>
  )
}
export function Dossier({
  line,
  history,
}: {
  line: Line
  history?: { rank: number; leads: number; held: number; best: number }
}) {
  const { g, me, go } = useClub()
  const { members } = useBook()
  const mine = me === line.id,
    person = name(g, line.id)
  // The line already covers just this player's games through the replay cursor.
  const meet =
    mine || !members.some((p) => p.id === line.id)
      ? undefined
      : record(line.played, me, line.id, 'against')
  const link = mine ? tr('Everything about you') : tr('Everything about {0}', person)
  const rank = history?.rank ? history : null
  return (
    <aside className="q-col q-report">
      <section className="night-panel">
        <div className="q-line spread">
          <div className="q-line">
            <Avatar size={58} p={player(g, line.id)} decorative />
            <div>
              <h2>
                <PlayerLink id={line.id}>{person}</PlayerLink>
              </h2>
              {rank ? (
                <p className="q-note">
                  {rank.rank === 1
                    ? quantity('Top for {0} matches', rank.held)
                    : quantity('#{0} for the last {1} matches', rank.rank, rank.held)}
                </p>
              ) : (
                <b>{line.total ? quantity('{0} played', line.total) : tr('Yet to play')}</b>
              )}
            </div>
          </div>
          <Form row={line} />
        </div>
        {!!meet?.total && (
          <div className="q-line spread">
            <span>{tr('You against {0}', person)}</span>
            <span className="night-number">
              {meet.wins}–{meet.losses}
            </span>
          </div>
        )}
        {rank && (
          <div className="q-trio">
            {[
              [tr('Best place'), '#' + rank.best],
              [tr('Matches top'), rank.leads],
              [tr('Longest run'), line.peak],
            ].map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <strong className="night-number">{v}</strong>
              </div>
            ))}
          </div>
        )}
        {line.total > 0 && <Rolling key={line.id} line={line} />}
      </section>
      <div className="q-twins">
        {[true, false].map((paired) => {
          const { highlight: other, minimum } = connections(line.played, members, line.id, paired)
          return (
            other && (
              <section className="night-panel" key={other.other + String(paired)}>
                <small>
                  {other.total < minimum
                    ? tr('Early days')
                    : paired
                      ? tr('Best with')
                      : other.wins < other.losses
                        ? tr('Hates seeing')
                        : tr('Other side')}
                </small>
                <PlayerLink id={other.other} size={35} />
                <span className="q-note">{quantity('{0} wins from {1}', other.wins, other.total)}</span>
              </section>
            )
          )
        })}
      </div>
      <button type="button" className="btn soft" onClick={() => go('player/' + line.id)}>
        {link}
      </button>
    </aside>
  )
}
export function LastGames({ line }: { line: Line }) {
  return (
    <div className="q-col">
      <div className="q-line spread">
        <Form row={line} />
        {line.streak > 0 && <strong>{quantity('{0} wins in a row', line.streak)}</strong>}
      </div>
      <GameRows
        games={line.played.slice(-5).reverse()}
        markViewer
        first={5}
        note={(m) => <b>{{ W: tr('Won'), L: tr('Lost'), D: tr('Draw') }[outcome(m, line.id)]}</b>}
      />
    </div>
  )
}
