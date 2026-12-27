import { quantity } from './quantities'
import { ArrowLeft, Check, Lock, Scale, Shuffle } from 'lucide-react'
import { useRef, useState, type PointerEvent } from 'react'
import { name, names, player, pretty, startLabel, type Game } from './display'
import { pairs } from '../shared/rotation'
import { pairEvidence } from '../shared/draw-options'
import { useClub } from './context'
import { NightCourt } from './NightCourt'
import { tr, language } from './language'
import { Stack, Tabs } from './ui'
import { PlayerLink } from './PlayerLink'
import { PickChanged, PickConfirmation } from './Pick'
import { oppositePair, swap } from './pick-tools'
type Mode = 'draw' | 'closer' | 'manual'

function SwapCourt({
  order,
  manual,
  change,
}: {
  order: string[]
  manual: boolean
  change: (o: string[]) => void
}) {
  const { g, me } = useClub()
  const [held, lift] = useState('')
  const [hovered, hover] = useState('')
  const [live, say] = useState('')
  const [moving, setMoving] = useState<{ x: number; y: number }>()
  const drag = useRef<{ key: number; id: string; x: number; y: number; active: boolean } | null>(null)
  const mute = useRef(false)
  function finish(from: string, to: string) {
    lift('')
    hover('')
    setMoving(undefined)
    if (!from || !to || from === to) return
    const changed = swap(order, from, to)
    change(changed)
    say(tr('{0} vs {1}', names(g, changed.slice(0, 2)), names(g, changed.slice(2))))
  }
  const label = (id: string) => (id === me ? tr('You') : name(g, id))
  const who = (el: Element | null) => el?.closest<HTMLElement>('button[data-seat]')?.dataset.seat ?? ''
  const under = (e: PointerEvent) => who(document.elementFromPoint(e.clientX, e.clientY))
  return (
    <div
      className={'pair-floor' + (manual ? ' swap-court' : '')}
      role="group"
      aria-label={tr('Who stands where')}
      onPointerDown={(e) => {
        const id = who(e.target as Element)
        if (!manual || !e.isPrimary || e.button !== 0 || !id) return
        mute.current = false
        drag.current = { key: e.pointerId, id, x: e.clientX, y: e.clientY, active: false }
        ;(e.target as Element).closest('button')?.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d || d.key !== e.pointerId) return
        const x = e.clientX - d.x,
          y = e.clientY - d.y
        if (!d.active && Math.hypot(x, y) < 6) return
        d.active = true
        lift(d.id)
        hover(under(e))
        setMoving({ x, y })
      }}
      onPointerUp={(e) => {
        const d = drag.current
        if (!d || d.key !== e.pointerId) return
        drag.current = null
        if (d.active) {
          mute.current = true
          finish(d.id, under(e))
        }
      }}
      onClickCapture={(e) => {
        if (mute.current && e.detail) {
          mute.current = false
          e.preventDefault()
          e.stopPropagation()
        }
      }}
      onPointerCancel={() => {
        drag.current = null
        finish('', '')
      }}
      onKeyDown={(e) => {
        if (manual && ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
          const seats = Array.from(e.currentTarget.querySelectorAll('button[data-seat]'))
          const i = seats.findIndex((el) => el === e.target)
          if (i >= 0) {
            e.preventDefault()
            const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 2
            ;(seats[(i + step + 4) % 4] as HTMLElement)?.focus()
          }
        }
        if (e.key === 'Escape' && held) {
          e.stopPropagation()
          drag.current = null
          finish('', '')
        }
      }}
    >
      <NightCourt
        players={order.map((id) => player(g, id))}
        scale={manual ? 2.7 : 2.5}
        camera="tall"
        moment="draw"
        turf="clay"
        motion={!manual}
        layout={manual ? 'partners' : 'net'}
        label={(p) => label(p.id)}
        seat={
          manual
            ? (p) => ({
                'data-seat': p.id,
                'aria-pressed': held === p.id,
                'data-over': hovered === p.id && held !== p.id,
                'aria-label': tr(
                  '{0}, with {1}. Press, then press who to swap with.',
                  label(p.id),
                  label(order[order.indexOf(p.id) ^ 1]),
                ),
              })
            : undefined
        }
        marker={(p) =>
          p?.id === held && moving ? (
            <span
              aria-hidden
              className="carry-face"
              style={{ transform: 'translate(' + moving.x + 'px,' + moving.y + 'px)' }}
            >
              <Stack list={[held]} g={g} size={58} />
            </span>
          ) : null
        }
        select={
          manual
            ? (p) => {
                if (held) finish(held, p.id)
                else lift(p.id)
              }
            : undefined
        }
      />
      <span className="sr" aria-live="polite">
        {live}
      </span>
    </div>
  )
}

