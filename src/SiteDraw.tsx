import { tr, phrase } from './language'
import { useEffect, useMemo, useRef, useState } from 'react'
import { LockKeyhole, Minus, Play, Plus, RotateCcw, Shuffle } from 'lucide-react'
import { type Group } from './display.js'
import { useReducedMotion } from './ui.js'
import { ShowStage, useLoop, useVisible } from './Theatre'

export function DrawSample({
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
