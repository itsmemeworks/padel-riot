import { useEffect, useState } from 'react'
import {
  Award,
  ChartNoAxesColumnIncreasing,
  ChevronLeft,
  ChevronRight,
  ListOrdered,
  Pause,
  Play,
  RotateCcw,
  Split,
} from 'lucide-react'
import type { CupProjection, CupStory, Honour } from '../shared/cup-race'
import { StatCard } from './StatCard'
import type { Stats } from '../shared/stats'
import { tr } from './language'
import { useClub } from './context'
import { PlayerLink, PlayerNames } from './PlayerLink'
import { Burst, Share, Stack, Tabs, useReducedMotion } from './ui'
import { name } from './display'
import { CupMedal } from './Prizes'
import './cup-story.css'

export function WhatIf({ preview, inline = false }: { preview: CupProjection; inline?: boolean }) {
  const { g, go } = useClub()
  const [choice, pick] = useState('0')
  const outcome = preview.scenarios[Number(choice)]
  const headline = preview.final ? tr('Projected champions') : tr('Projected lead')
  return (
    <section className={'cup-if ' + (inline ? 'inside' : 'card')}>
      <div className="card-head">
        <h2>
          <Split />
          {tr('What if?')}
        </h2>
        {preview.sample ? (
          <small className="flag">{tr('Example teams')}</small>
        ) : !inline && preview.fixture ? (
          <button type="button" className="plain" onClick={() => go('match/' + preview.fixture)}>
            {tr('View match')}
            <ChevronRight size={16} />
          </button>
        ) : null}
      </div>
      {!inline && (
        <div className="if-draw">
          {[0, 1].map((i) => {
            const side = preview.teams.slice(i * 2, i * 2 + 2)
            return (
              <div key={i}>
                <b>{i ? 'B' : 'A'}</b>
                <Stack profiles g={g} list={side} size={27} />
                <span>
                  <PlayerNames ids={side} />
                </span>
              </div>
            )
          })}
        </div>
      )}
      <Tabs
        label={tr('What if?')}
        value={choice}
        onChange={pick}
        options={[
          ['0', tr('A wins')],
          ['1', tr('Draw')],
          ['2', tr('B wins')],
        ]}
      />
      <div className="if-live" role="status" aria-atomic="true">
        <div key={choice} className="if-board">
          <div>
            <b>{headline}</b>
            <strong>{outcome.score}</strong>
          </div>
          <div>
            <span className="if-top">
              <PlayerNames ids={outcome.leaders} separator=", " />
            </span>
            <strong>{outcome.points === 1 ? tr('1 pt') : tr('{0} pts', outcome.points)}</strong>
          </div>
          {outcome.tiebreak && (
            <small>
              {outcome.tiebreak === 'sets'
                ? tr('Ahead on set difference')
                : tr('Ahead on game difference')}
            </small>
          )}
          {outcome.knocked.length > 0 && !preview.final && (
            <small>
              <b>{tr('Out of the race')}</b> · <PlayerNames ids={outcome.knocked} separator=", " />
            </small>
          )}
        </div>
      </div>
      <small className="help">{tr('Sample scores only. Your stats stay the same.')}</small>
    </section>
  )
}

export function Race({ rows, race }: { rows: Stats[]; race: NonNullable<CupStory['race']> }) {
  const [all, open] = useState(false)
  const high = Math.max(...race.limits.map((r) => r.max), 1)
  const out = new Set(race.out)
  return (
    <section className="card race">
      <div className="card-head">
        <h2>
          <ChartNoAxesColumnIncreasing />
          {tr('Title race')}
        </h2>
      </div>
      <p>{tr('Maximum points if each player wins every remaining match.')}</p>
      <div className="race-line key">
        <span>{tr('Player')}</span>
        <span />
        <b>{tr('Pts')}</b>
        <b>{tr('Max')}</b>
      </div>
      {rows.slice(0, all ? undefined : 6).map((row, index) => {
        const max = race.limits[index].max
        return (
          <div key={row.id} className={'race-line' + (out.has(row.id) ? ' away' : '')}>
            <div>
              <PlayerLink id={row.id} size={26} />
              {out.has(row.id) && <small>{tr('Out of the race')}</small>}
            </div>
            <div className="race-track" aria-hidden="true">
              <i style={{ width: (max / high) * 100 + '%' }} />
              <i style={{ width: (row.points / high) * 100 + '%' }} />
            </div>
            <b>{row.points}</b>
            <b>{max}</b>
          </div>
        )
      })}
      {rows.length > 6 && (
        <button className="plain race-more" aria-expanded={all} onClick={() => open(!all)}>
          {all ? tr('Show less') : tr('View all')}
        </button>
      )}
    </section>
  )
}

