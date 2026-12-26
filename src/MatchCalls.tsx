import { useState } from 'react'
import { ArrowLeft, ChevronRight, Lock, Trophy } from 'lucide-react'
import { useClub } from './context'
import { tr, locale } from './language'
import {
  name,
  player,
  hasFour,
  confirmed,
  startLabel,
  deviceZone,
  possibleStarts,
  counts,
  type Game,
} from './display'
import { recap } from '../shared/match-story'
import { NightCourt } from './NightCourt'
import { useWidth } from './useWidth'
import { PageName } from './StatsDesk'
import { Stack } from './ui'
import { PlayerLink } from './PlayerLink'
import { weekday } from './When'
import './match-calls.css'

type SetCall = [number, number]
const usual: SetCall[] = [
  [2, 0],
  [0, 2],
  [2, 1],
  [1, 2],
]
const extra: SetCall[] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [3, 0],
  [0, 3],
]

function forSide(n: number, against: boolean) {
  if (locale().startsWith('en') && n < 13) {
    const first = [
      'None',
      'One',
      'Two',
      'Three',
      'Four',
      'Five',
      'Six',
      'Seven',
      'Eight',
      'Nine',
      'Ten',
      'Eleven',
      'Twelve',
    ][n]
    return against ? first + ' against.' : first + ' for you.'
  }
  return against ? tr('{0} against.', n) : tr('{0} for you.', n)
}
export function MatchCalls({ m }: { m: Game }) {
  const { g, me, go, back, now, move, busy, games, status } = useClub()
  const wide = useWidth(768)
  const closing = deviceZone() === m.timeZone && possibleStarts(m).length === 1 ? m.time : startLabel(m)
  const shut = now >= m.starts
  const ids = m.picked ?? Object.keys(m.predictions)
  const open = !shut && !m.score && !m.cancelled && !!m.paired && hasFour(m) && !m.imported
  const mine = m.predictions[me]
  const [expanded, expand] = useState(false)
  const [pending, submit] = useState(false)
  const more = expanded || (mine && extra.some((a) => a.join() === mine.sets.join()))
  const missed = shut && !ids.length
  const agreed = shut && m.score && confirmed(m, now)
  const closedSheet = shut && m.picked !== undefined
  const entries = shut && !closedSheet ? Object.entries(m.predictions) : []
  const log = agreed ? recap(m, games, g.players, now) : undefined
  const exact = log?.filter((r) => r.points === 5) ?? []
  const home = m.slots.slice(0, 2)
  const away = m.slots.slice(2)
  const label = (id: string) => (me === id ? tr('You') : name(g, id))
  const names = (list: string[]) => list.map(label).join(' & ')
  const bench = m.rested.includes(me)
  const others = ids.filter((id) => id !== me)
  const who = new Intl.ListFormat(locale(), { type: 'conjunction' }).format(
    others.map((id) => label(id)),
  )
  const board = [0, 1, 2].map((win) => entries.filter(([, p]) => p.winner === win))
  const side = home.includes(me) ? 0 : away.includes(me) ? 1 : -1
  const last = m.records.at(-1)
  const changed = last?.kind === 'replacement' && !mine
  const head = missed
    ? tr('No calls this time.')
    : closedSheet
      ? tr('The calls')
      : agreed
        ? exact.length === 1
          ? exact[0].id === me
            ? tr('You called it exactly.')
            : tr('{0} called it exactly.', label(exact[0].id))
          : exact.length
            ? tr(
                '{0} called it exactly.',
                new Intl.ListFormat(locale()).format(exact.map((r) => label(r.id))),
              )
            : tr('The calls')
        : shut
          ? side >= 0
            ? forSide(board[side].length, false) + ' ' + forSide(board[1 - side].length, true)
            : tr('The calls')
          : !open
            ? tr('Call the score')
            : mine
              ? tr('Sealed.')
              : changed
                ? tr('New four. Call it again.')
                : bench
                  ? tr('Bench duty. How’s it going?')
                  : tr('How’s this going to go?')
  const lead = missed
    ? tr('Calls closed at {0} and nobody made one.', closing)
    : closedSheet
      ? tr('Waiting for the latest calls.')
      : agreed
        ? tr('Right winner is three points. Right score is two more.')
        : shut
          ? tr('It’s past {0}, so everyone can see. No take-backs.', closing)
          : !open
            ? tr('Predictions are open after the draw and before the start.')
            : mine
              ? tr(
                  'Nobody sees it until {0} on {1}. Press another to change it.',
                  closing,
                  weekday(m.day),
                )
              : changed
                ? tr('The teams changed, so every call so far has gone.')
                : tr(
                    'Three points for the winner, two more for the score. Secret until {0} on {1}.',
                    closing,
                    weekday(m.day),
                  )
  const option = (sets: SetCall) => {
    const selected = sets.join() === mine?.sets.join()
    return (
      <button
        type="button"
        key={sets.join()}
        aria-pressed={selected}
        aria-label={tr('{0} sets to {1}', sets[0], sets[1])}
        disabled={busy || pending || status === 'offline'}
        onClick={async () => {
          if (selected || !open) return
          submit(true)
          try {
            await move({ type: 'predict', game: m.id, sets })
          } finally {
            submit(false)
          }
        }}
      >
        {sets.join('–')}
      </button>
    )
  }
  const done = () => go('match/' + m.id)
  const pickers = (
    <div className="call-choices q-col" aria-busy={pending}>
      <div className="call-four">
        {[home, away].map((v, k) => (
          <div className="q-line" key={k}>
            <Stack g={g} list={v} size={28} />
            <b>{names(v)}</b>
          </div>
        ))}
        {usual.map(option)}
      </div>
      {more ? (
        <>
          <small>{tr('If you run out of time, or play all three')}</small>
          <div className="call-five">{extra.map(option)}</div>
        </>
      ) : (
        <button className="call-extra" type="button" onClick={() => expand(true)}>
          {tr('Something else')}
        </button>
      )}
      {!!others.length && (
        <div className="night-panel call-secret">
          <Stack g={g} list={others.slice(0, 3)} size={34} />
          <div>
            <b>{others.length === 1 ? tr('{0}’s called it', who) : tr('{0} have called it', who)}</b>
            <small>{tr('Who, but not what. That’s sealed too.')}</small>
          </div>
          <Lock size={16} />
        </div>
      )}
    </div>
  )
  const read = (
    <div className="q-col">
      <div className="calls-read" data-final={!!agreed}>
        {board.map(
          (list, index) =>
            list.length > 0 && (
              <section key={index} className="night-panel" data-side={index}>
                <b>{index === 2 ? tr('Draw') : names(index === 0 ? home : away)}</b>
                {list.map(([id, p]) => {
                  const scored = log?.find((x) => x.id === id)
                  return (
                    <div className="call-row" key={id}>
                      <PlayerLink size={36} id={id}>
                        {label(id)}
                      </PlayerLink>
                      <b className="night-number">{p.sets.join('–')}</b>
                      {scored && (
                        <span
                          className="call-points"
                          data-points={scored.points}
                          title={scored.after ? '#' + scored.after : undefined}
                        >
                          {scored.points ? '+' + scored.points : 0}
                        </span>
                      )}
                    </div>
                  )
                })}
              </section>
            ),
        )}
      </div>
      {agreed && (
        <button type="button" className="night-panel call-secret" onClick={() => go('stats/guess')}>
          <Trophy size={24} />
          <div>
            <b>{tr('Prediction league')}</b>
            <small>{tr('Everyone’s points, season so far')}</small>
          </div>
          <ChevronRight size={20} />
        </button>
      )}
    </div>
  )
  const stamp = mine && open
  return (
    <div className="call-sheet q-col">
      <PageName>
        <button className="q-return" type="button" onClick={back}>
          <ArrowLeft size={20} />
          {shut ? tr('The calls') : tr('Call the score')}
        </button>
      </PageName>
      <header aria-live="polite" aria-atomic="true">
        <h1 className="night-title">{head}</h1>
        <p>{lead}</p>
      </header>
      <div className="call-stage">
        <div className="call-court" data-tall={missed && !wide}>
          <NightCourt
            camera={wide ? 'corner' : missed ? 'tall' : 'side'}
            players={m.slots.map((id) => player(g, id))}
            label={(p) => name(g, p.id)}
            scale={2}
            moment="teams"
            turf="blue"
            paint={agreed ? counts(m.score!).sets : stamp ? mine.sets : undefined}
            select={(p) => go('player/' + p.id)}
          >
            {stamp && (
              <b key={mine.sets.join()} className="call-stamp" aria-hidden>
                {tr('Sealed')}
              </b>
            )}
          </NightCourt>
        </div>
        {open ? pickers : shut && !missed && read}
        {(!open || stamp) && (
          <button type="button" className="btn tall call-back" onClick={done}>
            {tr('Back to the match')}
          </button>
        )}
      </div>
    </div>
  )
}

export function CallLink({ m }: { m: Game }) {
  const { g, now, me, go } = useClub()
  const ids = m.picked ?? Object.keys(m.predictions)
  if (!ids.length || !m.paired || !hasFour(m)) return null
  const closed = now >= m.starts,
    p = m.predictions[me]
  return (
    <button
      type="button"
      className="night-panel call-secret"
      onClick={() => go('match/' + m.id + '/call')}
    >
      <Stack list={ids.slice(0, 4)} size={28} g={g} />
      <div>
        <b>
          {closed ? tr('The calls') : p ? tr('Your call · {0}', p.sets.join('–')) : tr('Predictions')}
        </b>
        <small>{closed ? tr('Prediction league') : tr('Who, but not what. That’s sealed too.')}</small>
      </div>
      <ChevronRight size={18} />
    </button>
  )
}
