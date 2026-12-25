import { PlayerLink } from './PlayerLink'
import { tr } from './language'
import { useState } from 'react'
import { PenLine, ShieldCheck, Users } from 'lucide-react'
import { active, type Game } from './display.js'
import { useClub } from './context'
import { Select } from './ui.js'

export function Played({ m }: { m: Game }) {
  const { g, move, busy, admin } = useClub()
  const courts = m.secondCourt ? [m.court, m.secondCourt] : [m.court]
  const other = m.session && g.games.find((x) => x.id === m.session?.other && !x.cancelled)
  const players = active(g).filter((p) => !other?.slots.includes(p.id))
  const [picked, setPicked] = useState<string[]>(() => m.slots.slice())
  const slots = Array.from({ length: courts.length * 4 }, (_, i) =>
    players.some((p) => p.id === picked[i]) ? picked[i] : '',
  )
  const complete =
    slots.every(Boolean) &&
    new Set(slots).size === slots.length &&
    m.slots.every((id) => !id || slots.includes(id))
  return (
    <section className="card stack played-teams">
      <h2>
        <PenLine />
        {tr('Who played?')}
      </h2>
      {admin ? (
        <>
          <p>
            {m.slots.length
              ? tr('Fill in who stood in. The original draw and replies stay on record.')
              : tr(
                  'Choose the pairs that played. This locks the teams for a friendly. A player on court can then enter the score.',
                )}
          </p>
          {courts.map((court, num) => (
            <div key={num} className="played-court">
              {courts.length > 1 && <h3>{court}</h3>}
              {['A1', 'A2', 'B1', 'B2'].map((label, side) => {
                const i = num * 4 + side
                const id = slots[i]
                const title = courts.length === 1 ? label : court + ' ' + label
                return (
                  <div className="played-seat" key={label}>
                    <span className={'flag' + (side > 1 ? ' sub' : '')}>{label}</span>
                    {id ? (
                      <PlayerLink faceOnly size={32} id={id} />
                    ) : (
                      <Users aria-hidden="true" size={21} />
                    )}
                    <Select
                      value={id}
                      label={tr('Player {0}', title)}
                      options={[
                        ['', tr('Choose player')],
                        ...players
                          .filter((p) => p.id === id || !slots.includes(p.id))
                          .map((p) => [p.id, p.courtName ?? p.name] as const),
                      ]}
                      disabled={busy || (m.paired && !!m.slots[i])}
                      onChange={(value) => setPicked(slots.map((old, n) => (n === i ? value : old)))}
                    />
                  </div>
                )
              })}
            </div>
          ))}
          <button
            className="btn primary"
            disabled={busy || !complete}
            onClick={() => move({ type: 'played', game: m.id, slots }, tr('Teams are locked'))}
          >
            <ShieldCheck />
            {tr('Lock these pairs')}
          </button>
        </>
      ) : (
        <p>{tr('The organiser can confirm who played. Then one of the players can enter the score.')}</p>
      )}
    </section>
  )
}