export function Ceremony({ awards, season }: { awards: Honour[]; season: string }) {
  const { g } = useClub()
  const [pos, set] = useState(0),
    [playing, run] = useState(false),
    [list, toggle] = useState(false)
  const reduce = useReducedMotion()
  const index = Math.min(pos, awards.length - 1)
  const prize = awards[index],
    last = index === awards.length - 1
  const metric = (a: Honour) => tr(a.metric, a.value, a.extra ?? '')
  function step(next: number) {
    run(false)
    set(next)
  }
  useEffect(() => {
    if (!playing) return
    const stop = () => {
      if (document.hidden) run(false)
    }
    const timer = window.setTimeout(() => {
      if (last) run(false)
      else set(index + 1)
    }, 6000)
    document.addEventListener('visibilitychange', stop)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', stop)
    }
  }, [playing, last, index])
  const heading = tr('Season awards')
  return (
    <section className="card ceremony">
      <div className="card-head">
        <h2>
          <Award />
          {heading}
        </h2>
        {prize.players.length > 5 && !playing && (
          <Share
            credit
            text={
              '🏆 ' +
              g.name +
              ' · ' +
              season +
              '\n' +
              tr(prize.title) +
              '\n' +
              prize.players.map((id) => name(g, id)).join(' & ') +
              ' · ' +
              metric(prize)
            }
          />
        )}
      </div>
      <div className="reel-dashes" key={index} aria-hidden="true">
        {awards.map((_, i) => (
          <i
            key={i}
            className={i < index ? 'done' : i === index ? (playing && !reduce ? 'counting' : 'on') : ''}
          />
        ))}
      </div>
      <div
        className="cup-stage"
        aria-live={playing ? 'off' : 'polite'}
        aria-atomic="true"
        onPointerDown={() => run(false)}
        onFocus={() => run(false)}
      >
        <div className="award-page" key={index}>
          {!reduce && <Burst count={18} />}
          <CupMedal kind={prize.kind} />
          <h3>{tr(prize.title)}</h3>
          <div>
            {prize.players.map((id) => (
              <PlayerLink key={id} id={id} size={30} />
            ))}
          </div>
          <small>{metric(prize)}</small>
        </div>
      </div>
      <div className="ceremony-keys">
        <button
          aria-label={tr('Previous')}
          type="button"
          className="icon-btn"
          disabled={!index}
          onClick={() => step(index - 1)}
        >
          <ChevronLeft />
        </button>
        <button
          className="btn soft"
          onClick={() => {
            if (!playing && last) set(0)
            run(!playing)
          }}
        >
          {playing ? <Pause /> : last ? <RotateCcw /> : <Play />}
          {playing ? tr('Pause') : last ? tr('Replay') : tr('Play')}
          <span>
            {index + 1}/{awards.length}
          </span>
        </button>
        <button
          aria-label={tr('Next')}
          type="button"
          className="icon-btn"
          disabled={last}
          onClick={() => step(index + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      {prize.players.length <= 5 && !playing && (
        <StatCard
          key={index}
          ids={prize.players}
          subject={tr('Season awards')}
          figure={tr(prize.title)}
          detail={metric(prize)}
        />
      )}
      <button
        type="button"
        className="plain race-more"
        aria-expanded={list}
        onClick={() => {
          run(false)
          toggle(!list)
        }}
      >
        <ListOrdered />
        {list ? tr('Show less') : tr('View all')}
      </button>
      {list && (
        <div className="award-list">
          {awards.map((a, i) => (
            <div key={i}>
              <button
                type="button"
                className="award-badge"
                aria-label={tr(a.title)}
                aria-pressed={index === i}
                onClick={() => step(i)}
              >
                <CupMedal kind={a.kind} />
              </button>
              <div>
                <b>{tr(a.title)}</b>
                <div>
                  <PlayerNames ids={a.players} separator=", " />
                </div>
                <small>{metric(a)}</small>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
