// The parts Maya's screens are made of: big words on top, a sheet below, and
// the court in whatever is left between them.
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Face } from '../kit'
import { label, type Name } from '../league'
import { usePhone } from './context'

export function Shout({
  title,
  sub,
  spoken = title,
  size = 'plain',
  children,
}: {
  title: string
  sub?: string
  /** For screen readers, when the title leans on something drawn above it. */
  spoken?: string
  /** `loud` is for the big moments, centred over the court. */
  size?: 'plain' | 'loud'
  /** Extra words after the title and before the line under it. */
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
        {children}
        {sub && (
          <p key={title + sub} className="rw-m-slam late">
            {sub}
          </p>
        )}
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

/** Won and lost against somebody, as one bar. */
export function Versus({ name, score: [won, lost] }: { name: Name; score: [number, number] }) {
  const style = {
    '--won': (100 * won) / (won + lost || 1) + '%',
    '--bar': won >= lost ? 'var(--lime)' : 'var(--orange)',
  } as CSSProperties
  return (
    <li className="rw-m-versus" style={style}>
      <Face name={name} />
      <span>{label(name)}</span>
      <i aria-hidden="true" />
      <b>
        {won}–{lost}
      </b>
    </li>
  )
}
