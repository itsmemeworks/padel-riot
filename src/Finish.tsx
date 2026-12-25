import { FirstResult } from './FirstMatch'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, CheckCheck, Flame, Share2, Trophy, X } from 'lucide-react'
import { confirmed, type Game } from '../shared/model'
import { catchUp, finishStats } from '../shared/finish'
import { useClub, type ClubProps } from './context'
import { tr } from './language'
import { pretty } from './display'
import { BadgeArt } from './Prizes'
import { PlayerLink } from './PlayerLink'
import { Burst } from './ui'
import { ping } from './sound'
import './finish.css'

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
  return <Recap {...props} done={first ? () => reveal(true) : props.close} />
}
function Recap({ game: m, more, close, done }: FinishProps & { done: () => void }) {
  const { g, me, now, go, quiet, sound, voices, path } = useClub()
  const dialog = useRef<HTMLDialogElement>(null)
  const here = useRef(path)
  const played = useRef(false)
  const story = useMemo(() => finishStats(g, m, me, now), [g, m, me])
  const { result, breaks, movers, badges } = story
  const draw = result === 'D',
    won = result === 'W'
  const { sides, sets: setsText } = story
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector<HTMLElement>('header')?.focus({ preventScroll: true })
    if (!played.current && sound) {
      played.current = true
      if (!voices.play(won ? 'win' : 'score', m.id)) ping(won)
    }
    return () => el.close()
  }, [])
  useEffect(() => {
    if (here.current !== path) close()
  }, [path])
  return (
    <dialog
      ref={dialog}
      aria-label={tr('Score confirmed')}
      className="result-night"
      onCancel={(e) => {
        e.preventDefault()
        done()
      }}
    >
      <div className="result-stage">
        <header tabIndex={-1}>
          <div className="result-date">
            <span className="label">
              <CheckCheck size={19} />
              {tr('Score confirmed')}
            </span>
            <time dateTime={m.day}>
              {pretty(m.day)} · {m.day.slice(0, 4)}
            </time>
          </div>
          <button type="button" className="icon-btn" aria-label={tr('Close')} onClick={done}>
            <X />
          </button>
        </header>
        <div className="result-grid">
          <section className="result-poster">
            <div className="result-court" aria-hidden="true" />
            {won && !quiet && <Burst count={44} />}
            <div className="result-sides">
              <div className="result-ribbon">
                <Trophy size={19} />
                {draw ? tr('Draw') : tr('Winners')}
              </div>
              <div className="result-team">
                {sides[0].map((id) => (
                  <PlayerLink key={id} id={id} size={66} />
                ))}
              </div>
              <div className="result-sets" aria-label={tr('Final score')}>
                {setsText.map((set, i) => (
                  <b key={i}>{set}</b>
                ))}
              </div>
              <div className="result-team">
                {sides[1].map((id) => (
                  <PlayerLink key={id} id={id} size={draw ? 66 : 48} />
                ))}
              </div>
            </div>
          </section>
          <section className="result-tale">
            <h1>{draw ? tr('All square') : won ? tr('You win.') : tr('Best of three?')}</h1>
            <p>
              {draw
                ? tr('Both sides will remember winning.')
                : won
                  ? tr('That lob was definitely on purpose.')
                  : tr('Straight back on the group chat, then.')}
            </p>
            {more > 0 && (
              <button
                type="button"
                className="btn soft result-catch-up"
                onClick={() => {
                  close()
                  go('matches/results')
                }}
              >
                <span>
                  {more === 1
                    ? tr('One more result since your last visit')
                    : tr('{0} more results since your last visit', more)}
                </span>
                <ArrowRight aria-hidden size={18} />
              </button>
            )}
            <div className="result-facts">
              {movers.length + breaks.length + badges.length > 0 ? (
                <>
                  <h2>{tr('What changed')}</h2>
                  {movers.map((r) => (
                    <div key={r.id}>
                      <ArrowUpRight />
                      <PlayerLink id={r.id} />
                      <span>{tr('Up from #{0} to #{1}', r.from, r.to)}</span>
                    </div>
                  ))}
                  {breaks.map((r) => (
                    <div key={r.id + '-run'}>
                      <Flame />
                      <PlayerLink id={r.id} />
                      <span>
                        {r.run > 0
                          ? tr('Winning run ends at {0}', r.run)
                          : tr('Losing run ends at {0}', -r.run)}
                      </span>
                    </div>
                  ))}
                  {badges.map((b) => (
                    <button
                      type="button"
                      key={b.key}
                      onClick={() => {
                        close()
                        go('achievements/' + me + '/' + b.art)
                      }}
                    >
                      <BadgeArt index={b.art} />
                      <span>
                        <small>{tr('Badge unlocked')}</small>
                        <b>{tr(b.title)}</b>
                      </span>
                      <ArrowRight size={18} />
                    </button>
                  ))}
                </>
              ) : (
                <small>{tr('No change in the standings.')}</small>
              )}
            </div>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                close()
                go('match/' + m.id + '/share')
              }}
            >
              <Share2 />
              {tr('Send it to the group chat')}
            </button>
          </section>
        </div>
      </div>
    </dialog>
  )
}
