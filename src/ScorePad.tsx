import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ChevronLeft,
  Ellipsis,
  Plus,
  Scale,
  Square,
  Timer,
  Trophy,
  Trash2,
  Undo2,
  X,
} from 'lucide-react'
import { useClub } from './context'
import { counts, name, names, player, scoreLine, type Score } from './display'
import { draft, saveDraft } from './scoreDraft'
import { Row } from './FirstHome'
import { NightSheet } from './NightSheet'
import { NightCourt } from './NightCourt'
import { Stack } from './ui'
import { tr } from './language'
import { begin, canPlayTie, forDraft, result, sendable, step, type Pad, type Input } from './set-pad'
import './score-pad.css'

const sides = [0, 1] as const
const digits = [0, 1, 2, 3, 4, 5, 6]
export function ScoreStage({
  title,
  close,
  children,
  practice = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  practice?: boolean
}) {
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    root.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    const exit = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        close()
      }
    }
    document.addEventListener('keydown', exit)
    return () => document.removeEventListener('keydown', exit)
  }, [title])
  return (
    <section className="set-stage" ref={root} tabIndex={-1} aria-label={title}>
      <div className="set-top">
        <button type="button" aria-label={tr('Close')} onClick={close}>
          <X />
        </button>
        <b>{title}</b>
        {practice && <b className="set-practice">{tr('Pretend')}</b>}
      </div>
      {children}
    </section>
  )
}

function useReadBack(p: Pad, pairs: string[][]) {
  const { g, me } = useClub()
  const { winner, sets } = counts(result(p))
  const other = (side: number) => names(g, pairs[side])
  if (sendable(p)) {
    if (winner < 0) return sets[0] ? tr('A draw. A set each.') : tr('A draw. Dead level.')
    const ids = pairs[winner]
    const w = ids.includes(me)
      ? tr('You and {0}', name(g, ids.find((id) => id !== me)!))
      : tr('{0} and {1}', name(g, ids[0]), name(g, ids[1]))
    if (p.tie) return tr('{0}, on a super tie-break.', w)
    if (sets[winner] === 3) return tr('{0}, all three sets.', w)
    if (sets[winner] === 2)
      return sets[1 - winner] ? tr('{0}, two sets to one.', w) : tr('{0}, in straight sets.', w)
    return tr('{0}, by a set.', w)
  }
  if (p.clock === p.cursor) return tr('Where did it stop?')
  if (p.tie && !canPlayTie(p)) return tr('Only when it’s a set each')
  if (p.side !== null) {
    if (p.suggested)
      return pairs[p.side].includes(me)
        ? tr('Second set. Still you two?')
        : tr('Second set. Still {0}?', other(p.side))
    return pairs[1 - p.side].includes(me)
      ? tr('And you two got?')
      : tr('And {0} got?', other(1 - p.side))
  }
  if (p.tie && p.cursor === 2) return tr('Who took the tie-break?')
  return [tr('Who took the first?'), tr('And the second?'), tr('And the decider?')][p.cursor]
}
function FinishWays({
  p,
  beside,
  act,
  close,
}: {
  p: Pad
  beside: HTMLElement | null
  act: (key: Input) => void
  close: () => void
}) {
  const tie = canPlayTie(p)
  function end(k: Input, ok = true) {
    return ok
      ? () => {
          act(k)
          close()
        }
      : undefined
  }
  return (
    <NightSheet title={tr('How did it end?')} close={close} beside={beside}>
      <Row
        icon={Trophy}
        title={tr('Super tie-break')}
        detail={tie ? tr('To ten points instead of a third set') : tr('Only when it’s a set each')}
        tap={end('tie', tie)}
      />
      <Row
        icon={Timer}
        title={tr('We ran out of time')}
        detail={tr('The last set counts where it stopped')}
        tap={end('time')}
      />
      <Row
        icon={Square}
        title={tr('We only played one set')}
        detail={tr('That’s allowed, and somebody still won')}
        tap={end('one')}
      />
      <Row
        icon={Scale}
        title={tr('We left it at a set each')}
        detail={tr('Goes down as a draw')}
        tap={end('level', tie)}
      />
      <Row
        icon={Plus}
        title={tr('We played a third for fun')}
        detail={tr('It goes on the score too')}
        tap={end('extra', p.sets.length >= 2)}
      />
      {p.sets.length > 0 && (
        <button className="btn soft" type="button" onClick={end('clear')}>
          {tr('Start again')}
        </button>
      )}
      <p className="quiet">
        {tr('A finished set is 6–0 to 6–4, 7–5 or 7–6. Anything else ran out of time.')}
      </p>
    </NightSheet>
  )
}

