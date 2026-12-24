// What the two charts share: their size, the crosshair and its tooltip, and
// numbers that roll to their next value.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { useWorld } from '../kit'

export type Size = readonly [width: number, height: number]
/** Drawn to `first` until the real size is known, which includes the prerendered page. */
export function useSize(box: RefObject<HTMLElement | null>, first: Size): Size {
  const [size, setSize] = useState(first)
  useEffect(() => {
    const el = box.current
    if (!el) return
    let settle = 0
    const measure = () => {
      const { clientWidth: w, clientHeight: h } = el
      if (w > 40 && h > 30) setSize((was) => (was[0] === w && was[1] === h ? was : [w, h]))
    }
    measure()
    const watch = new ResizeObserver(() => {
      clearTimeout(settle)
      settle = window.setTimeout(measure, 60)
    })
    watch.observe(el)
    return () => {
      clearTimeout(settle)
      watch.disconnect()
    }
  }, [box])
  return size
}

/**
 * Reading one point of a chart. Hover with a mouse, tap or drag sideways with
 * a finger, or use the arrow keys: it's a slider to assistive technology.
 */
export function useScrub({
  first,
  last,
  nearest,
  reset,
}: {
  first: number
  last: number
  /** The point closest to this distance from the chart's left edge. */
  nearest: (x: number) => number
  /** A new value puts the crosshair away. */
  reset: string
}) {
  const [open, setOpen] = useState<{ at: number; reset: string } | null>(null)
  const at = open?.reset === reset ? Math.min(last, Math.max(first, open.at)) : null
  const box = useRef<HTMLDivElement>(null)
  const show = (next: number) => {
    const point = Math.min(last, Math.max(first, next))
    setOpen((was) => (was?.at === point && was.reset === reset ? was : { at: point, reset }))
  }
  const hide = () => setOpen(null)
  // A tapped tooltip stays until the next tap somewhere else.
  const shown = at !== null
  useEffect(() => {
    if (!shown) return
    const away = (e: Event) => {
      if (e.target instanceof Node && !box.current?.contains(e.target)) setOpen(null)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [shown])
  const point = (e: PointerEvent<HTMLDivElement>) =>
    show(nearest(e.clientX - e.currentTarget.getBoundingClientRect().left))
  return {
    at,
    box,
    slider: {
      ref: box,
      role: 'slider',
      tabIndex: 0,
      'aria-valuemin': first,
      'aria-valuemax': last,
      'aria-valuenow': at ?? last,
      onPointerDown: point,
      onPointerMove: point,
      onPointerLeave: (e: PointerEvent) => {
        if (e.pointerType === 'mouse') hide()
      },
      onPointerCancel: hide,
      onFocus: () => {
        if (box.current?.matches(':focus-visible')) show(at ?? last)
      },
      onBlur: hide,
      onKeyDown: (e: KeyboardEvent) => {
        const now = at ?? last
        const next = {
          ArrowLeft: now - 1,
          ArrowDown: now - 1,
          ArrowRight: now + 1,
          ArrowUp: now + 1,
          PageDown: now - 10,
          PageUp: now + 10,
          Home: first,
          End: last,
        }[e.key]
        if (e.key === 'Escape') hide()
        if (next === undefined) return
        e.preventDefault()
        show(next)
      },
    } as const,
  }
}

/** Room for the page's sticky header. */
const HEADER = 78
/**
 * Sits above the chart, so it covers neither the lines nor their labels, and
 * slides sideways to stay on the glass. Near the top of the window it goes below.
 */
export function Tip({ x, children }: { x: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const tip = ref.current
    const chart = tip?.parentElement?.getBoundingClientRect()
    const glass = tip?.closest('.rw-stats-dash')?.getBoundingClientRect()
    if (!tip || !chart || !glass) return
    const { offsetWidth: w, offsetHeight: h } = tip
    const left = Math.max(glass.left + 4, Math.min(glass.right - w - 4, chart.left + x - w / 2))
    const above = chart.top - h - 6 > HEADER
    tip.style.transform = `translate(${left - chart.left}px, ${above ? -h - 6 : chart.height + 6}px)`
  })
  return (
    <div className="rw-stats-tip" ref={ref} aria-hidden="true">
      {children}
    </div>
  )
}

const ROLL = 420
/** Counts to its next value. A change on the way carries on from there. */
export function Roll({
  value,
  wave,
  format = String,
}: {
  value: number
  /** Counts up from nothing whenever this changes. */
  wave: number
  format?: (value: number) => string
}) {
  const { still } = useWorld()
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useRef(value)
  const lastWave = useRef(wave)
  const write = useRef(format)
  useLayoutEffect(() => {
    write.current = format
  })
  useLayoutEffect(() => {
    if (lastWave.current !== wave) shown.current = 0
    lastWave.current = wave
    const el = ref.current
    const from = shown.current
    if (!el || from === value) return
    if (still) {
      shown.current = value
      return
    }
    let frame = 0
    let start = 0
    const tick = (now: number) => {
      start ||= now
      const t = Math.min(1, (now - start) / ROLL)
      shown.current = t < 1 ? from + (value - from) * (1 - (1 - t) ** 3) : value
      el.textContent = write.current(shown.current)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    el.textContent = write.current(from)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      el.textContent = write.current(value)
    }
  }, [value, wave, still])
  return <span ref={ref}>{format(value)}</span>
}
export const whole = (n: number) => String(Math.round(n))

/** Names in a drawing can't wrap or shrink, so very long ones are cut. */
export const brief = (text: string, max = 11) =>
  text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text