export function PairStudio({ m, manualEntry = false }: { m: Game; manualEntry?: boolean }) {
  const { me, g, status, games, now, go, move, busy } = useClub()
  const [mode, choose] = useState<Mode>(manualEntry ? 'manual' : 'draw')
  const [confirm, ask] = useState(false)
  const [lost, fail] = useState(false)
  const [order, set] = useState(m.slots)
  const close = () => go('match/' + m.id)
  const manual = mode === 'manual',
    closer = mode === 'closer'
  const actual = oppositePair(m.slots, order)
  const evidence = pairEvidence(
    pairs(m.slots),
    games.filter((v) => v.starts < Math.min(now, m.starts)),
  )
  const { chosen, sample, options } = evidence
  const newFace = sample.find((p) => p.n < 5)
  const shown = manual ? order : m.slots
  const label = (id: string) => (id === me ? tr('You') : name(g, id))
  const description = manual
    ? tr('Drag someone onto someone, or press one and then the other.')
    : closer
      ? newFace
        ? tr(
            '{0} has fewer than five games here, so there isn’t enough form to go on.',
            name(g, newFace.id),
          )
        : tr('Wins from everyone’s last ten.')
      : tr('One of these three, each as likely as the others.')
  const submit = async () => {
    if (busy || !actual || status === 'offline') return
    if (mode === 'draw' && !confirm) {
      ask(true)
      return
    }
    const reply = await move(
      {
        type: 'pair',
        game: m.id,
        partner: manual ? actual[1] : undefined,
        mode: closer ? 'closer' : undefined,
      },
      manual ? tr('Teams locked') : undefined,
    )
    if (reply) close()
    else fail(true)
  }
  if (!actual || lost) return <PickChanged m={m} lost={lost} />
  return (
    <div className={'match-hub pair-studio ' + mode}>
      <div className="match-topbar">
        <button className="icon-btn" aria-label={tr('Back')} onClick={close}>
          <ArrowLeft />
        </button>
        <b>
          {pretty(m.day)}, {startLabel(m)}
        </b>
      </div>
      <h1 className="night-title">
        {manual
          ? tr('Go on then, you pick.')
          : closer
            ? tr('Make it close.')
            : m.records.at(-1)?.kind === 'replacement'
              ? tr('New four. New teams.')
              : tr('Who’s with who?')}
      </h1>
      <Tabs
        label={tr('How to sort the teams')}
        value={mode}
        onChange={choose}
        options={[
          ['draw', language() === 'en' ? tr('Draw') : tr('Random draw')],
          ['closer', tr('Close game')],
          ['manual', tr('You pick')],
        ]}
      />
      <div className="pair-grid">
        <SwapCourt key={mode} manual={manual} order={shown} change={set} />
        <div className="pair-choices">
          <p>{description}</p>
          {closer && !newFace && (
            <div className="pair-evidence">
              {sample.map((s) => (
                <div key={s.id}>
                  <PlayerLink id={s.id} size={48} faceOnly />
                  <b>{s.wins}</b>
                  <small>{tr('of {0}', s.n)}</small>
                </div>
              ))}
            </div>
          )}
          {closer && (
            <p>
              {newFace
                ? tr(
                    'Until everyone’s had five games, it goes for the pairs who’ve played together least.',
                  )
                : tr('If it’s close, the pairs who’ve played together least get the nod.')}
            </p>
          )}
          <div className="pair-options" role="group" aria-label={tr('The three ways to split you')}>
            {(closer
              ? [...options].sort((a, b) =>
                  a === chosen ? -1 : b === chosen ? 1 : a.repeats - b.repeats,
                )
              : options
            ).map((o) => {
              const chosenHere = manual ? o.four[1] === actual[1] : closer && o === chosen
              const left = o.four.slice(0, 2),
                right = o.four.slice(2)
              const content = (
                <>
                  <Stack list={left} g={g} size={34} />
                  <span className="pair-ids">
                    <b>{left.map(label).join(' & ')}</b>
                    <span>{right.map(label).join(' & ')}</span>
                  </span>
                  <Stack list={right} g={g} size={34} />
                  {closer && (
                    <b className="pair-games">
                      {quantity('{0} games', o.repeats)}
                      <small>{tr('together')}</small>
                    </b>
                  )}
                </>
              )
              return manual ? (
                <button
                  key={o.four[1]}
                  aria-pressed={chosenHere}
                  className="pair-item"
                  onClick={() => set(o.four)}
                >
                  {content}
                  <span className="pick-tick">{chosenHere && <Check size={18} />}</span>
                </button>
              ) : (
                <div className="pair-item" key={o.four[1]} data-picked={chosenHere}>
                  {content}
                </div>
              )
            })}
          </div>
          {closer && <small>{tr('It aims for an even game. It isn’t a rating of anybody.')}</small>}
        </div>
      </div>
      <div className="pair-submit">
        {status === 'offline' && (
          <small role="status">{tr('You’re offline. Reconnect to make the pick.')}</small>
        )}
        <button className="btn primary tall" onClick={submit} disabled={busy || status === 'offline'}>
          {manual ? <Lock /> : closer ? <Scale /> : <Shuffle />}
          {busy
            ? tr('Locking it')
            : manual
              ? tr('Lock these pairs')
              : closer
                ? tr('Lock the closest')
                : tr('Draw the teams')}
        </button>
      </div>
      {confirm && (
        <PickConfirmation
          teams
          message={tr('Whatever comes out stands. They only change if one of the four drops out.')}
          close={() => ask(false)}
          submit={submit}
        />
      )}
    </div>
  )
}
