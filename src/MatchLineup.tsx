import { useState } from 'react'
import { Lock } from 'lucide-react'
import { courtName, active, player, type Game, type ID } from './display'
import { tr } from './language'
import { useClub } from './context'
import { useWidth } from './useWidth'
import { NightCourt } from './NightCourt'
import { NightSheet } from './NightSheet'
import { BenchFaces, NightBack } from './BenchParts'
import { PlayerNames } from './PlayerLink'

export function Played({ m }: { m: Game }) {
  const { g, me, admin, move, busy, go, status } = useClub()
  const [sure, ask] = useState(false)
  const [picked, setPicked] = useState<ID[]>(() => m.slots.slice())
  const wide = useWidth(760)
  const other = m.session && g.games.find((x) => x.id === m.session?.other && !x.cancelled)
  const people = active(g).filter((p) => !other?.slots.includes(p.id))
  const courts = (m.secondCourt ? [m.court, m.secondCourt] : [m.court]).map(courtName)
  const slots = Array.from({ length: courts.length * 4 }, (_, i) =>
    people.some((p) => p.id === picked[i]) ? picked[i] : '',
  )
  const needed = slots.filter((id) => !id).length
  const complete =
    !needed && new Set(slots).size === slots.length && m.slots.every((id) => !id || slots.includes(id))
  const locked = (id: ID) => m.paired && m.slots.includes(id)
  const canChange = (id: ID) => !busy && !locked(id) && (needed > 0 || slots.includes(id))
  const chosen = (id: ID) => {
    if (!canChange(id)) return
    const next = [...slots],
      i = slots.indexOf(id)
    if (i !== -1) next[i] = ''
    else next[next.indexOf('')] = id
    setPicked(next)
  }
  if (!admin)
    return (
      <section className="night-panel played-teams">
        <p>{tr('The organiser can confirm who played. Then one of the players can enter the score.')}</p>
      </section>
    )
  async function save() {
    if (!complete || busy) return
    ask(false)
    const result = await move({ type: 'played', game: m.id, slots }, tr('Teams are locked'))
    if (!result) return
    const recorded = result.board?.group.games.find(
      (x) => (x.id === m.id || x.session?.other === m.id) && x.slots.includes(me),
    )
    if (recorded || slots.slice(0, 4).includes(me)) go('match/' + (recorded?.id ?? m.id) + '/score')
    else go('match/' + m.id)
  }
  return (
    <section className="played-teams bench-page match-hub">
      <NightBack m={m} details />
      <div className="bench-title">
        <h1 className="night-title">{tr('Who was really there?')}</h1>
        <p>
          {m.slots.length
            ? tr('Fill in who stood in. The original draw and replies stay on record.')
            : tr('You first, then your partner, then the other two. Press a face to take it off.')}
        </p>
      </div>
      <div className="bench-main">
        <div className="bench-courts" data-pair={courts.length > 1}>
          {courts.map((court, i) => (
            <div key={i}>
              {courts.length > 1 && <h3>{court}</h3>}
              <NightCourt
                camera={wide && courts.length === 1 ? 'corner' : 'side'}
                moment="find"
                turf="blue"
                scale={2.1}
                players={slots.slice(i * 4, i * 4 + 4).map((id) => player(g, id))}
                select={(p) => (locked(p.id) ? go('player/' + p.id) : chosen(p.id))}
              />
            </div>
          ))}
        </div>
        <div className="bench-panel">
          <BenchFaces
            title={tr('Who was there?')}
            people={people}
            picked={slots}
            disabled={(id) => !canChange(id)}
            select={chosen}
          />
          <small>{tr('This is for saying what happened, not for drawing again.')}</small>
          <button
            type="button"
            className="btn primary tall confirm-played"
            disabled={!complete || busy || status === 'offline'}
            onClick={() => ask(true)}
          >
            <Lock />
            {needed === 1
              ? tr('One more to find')
              : needed
                ? tr('{0} more to find', needed)
                : tr('That’s who played')}
          </button>
        </div>
      </div>
      {sure && (
        <NightSheet
          title={tr('Is this who played?')}
          close={() => ask(false)}
          kind="lineup-check"
          foot={
            <>
              <button
                className="btn primary"
                disabled={!complete || busy || status === 'offline'}
                onClick={() => void save()}
              >
                {slots.includes(me) ? tr('Yes, add the score') : tr('Lock these pairs')}
              </button>
              <button className="btn soft" onClick={() => ask(false)}>
                {tr('Not quite')}
              </button>
            </>
          }
        >
          {courts.map((court, i) => (
            <div key={i} className="bench-versus">
              {courts.length > 1 && <b>{court}</b>}
              <div>
                <PlayerNames ids={slots.slice(i * 4, i * 4 + 2)} size={28} />
              </div>
              <small>{tr('Against')}</small>
              <div>
                <PlayerNames ids={slots.slice(i * 4 + 2, i * 4 + 4)} size={28} />
              </div>
            </div>
          ))}
          <p>
            {m.slots.length
              ? tr('Fill in who stood in. The original draw and replies stay on record.')
              : tr(
                  'Choose the pairs that played. This locks the teams for a friendly. A player on court can then enter the score.',
                )}
          </p>
          {!complete && (
            <p role="status">{tr('Someone made a change. Check the updated details and try again.')}</p>
          )}
        </NightSheet>
      )}
    </section>
  )
}
