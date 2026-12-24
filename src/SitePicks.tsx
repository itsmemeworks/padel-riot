import { tr, phrase } from './language'
import { useRef, useState } from 'react'
import { ChevronRight, RotateCcw, Zap } from 'lucide-react'
import { examples } from '../shared/demo.js'
import { counts, player, name, names, type Group, type Game } from './display.js'
import { predictPoints, record } from '../shared/stats.js'
import { Avatar, Burst, Stack, useReducedMotion } from './ui.js'
import { SetReplay } from './SetReplay'
import { type Versus } from './Rivalries'
import { beat, enableSound } from './sound'
import { club } from './siteSamples'

const predictions: [number, number][] = [
  [2, 0],
  [2, 1],
  [0, 2],
  [1, 2],
]
const cheers = () => [
  ['🔥', tr('Fire')],
  ['😂', tr('Laugh')],
  ['👏', tr('Clap')],
  ['👀', tr('Eyes')],
]
// The example keeps the same result on reset. The bench remembers too.
function replyFromClub(points: number, seenScore: boolean, emoji: string, speaker: string) {
  if (emoji === '👀') return tr('I’ve got the screenshot if you need it.')
  if (emoji === '😂')
    return points === 5 ? tr('Oh, you’re going to be unbearable.') : tr('At least you’ve taken it well.')
  if (emoji === '👏')
    return points === 0 ? tr('Very sporting of you.') : tr('Clapping your own prediction. Lovely.')
  if (emoji === '🔥')
    return points === 0 ? tr('Burning the evidence?') : tr('We’ll never hear the end of this.')
  if (seenScore) {
    if (points === 5) return tr('Knowing the score does help.')
    if (points === 3) return tr('You had the score in front of you.')
    return tr('You’ve seen the result and still backed them.')
  }
  if (points === 5)
    return speaker === 'Finn'
      ? tr('Go on then. What time am I turning up?')
      : tr('Go on then. What time will Finn turn up?')
  if (points === 3) return tr('I’d leave the score off the screenshot.')
  return tr('Want me to delete that before they see it?')
}

