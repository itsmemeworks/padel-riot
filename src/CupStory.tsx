import { quantity } from './quantities'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Check, ChevronLeft, Play, RotateCcw, Share2, X } from 'lucide-react'
import type { CupProjection, Honour } from '../shared/cup-race'
import type { SeasonDesk } from '../shared/cup-desk'
import { tr, phrase } from './language'
import { cupAnnouncement } from './season-card'
import { useClub } from './context'
import { PlayerLink, PlayerNames } from './PlayerLink'
import { Stack, stash, useReducedMotion } from './ui'
import { useWidth } from './useWidth'
import { type Cup, name, names } from './display'
import { NightCourt } from './NightCourt'
import { OutcomePick } from './SeasonOutlook'
import { beat } from './sound'
import { delta, CupArt } from './SeasonBoard'
import { CupShare } from './CupShare'
import { Beats, StoryControls, advanceStory, useStorySteps } from './StorySteps'
import ball from '../design/assets/ball.webp'
import spoon from '../design/assets/spoon.webp'
import './cup-story.css'

export function WhatIf({ preview }: { preview: CupProjection; inline?: boolean }) {
  const [index, pick] = useState<number>()
  const outcome = index === undefined ? null : preview.scenarios[index]
  return (
    <section className="night-panel cup-if">
      <div className="season-board-label">
        <b>{tr('What if?')}</b>
        {preview.sample && <small>{tr('Example teams')}</small>}
      </div>
      <OutcomePick preview={preview} current={index} pick={pick} />
      <div role="status" aria-live="polite">
        {outcome && (
          <>
            <div className="season-buttons">
              <b>{tr('If it finished {0}', outcome.score)}</b>
              <span className="season-tag">{tr('Not real')}</span>
            </div>
            <b>{preview.final ? tr('Projected champions') : tr('Projected lead')}</b>
            <p>
              <PlayerNames ids={outcome.leaders} separator=", " /> · {tr('{0} pts', outcome.points)}
            </p>
            {outcome.tiebreak && (
              <span>
                {outcome.tiebreak === 'sets'
                  ? tr('Ahead on set difference')
                  : tr('Ahead on game difference')}
              </span>
            )}
            {!!outcome.knocked.length && (
              <p>
                {tr('Out of the race')} · <PlayerNames ids={outcome.knocked} separator=", " />
              </p>
            )}
          </>
        )}
      </div>
      <small>{tr('Sample scores only. Your stats stay the same.')}</small>
    </section>
  )
}
type Show = { c: Cup; desk: SeasonDesk; awards: Honour[] }

