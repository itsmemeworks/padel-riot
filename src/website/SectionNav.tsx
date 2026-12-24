// Where you are in the match. On a wide screen every stop fits. On a phone it
// becomes a strip that clearly carries on past both edges: arrows at the ends,
// the current stop in the middle and its neighbours cut off by the frame.
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { tr, useLanguage } from '../language'
import { SIDEWAYS, useShown } from './director'
import { useWorld } from './kit'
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
/** Once per visit is a hint. Twice is a nuisance. */
let nudged = false

export function SectionNav({ visit }: { visit: (id: string) => void }) {
  const shown = useShown()
  const lang = useLanguage()
  const { still } = useWorld()
  const bar = useRef<HTMLElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLOListElement>(null)
  const [fits, setFits] = useState(false)
  const at = STOPS.findIndex((id) => id === shown)
  const scene = SCENES.find((s) => s.id === shown)
  // One stop early, so the bar is there before the first demo.
  const up = at >= 0 || shown === 'why'

  // Labels are measured at their natural width, whichever layout is showing.
  useLayoutEffect(() => {
    const measure = () => {
      let width = 10
      for (const label of track.current!.querySelectorAll('span')) width += label.offsetWidth + 28
      setFits(!matchMedia(SIDEWAYS).matches && width <= document.documentElement.clientWidth - 24)
    }
    measure()
    addEventListener('resize', measure)
    void document.fonts.ready.then(measure)
    return () => removeEventListener('resize', measure)
  }, [lang])

  const placed = useRef(false)
  useLayoutEffect(() => {
    const box = strip.current!
    const item = track.current!.children[Math.max(0, at)] as HTMLElement
    box.scrollTo({
      left: item.offsetLeft - (box.clientWidth - item.offsetWidth) / 2,
      behavior: placed.current && !still ? 'smooth' : 'instant',
    })
    placed.current = true
  }, [at, fits, lang, still])

  useEffect(() => {
    if (!up || fits || nudged) return
    nudged = true
    if (still) return
    const hint = track.current!.animate(
      [
        { transform: 'none' },
        { transform: 'translateX(-46px)', offset: 0.35 },
        { transform: 'translateX(12px)', offset: 0.7 },
        { transform: 'none' },
      ],
      { duration: 1100, delay: 650, easing: 'ease-in-out' },
    )
    return () => hint.cancel()
  }, [up, fits, still])

  const step = (by: number) => {
    const to = STOPS[at + by]
    if (to) visit(to)
  }
  return (
    <nav
      ref={bar}
      className={'rw-nav' + (up ? ' up' : '') + (fits ? ' fits' : '') + (scene?.dark ? ' rw-dark' : '')}
      data-sky={scene?.sky}
      aria-label={tr('Try a feature')}
      inert={!up}
    >
      <div className="rw-nav-row">
        <button
          type="button"
          aria-label={at > 0 ? tr('Previous: {0}', names()[at - 1]) : tr('Previous')}
          aria-disabled={at <= 0}
          onClick={() => step(-1)}
        >
          <ChevronLeft size={24} strokeWidth={2.5} aria-hidden="true" />
        </button>
        <div className="rw-strip" ref={strip}>
          <ol ref={track}>
            {names().map((name, i) => (
              <li key={STOPS[i]}>
                <a href={'#' + STOPS[i]} aria-current={i === at ? 'true' : undefined}>
                  <span>{name}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
        <button
          type="button"
          aria-label={at < STOPS.length - 1 ? tr('Next: {0}', names()[at + 1]) : tr('Next')}
          aria-disabled={at === STOPS.length - 1}
          onClick={() => step(1)}
        >
          <ChevronRight size={24} strokeWidth={2.5} aria-hidden="true" />
        </button>
      </div>
      <div
        className="rw-progress"
        role="img"
        aria-label={tr('{0} of {1}', Math.max(0, at) + 1, STOPS.length)}
      >
        {STOPS.map((id, i) => (
          <i key={id} data-done={i <= at || undefined} />
        ))}
      </div>
    </nav>
  )
}