export function Predictions({
  sound,
  game,
  g,
  drawn,
  compare,
  paused,
}: {
  sound: boolean
  game: Game
  g: Group
  drawn: boolean
  compare: (value: Versus) => void
  paused: boolean
}) {
  const [playing, play] = useState(false)
  const reduced = useReducedMotion()
  const teams = [game.slots.slice(0, 2), game.slots.slice(2)]
  const fan = drawn
    ? player(g, game.rested[0] ?? game.slots[0])!
    : examples.find((p) => !game.slots.includes(p.id))!
  const rivals = teams[0]
    .flatMap((a) => teams[1].map((b) => ({ a, b, partners: false })))
    .filter(({ a, b }) => club.order.includes(a) && club.order.includes(b))
    .sort(
      (l, r) =>
        record(club.games, r.a, r.b, 'against').total - record(club.games, l.a, l.b, 'against').total,
    )[0]
  const card = useRef<HTMLDivElement>(null)
  function keepFocus() {
    requestAnimationFrame(() => card.current?.focus({ preventScroll: true }))
  }
  const [pick, setPick] = useState<number>(),
    [final, setFinal] = useState(false),
    [emoji, react] = useState('')
  const [burst, send] = useState(0)
  const [seenScore, remember] = useState(false)
  const sets = predictions[pick ?? 0],
    points = predictPoints(game, { sets, winner: sets[0] > sets[1] ? 0 : 1 })
  const left = names(g, teams[0]),
    right = names(g, teams[1])
  const verdict = points === 5 ? tr('Bang on!') : points === 3 ? tr('Right winner!') : tr('Unlucky!')
  const result = counts(game.score!)
  function show() {
    if (sound) enableSound()
    if (reduced || paused) finish()
    else {
      play(true)
      keepFocus()
    }
  }
  function finish() {
    if (sound && !document.hidden) {
      if (points > 0) beat('payoff')
      else beat('land')
    }
    play(false)
    setFinal(true)
    keepFocus()
  }
  return (
    <section className="feature frame tips-sample arrive" id="picks">
      <div className="sell">
        <div className="label">
          <Zap />
          {tr('Prediction league')}
        </div>
        <h2>
          {tr('Sitting out?')}
          <br />
          <em>{tr('Call it.')}</em>
        </h2>
        <p>{tr('“I said it’d be 2–1” means a bit more if you say it before it’s 2–1.')}</p>
        <p>
          {tr(
            'Three points for the winner, five for the exact score in sets. Picks stay hidden until the match starts. The bench gets its own table.',
          )}
        </p>
        <a className="match-demo" href="#demo/match/predict">
          {tr('Try a prediction in the demo')} <ChevronRight size={18} />
        </a>
      </div>
      <div
        ref={card}
        tabIndex={-1}
        role="group"
        aria-label={
          final ? tr('Prediction result') : playing ? tr('Set highlights') : tr('Predict the score')
        }
        className={'pick-box' + (final ? ' paid' : '')}
      >
        {playing ? (
          <SetReplay g={g} game={game} sound={sound} skip={paused || reduced} finish={finish} />
        ) : !final ? (
          <div className="prediction-slip">
            <div className="side-by">
              <b>{tr('Who takes it?')}</b>
              <small className="sample-flag">{drawn ? tr('Your draw') : tr('Sample')}</small>
            </div>
            <div className="pick-face">
              {[left, right].map((team, i) => (
                <span key={i} className={pick !== undefined && Number(pick > 1) === i ? 'backed' : ''}>
                  <Stack g={g} size={56} list={teams[i]} />
                  <b>{team}</b>
                  {drawn && (
                    <small>
                      {(() => {
                        const r = record(club.games, teams[i][0], teams[i][1])
                        return r.total ? tr('{0}% wins together', r.rate) : tr('First outing')
                      })()}
                    </small>
                  )}
                </span>
              ))}
              <em>VS</em>
            </div>
            <div className="pred-opts">
              {predictions.map(([a, b], i) => (
                <button key={i} aria-pressed={i === pick} onClick={() => setPick(i)}>
                  {a}–{b}
                </button>
              ))}
            </div>
            <span className="call-text" aria-live="polite">
              {pick === undefined
                ? tr('Predict the final score in sets.')
                : tr(
                    'You’re backing {0} to win {1}–{2}.',
                    pick < 2 ? left : right,
                    Math.max(...sets),
                    Math.min(...sets),
                  )}
            </span>
            <button className="btn primary" onClick={show} disabled={pick === undefined}>
              {tr('Reveal the result')}
            </button>
          </div>
        ) : (
          <div
            className={'ticket-payoff' + (points === 5 ? ' perfect' : points === 3 ? ' close' : ' miss')}
          >
            <div className="side-by">
              <small>{phrase('YOUR PICK · {0}–{1}', sets[0], sets[1])}</small>
              <button
                className="plain"
                onClick={() => {
                  setPick(undefined)
                  setFinal(false)
                  remember(true)
                  react('')
                  keepFocus()
                }}
              >
                <RotateCcw /> {tr('Reset')}
              </button>
            </div>
            <div className="result-flare" role="status">
              <b>
                {verdict} <strong>{phrase('+{0} pts', points)}</strong>
              </b>
              {points > 0 && <Burst count={45} />}
            </div>
            <div className="end-score">
              <b>{left}</b>
              <span>{result.sets.join('–')}</span>
              <b>{right}</b>
            </div>
            <div className="sideline">
              <div>
                <Avatar p={fan} size={36} />
                <div>
                  <small>{phrase('{0} · Match chat', fan.name)}</small>
                  <b aria-live="polite">
                    <span className="chat-reply" key={emoji}>
                      {replyFromClub(points, seenScore, emoji, fan.name)}
                    </span>
                  </b>
                </div>
              </div>
              <div className="quick-fire">
                {cheers().map(([reaction, word]) => (
                  <button
                    key={reaction}
                    aria-pressed={emoji === reaction}
                    aria-label={word}
                    onClick={() => {
                      react(emoji === reaction ? '' : reaction)
                      send((n) => n + 1)
                      if (sound) {
                        enableSound()
                        beat('tick', 4)
                      }
                    }}
                  >
                    {reaction}
                    {emoji === reaction && (
                      <span key={burst} className="reaction-pop" aria-hidden="true">
                        {reaction}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
            <button
              className="rival-next"
              onClick={() => compare(rivals || { a: 'p0', b: 'p2', partners: false })}
            >
              {rivals
                ? tr('See {0} vs {1}', name(club, rivals.a), name(club, rivals.b))
                : tr('Explore rivalries')}{' '}
              <ChevronRight size={17} />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
// A seven-player example with three different champions. A draw gives the Cup
// to the player on the bench. Use the identical scoring and tie breaks to the app.
