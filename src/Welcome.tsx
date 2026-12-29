import { useEffect, useState, useRef, type ReactNode } from 'react'
import { Bell, Check, Pause, Play, X } from 'lucide-react'
import { tr } from './language'
import { useClub } from './context'
import { useReducedMotion } from './ui'
import { Door } from './Door'
import { NightCourt } from './NightCourt'
import { MatchBall } from './Opening'
import { ThemeSwitch } from './Theme'
import { liveEntry } from './edition'
import { name } from './display'
import { useWidth } from './useWidth'
import './tour.css'

// This is always the same fictional match. No squad data or events are required.
const four = [
  ['Maya', 0],
  ['Finn', 1],
  ['Jay', 2],
  ['Zoe', 6],
].map(([name, avatar], i) => ({
  id: 'guide-' + i,
  name: String(name),
  avatar: Number(avatar),
  colour: i,
}))
const extra = { id: 'guide-out', name: 'Liv', avatar: 4, colour: 4 }
const moments = ['replies', 'five', 'draw', 'teams', 'court', 'agree', 'loss'] as const
const last = moments.length - 1
function labels() {
  return [
    [
      tr('Say if you’re in.'),
      tr('Somebody adds a match. You press one button, and you’re in the running for a place.'),
    ],
    [
      tr('Too many? One rests.'),
      tr(
        'It’s whoever has played the most since a rest. A night you couldn’t make doesn’t count as your rest.',
      ),
    ],
    [
      tr('One draw. No re-rolls.'),
      tr('You can watch it again, but you can’t have another go. That’s the point.'),
    ],
    [
      tr('Guess the score.'),
      tr('Three points for the right winner, five for the exact score. Yes, even from the bench.'),
    ],
    [
      tr('Play. Then own up.'),
      tr(
        'One of you adds the score and all four agree it. If nobody argues for twelve hours, it stands.',
      ),
    ],
    [
      tr('Watch the table move.'),
      tr('Streaks, partners, rivals, and exactly how often Finn beats you.'),
    ],
    [
      tr('No pointless buzzing.'),
      tr('New matches, draws and scores to check. Never the chat. You choose, on every device.'),
    ],
  ]
}
function Example({ at, advance, still }: { at: number; advance: () => void; still: boolean }) {
  const { dark } = useClub()
  const big = useWidth(600)
  const cast = at === 0 ? [null, ...four.slice(1)] : at === 1 ? [...four, extra] : four
  return (
    <div className="tour-art" data-scene={at + 1}>
      <div aria-hidden="true" inert>
        <NightCourt
          key={at}
          moment={moments[at]}
          camera={big ? 'corner' : 'side'}
          turf={at === 2 ? 'clay' : 'blue'}
          night={dark || at === 4}
          players={cast}
          scale={2.05}
          layout={at === 1 ? 'gate' : at === 3 || at === 5 ? 'wall' : 'partners'}
          motion={!still}
          label={(who) => (at === 4 || (at === 1 && who !== extra) ? '' : who.name)}
          paint={at === 3 ? [2, 1] : undefined}
          inscription={at === 5 ? tr('The table') : undefined}
          marker={(who) => (at === 0 && who ? <Check className="opening-yes" /> : null)}
        >
          {at === 4 && <MatchBall />}
        </NightCourt>
      </div>
      {at < last && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={tr('Next')}
          className="tour-advance"
          onClick={advance}
        />
      )}
      {at === 4 && (
        <div className="tour-score" aria-hidden>
          <b>Maya & Finn</b>
          <b>6</b>
          <span>4</span>
          <b>6</b>
          <span>Jay & Zoe</span>
          <span>3</span>
          <b>6</b>
          <span>4</span>
        </div>
      )}
    </div>
  )
}