function haptic(ms: number) {
  try {
    if (!document.hidden) navigator.vibrate?.(ms)
  } catch {
    /* Optional on the web. */
  }
}
function Rain() {
  const large = useWidth(700)
  return (
    <div className="champion-rain" aria-hidden>
      {Array.from({ length: large ? 60 : 34 }, (_, i) => (
        <img
          key={i}
          src={ball}
          alt=""
          style={
            {
              '--left': ((i * 41) % 100) + '%',
              '--ball': 12 + ((i * 13) % 23) + 'px',
              '--lag': ((i * 157) % 810) + 'ms',
              '--drift': (i % 2 ? 1 : -1) * (12 + (i % 4) * 8) + 'px',
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
type Phase = 'night' | 'land' | 'lights' | 'winner' | 'rain' | 'spoon' | 'done'
function useCrowning(c: Cup) {
  const { g, me, sound, quiet, voices } = useClub()
  const reduce = useReducedMotion() || quiet
  const key = 'crowned/' + [g.id, c.id, me].join('/')
  const [watch, again] = useState(0)
  const [rolling, play] = useState(() => !reduce && stash(key) !== '1')
  const [phase, show] = useState<Phase>(() => (rolling ? 'night' : 'done'))
  const prefs = useRef({ sound, voices })
  prefs.current = { sound, voices }
  useEffect(() => {
    const first = stash(key) !== '1'
    stash(key, '1')
    if (reduce || !rolling) {
      if (first && reduce) haptic(16)
      show('done')
      return
    }
    const timers: number[] = []
    const after = (ms: number, call: () => void) => timers.push(window.setTimeout(call, ms))
    const stop = () => {
      timers.forEach(clearTimeout)
      play(false)
      show('done')
    }
    const hidden = () => {
      if (document.hidden) stop()
    }
    const emit = (tone: 'tick' | 'land' | 'payoff') => {
      if (document.hidden || !prefs.current.sound || !navigator.userActivation?.hasBeenActive) return
      if (tone === 'payoff' && prefs.current.voices.play('win', c.id)) return
      beat(tone)
    }
    show('night')
    after(0, () => emit('tick'))
    after(700, () => show('land'))
    after(1220, () => {
      haptic(36)
      emit('land')
    })
    after(1300, () => show('lights'))
    after(1900, () => {
      show('winner')
      haptic(20)
      emit('payoff')
    })
    after(3000, () => show('rain'))
    after(3900, () => {
      show('spoon')
      haptic(8)
    })
    after(4350, stop)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      timers.forEach(clearTimeout)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [key, c.id, watch, reduce, rolling])
  return {
    watch,
    reduce,
    phase,
    skip: () => {
      play(false)
      show('done')
    },
    replay: () => {
      if (reduce) {
        haptic(16)
        again((i) => i + 1)
        return
      }
      show('night')
      play(true)
      again((i) => i + 1)
    },
  }
}

export function ChampionStage({ top, children }: { top: string[]; children?: ReactNode }) {
  return (
    <div className="champion-stage">
      <NightCourt moment="find" layout="empty" camera="side" night turf="clay" motion={false} />
      <div className="champion-trophy">
        <CupArt />
        {top.length > 0 && (
          <div className="champion-coins" data-many={top.length > 2 || undefined}>
            {top.slice(0, 4).map((id) => (
              <PlayerLink
                key={id}
                id={id}
                faceOnly
                size={top.length === 1 ? 120 : top.length === 2 ? 96 : 60}
              />
            ))}
          </div>
        )}
      </div>
      {children}
    </div>
  )
}

function Champs({ c, desk, awards }: Show) {
  const { go, back, g } = useClub()
  const root = 'cups/' + c.id
  const { watch, reduce, phase, skip, replay } = useCrowning(c)
  const isDone = phase === 'done'
  const lifted = ['winner', 'rain', 'spoon', 'done'].includes(phase)
  const top = awards[0].players
  const extra = awards.find((a) => a.kind === 'spoon')
  const joint = top.length > 1
  const champion = desk.rows[0],
    second = desk.rows[1]
  const set = !!second && champion.points === second.points && champion.setDiff - second.setDiff === 1
  const copy = joint
    ? tr('Level on points, sets and games, so they share it.')
    : set
      ? tr(
          'Level with {0} · Points {1} · Set difference {2} against {3}',
          name(g, second.id),
          second.points,
          delta(champion.setDiff),
          delta(second.setDiff),
        )
      : tr('{0} pts · Wins {1}', champion.points, champion.wins)
  const winner = joint
    ? top.length === 2
      ? tr('{0} and {1}. Share it.', name(g, top[0]), name(g, top[1]))
      : tr('Joint champions')
    : set
      ? tr('{0}. By one set.', name(g, champion.id))
      : tr('{0} takes it.', name(g, champion.id))
  const deck = desk.rows.filter((row) => row.place !== null && row.place <= 3)
  return (
    <div
      key={watch}
      className="champion-room prize-show"
      data-phase={phase}
      data-short={reduce || undefined}
      data-done={isDone || undefined}
    >
      <div className="champion-inner">
        <header className="season-cap">
          <button className="icon-btn" type="button" aria-label={tr('Close')} onClick={back}>
            <X aria-hidden />
          </button>
        </header>
        <div className="champion-studio">
          <div className="champion-head" aria-live="polite">
            <h1 key={lifted ? 'winner' : 'cup'} className="night-shout">
              {lifted ? winner : cupAnnouncement(c.title)}
            </h1>
            {lifted && <p>{copy}</p>}
          </div>
          <ChampionStage top={lifted ? top : []}>
            {lifted &&
              deck
                .filter((p) => !top.includes(p.id))
                .slice(0, 2)
                .map((r, i) => (
                  <span key={r.id} className={'champion-place place-' + i}>
                    <PlayerLink id={r.id} size={54} faceOnly />
                  </span>
                ))}
            {(phase === 'spoon' || isDone) && extra && (
              <div className="champion-wood">
                <img src={spoon} alt="" />
                <PlayerLink faceOnly size={42} id={extra.players[0]} />
              </div>
            )}
          </ChampionStage>
        </div>
        {!isDone ? (
          <div className="champion-skip">
            <button className="btn soft" onClick={skip}>
              {tr('Skip')}
            </button>
          </div>
        ) : (
          <div className="champion-board season-flow">
            <div className="night-panel champion-deck">
              {deck.map((r) => (
                <div key={r.id} data-top={r.place === 1 || undefined}>
                  <b className="night-number">{r.place}</b>
                  <PlayerLink
                    id={r.id}
                    size={38}
                    caption={tr('Sets {0} · Games {1}', delta(r.setDiff), delta(r.gameDiff))}
                  />
                  <b className="night-number">{r.points}</b>
                </div>
              ))}
            </div>
            <div className="season-buttons">
              <button className="season-line" onClick={() => go(root + '/table')}>
                {tr('The whole table')}
              </button>
              <button className="season-line" type="button" onClick={replay}>
                <RotateCcw aria-hidden size={16} /> {tr('Watch it again')}
              </button>
            </div>
            {extra && (
              <div className="night-panel champion-spoon">
                <img src={spoon} alt="" />
                <div>
                  <b>
                    {phrase('{0} takes the spoon', <PlayerNames ids={extra.players} separator=", " />)}
                  </b>
                  <small>{tr('Last place, first to laugh about it')}</small>
                </div>
              </div>
            )}
            <button className="btn primary" onClick={() => go(root + '/share')}>
              <Share2 aria-hidden />
              {tr('Send the proof')}
            </button>
            <button className="btn soft" onClick={() => go(root + '/awards')}>
              {tr('Now the awards')}
            </button>
          </div>
        )}
      </div>
      {(phase === 'rain' || phase === 'spoon') && <Rain />}
    </div>
  )
}
export function awardWords(a: Honour, desk: SeasonDesk) {
  const exact = tr(a.metric, a.value, a.extra ?? '')
  const full = desk.quota
  switch (a.kind) {
    case 'champion':
      return [
        tr(a.title),
        a.extra === full ? tr('Every match, a win. Annoying, really.') : tr('Cup champion'),
        exact,
      ]
    case 'second':
      return [tr(a.title), tr('So close.'), exact]
    case 'pair':
      return [tr('Best pair'), tr('Book them again.'), exact]
    case 'calls':
      return [tr(a.title), tr('Saw it coming.'), exact]
    case 'margin':
      return [tr(a.title), tr('Games up over the season.'), exact]
    case 'rise':
      return [tr(a.title), tr('Saved the best for later.'), exact]
    case 'bottle':
      return [tr(a.title), tr('It was looking good. Then it wasn’t.'), exact]
    case 'spoon':
      return [
        tr('The wooden spoon'),
        tr('Turned up for every one of them. That’s the hard part.'),
        tr(
          a.value === 1
            ? full === 1
              ? '{0} point, {1} match'
              : '{0} point, {1} matches'
            : full === 1
              ? '{0} points, {1} match'
              : '{0} points, {1} matches',
          a.value,
          full,
        ),
      ]
  }
}

function Awards({ awards, c, desk }: Show) {
  const { g, back } = useClub()
  const [list, open] = useState(false)
  const big = useWidth(900)
  const [share, setShare] = useState(false)
  const steps = useStorySteps(
    awards.length,
    share ? () => setShare(false) : list ? () => open(false) : back,
  )
  const { step, play, pause, seek } = steps
  const active = awards[step]
  const [title, joke, figure] = awardWords(active, desk)
  const art = active.kind === 'champion' || active.kind === 'spoon'
  const show = list && !big
  const side = (
    <div className="prize-list night-panel">
      {awards.map((a, i) => {
        const [label, , detail] = awardWords(a, desk)
        return (
          <button
            type="button"
            key={a.kind + a.players.join()}
            aria-pressed={i === step}
            onClick={() => {
              seek(i)
              open(false)
            }}
          >
            <Stack g={g} list={a.players} size={42} limit={2} />
            <span>
              <b>{label}</b>
              <small>
                {names(g, a.players, ', ')} · {detail}
              </small>
            </span>
            {step === i && <Check aria-hidden />}
          </button>
        )
      })}
    </div>
  )
  if (share) return <CupShare c={c} desk={desk} award={active} close={() => setShare(false)} />
  return (
    <div
      className="prize-show award-show"
      data-kind={show ? 'champion' : active.kind}
      onClickCapture={(e) => {
        if (!(e.target as Element).closest('.story-buttons')) pause()
      }}
    >
      <div className="award-stage">
        <section className="season-flow prize-column">
          <header className="season-cap">
            <button
              className="icon-btn"
              type="button"
              aria-label={show ? tr('Back') : tr('Close')}
              onClick={show ? () => open(false) : back}
            >
              {show ? <ChevronLeft aria-hidden /> : <X aria-hidden />}
            </button>
            <b>{c.title}</b>
          </header>
          {show ? (
            <>
              <h1 className="night-title">{quantity('{0} awards. No speeches.', awards.length)}</h1>
              {side}
              <button
                type="button"
                className="btn primary"
                onClick={() => {
                  open(false)
                  seek(0, true)
                }}
              >
                <Play aria-hidden />
                {tr('Play them')}
              </button>
            </>
          ) : (
            <>
              <Beats steps={steps} />
              <div
                key={step}
                className="prize-focus"
                aria-live={play ? 'off' : 'polite'}
                onClick={(e) => advanceStory(e, steps)}
              >
                <h1 className="night-shout">{title}</h1>
                <div className="prize-art" data-many={active.players.length > 2 || undefined}>
                  {active.players.map((id) => (
                    <PlayerLink key={id} id={id} size={active.players.length > 2 ? 76 : 128} />
                  ))}
                  {art &&
                    (active.kind === 'champion' ? (
                      <CupArt />
                    ) : (
                      <img className="league-gold" src={spoon} alt="" />
                    ))}
                </div>
                <div className="prize-fact">
                  <b className="night-number">
                    {active.kind === 'margin' || active.kind === 'rise' ? '+' : ''}
                    {active.value}
                  </b>
                  <b>{figure.replace(/^\+?\d+\s+/, '')}</b>
                </div>
                <p className="night-lead">{joke}</p>
              </div>
              <footer className="prize-actions">
                <StoryControls steps={steps} />
                {!big && (
                  <button type="button" className="season-line" onClick={() => open(true)}>
                    {tr('See them all')}
                  </button>
                )}
                <button
                  className="btn primary"
                  onClick={() => {
                    steps.pause()
                    setShare(true)
                  }}
                >
                  <Share2 aria-hidden />
                  {tr('Send this one')}
                </button>
              </footer>
            </>
          )}
        </section>
        {big && <aside>{side}</aside>}
      </div>
    </div>
  )
}
export function CupFinish({ panel, ...data }: Show & { panel: string }) {
  const { back } = useClub()
  const scope = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (panel !== 'champions') return
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        back()
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [back, panel])
  useEffect(() => {
    scope.current?.focus({ preventScroll: true })
  }, [panel])
  return (
    <div ref={scope} tabIndex={-1} className="season-takeover">
      {panel === 'champions' ? <Champs {...data} /> : <Awards {...data} />}
    </div>
  )
}
