import { useState } from 'react'
import { ChevronRight, Target, Zap } from 'lucide-react'
import { name, pretty, confirmed, type Game, type Player } from './display'
import { place } from '../shared/match-story'
import { tips, pickLog } from '../shared/stats'
import { tr } from './language'
import { StatCard } from './StatCard'
import { PlayerLink } from './PlayerLink'
import { useClub } from './context'
import { counted, Tabs } from './ui'
import './picks.css'

export function Calls({
  games,
  bench,
  heading: Heading = 'h3',
}: {
  games: Game[]
  bench: boolean
  heading?: 'h2' | 'h3'
}) {
  const { g, go, me, now } = useClub()
  const [limit, more] = useState(4)
  const { calls, run, best } = pickLog(games, me, bench, now)
  if (!calls.length)
    return (
      <p className="calls-none">
        {bench
          ? tr('No bench picks yet. Your next turn out is a chance to score.')
          : tr(
              'Make a prediction once the pairs are locked. Your run starts with the first confirmed score.',
            )}
      </p>
    )
  return (
    <div className="my-calls">
      <Heading>
        <Target size={18} />
        {tr('Your predictions')}
      </Heading>
      <div className="metrics">
        <div>
          <strong>{run}</strong>
          <small>{tr('Current run')}</small>
        </div>
        <div>
          <strong>{best}</strong>
          <small>{tr('Best run')}</small>
        </div>
        <div>
          <strong>{calls.filter((c) => c.points === 5).length}</strong>
          <small>{tr('Exact')}</small>
        </div>
      </div>
      <small>{tr('Correct predictions in a row. Skipping a match keeps your run going.')}</small>
      <div className="pick-log">
        <div className="call-line">
          <span>{tr('Match')}</span>
          <span>{tr('Your pick')}</span>
          <span>{tr('Result')}</span>
          <span>{tr('Pts')}</span>
          <span />
        </div>
        {calls.slice(0, limit).map(({ game, points, predicted, actual }) => (
          <button
            key={game.id}
            className="call-line touch"
            type="button"
            onClick={() => go('match/' + game.id)}
            aria-description={[
              tr(
                '{0} vs {1}',
                game.slots
                  .slice(0, 2)
                  .map((id) => name(g, id))
                  .join(' & '),
                game.slots
                  .slice(2)
                  .map((id) => name(g, id))
                  .join(' & '),
              ),
              tr('Your pick'),
              predicted.join('–'),
              tr('Result'),
              actual.join('–'),
              tr('{0} pts', points),
            ].join(' · ')}
          >
            <span>{pretty(game.day)}</span>
            <span>{predicted.join('–')}</span>
            <span>{actual.join('–')}</span>
            <b data-points={points}>{points ? '+' + points : '0'}</b>
            <ChevronRight size={15} />
          </button>
        ))}
      </div>
      {limit < calls.length ? (
        <button type="button" className="plain" onClick={() => more((i) => i + 8)}>
          {tr('Show more')} · {tr('{0} of {1}', limit, calls.length)}
        </button>
      ) : (
        limit > 4 && (
          <button type="button" className="plain" onClick={() => more(4)}>
            {tr('Show less')}
          </button>
        )
      )}
    </div>
  )
}
export function Picks({
  members,
  games: raw,
  cup = false,
}: {
  members: Player[]
  games: Game[]
  cup?: boolean
}) {
  const { g, now, me } = useClub(),
    [tab, change] = useState('all')
  const games = raw.filter((m) => m.starts <= now && confirmed(m, now))
  const heading = cup ? tr('Cup predictions') : tr('Prediction league')
  const rows = tips(members, games, tab === 'bench')
  return (
    <section className={'card stack predictions-table' + (cup ? '' : ' narrow')}>
      <div className="card-head">
        <h2>
          <Zap />
          {heading}
        </h2>
        <Tabs
          label={tr('Predictions')}
          value={tab}
          onChange={change}
          options={[
            ['all', tr('All')],
            ['bench', tr('Bench only')],
          ]}
        />
      </div>
      <p>
        {tr(
          'Three points for picking the winner, plus two for the exact set score. Bench only counts picks by players who took a turn out.',
        )}
      </p>
      <div>
        <div className="numbers-row legend">
          <span>{tr('Player')}</span>
          <span>{tr('Picks')}</span>
          <span>{tr('Right')}</span>
          <span>{tr('Exact')}</span>
          <span>{tr('Pts')}</span>
        </div>
        {rows.map((r) => (
          <div className="numbers-row" key={r.id}>
            <PlayerLink id={r.id} className="person" size={28} />
            <span>{r.total}</span>
            <span>{r.correct}</span>
            <span>{r.exact}</span>
            <b className="pop">{r.points}</b>
          </div>
        ))}
      </div>
      <Calls key={me + tab} games={games} bench={tab === 'bench'} />
      {rows.some((r) => r.total) && (
        <StatCard
          subject={tab === 'bench' ? tr('From the bench') : heading}
          ids={rows.filter((r) => r.total).map((r) => r.id)}
          scores={rows.filter((r) => r.total).map((r) => tr('{0} pts', r.points))}
          places={rows.filter((r) => r.total).map((r) => place(rows, r.id, cup)!)}
          figure=""
          detail={heading + ' · ' + counted(games.length, 'match', 'matches')}
          text={
            g.name +
            ' · ' +
            (tab === 'bench' ? tr('From the bench') : heading) +
            '\n' +
            rows
              .filter((r) => r.total)
              .map((r) => tr('{0}. {1} · {2} pts', place(rows, r.id, cup)!, name(g, r.id), r.points))
              .join('\n')
          }
        />
      )}
    </section>
  )
}
