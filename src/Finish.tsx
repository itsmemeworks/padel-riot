import { FirstResult } from './FirstMatch'
import { useEffect, useRef, useState } from 'react'
import { confirmed, type Game } from '../shared/model'
import { catchUp } from '../shared/finish'
import { useClub, type ClubProps } from './context'
import { Recap } from './ResultNight'

// Claim the reveal on the server before showing it. A second phone, tab or
// concurrent refresh cannot claim the same result. Never interrupt an editor.
export function useFinish({ board: { group: g, me, now }, run, status }: ClubProps, paused: boolean) {
  const [current, show] = useState<{ player: string; id: string; round: number; more: number }>()
  const [visible, visibility] = useState(!document.hidden)
  const [retry, again] = useState(0)
  const inFlight = useRef(false)
  const { latest: waiting, more } = catchUp(g, me, now)
  const selected =
    current?.player === me
      ? g.games.find((m) => m.id === current.id && m.review?.at === current.round && confirmed(m, now))
      : undefined
  const ready = !paused && visible && status !== 'offline'
  useEffect(() => {
    const changed = () => visibility(!document.hidden)
    document.addEventListener('visibilitychange', changed)
    return () => document.removeEventListener('visibilitychange', changed)
  }, [])
  useEffect(() => {
    if (!ready || !waiting || selected || inFlight.current) return
    const round = waiting.review!.at
    let timer: number
    const tryClaim = () => {
      if (document.hidden || inFlight.current) return
      if (
        document.activeElement?.matches('input,textarea,select,[contenteditable]') ||
        document.querySelector('dialog[open]')
      ) {
        timer = window.setTimeout(tryClaim, 1200)
        return
      }
      inFlight.current = true
      void run({ op: 'action', action: { type: 'revealResult', game: waiting.id, round } })
        .then((reply) => {
          if (reply.game === waiting.id) show({ player: me, id: waiting.id, round, more })
        })
        .catch(() => {
          // A lost connection leaves the server's decision intact. Recheck on sync.
        })
        .finally(() => {
          inFlight.current = false
        })
    }
    tryClaim()
    const tick = window.setTimeout(() => again((x) => x + 1), 15000)
    return () => {
      window.clearTimeout(timer)
      window.clearTimeout(tick)
    }
  }, [ready, waiting?.id, waiting?.review?.at, selected, me, retry, more])
  const game = ready ? selected : undefined
  return {
    game,
    more: current?.more ?? 0,
    holding: !!(waiting || selected),
    close: () => show(undefined),
  }
}

type FinishProps = { game: Game; more: number; close: () => void }
export function Finish(props: FinishProps) {
  const { me, games } = useClub()
  const [table, reveal] = useState(false)
  const first =
    !props.game.imported &&
    !games.some((q) => q.id !== props.game.id && (q.imported || q.slots.includes(me)))
  if (table && first) return <FirstResult m={props.game} exit={props.close} />
  return <Recap {...props} firstResult={first} done={first ? () => reveal(true) : props.close} />
}
