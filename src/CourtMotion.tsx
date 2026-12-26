import { useEffectEvent, useLayoutEffect, useRef } from 'react'
import { useReducedMotion } from './ui'

// A single court visit gets one staggered entrance. Existing coins move with
// the line-up, newcomers respond at once. Never animate a viewport resize.
export function useCourtArrival(active: boolean, width: number) {
  const ref = useRef<HTMLDivElement>(null)
  const last = useRef<{ width: number; places: Map<HTMLElement, string> } | null>(null)
  useLayoutEffect(() => {
    if (!width || !ref.current) return
    const previous = last.current
    const places = new Map<HTMLElement, string>()
    for (const spot of ref.current.querySelectorAll<HTMLElement>(':scope > .court-spot:not(.vacant)')) {
      const here = spot.style.left + '/' + spot.style.top
      const from = previous?.places.get(spot)
      if (previous && !from) spot.style.setProperty('--when', '0s')
      // Slide a returning player only when the line-up itself changed.
      if (active && previous && previous.width === width && from && from !== here) {
        const [x, y] = from.split('/')
        spot.style.setProperty('--travel-x', 'calc(' + x + ' - ' + spot.style.left + ')')
        spot.style.setProperty('--travel-y', 'calc(' + y + ' - ' + spot.style.top + ')')
        spot.classList.remove('court-slide')
        // Restart a swap even if the user changes partners twice in a row.
        void spot.offsetWidth
        spot.classList.add('court-slide')
      }
      places.set(spot, here)
    }
    last.current = { width, places }
  })
  return ref
}

export function usePlayerEntry(path: string, quiet: boolean) {
  const source = useRef<{ rect: DOMRect; at: number } | undefined>(undefined)
  const reduced = useReducedMotion() || quiet
  useLayoutEffect(() => {
    const start = source.current
    source.current = undefined
    if (reduced || !start || !path.startsWith('player/')) return
    // The route may be loading on the first visit. Only the geometry of the
    // tap travels, and only if the card is ready while that tap is still fresh.
    let frame = 0
    let travelling: HTMLElement | undefined
    const enter = () => {
      if (performance.now() - start.at > 850) return
      const target = Array.from(document.querySelectorAll<HTMLElement>('.pass-identity > .avatar')).find(
        (el) => el.offsetWidth,
      )
      if (!target) {
        frame = requestAnimationFrame(enter)
        return
      }
      const dest = target.getBoundingClientRect()
      const { rect } = start
      if (!dest.width || dest.top > innerHeight || dest.bottom <= 0) return
      target.style.setProperty('--travel-x', rect.left - dest.left + 'px')
      target.style.setProperty('--travel-y', rect.top - dest.top + 'px')
      target.style.setProperty('--travel-scale', String(rect.width / dest.width))
      travelling = target
      target.classList.add('court-to-season')
    }
    enter()
    return () => {
      cancelAnimationFrame(frame)
      travelling?.classList.remove('court-to-season')
    }
  }, [path, reduced])
  return useEffectEvent((button: Element | null) => {
    source.current = undefined
    if (reduced || !button) return
    const coins = button.querySelectorAll('.avatar')
    if (coins.length !== 1) return
    const rect = coins[0].getBoundingClientRect()
    if (rect.width && rect.bottom > 0 && rect.top < innerHeight)
      source.current = { rect, at: performance.now() }
  })
}

export function MatchSplash({ moment, quiet }: { moment: string; quiet: boolean }) {
  const reduced = useReducedMotion() || quiet
  const ref = useRef<HTMLDivElement>(null)
  const last = useRef('')
  useLayoutEffect(() => {
    const layer = ref.current!
    const club = layer.parentElement!
    const colour = getComputedStyle(club).backgroundColor
    const previous = last.current
    last.current = colour
    if (!previous || previous === colour || reduced) return
    const mark = Array.from(
      club.querySelectorAll<HTMLElement>('main .court-scene, main .night-ball'),
    ).find((el) => el.offsetWidth)
    const rect = mark?.getBoundingClientRect()
    const x = rect ? rect.left + rect.width / 2 : innerWidth / 2
    const y = rect ? rect.top + rect.height / 2 : innerHeight / 2
    layer.style.setProperty('--origin-x', Math.max(0, Math.min(innerWidth, x)) + 'px')
    layer.style.setProperty('--origin-y', Math.max(0, Math.min(innerHeight, y)) + 'px')
    layer.style.backgroundColor = previous
    layer.classList.add('spreading')
    return () => layer.classList.remove('spreading')
  }, [moment, reduced])
  return (
    <div
      className="match-splash"
      aria-hidden
      ref={ref}
      onAnimationEnd={(e) => e.currentTarget.classList.remove('spreading')}
    />
  )
}
