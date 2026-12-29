import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { ChevronLeft, Play, RotateCcw, Shuffle, UserPlus, X } from 'lucide-react'
import { PracticeSets } from './PracticeSets'
import { Door, DoorTop } from './Door'
import { NightCourt } from './NightCourt'
import { useClub } from './context'
import { tr } from './language'
import { Avatar } from './ui'
import { player, type Player } from './display'
import { readSlate, tidyMate, writeSlate } from './pencil'
import { useDark } from './Theme'
import { useWidth } from './useWidth'
import type { Moment } from './court-layout'
import './play-along.css'

export const chalkPlayer = (name: string, i: number): Player => ({
  id: 'chalk-' + i,
  name,
  colour: [4, 1, 2, 5][i % 4],
})
// Only fill empty seats. Keep every real or privately pencilled name as
// supplied and never invent a second copy of a player already on the court.
export function pretendMates(you: Player, others: Player[]) {
  const lineup = others.slice(0, 4)
  if (lineup.length >= 3) return lineup
  const fold = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  const taken = new Set(
    [you, ...others].flatMap((p) => [p.name.trim().split(/\s/u)[0], p.courtName ?? ''].map(fold)),
  )
  for (const name of ['Jay', 'Finn', 'Zoe', 'Ruby', 'Nico', 'Liv', 'Max', 'Maya', 'Ari', 'Kit']) {
    if (taken.has(fold(name))) continue
    lineup.push(chalkPlayer(name, lineup.length + 4))
    if (lineup.length === 3) break
  }
  return lineup
}
export const chalkFour = (me: Player, names: string[]) => [
  me,
  ...Array.from({ length: 3 }, (_, i) => (names[i]?.trim() ? chalkPlayer(names[i].trim(), i) : null)),
]
export function Mates() {
  const { g, me, board, go, base, dark } = useClub()
  const you = player(g, me)!
  const [fields, set] = useState(() => {
    const a = [...readSlate(board).mates]
    while (a.length < 3) a.push('')
    return a
  })
  const fieldsRef = useRef<(HTMLInputElement | null)[]>([])
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])
  const filled = fields.map((x) => x.trim()).filter(Boolean)
  const ready = filled.length >= 3
  function update(next: string[]) {
    set(next)
    writeSlate(board, { ...readSlate(board), mates: next })
  }
  function start() {
    if (ready) {
      update(filled)
      go('first/taste')
    }
  }
  const four = chalkFour(you, fields)
  const labels = [
    tr('Your usual partner'),
    tr('The one who’s always late'),
    tr('The one who argues'),
    tr('The reserve'),
  ]
  const h = !filled.length
    ? tr('Who do you play with?')
    : !ready
      ? tr('{0}. Who else?', filled.at(-1)!)
      : filled.length === 3
        ? tr('That’s a four.')
        : tr('Five. Somebody sits.')
  return (
    <Door
      kind="mates"
      moment="find"
      top={
        <DoorTop
          exit={'#' + base}
          label={g.name}
          prefs={false}
          extra={
            <button className="plain" onClick={() => go('first/send')}>
              {tr('Skip it')}
            </button>
          }
        />
      }
    >
      <div className="door-flow">
        <div className="door-story">
          <h1 className="night-title" tabIndex={-1} ref={heading}>
            {h}
          </h1>
          <p className="night-lead">
            {tr('First names will do. They stay on this device and nobody’s told.')}
          </p>
        </div>
        <div className="door-court" aria-hidden inert>
          <NightCourt
            night={dark}
            players={four}
            moment="find"
            scale={2.2}
            turf="blue"
            chalk={four.slice(1).flatMap((p) => (p ? [p.id] : []))}
          />
        </div>
        <div className="door-form">
          {fields.map((n, i) => (
            <label className="pencil-field" key={i}>
              {n.trim() ? (
                <Avatar size={30} p={chalkPlayer(n, i)} decorative />
              ) : (
                <span className="pencil-coin" aria-hidden>
                  ?
                </span>
              )}
              <input
                aria-label={tr('Name {0}', i + 1)}
                ref={(el) => {
                  fieldsRef.current[i] = el
                }}
                placeholder={labels[i]}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={n}
                onChange={(e) => update(fields.map((v, k) => (k === i ? tidyMate(e.target.value) : v)))}
                enterKeyHint={i === fields.length - 1 ? 'go' : 'next'}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                  e.preventDefault()
                  if (i === fields.length - 1) start()
                  else fieldsRef.current[i + 1]?.focus()
                }}
              />
            </label>
          ))}
          {fields.length === 3 && (
            <button
              className="plain align-start"
              onClick={() => {
                update([...fields, ''])
                requestAnimationFrame(() => fieldsRef.current[3]?.focus())
              }}
            >
              {tr('There’s five of us')}
            </button>
          )}
        </div>
        <div className="door-dock">
          <button className="btn primary" disabled={!ready} onClick={start}>
            <Play />
            {ready ? tr('Play a pretend night') : tr('Three names, then we play')}
          </button>
        </div>
      </div>
    </Door>
  )
}
type Beat = 'in' | 'rest' | 'teams' | 'score' | 'won' | 'lost' | 'table' | 'end'
export function BallRain({ amount = 22 }: { amount?: number }) {
  return (
    <div className="ball-rain" aria-hidden>
      {Array.from({ length: amount }, (_, i) => (
        <i
          key={i}
          style={
            {
              '--left': ((i * 37 + 5) % 100) + '%',
              '--tilt': ((i % 5) - 2) * 36 + 'deg',
              '--delay': ((i * 13) % 19) * 0.04 + 's',
              '--size': ((i % 4) + 2) * 4 + 'px',
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
// This screen has no session dependency. Its only exits belong to the
// caller, including when a guest is admitted halfway through the game.
export function Pretend({
  you,
  others,
  organiser,
  invite,
  close,
  quiet = false,
  practice = false,
}: {
  you: Player
  others: Player[]
  organiser?: string
  invite?: () => void
  close: () => void
  quiet?: boolean
  practice?: boolean
}) {
  const [beat, to] = useState<Beat>(practice ? 'score' : 'in'),
    [won, setWon] = useState(true),
    [frame, roll] = useState(0),
    [done, finish] = useState(false)
  const reduce = quiet || matchMedia('(prefers-reduced-motion: reduce)').matches
  const head = useRef<HTMLHeadingElement>(null)
  const dark = useDark()
  const playing = beat === 'teams' || beat === 'rest'
  const settled = !playing || done || reduce
  const wide = useWidth(1024)
  const tall = !wide && window.innerHeight >= 740 && beat !== 'rest'
  const five = others.length >= 4
  const order: Beat[] = [
    'in',
    ...(five ? ['rest' as Beat] : []),
    'teams',
    'score',
    'won',
    'table',
    'end',
  ]
  const step = order.indexOf(beat === 'lost' ? 'won' : beat)
  const team = [you, ...others]
  const [a, b, c, d] = others.map((q) => q.courtName || q.name)
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    head.current?.focus({ preventScroll: true })
  }, [beat])
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      }
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [close])
  useEffect(() => {
    if (!playing || reduce) return
    const id = window.setInterval(() => roll((k) => k + 1), 175)
    const stop = window.setTimeout(
      () => {
        window.clearInterval(id)
        finish(true)
      },
      beat === 'rest' ? 1900 : 1600,
    )
    return () => {
      window.clearInterval(id)
      window.clearTimeout(stop)
    }
  }, [beat, playing, reduce])
  function next(b: Beat) {
    finish(false)
    roll(0)
    to(b)
  }
  const script: Record<Beat, [Moment, string, string]> = {
    in: five
      ? ['five', tr('Five of you. Four places.'), tr('Say it’s Thursday and everyone’s in.')]
      : ['replies', tr('Say all four turn up.'), tr('Thursday, 19:00. A miracle, but go with it.')],
    rest: [
      'court',
      settled ? tr('{0}. Feet up.', d) : tr('Not me. Not me.'),
      settled ? tr('Most since a rest sits down.') : tr('Somebody has to.'),
    ],
    teams: [
      'draw',
      settled ? tr('You’re with {0}.', a) : tr('Who’s with who?'),
      settled
        ? tr('One draw, no second goes. You’ll have to make it work.')
        : tr('Nobody picks. Nobody sulks.'),
    ],
    score: [
      'court',
      tr('A set each. Who nicks it?'),
      tr('Press the winners. Be honest, it’s only pretend.'),
    ],
    won: ['agree', tr('You won.'), tr('{0} would like a rematch. {1} says it was the racket.', b, c)],
    lost: ['loss', tr('Robbed.'), tr('The app has excuses ready for this. You’ll need them.')],
    table: [
      'draw',
      won ? tr('Top of the league.') : tr('Bottom. After one match.'),
      won ? tr('Out of four, after one match. Still counts.') : tr('It’s a long season. Probably.'),
    ],
    end: [
      'work',
      tr('None of that happened.'),
      organiser
        ? tr('Yet. {0} only has to let you in.', organiser)
        : tr('Yet. You need three people and one free evening.'),
    ],
  }
  const [moment, title, story] = script[beat]
  const pair = beat === 'score'
  const outcome = beat === 'won' || beat === 'lost'
  const points = outcome ? (won ? [2, 1] : [1, 2]) : undefined
  const together = beat === 'in' && five
  const four = team.slice(0, 4)
  const lineup = settled
    ? together
      ? team
      : four
    : four.map((_, i) => team[(i + frame) % (beat === 'rest' ? 5 : 4)])
  const table = won ? four : [...four.slice(2), ...four.slice(0, 2)]
  const actions = !settled ? null : pair ? (
    <div className="practice-pairs">
      {[four.slice(0, 2), four.slice(2)].map((side, i) => (
        <button
          key={i}
          className="btn primary"
          onClick={() => {
            setWon(i === 0)
            next(i ? 'lost' : 'won')
          }}
        >
          <span>
            {side.map((p) => (
              <Avatar key={p.id} p={p} size={40} decorative />
            ))}
          </span>
          {i ? b + ' & ' + c : tr('You & {0}', a)}
        </button>
      ))}
    </div>
  ) : beat === 'end' ? (
    <>
      <button className="btn primary" onClick={invite ?? close}>
        {invite ? <UserPlus /> : <ChevronLeft />}
        {invite ? tr('Get them in for real') : organiser ? tr('Back to the gate') : tr('Back to Home')}
      </button>
      <button className="btn soft" onClick={() => next('in')}>
        <RotateCcw />
        {tr('Go again')}
      </button>
    </>
  ) : (
    <button
      className="btn primary"
      onClick={() =>
        next(
          beat === 'in' && five
            ? 'rest'
            : beat === 'in' || beat === 'rest'
              ? 'teams'
              : beat === 'teams'
                ? 'score'
                : outcome
                  ? 'table'
                  : 'end',
        )
      }
    >
      {(beat === 'in' || beat === 'rest') && <Shuffle />}
      {beat === 'in' && five
        ? tr('Pick who sits out')
        : beat === 'rest' || beat === 'in'
          ? tr('Draw the teams')
          : beat === 'teams'
            ? tr('Play the match')
            : outcome
              ? tr('See the damage')
              : tr('And for real?')}
    </button>
  )
  return (
    <Door
      kind={'practice' + (reduce ? ' reduced' : '')}
      moment={moment}
      top={
        <header className="door-top pretend-line">
          <button type="button" className="door-round" onClick={close} aria-label={tr('Close')}>
            <X />
          </button>
          <span
            className="beat-steps"
            role="img"
            aria-label={tr('Step {0} of {1}', step + 1, order.length)}
          >
            {order.map((x, i) => (
              <i key={x} className={i <= step ? 'lit' : ''} />
            ))}
          </span>
          <strong className="pretend-label">{tr('Pretend')}</strong>
        </header>
      }
    >
      {beat === 'won' && !reduce && <BallRain amount={wide ? 40 : 22} />}
      <div className="door-flow">
        <div className="door-story" aria-live="polite" aria-atomic>
          <h1 key={title} ref={head} className="night-shout" tabIndex={-1}>
            {title}
          </h1>
          <p className="night-lead">{story}</p>
        </div>
        <div className={'door-court' + (tall ? ' practice-tall' : '')}>
          {beat === 'table' ? (
            <div className="night-panel">
              {table.map((p, i) => (
                <div key={p.id} className="night-row">
                  <Avatar p={p} size={38} decorative />
                  <b className="grow">{p === you ? tr('You') : (p.courtName ?? p.name)}</b>
                  <small>{i < 2 ? tr('1 won') : tr('1 lost')}</small>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div inert aria-hidden>
                <NightCourt
                  moment={moment}
                  night={dark || beat === 'rest'}
                  scale={2.3}
                  camera={tall ? 'tall' : 'side'}
                  turf="blue"
                  players={lineup}
                  layout={together ? 'net' : outcome ? 'baseline' : 'partners'}
                  paint={points}
                  motion={!reduce && beat === 'in'}
                  chalk={
                    beat === 'end'
                      ? others.filter((p) => p.id.startsWith('chalk-')).map((p) => p.id)
                      : []
                  }
                />
              </div>
              <span className="sr-only">
                {lineup.map((p) => p.courtName || p.name).join(', ')} {points?.join('–')}
              </span>
              {beat === 'rest' && settled && (
                <div className="feet-up">
                  <Avatar p={team[4]} size={64} />
                </div>
              )}
            </>
          )}
        </div>
        <div className="door-dock">{actions}</div>
      </div>
    </Door>
  )
}
export function LocalNight() {
  const { board, g, me, go, admin, quiet, path } = useClub()
  const ids = g.players.filter((p) => p.id !== me && !p.retired).slice(0, 4)
  const [mates] = useState(() => {
    const a = readSlate(board).mates.filter(Boolean).map(chalkPlayer)
    return pretendMates(player(g, me)!, [...ids, ...a])
  })
  if (path === 'first/practice') return <PracticeSets players={[player(g, me)!, ...mates.slice(0, 3)]} />
  return (
    <Pretend
      you={player(g, me)!}
      others={mates}
      close={() => go()}
      invite={admin ? () => go('first/send') : undefined}
      quiet={quiet}
    />
  )
}
