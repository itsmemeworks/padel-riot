import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { AppContext, TABS, type Ctx, type Platform, type Size } from './kit'
import type { Screen } from './registry'

export type Device = {
  id: string
  name: string
  p: Platform
  s: Size
  w: number
  h: number
  bezel: 'phone' | 'tablet' | 'window' | 'browser'
}
export const DEVICES: Device[] = [
  { id: 'iphone', name: 'iPhone', p: 'ios', s: 'phone', w: 393, h: 852, bezel: 'phone' },
  { id: 'iphone-small', name: 'iPhone SE', p: 'ios', s: 'phone', w: 375, h: 667, bezel: 'phone' },
  { id: 'ipad', name: 'iPad', p: 'ios', s: 'tablet', w: 820, h: 1180, bezel: 'tablet' },
  { id: 'ipad-wide', name: 'iPad, landscape', p: 'ios', s: 'wide', w: 1180, h: 820, bezel: 'tablet' },
  { id: 'android', name: 'Android phone', p: 'android', s: 'phone', w: 412, h: 915, bezel: 'phone' },
  { id: 'pad', name: 'Android tablet', p: 'android', s: 'tablet', w: 800, h: 1280, bezel: 'tablet' },
  {
    id: 'pad-wide',
    name: 'Android tablet, landscape',
    p: 'android',
    s: 'wide',
    w: 1280,
    h: 800,
    bezel: 'tablet',
  },
  { id: 'web-phone', name: 'Phone browser', p: 'web', s: 'phone', w: 390, h: 780, bezel: 'browser' },
  { id: 'web-tablet', name: 'Tablet browser', p: 'web', s: 'tablet', w: 820, h: 1080, bezel: 'browser' },
  { id: 'desktop', name: 'Desktop', p: 'web', s: 'wide', w: 1440, h: 900, bezel: 'window' },
]
export const device = (id: string) => DEVICES.find((d) => d.id === id)!
export const paramsOf = (sc: Screen, state?: string) =>
  (sc.states?.find((x) => x.id === state) ?? sc.states?.[0])?.params ?? {}
export type FrameProps = {
  screens: Map<string, Screen>
  screen: string
  state?: string
  params?: any
  on: string
  theme?: 'day' | 'night'
  still?: boolean
  lang?: string
  ts?: number
  play?: number
  live?: boolean
  onGo?: (id: string) => void
}
/** The app at its real size, with no hardware round it. */
export function AppView({
  screens,
  screen,
  state,
  params,
  on,
  theme = 'day',
  still = false,
  lang = 'en',
  ts = 1,
  play = 0,
  live = true,
  onGo,
}: FrameProps) {
  const d = device(on),
    start = { id: screen, params: params ?? paramsOf(screens.get(screen) ?? ({} as Screen), state) }
  const [stack, set] = useState([start]),
    top = stack[stack.length - 1]
  const key = screen + '/' + state + '/' + JSON.stringify(params ?? null),
    was = useRef(key),
    spot = useRef<number[]>([])
  useEffect(() => {
    if (was.current !== key) {
      was.current = key
      spot.current = []
      set([start])
    }
  }, [key])
  const ctx = useMemo<Ctx>(
    () => ({
      p: d.p,
      s: d.s,
      t: theme,
      still,
      lang,
      ts,
      play: play + stack.length,
      spot,
      depth: stack.length,
      go: (id, q) => {
        if (!live) return
        const [sid, st] = id.split('#'),
          sc = screens.get(sid)
        if (!sc || (sc.only && !sc.only.includes(d.p))) return onGo?.(id)
        // A tab you’ve been on comes back where you left it. Pressing the one you’re on goes to the top.
        const y = spot.current,
          tab = TABS.some(([x]) => x === id) && id !== top.id,
          was = tab ? y[stack.map((x) => x.id).lastIndexOf(id) + 1] : 0
        if (stack.length > 30) y.splice(1, 1)
        y[Math.min(stack.length, 30) + 1] = was ?? 0
        set((k) => [...k.slice(-30), { id: sid, params: q ?? paramsOf(sc, st) }])
        onGo?.(sid)
      },
      back: () => live && set((k) => (k.length > 1 ? k.slice(0, -1) : k)),
    }),
    [d.id, theme, still, lang, ts, play, live, stack.length, screens, onGo],
  )
  const sc = screens.get(top.id)
  return (
    <AppContext.Provider value={ctx}>
      {sc ? (
        <Body key={top.id + stack.length} render={sc.render} params={top.params} />
      ) : (
        <p style={{ padding: 20 }}>No screen called {top.id}</p>
      )}
    </AppContext.Provider>
  )
}
const Body = ({ render, params }: { render: (p: any) => any; params: any }) => render(params)
/** The same thing in its device, scaled to `width`, drawn only when it comes near the window. */
export function Frame({
  width,
  eager,
  bezel = true,
  ...props
}: FrameProps & { width: number; eager?: boolean; bezel?: boolean }) {
  const d = device(props.on),
    edge = !bezel ? 0 : d.bezel === 'phone' ? 11 : d.bezel === 'tablet' ? 18 : 0,
    bar = d.bezel === 'window' ? 44 : d.bezel === 'browser' ? 50 : 0,
    W = d.w + edge * 2,
    H = d.h + edge * 2 + bar,
    k = width / W
  const box = useRef<HTMLDivElement>(null),
    [seen, see] = useState(!!eager)
  useEffect(() => {
    if (eager || !box.current) return
    const o = new IntersectionObserver((e) => see(e[e.length - 1].isIntersecting), {
      rootMargin: '700px',
    })
    o.observe(box.current)
    return () => o.disconnect()
  }, [eager])
  return (
    <div className="fr" ref={box} style={{ width, height: H * k }}>
      <div
        className={'fr-in ' + d.bezel + ' ' + d.p}
        style={{ width: W, height: H, transform: `scale(${k})`, padding: edge } as CSSProperties}
      >
        {bar > 0 && (
          <div className="fr-bar" style={{ height: bar }}>
            <i />
            <i />
            <i />
            <span>{d.bezel === 'window' ? 'cloud.padelriot.app' : 'cloud.padelriot.app'}</span>
          </div>
        )}
        <div className="fr-screen" style={{ width: d.w, height: d.h }}>
          {seen && <AppView {...props} />}
          {d.bezel === 'phone' && d.p === 'ios' && d.h > 700 && <i className="fr-island" />}
          {d.bezel === 'phone' && d.p === 'android' && <i className="fr-hole" />}
        </div>
      </div>
    </div>
  )
}