export function SetBoard({
  slots,
  pad,
  act,
}: {
  slots: string[]
  pad: Pad
  act?: (key: Input) => void
}) {
  const { g } = useClub()
  return (
    <div className="pad-sets">
      <div className="pad-duos">
        {sides.map((i) => {
          const ids = slots.slice(2 * i, 2 * i + 2)
          return (
            <div key={i}>
              <Stack g={g} list={ids} size={38} />
              <b>
                {name(g, ids[0])}
                <br />
                {name(g, ids[1])}
              </b>
            </div>
          )
        })}
      </div>
      {[0, 1, 2].map((i) => {
        const set = pad.sets[i]
        const row = pad.clock === i ? pad.half : set
        const cells = sides.map((j) => (
          <b key={j} data-won={!!set && set[j] > set[1 - j]}>
            {row?.[j] ?? ''}
          </b>
        ))
        return act ? (
          <button
            type="button"
            key={i}
            aria-label={tr('Set {0}', i + 1) + (set ? ' ' + set.join('–') : '')}
            aria-pressed={pad.cursor === i}
            disabled={i > pad.sets.length || (pad.clock !== null && i > pad.clock)}
            onClick={() => act({ set: i })}
          >
            {cells}
          </button>
        ) : (
          <div className="fixed-set" key={i}>
            {cells}
          </div>
        )
      })}
    </div>
  )
}

