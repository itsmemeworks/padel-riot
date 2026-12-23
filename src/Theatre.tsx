import { paint, reveal } from './design'
import { NightWordmark } from './BrandArt'
import { tr, phrase } from './language'
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import {
  Check,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  SkipForward,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react'
import { type Group, type ID, player, name, names, history } from './display.js'
import { record as tally } from '../shared/stats.js'
import { Avatar, Ball, Stack, useReducedMotion } from './ui.js'
import { beat, enableSound } from './sound'

export type DrawPlan = { four: ID[]; queue: ID[]; eligible: ID[]; teams: boolean }
const second = 770,
  intro = second * 3,
  benchEnds = 7650,
  teamEnds = 7050
export const finishAt = (teams: boolean) => (teams ? teamEnds : benchEnds)
export function useVisible<T extends HTMLElement>(ref: React.RefObject<T | null>, fraction = 0.075) {
  const [inView, set] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    let seen = false
    const check = () => set(seen && !document.hidden)
    const obs = new IntersectionObserver(
      ([entry]) => {
        seen = entry.isIntersecting && entry.intersectionRatio >= fraction
        check()
      },
      { threshold: [0, fraction] },
    )
    obs.observe(node)
    document.addEventListener('visibilitychange', check)
    return () => {
      obs.disconnect()
      document.removeEventListener('visibilitychange', check)
    }
  }, [ref, fraction])
  return inView
}
export function useLoop(running: boolean, ms: number, step = 48) {
  const [time, set] = useState(0)
  const carry = useRef(0)
  useEffect(() => {
    if (!running) return
    let frame = 0,
      start = performance.now() - carry.current,
      prev = -1
    function tick(t: number) {
      if (t - prev >= step) {
        prev = t
        carry.current = Math.max(0, t - start) % ms
        set(carry.current)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [running, ms, step])
  return time
}
function Confetti({ orange = false }: { orange?: boolean }) {
  return (
    <div className={'shower' + (orange ? ' orange' : '')} aria-hidden="true">
      {Array.from({ length: 66 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 66,
          rad = 34 + ((i * 13) % 32)
        return (
          <i
            key={i}
            style={
              {
                '--fly': (Math.cos(a) * rad).toFixed(3) + 'cqmin',
                '--high': (Math.sin(a) * rad - 20).toFixed(3) + 'cqmin',
                '--spin': 300 + (i % 7) * 75 + 'deg',
                '--wait': ((i * 11) % 17) * 0.014 + 's',
                '--drop': 0.95 + (i % 5) * 0.17 + 's',
              } as CSSProperties
            }
          />
        )
      })}
    </div>
  )
}
// Hand drawn jersey numerals with their ink boxes centred on the ring.
const numbers = [
  'M-33 -47H16L32 -31V-11L21 0L32 11V31L16 47H-33V25H8V11H-16V-11H8V-25H-33Z',
  'M-32 -47H17L32 -32V-5L17 10H-9V24H32V47H-32V3L-17 -12H9V-25H-32Z',
  'M-24 -31L1 -47H16V25H29V47H-29V25H-9V-16L-24 -8Z',
]
function CountIn({ t }: { t: number }) {
  const n = Math.floor(t / second),
    progress = (t % second) / second
  return (
    <div key={n} className="count-new">
      <svg viewBox="-104 -104 208 208" role="img" aria-label={String(3 - n)}>
        <circle r="98" fill="none" stroke={reveal.accent} strokeWidth="1" strokeDasharray="1 7" />
        <circle r="88" fill={reveal.shade} stroke={reveal.line} strokeWidth="5" />
        <circle
          r="88"
          fill="none"
          stroke="var(--lime)"
          strokeWidth="5"
          strokeLinecap="round"
          transform="rotate(-90)"
          pathLength="1"
          strokeDasharray="1"
          strokeDashoffset={progress}
        />
        <path d={numbers[n]} fill={paint.white} transform="skewX(-8)" />
      </svg>
    </div>
  )
}
function SafeOrbit({ g, plan, elapsed: t }: { g: Group; plan: DrawPlan; elapsed: number }) {
  const a = plan.eligible,
    n = a.length,
    stops = [990, 1830, 2650]
  const safe = stops.filter((stop) => t >= stop).length
  const first = plan.four.slice(0, safe),
    which = plan.four[safe]
  const next = stops[safe] ?? 0
  const lit = safe === 3 ? '' : t > next - 260 ? which : a[Math.floor(t / 113) % n]
  const radius = n <= 6 ? 34 : n <= 10 ? 36 : 39
  return (
    <div className="orbit-suspense">
      <div className="radar-container">
        <div className="radar-echo" />
        <svg className="radar-edge" viewBox="-100 -100 200 200" aria-hidden="true">
          <circle r="94" fill="none" stroke={reveal.light} strokeWidth="2" strokeDasharray="1 5" />
          <circle r="83" fill={reveal.shadow} stroke={reveal.wash} strokeWidth=".5" />
          <circle r="54" fill="none" stroke={reveal.seam} strokeWidth="1" />
        </svg>
        <div className="radar-text" key={safe}>
          <strong>{4 - safe}</strong>
          <b>{safe === 3 ? tr('spot left') : tr('spots left')}</b>
        </div>
        {a.map((id, i) => {
          const angle = (i * 2 * Math.PI) / n
          const locked = first.includes(id)
          return (
            <div
              key={id}
              className={'runner' + (locked ? ' saved' : id === lit ? ' lit' : '')}
              style={{
                left: Number((50 + radius * Math.sin(angle)).toFixed(3)) + '%',
                top: Number((50 - radius * Math.cos(angle)).toFixed(3)) + '%',
                width: Math.min(21, 179 / n) + '%',
              }}
            >
              <Avatar p={player(g, id)} size={88} />
              {locked && (
                <span className="winner-tick">
                  <Check />
                </span>
              )}
              {n <= 8 && <span className="bib">{name(g, id)}</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
function FaceOff({ g, plan, t }: { g: Group; plan: DrawPlan; t: number }) {
  const { four, queue, eligible } = plan
  const duel = [four[3], ...queue].sort((a, b) => eligible.indexOf(a) - eligible.indexOf(b))
  const last = duel.length === 2
  const side = Math.floor(t / (t > 1100 ? 280 : 151)) % duel.length
  return (
    <div className={'duel ' + (last ? 'last-two' : 'last-few')}>
      <b className="cinema-title">{last ? tr('Down to two.') : tr('One place left.')}</b>
      <div className="duel-heads">
        {duel.map((id, i) => (
          <div className={i === side ? 'lit' : ''} key={id}>
            <Avatar p={player(g, id)} size={129} />
            <b>{name(g, id)}</b>
          </div>
        ))}
      </div>
      <span className="final-question">{tr('Who gets the last spot?')}</span>
    </div>
  )
}
function DrawCall({ g, id }: { g: Group; id: ID }) {
  const alias = player(g, id)?.alias
  return alias ? (
    <small className="draw-call" dir="auto">
      {alias}
    </small>
  ) : null
}
function Benched({ g, plan }: { g: Group; plan: DrawPlan }) {
  const { four, queue } = plan
  const one = queue.length === 1
  const lineup = [...four].sort((a, b) => plan.eligible.indexOf(a) - plan.eligible.indexOf(b))
  return (
    <div className="bench-payoff">
      {one ? (
        <>
          <div className="bench-photo">
            <Avatar p={player(g, queue[0])} size={168} />
            <span className="bench-stamp">{tr('BENCHED')}</span>
          </div>
          <strong className={'cinema-title' + (name(g, queue[0]).length > 10 ? ' wide-name' : '')}>
            {phrase('{0} sits out!', name(g, queue[0]))}
          </strong>
          <DrawCall g={g} id={queue[0]} />
          <p>{tr('Still five points to play for in predictions.')}</p>
        </>
      ) : (
        <>
          <strong className="cinema-title">{tr('The four are in.')}</strong>
          <div className="bench-rest">
            <Stack g={g} list={queue} size={41} limit={6} />
            <p>{phrase('{0} is first reserve.', name(g, queue[0]))}</p>
          </div>
        </>
      )}
      <div className="court-strip">
        {lineup.map((id) => (
          <div className="draw-who landed" key={id}>
            <Avatar p={player(g, id)} size={66} />
            <b>{name(g, id)}</b>
            <DrawCall g={g} id={id} />
          </div>
        ))}
      </div>
    </div>
  )
}
// Project the front of an eight-sided wheel into each tile's transform.
// A preserve-3d drum inside a clipped circle can expose the *back* of the
// wheel in WebKit. These projections stay upright even on a tilted phone.
function roll(steps: number, index: number) {
  const frames: Keyframe[] = []
  const end = steps * 8
  for (let tick = 0; tick <= end; tick++) {
    const distance = tick / 8 - steps + index
    if (Math.abs(distance) > 1.5 && tick !== 0 && tick !== end) continue
    const angle = (Math.max(-1.5, Math.min(1.5, distance)) * Math.PI) / 4
    frames.push({
      offset: tick / end,
      transform: 'translate3d(0,' + 123 * Math.sin(angle) + '%,0) scaleY(' + Math.cos(angle) + ')',
    })
  }
  return frames
}
// Tile zero is the locked player. All devices end on that same tile.
function Drum({
  g,
  plan,
  index,
  elapsed,
  duration,
  paused,
  speed,
}: ReelProps & { elapsed: number; duration: number }) {
  const drum = useRef<HTMLDivElement>(null)
  const spin = useRef<Animation[]>([])
  const steps = index % 2 ? 10 : 5
  useLayoutEffect(() => {
    const animations = Array.from(drum.current!.children, (tile, i) =>
      tile.animate(roll(steps, i), {
        duration,
        easing: 'cubic-bezier(.22,.33,.36,1)',
        fill: 'both',
      }),
    )
    spin.current = animations
    return () => {
      for (const a of animations) a.cancel()
      spin.current = []
    }
  }, [duration, steps])
  useLayoutEffect(() => {
    // Composite between React ticks. Seek on entry, pause and tab resumption.
    const current = spin.current[0]?.currentTime
    const seek = paused || current == null || Math.abs(Number(current) - elapsed) > 85
    for (const a of spin.current) {
      if (a.playbackRate !== speed) a.playbackRate = speed
      if (seek) a.currentTime = elapsed
      if (paused && a.playState !== 'paused') a.pause()
      if (!paused && a.playState === 'paused') a.play()
    }
  }, [elapsed, paused, speed])

  // Keep the tiles mounted. Only playback time changes during a spin.
  const tiles = useMemo(() => {
    const locked = index % 2 ? [plan.four[0], plan.four[2]] : index === 2 ? [plan.four[0]] : []
    const pool = plan.four
      .filter((id) => !locked.includes(id))
      .sort((a, b) => plan.eligible.indexOf(a) - plan.eligible.indexOf(b))
    const first = pool.indexOf(plan.four[index])
    return Array.from({ length: steps + 1 }, (_, i) => {
      const id = pool[(first + i) % pool.length]
      return (
        <div key={i} className="reel-tile">
          <Avatar p={player(g, id)} decorative size={116} />
        </div>
      )
    })
  }, [g, index, plan, steps])
  return (
    <div className="reel-window">
      <div className="reel-drum" ref={drum}>
        {tiles}
      </div>
    </div>
  )
}
type ReelProps = { index: number; g: Group; plan: DrawPlan; paused: boolean; speed: number }
function Reel({ t, ...props }: ReelProps & { t: number }) {
  const { index, g, plan } = props
  const end = [1170, teamEnds - intro, 2420, teamEnds - intro][index]
  const start = [80, 2540, 1220, 2540][index]
  const done = t >= end,
    hidden = t < start,
    target = plan.four[index]
  return (
    <div className={'jersey ' + (done ? 'latched' : hidden ? 'hidden-slot' : 'reeling')}>
      <div className="reel-face">
        {hidden ? (
          <div className="sealed">
            <Ball />
            <span>?</span>
          </div>
        ) : done ? (
          <>
            <Avatar p={player(g, target)} size={116} />
            <span className="winner-tick">
              <Check />
            </span>
          </>
        ) : (
          <Drum {...props} elapsed={t - start} duration={end - start} />
        )}
      </div>
      <b title={done ? name(g, target) : undefined}>{done ? name(g, target) : hidden ? '?' : '•••'}</b>
      {done && <DrawCall g={g} id={target} />}
    </div>
  )
}
function PairPayoff({ g, plan, t, paused, speed }: Omit<ReelProps, 'index'> & { t: number }) {
  const done = t >= teamEnds - intro
  const before = done ? history(g) : []
  return (
    <div className={'versus-reveal ' + (done ? 'decided' : '')}>
      <div className="team-arena">
        {[0, 1].map((n) => {
          const a = n * 2
          const r = done ? tally(before, plan.four[a], plan.four[a + 1]) : null
          return (
            <div className={'team-block team-block-' + n} key={n}>
              <div className="kit-label">
                <i />
                {n ? tr('Violet') : tr('Cobalt')}
              </div>
              <div className="jerseys">
                <Reel index={a} paused={paused} speed={speed} g={g} plan={plan} t={t} />
                <Reel index={a + 1} paused={paused} speed={speed} g={g} plan={plan} t={t} />
              </div>
              <small>
                {r
                  ? r.total
                    ? tr('{0}% wins together', r.rate)
                    : tr('First outing together')
                  : n === 0
                    ? t < 1200
                      ? tr('Picking a captain…')
                      : t < 2500
                        ? tr('Captain locked')
                        : tr('Finding a partner…')
                    : t < 2460
                      ? tr('Picking a captain…')
                      : tr('Finding a partner…')}
              </small>
            </div>
          )
        })}
        <div className="vs-seal">VS</div>
      </div>
    </div>
  )
}
export function ShowStage({
  g,
  plan,
  time,
  paused = false,
  speed = 1,
}: {
  g: Group
  plan: DrawPlan
  time: number
  paused?: boolean
  speed?: number
}) {
  const t = Math.max(0, time),
    done = t >= finishAt(plan.teams)
  const introNow = t < intro
  const phase = introNow ? 'opening' : done ? 'celebration' : 'race-on'
  return (
    <div
      aria-hidden="true"
      className={
        'theatre ' + (plan.teams ? 'blue-corner ' : 'orange-corner ') + phase + (paused ? ' frozen' : '')
      }
    >
      <div className="theatre-lights" />
      <div className="theatre-lines" />
      <div className="theatre-speed" />
      <div className="cinema-row">
        {plan.teams ? (
          done ? (
            <>
              <Check /> {tr('Teams locked')}
            </>
          ) : (
            <>
              <Shuffle />
              {tr('Team draw')}
            </>
          )
        ) : done ? (
          <>
            <Check />
            {tr('Line-up locked')}
          </>
        ) : (
          <>
            <Zap />
            {tr('Sit-out draw')}
          </>
        )}
      </div>
      <div className="show-field">
        {introNow ? (
          <CountIn t={t} />
        ) : plan.teams ? (
          <PairPayoff paused={paused} speed={speed} g={g} plan={plan} t={t - intro} />
        ) : done ? (
          <Benched g={g} plan={plan} />
        ) : t < intro + 3150 ? (
          <SafeOrbit g={g} plan={plan} elapsed={t - intro} />
        ) : (
          <FaceOff g={g} plan={plan} t={t - intro - 3150} />
        )}
      </div>
      {done && <Confetti orange={!plan.teams} />}
    </div>
  )
}
type FullProps = {
  g: Group
  plan: DrawPlan
  offset?: number
  limited?: boolean
  sound: boolean
  setSound: (v: boolean) => void
  close: () => void
  next: () => void
  nextText: string
  byline?: ReactNode
  voice?: (point: 'start' | 'finish') => void
}
export function Theatre({
  g,
  plan,
  offset = 0,
  limited = false,
  sound,
  setSound,
  close,
  next,
  nextText,
  byline,
  voice,
}: FullProps) {
  const prefersReduced = useReducedMotion()
  const end = finishAt(plan.teams),
    reduced = limited || prefersReduced
  const [time, seek] = useState(reduced ? end : Math.min(end, offset))
  const [paused, pause] = useState(false)
  const [version, bump] = useState(0)
  const region = useRef<HTMLDivElement>(null),
    past = useRef(offset - 12)
  const done = time >= end
  const voiceRef = useRef(voice)
  voiceRef.current = voice
  const soundRef = useRef(sound)
  soundRef.current = sound
  useLayoutEffect(() => {
    const prior = document.activeElement as HTMLElement | null
    region.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      }
      if (e.key === 'Tab') {
        const all = [
          ...region.current!.querySelectorAll('button:not([disabled])'),
        ] as HTMLButtonElement[]
        if (
          e.shiftKey &&
          (document.activeElement === region.current || document.activeElement === all[0])
        ) {
          all.at(-1)?.focus()
          e.preventDefault()
        }
        if (!e.shiftKey && document.activeElement === all.at(-1)) {
          all[0]?.focus()
          e.preventDefault()
        }
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('keydown', key)
      // Wait until the parent has removed inert, including when one draw leads to the next.
      if (prior && prior !== document.body)
        requestAnimationFrame(() => {
          if (prior.isConnected && !document.querySelector('.arena-overlay'))
            prior.focus({ preventScroll: true })
        })
    }
  }, [])
  useEffect(() => {
    if (reduced) {
      seek(end)
      return
    }
    if (paused || done) return
    let id = 0
    const origin = performance.now() - time
    const cues: [number, Parameters<typeof beat>[0], number?][] = [
      [0, 'count', 0],
      [second, 'count', 1],
      [second * 2, 'count', 2],
      [intro, 'land'],
      [end - 815, 'rise'],
      [end, 'payoff'],
    ]
    for (const at of plan.teams ? [1170, 2420] : [990, 1830, 2650]) cues.push([intro + at, 'land'])
    for (let j = intro + 125; j < end - 800; j += 124)
      cues.push([j, 'tick', Math.floor((j - intro) / 420)])
    function frame(now: number) {
      const t = Math.max(0, now - origin)
      if (t - past.current > 29 || t >= end) {
        if (soundRef.current && !document.hidden)
          for (const [at, cue, i] of cues)
            if (at > past.current && at <= t && t - at < 138) {
              beat(cue, i)
              if (at === 0) voiceRef.current?.('start')
              if (cue === 'payoff') voiceRef.current?.('finish')
            }
        past.current = t
        seek(Math.min(end, t))
      }
      if (t < end) id = requestAnimationFrame(frame)
    }
    // A suspended tab may receive no animation frames. Finish on the same
    // timeline even then, or catch up as soon as a frozen page returns.
    const due = Date.now() + end - time
    const complete = () => {
      cancelAnimationFrame(id)
      frame(Math.max(origin + end + 1, performance.now()))
    }
    const resume = () => {
      if (!document.hidden && Date.now() >= due) complete()
    }
    const deadline = window.setTimeout(complete, Math.ceil(end - time))
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('pageshow', resume)
    id = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(id)
      clearTimeout(deadline)
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('pageshow', resume)
    }
  }, [version, done, paused, reduced, end])
  const replay = () => {
    if (sound) enableSound()
    past.current = -5
    pause(false)
    seek(0)
    bump((v) => v + 1)
  }
  return (
    <div
      className="arena-overlay"
      ref={region}
      role="dialog"
      aria-label={plan.teams ? tr('Team draw') : tr('Line-up draw')}
      aria-modal="true"
      tabIndex={-1}
    >
      <div className="show-actions">
        <div>
          <button
            className="show-action"
            aria-label={sound ? tr('Sound on') : tr('Sound off')}
            title={sound ? tr('Mute draw') : tr('Enable draw sound')}
            aria-pressed={sound}
            onClick={() => {
              if (!sound) {
                enableSound()
                beat('land')
              }
              setSound(!sound)
            }}
          >
            {sound ? <Volume2 /> : <VolumeX />}
            <span>{sound ? tr('Sound on') : tr('Sound off')}</span>
          </button>
          {!done && (
            <button
              className="show-action"
              aria-label={paused ? tr('Resume draw') : tr('Pause draw')}
              onClick={() => pause(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          )}
        </div>
        <button className="show-action" aria-label={tr('Close draw')} onClick={close}>
          <X />
        </button>
      </div>
      <div className="show-window" aria-hidden="true">
        <ShowStage g={g} plan={plan} time={time} paused={paused} />
      </div>
      <div className="sr" role="status">
        {done
          ? plan.teams
            ? tr('{0} vs {1}', names(g, plan.four.slice(0, 2)), names(g, plan.four.slice(2)))
            : tr('On court {0}. Reserves {1}', names(g, plan.four, ', '), names(g, plan.queue, ', '))
          : tr('Draw in progress')}
      </div>
      <div className="show-controls">
        {done ? (
          <>
            {byline && (
              <span className="locked-by">
                <ShieldCheck size={16} />
                {byline}
              </span>
            )}
            <div>
              {!reduced && (
                <button className="btn ghost" onClick={replay}>
                  <RotateCcw />
                  {tr('Replay')}
                </button>
              )}
              <button className="btn primary" onClick={next}>
                {nextText}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="show-progress">
              <i style={{ transform: 'scaleX(' + time / end + ')' }} />
            </div>
            <button
              className="btn ghost compact"
              onClick={() => {
                seek(end)
                pause(false)
                if (sound) {
                  beat('payoff')
                  voice?.('finish')
                }
              }}
            >
              <SkipForward />
              {tr('Skip animation')}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
export function PhoneShow({ g, paused }: { g: Group; paused: boolean }) {
  const ref = useRef<HTMLDivElement>(null),
    on = useVisible(ref)
  const reduced = useReducedMotion()
  const t = useLoop(on && !paused && !reduced, 24400, 52)
  const teams = t > 3500 && t < 13700
  const bench = t >= 13700 && t < 23800
  const plan = useMemo(
    () => ({ eligible: g.order.slice(0, 5), four: ['p0', 'p2', 'p1', 'p4'], queue: ['p3'], teams }),
    [g.order, teams],
  )
  return (
    <div className="phone-loop" ref={ref} aria-hidden="true">
      {!reduced && (teams || bench) && (
        <div key={teams ? 'pairs' : 'bench'} className="film">
          <ShowStage g={g} plan={plan} paused={paused || !on} time={teams ? t - 3500 : t - 13700} />
          <NightWordmark className="screen-footer" />
        </div>
      )}
    </div>
  )
}
