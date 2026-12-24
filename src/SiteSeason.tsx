import { tr, phrase } from './language'
import { useMemo, useRef, useState } from 'react'
import { ChevronRight, Medal, Check, Pause, Play, RotateCcw, Trophy, Zap } from 'lucide-react'
import { examples } from '../shared/demo.js'
import { player } from './display.js'
import { targets } from '../shared/stats.js'
import { Avatar, Burst, useReducedMotion } from './ui.js'
import { useVisible } from './Theatre'
import { BadgeArt, GoldCup } from './Prizes'
import { cupSample } from './cupSample'
import { projection, sampleScores } from '../shared/cup-race'
import { scoreLine } from '../shared/model'
import { beat } from './sound'
import { demoTime, club, duets } from './siteSamples'

const finalIds = examples.slice(0, 7).map((p) => p.id)
const roundSix = cupSample(finalIds, 'mini', 6)
const finalists = cupSample(finalIds, 'mini', 7).last.slots
const finalistsById = (id: string) => examples.find((p) => p.id === id)!
const outcomes = sampleScores.map(
  (score) =>
    projection(
      roundSix.rows.map((p) => ({ ...p, left: 4 - p.total })),
      finalists,
      score,
    )[0],
)
export function Season({ paused }: { paused: boolean }) {
  const [page, set] = useState(0)
  const [result, predict] = useState(0)
  const winner = finalistsById(outcomes[result].id)
  const [rolling, roll] = useState(true)
  const ref = useRef<HTMLDivElement>(null)
  const visible = useVisible(ref, 0.28)
  const reduced = useReducedMotion()
  const on = rolling && visible && !paused && !reduced
  function next() {
    if (on) set((n) => (n + 1) % 3)
  }
  return (
    <section className="season" id="cup">
      <div className="frame season-inner arrive">
        <div className="sell">
          <div className="label">
            <Trophy /> {tr('Season mode')}
          </div>
          <h2>
            {tr('One more')}
            <br />
            <em>{tr('for the cup.')}</em>
          </h2>
          <p>
            {tr(
              'Try a season before you start one. Four matches each in a Mini Cup, twelve in a Full Cup. Watch who checks the table first after claiming they’re “not bothered”.',
            )}
          </p>
          <p>
            {tr(
              'See who could take the lead before you play. At the end, the whole squad finds out who got the wooden spoon.',
            )}
          </p>
          <div className="last-round">
            <b>{tr('Last match · Pick a result')}</b>
            <div className="last-teams">
              {[0, 1].map((team) => (
                <div key={team}>
                  <b>{team ? 'B' : 'A'}</b>
                  <span>
                    {finalists
                      .slice(team * 2, team * 2 + 2)
                      .map((id) => finalistsById(id).name)
                      .join(' & ')}
                  </span>
                  <strong>{sampleScores[result].sets.map((set) => set[team]).join('  ')}</strong>
                </div>
              ))}
            </div>
            <div className="last-buttons" role="group" aria-label={tr('What if?')}>
              {[tr('A wins'), tr('Draw'), tr('B wins')].map((label, i) => (
                <button
                  key={i}
                  aria-pressed={result === i}
                  onClick={() => {
                    predict(i)
                    set(0)
                    roll(false)
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="last-winner" role="status" aria-atomic="true" key={result}>
              <Trophy size={18} />
              <Avatar p={winner} size={27} />
              <b>
                {winner.name} · {tr('{0} pts', outcomes[result].points)}
              </b>
              <small>{scoreLine(sampleScores[result])}</small>
            </div>
          </div>
          <a className="match-demo" href="#demo/cups">
            {tr('Preview the table and play a season')} <ChevronRight size={18} />
          </a>
        </div>
        <div className={'showcase' + (visible ? '' : ' awaiting')} ref={ref}>
          <div className="stories" aria-live={on ? 'off' : 'polite'}>
            {page === 0 ? (
              <div className="poster trophy-poster" key={'t' + result}>
                <div className="poster-light" />
                <small>{tr('THURSDAY CLUB · MINI CUP')}</small>
                <GoldCup />
                <Burst />
                <span>{tr('CHAMPION')}</span>
                <b>
                  <Avatar p={winner} size={38} />
                  {winner.name} · {tr('{0} pts', outcomes[result].points)}
                </b>
              </div>
            ) : page === 1 ? (
              <div className="poster streak-poster" key="s">
                <small>{tr('PERSONAL BEST · MAYA')}</small>
                <BadgeArt index={3} />
                <Burst />
                <span>{tr('HOT HANDS')}</span>
                <b>
                  <Check /> {tr('Win three in a row')}
                </b>
              </div>
            ) : (
              <div className="poster end-poster" key="e">
                <small>{tr('THURSDAY CLUB · WRAPPED')}</small>
                <div className="poster-avatars">
                  <Avatar p={examples[0]} size={97} />
                  <Avatar p={examples[2]} size={97} />
                  <div className="pair-star">
                    <Zap fill="currentColor" />
                  </div>
                </div>
                <span>{tr('POWER PAIR')}</span>
                <b>{phrase('Maya & Jay · {0} wins together', duets[0].wins)}</b>
              </div>
            )}
          </div>
          <div className={'story-nav' + (on ? '' : ' paused')}>
            {[tr('Cup'), tr('Badges'), tr('Wrapped')].map((n, i) => (
              <button
                key={i}
                aria-pressed={page === i}
                onClick={() => {
                  set(i)
                  roll(false)
                }}
              >
                {n}
                {page === i && rolling && <i onAnimationEnd={next} />}
              </button>
            ))}
            <button
              className="story-toggle"
              aria-label={rolling ? tr('Pause highlights') : tr('Play highlights')}
              onClick={() => roll(!rolling)}
            >
              {rolling ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
export function BadgeChallenge({ sound, paused }: { sound: boolean; paused: boolean }) {
  const goals = useMemo(() => targets(club, club.owner, demoTime), [])
  const goal = goals.find((b) => b.key === 'nemesis-15')!
  const [winner, pick] = useState('')
  const reduced = useReducedMotion()
  const hero = player(club, club.owner)!,
    opponent = player(club, goal.partner!)!
  const won = winner === hero.id
  const n = won ? goal.target : goal.count
  function choose(id: string) {
    pick(id)
    if (sound && !paused) beat(id === hero.id ? 'payoff' : 'land')
  }
  return (
    <section className="badge-challenge frame arrive" id="targets" aria-labelledby="next-badge">
      <div className="challenge-copy">
        <div className="label">
          <Medal />
          {tr('Personal bests')}
        </div>
        <h2 id="next-badge">{tr('One win away.')}</h2>
        <p>
          {tr(
            'Maya has beaten Liv {0} times. One more win earns her a badge. Who wins the next match?',
            goal.count,
          )}
        </p>
        <a href="#demo/achievements/p0" className="match-demo">
          {tr('Explore all {0} badges', goals.length)}
          <ChevronRight aria-hidden size={18} />
        </a>
      </div>
      <div className="challenge-play" data-state={won ? 'win' : winner ? 'miss' : 'ready'}>
        <div className="challenge-worthy">
          <div className="challenge-award" key={winner}>
            <BadgeArt index={goal.art} />
            {won && !paused && !reduced && <Burst count={22} />}
          </div>
          <div>
            <small>{tr(goal.family)}</small>
            <h3>{tr(goal.title)}</h3>
            <div className="challenge-count">
              <span aria-hidden>
                {Array.from({ length: goal.target }, (_, i) => (
                  <i key={i} className={i < n ? 'on' : ''} />
                ))}
              </span>
              <b>
                {n} / {goal.target}
              </b>
            </div>
            <div className="challenge-caption" role="status">
              {won ? (
                <>
                  <Check size={18} />
                  {tr('Badge unlocked')}
                </>
              ) : winner ? (
                tr('Liv wins. The badge can wait.')
              ) : (
                tr(goal.desc, goal.target)
              )}
            </div>
          </div>
        </div>
        <div className="challenge-vote">
          {[hero, opponent].map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={winner === p.id}
              onClick={() => (winner === p.id ? pick('') : choose(p.id))}
            >
              <Avatar p={p} decorative size={35} />
              {p.name}
              {winner === p.id && <Check aria-hidden size={17} />}
            </button>
          ))}
          <button type="button" aria-label={tr('Reset')} disabled={!winner} onClick={() => pick('')}>
            <RotateCcw size={18} />
          </button>
        </div>
      </div>
    </section>
  )
}
