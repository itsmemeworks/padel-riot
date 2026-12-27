import { useState } from 'react'
import { Session, useClub } from './context'
import { tr } from './language'
import { counts, type Score, type Player } from './display'
import { begin } from './set-pad'
import { ScoreStage, ScorePad, SetBoard } from './ScorePad'
import { NightCourt } from './NightCourt'

/** Pencilled-in people exist only in this subtree. No persistence key or network action. */
export function PracticeSets({ players }: { players: Player[] }) {
  const state = useClub()
  const [card, show] = useState<Score>()
  const [draft, hold] = useState<Score>()
  const slots = players.map((p) => p.id)
  const close = () => state.go()
  return (
    <Session.Provider value={{ ...state, g: { ...state.g, players } }}>
      <main data-moment="court" className={'app club pad-practice' + (state.quiet ? ' reduced' : '')}>
        <ScoreStage practice title={tr('Have a go')} close={close}>
          {card ? (
            <div className="practice-result">
              <div>
                <h1 className="night-title">{card.sets.map((pair) => pair.join('–')).join(', ')}</h1>
                <NightCourt
                  camera="side"
                  players={players}
                  night
                  layout="wall"
                  moment="court"
                  turf="blue"
                  paint={counts(card).sets}
                />
              </div>
              <div className="stack">
                <SetBoard slots={slots} pad={begin(card, true)} />
                <p>{tr('For real, the other three check it before it counts.')}</p>
                <button type="button" className="btn tall primary" onClick={close}>
                  {tr('Got it')}
                </button>
                <button
                  type="button"
                  className="btn tall soft"
                  onClick={() => {
                    hold(card)
                    show(undefined)
                  }}
                >
                  {tr('Change it')}
                </button>
              </div>
            </div>
          ) : (
            <ScorePad
              slots={slots}
              initial={draft}
              rule={() => true}
              practice
              notice={tr('Practice. Nothing is saved')}
              label={tr('See how it looks')}
              submit={show}
            />
          )}
        </ScoreStage>
      </main>
    </Session.Provider>
  )
}
