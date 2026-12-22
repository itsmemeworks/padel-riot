import { PlayerNames } from './PlayerLink'
import { tr } from './language'
import { useEffect, useRef, useState } from 'react'
import { SkipForward } from 'lucide-react'
import { type Game, type Group } from './display.js'
import { Ball, Stack } from './ui'
import { beat } from './sound'

// This is a fast-forward through a sample result. The prediction never changes
// the result. Only show points once every set has been revealed.
export function SetReplay({
  g,
  game,
  finish,
  sound,
  skip,
}: {
  g: Group
  game: Game
  finish: () => void
  sound: boolean
  skip: boolean
}) {
  const [shown, setShown] = useState(0)
  const sets = game.score!.sets
  const go = useRef(finish)
  go.current = finish
  const current = Math.min(shown, sets.length - 1)
  useEffect(() => {
    if (skip) {
      go.current()
      return
    }
    if (sound && !document.hidden) beat(shown === sets.length ? 'rise' : shown ? 'land' : 'count', shown)
    const id = setTimeout(
      () => {
        if (shown === sets.length) go.current()
        else setShown(shown + 1)
      },
      shown === sets.length ? 720 : 770,
    )
    return () => clearTimeout(id)
  }, [shown, sound, skip, sets.length])
  return (
    <div className="set-cast">
      <div className="side-by">
        <b>
          <i /> {tr('Match replay')}
        </b>
        <small>{tr('Sample result')}</small>
      </div>
      <div className="cast-pitch" aria-hidden="true">
        <div className="court-lines">
          <i />
          <i />
        </div>
        <span className="cast-ball">
          <Ball />
        </span>
        <strong key={current}>{current === 2 ? tr('Decider') : tr('Set {0}', current + 1)}</strong>
      </div>
      <div className="cast-sets">
        {[0, 1].map((i) => {
          const team = game.slots.slice(i * 2, i * 2 + 2)
          return (
            <div key={i}>
              <Stack profiles g={g} list={team} size={34} />
              <b>
                <PlayerNames group={g} ids={team} />
              </b>
              {sets.map((set, j) =>
                j >= shown ? (
                  <span key={j}>–</span>
                ) : (
                  <strong className={set[i] > set[1 - i] ? 'taken' : ''} key={j}>
                    {set[i]}
                  </strong>
                ),
              )}
            </div>
          )
        })}
      </div>
      <button className="cast-skip" onClick={finish}>
        <SkipForward size={16} />
        {tr('Skip to result')}
      </button>
    </div>
  )
}
