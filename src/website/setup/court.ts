// The court beside the setup steps. Every finished step puts a player on it.
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { tr } from '../../language'
import { bringCourt } from '../arrive'
import { foursome, rally, SPOT } from '../court'
import { capitals } from '../features/words'
import { frameCourts } from '../framing'
import { CHALK, LIME } from '../kit'
import type { Name, Pair } from '../league'
import { SKIES } from '../scenes'
import { useStage } from '../world/current'
import type { Places, Sky, View } from '../world/types'

export type Way = 'cloudflare' | 'github'
/** In the order they turn up. */
export const ARRIVALS = ['maya', 'zoe', 'ruby', 'liv'] as const satisfies readonly Name[]
const US: Pair = ['maya', 'ruby']
const THEM: Pair = ['zoe', 'liv']
const SEAT = { maya: SPOT.a, ruby: SPOT.b, zoe: SPOT.c, liv: SPOT.d }

const LOOK: Record<Way, { sky: Sky; turf: string }> = {
  cloudflare: { sky: 'orange', turf: '#2148F5' },
  github: { sky: 'lilac', turf: '#1F9D68' },
}
const ANGLE: View = { az: 1.3, el: 0.62, w: 40 }
/** How long the court takes to flip to the other colours, in seconds. */
const FLIP = 0.9
const ease = (t: number) => t * t * (3 - 2 * t)

/**
 * `host` fills the window behind the page. `slot` is the gap the page leaves for
 * the court, wherever the layout puts it.
 */
export function useSetupCourt(
  host: RefObject<HTMLElement | null>,
  slot: RefObject<HTMLElement | null>,
  way: Way,
  finished: readonly boolean[],
) {
  const court = useStage()
  const shown = useRef<Way>(way)
  const turning = useRef<{ from: Sky; to: Way; t: number } | null>(null)
  useEffect(() => bringCourt(), [])

  useLayoutEffect(() => {
    const box = host.current!
    let last = ''
    const frame = (dt = 0) => {
      const gap = slot.current?.getBoundingClientRect()
      if (!gap) return
      const [w, h] = [box.clientWidth, box.clientHeight]
      const place = [gap.left, gap.top, gap.width, gap.height, w, h].join()
      if (place !== last && gap.height > 0) {
        // It scrolls with the page on a phone, so it can't trail behind.
        court.view(
          frameCourts(ANGLE, w / h, {
            left: gap.left / w,
            right: gap.right / w,
            top: gap.top / h,
            bottom: gap.bottom / h,
          }),
          true,
        )
        last = place
      }
      const turn = turning.current
      if (!turn) return
      turn.t = court.still ? 1 : Math.min(1, turn.t + dt / FLIP)
      const e = ease(turn.t)
      const { sky, turf } = LOOK[turn.to]
      if (turn.t > 0.45) court.turf(turf)
      if (turn.t < 1) {
        const [x, y] = court.project([0, 0, 0])
        court.mixSky(turn.from, sky, e * 2.4 * Math.max(1, w / h), [x, Math.max(0, Math.min(h, y))])
        court.move.flip = e
        court.move.y = Math.sin(e * Math.PI) * 3
        return
      }
      court.setSky(sky)
      Object.assign(court.move, { flip: 0, y: 0 })
      turning.current = null
    }
    const first = LOOK[shown.current]
    court.clear()
    court.S.flood = 0
    court.S.light = 1
    court.drift(0.6)
    court.setSky(first.sky)
    court.turf(first.turf)
    court.mount(box)
    court.onFrame(frame)
    frame()
    return () => {
      court.onFrame(null)
      court.clear()
      court.play(null)
      court.rain(0)
      Object.assign(court.move, { flip: 0, y: 0 })
    }
  }, [court, host, slot])

  // The toolbars on a phone, and the page past both of its ends.
  useEffect(() => {
    const sky = SKIES[LOOK[way].sky]
    const theme = document.querySelector('meta[name=theme-color]')
    const before = theme?.getAttribute('content')
    document.documentElement.style.backgroundColor = sky
    theme?.setAttribute('content', sky)
    return () => {
      document.documentElement.style.backgroundColor = ''
      if (before) theme?.setAttribute('content', before)
    }
  }, [way])
  useEffect(() => {
    if (shown.current === way) return
    turning.current = { from: LOOK[shown.current].sky, to: way, t: 0 }
    shown.current = way
  }, [way])

  const here = finished.map(Number).join('')
  const before = useRef({ way, here: '0000' })
  useEffect(() => {
    const players = ARRIVALS.filter((_, i) => here[i] === '1')
    const was = before.current
    before.current = { way, here }
    const added =
      was.way === way ? ARRIVALS.filter((_, i) => here[i] === '1' && was.here[i] !== '1') : []
    const all = players.length === ARRIVALS.length
    const places: Places = Object.fromEntries(players.map((n) => [n, [...SEAT[n], 0, CHALK]]))
    court.play(null)
    court.rain(0)
    court.stand(all ? foursome(US, THEM) : places)
    court.sign(players.length ? null : tr('Your name here').toLocaleUpperCase())
    court.paint(null, null)
    const timers: number[] = []
    const later = (f: () => void, ms: number) =>
      timers.push(window.setTimeout(f, court.still ? Math.min(ms, 30) : ms))
    if (added.length)
      later(() => {
        court.paint(players.length, capitals(tr('In')), LIME, CHALK)
        court.shake(0.6)
        for (const n of added) court.burst(SEAT[n][0], SEAT[n][1], 0, 24)
        for (const n of players) if (!added.includes(n)) court.jump(n, 9)
      }, 550)
    if (all) {
      if (added.length) later(() => court.rain(70), 900)
      later(() => court.paint(null, null), 3400)
      if (!court.still) later(() => rally(court, US, THEM), 3600)
    }
    return () => {
      for (const id of timers) clearTimeout(id)
    }
  }, [court, way, here])
}
