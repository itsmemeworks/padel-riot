// Where you are in the match. A wide screen has every stop in one row. On a
// phone or an upright tablet it's a small pill with the name of this stop, which opens to show them all.
import { ChevronUp } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { tr, useLanguage } from '../language'
import { SIDEWAYS, useShown } from './director'
import { SCENES, STOPS } from './scenes'

const names = () => [
  tr('Find a night'),
  tr('Chat'),
  tr('Book'),
  tr('Sit out'),
  tr('Pairs'),
  tr('Predict'),
  tr('Score'),
  tr('Rivals'),
  tr('Table'),
  tr('Cup'),
]

export function SectionNav() {
  const shown = useShown()
  const lang = useLanguage()
  const bar = useRef<HTMLElement>(null)
  const pill = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const [fits, setFits] = useState(false)
  const [widths, setWidths] = useState<number[]>([])
  /** The stop it was opened at. Scrolling on to another one closes it. */
  const [openAt, setOpenAt] = useState(-1)
  const at = STOPS.findIndex((id) => id === shown)
  const scene = SCENES.find((s) => s.id === shown)
  // The row comes up one stop early, so it's there before the first demo.
  const up = at >= 0 || (fits && shown === 'why')
  const open = !fits && at >= 0 && openAt === at

  // The pill keeps the last name while it slides away.
  const [stop, setStop] = useState({ at: 0, down: true })
  if (at >= 0 && at !== stop.at) setStop({ at, down: at > stop.at })
  const name = names()[stop.at]

  // Labels are measured at their natural width, whichever layout is showing.
  useLayoutEffect(() => {
    const measure = () => {
      const all = [...list.current!.querySelectorAll('span')].map((label) => label.offsetWidth)
      const row = all.reduce((sum, width) => sum + width + 28, 10)
      setWidths(all)
      setFits(!matchMedia(SIDEWAYS).matches && row <= document.documentElement.clientWidth * 0.75)
    }
    measure()
    addEventListener('resize', measure)
    void document.fonts.ready.then(measure)
    return () => removeEventListener('resize', measure)
  }, [lang])

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!bar.current!.contains(event.target as Node)) setOpenAt(-1)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpenAt(-1)
      pill.current!.focus()
    }
    addEventListener('pointerdown', outside)
    addEventListener('keydown', escape)
    return () => {
      removeEventListener('pointerdown', outside)
      removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <nav
      ref={bar}
      className={
        'rw-nav' +
        (up ? ' up' : '') +
        (fits ? ' fits' : '') +
        (open ? ' open' : '') +
        (scene?.dark ? ' rw-dark' : '')
      }
      style={{ '--name': (widths[stop.at] ?? 60) + 'px' } as CSSProperties}
      data-sky={scene?.sky}
      aria-label={tr('Try a feature')}
      inert={!up}
    >
      {!fits && (
        <button
          ref={pill}
          type="button"
          className="rw-now"
          aria-label={tr('Try a feature') + ': ' + name}
          aria-expanded={open}
          aria-controls="rw-stops"
          onClick={() => setOpenAt(open ? -1 : at)}
        >
          <b key={stop.at} data-down={stop.down || undefined}>
            {name}
          </b>
          <ChevronUp size={16} strokeWidth={3} aria-hidden="true" />
        </button>
      )}
      <div className="rw-stops" id="rw-stops">
        <ol ref={list}>
          {names().map((label, i) => (
            <li key={STOPS[i]}>
              <a
                href={'#' + STOPS[i]}
                aria-current={i === at ? 'true' : undefined}
                onClick={() => setOpenAt(-1)}
              >
                <span>{label}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  )
}