// CSS supplies the animated progress, but the clock must still run without
// animations. Resume only on an explicit Play, including after changing apps.
function useTour() {
  const { go } = useClub()
  const [at, set] = useState(0)
  const [running, play] = useState(false)
  const [part, start] = useState(0)
  const live = running && at < last
  const stamp = useRef(0)
  const change = (i: number) => {
    if (i < 0 || i > last || at === i) return
    start(0)
    set(i)
    if (i === last) play(false)
  }
  const stop = () => {
    if (live) start(Math.min(5999, Math.max(0, performance.now() - stamp.current)))
    play(false)
  }
  const toggle = () => {
    if (live) stop()
    else {
      if (at === last) change(0)
      play(true)
    }
  }
  useEffect(() => {
    if (!live) return
    stamp.current = performance.now() - part
    const clock = window.setTimeout(() => {
      start(0)
      set(at + 1)
      if (at + 1 === last) play(false)
    }, 6000 - part)
    return () => window.clearTimeout(clock)
  }, [at, live, part])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey || e.isComposing) return
      if (e.key === 'Escape') go()
      else if (e.key === 'ArrowRight') change(at + 1)
      else if (e.key === 'ArrowLeft') change(at - 1)
      else if (e.key === ' ' && !e.repeat) {
        if (e.target instanceof Element && e.target.closest('button, a, input, select, textarea')) return
        toggle()
      } else return
      e.preventDefault()
    }
    const background = () => {
      if (document.hidden) stop()
    }
    window.addEventListener('keydown', key)
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', background)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', background)
    }
  })
  return { at, live, toggle, change, part }
}

export function Welcome({ children }: { children?: ReactNode }) {
  const { g, me, go, quiet, demo } = useClub()
  const still = useReducedMotion() || quiet
  const { at, live, toggle, change, part } = useTour()
  // When large type makes a scene longer than the viewport, advancing
  // needs to bring the new heading back into view.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [at])
  const final = at === last
  const [title, lead] = labels()[at]
  const next = () => change(at + 1)
  const Icon = live ? Pause : Play
  return (
    <Door
      moment={moments[at]}
      kind={'court-tour' + (still ? ' reduced' : '')}
      top={
        <>
          {demo && (
            <div className="tour-trial">
              <b>
                {tr('Demo')} · {name(g, me)}
              </b>
              <a href={liveEntry}>{tr('Exit demo')}</a>
              <ThemeSwitch />
            </div>
          )}
          <div className="door-top">
            <button className="door-round" aria-label={tr('Close')} onClick={() => go()}>
              <X aria-hidden />
            </button>
            <button className="door-round" onClick={toggle} aria-label={live ? tr('Pause') : tr('Play')}>
              <Icon aria-hidden />
            </button>
          </div>
          <div className="tour-line" role="group" aria-label={tr('Part {0} of 7', at + 1)}>
            {moments.map((_, i) => (
              <button
                type="button"
                key={i}
                className={i === at ? 'now' : i < at ? 'past' : ''}
                aria-current={i === at ? 'step' : undefined}
                aria-label={tr('Part {0} of 7', i + 1)}
                onClick={() => change(i)}
              >
                <span>
                  {i === at && !final && !still ? (
                    <i
                      key={at + ':' + part}
                      style={{
                        animationPlayState: live ? 'running' : 'paused',
                        animationDelay: -part + 'ms',
                      }}
                    />
                  ) : null}
                </span>
              </button>
            ))}
          </div>
        </>
      }
    >
      <section className="tour-flow" aria-label={tr('Inside Padel Riot')}>
        <div className="tour-words" aria-live={live ? 'off' : 'polite'} aria-atomic="true">
          <h1 className="night-shout">{title}</h1>
          <p className="night-lead">{lead}</p>
        </div>
        <Example at={at} advance={next} still={still} />
        <footer className="tour-actions">
          <button type="button" className="btn primary" onClick={() => (final ? go() : next())}>
            {final ? tr('Go to the squad') : tr('Next')}
          </button>
          <button
            type="button"
            className="btn soft"
            onClick={() => (final ? go('alerts') : at === 0 ? go() : change(at - 1))}
          >
            {final ? (
              <>
                <Bell aria-hidden />
                {tr('Choose your alerts')}
              </>
            ) : at === 0 ? (
              tr('Skip the tour')
            ) : (
              tr('Go back')
            )}
          </button>
        </footer>
      </section>
      {children}
    </Door>
  )
}
