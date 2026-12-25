// The parts Maya's screens are made of: big words on top, a sheet below, and
// the court in whatever is left between them.
import { ChevronRight, type LucideIcon } from 'lucide-react'
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Face } from '../kit'
import { label, pairLabel, type Name, type Pair, type SetScore, type Teams } from '../league'
import { usePhone } from './context'
import { RING } from './looks'

export function Shout({
  title,
  sub,
  spoken = title,
  size = 'plain',
  children,
}: {
  title: string
  sub?: string
  /** For screen readers, when the title leans on something drawn beside it. */
  spoken?: string
  /** `loud` is for results. `middle` is for the draw, over the court. */
  size?: 'plain' | 'loud' | 'middle'
  /** Whatever belongs right under the words. */
  children?: ReactNode
}) {
  const { announce, live, watch } = usePhone()
  const words = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => (words.current ? watch(words.current) : undefined), [watch])
  const speak = useEffectEvent(() => announce([spoken, sub].filter(Boolean).join('. ')))
  useEffect(() => {
    if (live) speak()
  }, [spoken, sub, live])
  return (
    <div className="rw-m-shout" data-size={size}>
      <div className="rw-m-shout-words" ref={words}>
        <h3 key={title} tabIndex={-1} className="rw-m-slam">
          {title}
        </h3>
        {sub && (
          <p key={title + sub} className="rw-m-slam late">
            {sub}
          </p>
        )}
        {children}
      </div>
    </div>
  )
}

export function Sheet({ children, name = '' }: { children: ReactNode; name?: string }) {
  const { watch } = usePhone()
  const sheet = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => (sheet.current ? watch(sheet.current) : undefined), [watch])
  return (
    <div className={'rw-m-sheet ' + name} ref={sheet} data-sheet>
      {children}
    </div>
  )
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="rw-m-card">
      {title && <h4>{title}</h4>}
      {children}
    </div>
  )
}

/** A face in its owner's ring. */
export function Coin({ name, size = 34 }: { name: Name; size?: number }) {
  return (
    <span
      className="rw-m-coin"
      aria-hidden="true"
      style={{ '--c': size + 'px', '--own': RING[name] } as CSSProperties}
    >
      <Face name={name} />
    </span>
  )
}
export function Coins({ who, size }: { who: readonly Name[]; size?: number }) {
  return (
    <span className="rw-m-coins" aria-hidden="true">
      {who.map((n) => (
        <Coin key={n} name={n} size={size} />
      ))}
    </span>
  )
}

/**
 * Both pairs and their sets, the ones they won in lime. `cell` swaps the
 * numbers for something to press.
 */
export function Board({
  teams,
  sets,
  cell,
}: {
  teams: Teams
  sets: SetScore[]
  cell?: (pair: Pair, side: 0 | 1, set: number) => ReactNode
}) {
  return (
    <div className="rw-m-card rw-m-board">
      {teams.map((pair, side) => (
        <div key={side} role="group" aria-label={pairLabel(pair)}>
          <Coins who={pair} />
          <span className="rw-m-both">
            <span>{label(pair[0])}</span> <span>{label(pair[1])}</span>
          </span>
          {sets.map((set, k) =>
            cell ? (
              cell(pair, side as 0 | 1, k)
            ) : (
              <b key={k} className={set[side] > set[1 - side] ? 'won' : ''}>
                {set[side]}
              </b>
            ),
          )}
        </div>
      ))}
    </div>
  )
}

/** One line in a list, and where it goes. */
export function Row({
  icon: Icon,
  name,
  note,
  onClick,
}: {
  icon: LucideIcon
  name: string
  note: string
  onClick: () => void
}) {
  return (
    <li>
      <button type="button" className="rw-m-row" onClick={onClick}>
        <i>
          <Icon size={19} strokeWidth={2.2} aria-hidden="true" />
        </i>
        <span>
          <b>{name}</b>
          <span>{note}</span>
        </span>
        <ChevronRight size={20} strokeWidth={2.4} aria-hidden="true" />
      </button>
    </li>
  )
}

/** Won and lost against somebody, as one bar. */
export function Versus({ name, score: [won, lost] }: { name: Name; score: [number, number] }) {
  const style = {
    '--won': (100 * won) / (won + lost || 1) + '%',
    '--bar': won >= lost ? 'var(--lime)' : 'var(--orange)',
  } as CSSProperties
  return (
    <li className="rw-m-versus" style={style}>
      <Coin name={name} size={30} />
      <span>{label(name)}</span>
      <i aria-hidden="true" />
      <b>
        {won}–{lost}
      </b>
    </li>
  )
}