export function ScorePad({
  slots,
  storage,
  initial,
  attempted,
  rule,
  challenge = false,
  cursor,
  submit,
  notice,
  blocked,
  label,
  practice = false,
  voidCup,
  otherOpen = false,
}: {
  slots: string[]
  storage?: string
  initial?: Score
  attempted?: Score
  challenge?: boolean
  rule?: (score: Score) => boolean
  cursor?: number
  submit: (s: Score) => void
  notice?: ReactNode
  blocked?: boolean
  label?: string
  practice?: boolean
  voidCup?: () => void
  otherOpen?: boolean
}) {
  const { g, busy, status } = useClub()
  const [saved, clear] = useState(() => draft(storage))
  const [p, put] = useState(() => {
    // Session storage may be unavailable. An interrupted post still
    // knows the exact result, including a deliberately unfinished set.
    if (attempted) return begin(attempted, true)
    const pad = begin(saved ?? initial, !!initial)
    return cursor !== undefined ? step(pad, { set: cursor }) : pad
  })
  const [failed, fail] = useState(false)
  const [other, ways] = useState(otherOpen)
  const [options, anchor] = useState<HTMLDivElement | null>(null)
  const history = useRef<Pad[]>([])
  const clock = p.clock === p.cursor
  const tie = p.tie && p.cursor === 2
  const pairs = [slots.slice(0, 2), slots.slice(2, 4)]
  const line = useReadBack(p, pairs)
  const score = result(p)
  const edited = rule
    ? rule(score)
    : !initial || scoreLine(score) !== scoreLine(initial) || score.timed !== initial.timed
  const ready = sendable(p) && edited && !busy && !blocked
  const asking = p.side === null || p.suggested
  const current = p.sets[p.cursor]
  const low = current ? Math.min(...current) : null
  const active = p.side !== null
  const next = (input: Input | 'undo') => {
    if (busy || blocked) return
    const to = input === 'undo' ? history.current.pop() : step(p, input)
    if (!to || p === to) return
    if (input !== 'undo') {
      history.current.push(p)
      if (history.current.length > 128) history.current.shift()
    }
    put(to)
    clear(undefined)
    fail(!saveDraft(storage, forDraft(to)))
  }
  const take = (side: number) => next(side ? 'b' : 'a')
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        other ||
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.isComposing ||
        document.querySelector('dialog[open]') ||
        (e.target as Element)?.closest?.('input,textarea,select,[contenteditable=true]')
      )
        return
      if (e.key === 'Enter') {
        // Don't steal Enter from a focused key, a link, a menu or a dialog.
        // A held key mustn't confirm the follow-up page as it appears.
        if (!(e.target instanceof Element && e.target.matches('.set-stage'))) return
        e.preventDefault()
        if (!e.repeat && ready && (practice || status !== 'offline')) submit(score)
        return
      }
      if (e.key === 'Backspace') next('undo')
      else if (clock) return
      else if (e.key === 'ArrowLeft') next('a')
      else if (e.key === 'ArrowRight') next('b')
      else if (/^[0-9]$/.test(e.key)) next(+e.key)
      else return
      e.preventDefault()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })
  const points = sides.map((j) =>
    clock ? p.half[j] : (current?.[j] ?? (p.side === j ? (tie ? 10 : 6) : null)),
  )
  const win = (i: number) => tr('{0} won it', names(g, pairs[i]))
  const info = failed
    ? tr('Keep this screen open. This device could not save your draft.')
    : (notice ??
      (saved ? (
        <>
          {tr('Picked up where you left off.')}{' '}
          <button type="button" onClick={() => next('clear')}>
            {tr('Start again')}
          </button>
        </>
      ) : null))
  const undo = (
    <button
      type="button"
      aria-label={tr('Undo')}
      disabled={!history.current.length}
      className="pad-undo"
      onClick={() => next('undo')}
    >
      <Undo2 />
    </button>
  )
  const fixed = initial && edited && sendable(p)
  const changed = score.sets.filter((set, i) => set.join() !== initial?.sets[i]?.join())
  const only =
    changed.length === 1 && initial?.sets.length === score.sets.length ? changed[0].join('–') : undefined
  const question = challenge
    ? fixed && only
      ? tr('So it was {0}.', only)
      : tr('What was set {0}?', p.cursor + 1)
    : line
  const send =
    challenge && !busy
      ? !fixed
        ? tr('Change the set first')
        : only
          ? tr('Say it was {0}', only)
          : tr('Send your version')
      : busy
        ? tr('Sending')
        : voidCup
          ? fixed
            ? tr('Check the change')
            : tr('Change something first')
          : (label ?? tr('Send it to the others'))
  return (
    <div className="set-live" data-dense={!!info || tie || !!voidCup} aria-busy={busy}>
      {voidCup ? (
        <div className="pad-final">
          <p>
            {tr('It’s already final. You can still correct it, and everyone will see that you did.')}
          </p>
          <h1 className="sr-only" aria-live="polite" aria-atomic="true">
            {question}
          </h1>
        </div>
      ) : (
        <h1 className="night-title" aria-live="polite" aria-atomic="true">
          {question}
        </h1>
      )}
      {!practice && status === 'offline' && storage && !failed && (saved || forDraft(p)) && (
        <div role="status" className="pad-note">
          {tr(
            'There’s no signal, so the score is only on this device. It’s kept for seven days. Send it when you’re back.',
          )}
        </div>
      )}
      {info && (
        <div role="status" className="pad-note">
          {info}
        </div>
      )}
      <div className="pad-court">
        <NightCourt
          players={slots.map((id) => player(g, id))}
          layout="wall"
          moment="court"
          camera="side"
          turf="blue"
          night
          scale={1.8}
          paint={points.map((n) => n ?? undefined)}
          motion={false}
        >
          {!clock &&
            sides.map((i) => (
              <button
                type="button"
                key={i}
                className="win-half"
                aria-label={win(i)}
                aria-pressed={p.side === i}
                onClick={() => take(i)}
              />
            ))}
        </NightCourt>
      </div>
      <SetBoard slots={slots} pad={p} act={next} />
      <div className="pad-controls">
        {!clock ? (
          <>
            <div className="set-teams" data-compact={tie}>
              {sides.map((i) => (
                <button
                  type="button"
                  key={i}
                  aria-pressed={p.side === i}
                  aria-label={win(i)}
                  data-low={!asking && p.side !== i}
                  onClick={() => take(i)}
                >
                  <Stack g={g} list={pairs[i]} size={46} />
                  <b>{names(g, pairs[i])}</b>
                </button>
              ))}
            </div>
            <div
              role="group"
              aria-label={
                p.side !== null ? tr('{0} got', names(g, pairs[1 - p.side])) : tr('Pick who won first')
              }
              className="set-keys"
              data-tie={tie}
            >
              {(tie ? [...digits, 7, 8] : digits).map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-label={(tie ? 10 : n > 4 ? 7 : 6) + '–' + n}
                  aria-pressed={low === n}
                  disabled={!active}
                  onClick={() => next(n)}
                >
                  {n}
                </button>
              ))}
              {tie && (
                <button
                  type="button"
                  aria-label={tr('Nine or more. Press again for one more')}
                  aria-pressed={low !== null && low >= 9}
                  disabled={!active || low === 97}
                  onClick={() => next(Math.max(9, (low ?? 0) + 1))}
                >
                  {low !== null && low >= 9 ? low : '9+'}
                </button>
              )}
              {undo}
            </div>
          </>
        ) : (
          sides.map((i) => (
            <div className="timed-keys" key={i} role="group" aria-label={names(g, pairs[i])}>
              <b>{names(g, pairs[i])}</b>
              <div>
                {digits.map((n) => (
                  <button
                    type="button"
                    key={n}
                    onClick={() => next({ team: i, n })}
                    aria-pressed={p.half[i] === n}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
      <div className="pad-options" ref={anchor}>
        {p.tie || p.clock !== null ? (
          <>
            <button type="button" onClick={() => next('normal')}>
              <ChevronLeft />
              {tr('Back to a normal set')}
            </button>
            {clock && undo}
          </>
        ) : (
          <>
            {canPlayTie(p) && p.sets.length === 2 && !p.stopped && (
              <button type="button" onClick={() => next('tie')}>
                {tr('Super tie-break')}
              </button>
            )}
            {p.sets.length > 0 && asking && !sendable(p) && (
              <button type="button" onClick={() => next('stop')}>
                {tr('Stopped there')}
              </button>
            )}
            {(sendable(p) || p.sets.length < 2) && (
              <button type="button" onClick={() => ways(true)}>
                <Ellipsis />
                {tr('It didn’t end like that')}
              </button>
            )}
            {p.sets.length >= 2 && !sendable(p) && p.side === null && (
              <button type="button" onClick={() => next('time')}>
                {tr('Out of time')}
              </button>
            )}
          </>
        )}
      </div>
      <p className="pad-hint">{tr('On a keyboard: left or right for the pair, then the number.')}</p>
      <div className="pad-submit">
        {voidCup && initial && edited && (
          <div className="pad-comparison" aria-live="polite">
            <small>{tr('Was {0}', scoreLine(initial))}</small>
            {score.sets.length > 0 && <strong>{tr('Now {0}', scoreLine(score))}</strong>}
          </div>
        )}
        {challenge && initial && (
          <small>
            {scoreLine(initial)} {edited ? '→ ' + scoreLine(score) : ''}
          </small>
        )}
        {challenge && edited && (
          <small>{tr('This stops the 12-hour clock. Then all four pick one version.')}</small>
        )}
        <button
          className="btn tall primary"
          type="button"
          disabled={!ready || (!practice && status === 'offline')}
          onClick={() => submit(score)}
        >
          {send}
        </button>
        {voidCup && (
          <button
            type="button"
            className="btn soft"
            disabled={busy || blocked || status === 'offline'}
            onClick={voidCup}
          >
            <Trash2 size={18} aria-hidden="true" />
            {tr('Void it instead')}
          </button>
        )}
      </div>
      {other && <FinishWays beside={options} p={p} act={next} close={() => ways(false)} />}
    </div>
  )
}
