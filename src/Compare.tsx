import { StatCard } from './StatCard'
import { PlayerLink, PlayerNames } from './PlayerLink'
import { tr, phrase } from './language'
import { useState } from 'react'
import { ChevronRight, HeartHandshake, Medal, Users, Zap } from 'lucide-react'
import { name, names, type Game, type Player } from './display.js'
import { record, carry, duos } from '../shared/stats.js'
import { PairHistory, DuoRuns } from './Season'
import { RivalryGrid } from './Rivalries'
import { useClub } from './context'
import { FormDots, Stack, Tabs, Select, counted } from './ui.js'

export function Compare({
  members,
  games,
  partners,
}: {
  members: Player[]
  games: Game[]
  partners: boolean
}) {
  const { g, me } = useClub()
  const [a, setA] = useState(me),
    [b, setB] = useState(members.find((p) => p.id !== me)?.id || '')
  const [mode, choose] = useState(partners ? 'partners' : 'foes')
  if (!b || members.length < 2) return <p>{tr('Invite a second player to compare.')}</p>
  const results = carry(games, a, b)
  const friends = mode === 'partners'
  const vs = record(games, a, b, 'against'),
    r = friends ? results.pair : vs
  const all = duos(members, games)
  const people = members.map((p) => [p.id, p.courtName ?? p.name] as const)
  return (
    <>
      <RivalryGrid
        inApp
        key={members.map((p) => p.id).join(',')}
        g={g}
        games={games}
        members={members}
        value={{ a, b, partners: friends }}
        select={(pair) => {
          setA(pair.a)
          setB(pair.b)
          choose(pair.partners ? 'partners' : 'foes')
        }}
      />
      <div className="split">
        <div className="stack">
          <section className="card stack">
            <h2>
              <Users />
              {phrase('{0} details', friends ? tr('Partnership') : tr('Head-to-head'))}
            </h2>
            <Tabs
              label={tr('Comparison')}
              value={mode}
              options={[
                ['foes', tr('Head-to-head')],
                ['partners', tr('As partners')],
              ]}
              onChange={choose}
            />
            <div className="versus">
              {[a, b].map((v, i) => (
                <div key={i}>
                  <PlayerLink id={v} size={65} faceOnly />
                  <Select
                    label={tr('Player {0}', i + 1)}
                    value={v}
                    options={people}
                    onChange={(id) => {
                      if (i) {
                        if (id === a) setA(b)
                        setB(id)
                      } else {
                        if (id === b) setB(a)
                        setA(id)
                      }
                    }}
                  />
                </div>
              ))}
              <span>{friends ? '&' : 'VS'}</span>
            </div>
            {r.total ? (
              <>
                <div className="metrics">
                  <div>
                    <strong>{r.wins}</strong>
                    <small>{friends ? tr('Won') : phrase('{0} wins', <PlayerLink id={a} />)}</small>
                  </div>
                  <div>
                    <strong>{r.losses}</strong>
                    <small>{friends ? tr('Lost') : phrase('{0} wins', <PlayerLink id={b} />)}</small>
                  </div>
                  <div>
                    <strong>{r.draws}</strong>
                    <small>{tr('Draws')}</small>
                  </div>
                  <div>
                    <strong>{r.total}</strong>
                    <small>{tr('Played')}</small>
                  </div>
                </div>
                <div className="side-by">
                  <b>
                    {friends ? tr('Pair form') : phrase('{0}’s form', <PlayerLink inSentence id={a} />)}
                  </b>
                  <FormDots values={r.form} />
                </div>
                <div className="side-by duo-streak">
                  <strong>
                    {tr('Streak')} · {r.streak ? Math.abs(r.streak) + tr(r.streak > 0 ? 'W' : 'L') : '–'}
                  </strong>
                  <small>{tr('Best {0}W · Worst {1}L', r.peak, r.worst)}</small>
                </div>
                <p>
                  {phrase(
                    'Sets {0}–{1} · Games {2}–{3}',
                    r.setsFor,
                    r.setsAgainst,
                    r.gamesFor,
                    r.gamesAgainst,
                  )}
                </p>
                <StatCard
                  ids={[a, b]}
                  subject={friends ? tr('Partnership') : tr('Head-to-head')}
                  duel={!friends}
                  figure={friends ? tr('{0}% together', r.rate) : r.wins + ' – ' + r.losses}
                  detail={
                    counted(r.total, 'match', 'matches') +
                    ' · ' +
                    tr(
                      'Sets {0}–{1} · Games {2}–{3}',
                      r.setsFor,
                      r.setsAgainst,
                      r.gamesFor,
                      r.gamesAgainst,
                    )
                  }
                  text={
                    g.name +
                    '\n' +
                    names(g, [a, b], friends ? ' & ' : ' ' + tr('vs') + ' ') +
                    '\n' +
                    (friends
                      ? tr('{0} in {1}', counted(r.wins, 'win'), counted(r.total, 'match', 'matches'))
                      : r.wins + '–' + r.losses + ' · ' + counted(r.draws, 'draw'))
                  }
                />
              </>
            ) : (
              <p>
                {phrase(
                  'No matches {0} in this period yet.',
                  tr(friends ? 'together' : 'against each other'),
                )}
              </p>
            )}
          </section>
          {friends && (
            <section className="card stack">
              <h2>
                <HeartHandshake />
                {tr('Who’s carrying who?')}
              </h2>
              {results.enough ? (
                <>
                  <div className="hint">
                    <Zap />
                    {results.carrier ? (
                      <span>
                        {phrase('{0} gets the bragging rights.', <PlayerLink id={results.carrier} />)}
                      </span>
                    ) : (
                      tr('Too close to call.')
                    )}
                  </div>
                  <p>
                    {phrase(
                      '{0}% together. Without this partnership, {1} wins {2}% and {3} wins {4}%.',
                      r.rate,
                      <PlayerLink id={a} />,
                      results.apartA.rate,
                      <PlayerLink id={b} />,
                      results.apartB.rate,
                    )}
                  </p>
                  <small>
                    {tr(
                      'We compare each player’s win rate with and without this pairing. A lift of at least 10 percentage points and a 10-point gap in lift earns the other partner the credit. Just for fun.',
                    )}
                  </small>
                </>
              ) : (
                <p>{tr('Play at least three together and three each with somebody else.')}</p>
              )}
            </section>
          )}
          {!!r.total && (
            <PairHistory
              key={a + '|' + b + '|' + friends}
              games={r.played}
              other={(friends ? vs : results.pair).played}
              a={a}
              b={b}
              friends={friends}
            />
          )}
        </div>
        <section className="card">
          <h2>
            <Medal />
            {tr('Top pairs')}
          </h2>
          <small className="help">{tr('Most wins together. Select any pair to compare.')}</small>
          {all.map((p) => (
            <div className="person-row touch linked-match pair-compare" key={p.id + p.partner}>
              <Stack profiles g={g} list={[p.id, p.partner]} size={30} />
              <b>
                <PlayerNames ids={[p.id, p.partner]} />
              </b>
              <button
                type="button"
                className="match-target"
                aria-label={
                  tr('Compare {0} and {1}', name(g, p.id), name(g, p.partner)) +
                  ' · ' +
                  p.wins +
                  '/' +
                  p.total +
                  ' · ' +
                  p.rate +
                  '%' +
                  (p.total < 5 ? ' ' + tr('Provisional') : '')
                }
                onClick={() => {
                  setA(p.id)
                  setB(p.partner)
                  choose('partners')
                  window.scrollTo(0, 0)
                }}
              >
                <span>
                  {p.wins}/{p.total} · {p.rate}%{p.total < 5 && <small>{tr('Provisional')}</small>}
                </span>
                <ChevronRight size={16} />
              </button>
            </div>
          ))}
        </section>
      </div>
      <DuoRuns games={games} members={members} />
    </>
  )
}
