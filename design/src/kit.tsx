import { COLOUR, GLASS } from '../tokens/source.mjs'
/* The app kit: one set of parts, three platforms, three widths, two themes. */
import LANG from '../page/lang/words.json'
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type UIEvent,
} from 'react'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  House,
  Trophy,
  ChartNoAxesColumn,
  Users,
  Send,
  Smile,
  X,
  Clock,
  Wifi,
  type LucideIcon,
} from 'lucide-react'
import anchors from '../assets/court/anchors.json'
import { D, ME, n, PEOPLE, type Name } from './data'

export type Platform = 'ios' | 'android' | 'web'
export type Size = 'phone' | 'tablet' | 'wide'
export type Sky = 'page' | 'lime' | 'orange' | 'lilac' | 'pink' | 'green' | 'violet' | 'night' | 'chalk'
export type Ctx = {
  p: Platform
  s: Size
  t: 'day' | 'night'
  still: boolean
  lang: string
  ts: number
  go: (screen: string, params?: any) => void
  back: () => void
  play: number
  /** Where each open page had scrolled to, so coming back lands there. */
  spot?: { current: number[] }
  depth?: number
}
export const AppContext = createContext<Ctx>({
  p: 'ios',
  s: 'phone',
  t: 'day',
  still: true,
  lang: 'en',
  ts: 1,
  go() {},
  back() {},
  play: 0,
})
export const useApp = () => useContext(AppContext)
export const cx = (...a: any[]) => a.filter(Boolean).join(' ')
export const A = 'assets/'

/* ---------- words. t('One more.') looks the line up in the current language and falls back to English. */
export const words: Record<string, Record<string, string>> = LANG as any
/** Checking only: every sentence about 40% longer, the way German and Finnish are. */
const longer = (s: string) => {
  const w = s.replace(/[.?]$/, '').split(' '),
    add = 'länger noch etwas Mehrwort dazu und so weiter bis zum Schluss'.split(' ')
  let out = s.replace(/[.?]$/, ''),
    i = 0
  const goal = s.length * 1.4
  while (out.length < goal && i < add.length) out += ' ' + add[i++]
  return w.length === 1 && s.length > 3
    ? s + 'ungen'.slice(0, Math.ceil(s.length * 0.4))
    : out + (s.match(/[.?]$/)?.[0] ?? '')
}
export const useT = () => {
  const { lang } = useApp()
  return (s: string, ...v: (string | number)[]) =>
    ((globalThis as any).SEEN?.add(s), words[lang]?.[s] ?? (lang === 'long' ? longer(s) : s)).replace(
      /\{(\d)\}/g,
      (_, i) => String(words[lang]?.[v[+i]] ?? v[+i]),
    )
}

/* ---------- people */
/** Which sky or panel each person's own colour would get lost on. */
const NEAR: Record<string, string> = {
  '#d8ff3e': 'lime',
  '#ff6333': 'orange',
  '#ff6798': 'pink',
  '#af94ff': 'lilac',
  '#53e3ac': 'green',
}
export function Coin({
  who,
  size = 40,
  ring = true,
  mark,
  ghost,
  out,
  style,
}: {
  who?: Name | null
  size?: number
  ring?: boolean
  mark?: 'yes' | 'no' | 'wait'
  ghost?: boolean
  out?: boolean
  style?: CSSProperties
}) {
  if (!who || ghost)
    return (
      <span className="coin ghost" style={{ '--c': size + 'px', ...style } as any} aria-hidden="true">
        ?
      </span>
    )
  const q = PEOPLE[who]
  return (
    <span
      className={cx('coin', out && 'out')}
      data-near={NEAR[q.colour]}
      style={
        {
          '--c': size + 'px',
          '--pc': q.colour,
          ...(ring ? null : { boxShadow: 'none' }),
          ...style,
        } as any
      }
      aria-hidden="true"
    >
      {q.face ? <img src={`${A}faces/${q.face}.webp`} alt="" /> : q.name[0]}
      {mark && (
        <i className={cx('mk', mark)}>
          {mark === 'yes' ? (
            <Check size={13} strokeWidth={3.5} />
          ) : mark === 'no' ? (
            <X size={13} strokeWidth={3.5} />
          ) : (
            <Clock size={12} strokeWidth={3} />
          )}
        </i>
      )}
    </span>
  )
}
export const Coins = ({ who, size = 34, on }: { who: Name[]; size?: number; on?: string }) => (
  <span className="stack" style={{ '--c': size + 'px', ...(on ? { '--stack': on } : null) } as any}>
    {who.map((w) => (
      <Coin key={w} who={w} size={size} />
    ))}
  </span>
)
/** Two names. Side by side when they fit, one above the other when they don't. Neither is ever dropped. */
export const Both = ({
  who,
  line,
  style,
}: {
  who: readonly Name[]
  line?: boolean
  style?: CSSProperties
}) => (
  <b className={cx('both', line && 'line')} style={style}>
    {who.map((w, i) => (
      <span key={w}>
        {n(w)}
        {i < who.length - 1 && <i>{' & '}</i>}
      </span>
    ))}
  </b>
)
/** A name under a face, four across. Nine or ten letters go a size down so they fit. */
export const Under = ({ children }: { children: string }) => (
  <span
    className="cut"
    style={{
      maxWidth: '100%',
      fontSize:
        letters(children).length > 8
          ? 'calc(12px * var(--ts,1))'
          : letters(children).length > 5
            ? 'calc(14px * var(--ts,1))'
            : undefined,
    }}
  >
    {children}
  </span>
)
export const Pair = ({ who, size = 34, on }: { who: readonly Name[]; size?: number; on?: string }) => (
  <span className="pair">
    <Coins who={who as Name[]} size={size} on={on} />
    <Both who={who} />
  </span>
)

/* ---------- names on the court. Six letters each, drawn to hold ten, and nobody's label covers anybody else's. */
export const COURT_MAX = 6,
  NAME_MAX = 10
/** Letters as people count them, so é, ß and a flag are one each. */
export const letters = (x: string): string[] =>
  (Intl as any).Segmenter
    ? [...new (Intl as any).Segmenter(undefined, { granularity: 'grapheme' }).segment(x)].map(
        (q: any) => q.segment,
      )
    : [...x]
/** Short versions worth shouting: Christopher gives Chris, Benjamin gives Ben. Never one somebody's using. */
const flat = (q: string) => q.normalize('NFKC').trim().toLocaleLowerCase()
export const free = (q: string, used: string[], max = COURT_MAX) =>
  letters(q).length <= max && !used.some((u) => flat(u) === flat(q))
export function shorter(name: string, used: string[] = []) {
  const w = name.trim().split(/\s+/),
    g = letters(w[0] ?? ''),
    cut = [5, 3, 4]
      .map((k) => g.slice(0, k).join(''))
      .filter((q) => letters(q).length < g.length && /[aeiouyà-ÿ]/i.test(q) && !/[aeiou]$/i.test(q)),
    long = g.length > COURT_MAX,
    two = w.length > 1 ? (letters(w[0])[0] + letters(w[w.length - 1])[0]).toUpperCase() : ''
  return [
    ...new Set([letters(w[0]).length <= COURT_MAX ? w[0] : '', ...(long ? cut.slice(0, 2) : []), two]),
  ].filter((q) => q && free(q, used))
}
/** What the court name box says. Nothing's chopped: it tells you, and offers ones that fit. */
export function courtCheck(
  x: string,
  name = '',
  used: string[] = [],
): { is: 'empty' | 'ok' | 'full' | 'long' | 'taken' | 'blank'; over: number; tries: string[] } {
  const v = x.trim().replace(/\s+/g, ' '),
    len = letters(v).length,
    w = name.trim().split(/\s+/),
    last = w.length > 1 ? letters(w[w.length - 1])[0].toUpperCase() : ''
  if (!v) return { is: 'empty', over: 0, tries: name.trim() ? shorter(name, used) : [] }
  if (!/[\p{L}\p{N}]/u.test(v)) return { is: 'blank', over: 0, tries: [] }
  if (len > COURT_MAX) return { is: 'long', over: len - COURT_MAX, tries: shorter(v, used) }
  if (!free(v, used))
    return {
      is: 'taken',
      over: 0,
      tries: [...new Set([last && `${v} ${last}`, `${v} 2`, ...shorter(name || v, used)])]
        .filter((q) => q && free(q, used))
        .slice(0, 3),
    }
  return { is: len === COURT_MAX ? 'full' : 'ok', over: 0, tries: [] }
}
let pen: CanvasRenderingContext2D | null
const wide = (x: string, px: number) => {
  pen ??= document.createElement('canvas').getContext('2d')
  pen!.font = `700 ${px}px 'DM Sans'`
  return pen!.measureText(x).width
}
/** A name from before the limit: the first word if that fits, or the first nine letters. Only on the court. */
export const short = (x: string) => {
  const g = letters(x.trim())
  if (g.length <= NAME_MAX) return x
  const w = x.trim().split(/\s+/)[0]
  return letters(w).length <= NAME_MAX ? w : g.slice(0, 9).join('').trim() + '…'
}
export type Label = {
  x: number
  y: number
  d: number
  text?: string | false
  under?: boolean
  more?: number
  say?: string
}
/** Full size if there's room. If not: a little smaller, then every other name drops under its coin. */
export function fitNames(list: Label[], W: number, loose = 14) {
  const on = list.map((q, i) => ({ ...q, i, text: q.text ? short(q.text) : '' })),
    named = on.filter((q) => q.text)
  const box = (q: (typeof on)[0], px: number, u: boolean) => {
    const w = wide(q.text, px) + (px > 13 ? 18 : 12) + (q.more ?? 0),
      x = Math.min(Math.max(q.x, w / 2 - loose), W + loose - w / 2)
    return {
      l: x - w / 2,
      r: x + w / 2,
      t: u ? q.y + 6 : q.y - q.d - 31,
      b: u ? q.y + 31 : q.y - q.d - 6,
      dx: x - q.x,
    }
  }
  const lap = (a: any, b: any) =>
    Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l) + 3) *
    (Math.min(a.b, b.b) - Math.max(a.t, b.t) > 2 ? 1 : 0)
  const cost = (px: number, u: boolean[]) => {
    const B = named.map((q, i) => box(q, px, u[i]))
    let c = 0
    B.forEach((a, i) => {
      for (const b of B.slice(i + 1)) c += lap(a, b) * 3
      for (const q of says) c += lap(a, q) * 2
      for (const q of on)
        if (q !== named[i])
          c += lap(a, { l: q.x - q.d / 2 + 5, r: q.x + q.d / 2 - 5, t: q.y - q.d + 5, b: q.y - 5 })
    })
    return c
  }
  const says = on
    .filter((q) => q.say)
    .map((q) => {
      const w = wide(q.say!, 15) + 24
      return { l: q.x - w * 0.6, r: q.x + w * 0.6, t: q.y - q.d - 44, b: q.y - q.d - 4 }
    })
  const u0 = named.map((q) => !!q.under)
  let px = 14,
    u = u0
  if (cost(14, u0) > 0) {
    px = 12.5
    let best = cost(px, u)
    for (let turn = 0; turn < 4 && best > 0; turn++)
      named.forEach((_, i) => {
        const v = u.map((x, k) => (k === i ? !x : x)),
          c = cost(px, v)
        if (c < best - 1) {
          best = c
          u = v
        }
      })
  }
  // Still touching? Slide them apart, but never so far that a name leaves its coin.
  const go = named.map(() => 0),
    now = () =>
      named.map((q, i) => {
        const b = box(q, px, u[i])
        return { ...b, l: b.l + go[i], r: b.r + go[i] }
      })
  if (px < 14)
    for (let turn = 0; turn < 8; turn++) {
      const B = now()
      let moved = false
      const push = (i: number, by: number) => {
        const v = Math.max(-30, Math.min(30, go[i] + by))
        if (B[i].l - go[i] + v < -loose || B[i].r - go[i] + v > W + loose) return
        if (Math.abs(v - go[i]) > 0.4) {
          go[i] = v
          moved = true
        }
      }
      B.forEach((a, i) => {
        B.forEach((b, j) => {
          const x = j > i ? lap(a, b) : 0
          if (x) {
            const d = a.l + a.r <= b.l + b.r ? 1 : -1
            push(i, (-d * x) / 2)
            push(j, (d * x) / 2)
          }
        })
        for (const b of says) {
          const x = lap(a, b)
          if (x) push(i, a.l + a.r <= b.l + b.r ? -x : x)
        }
      })
      if (!moved) break
    }
  const out: Record<number, { text: string; under: boolean; style: CSSProperties }> = {}
  named.forEach((q, i) => {
    const b = box(q, px, u[i])
    out[q.i] = {
      text: q.text,
      under: u[i],
      style: {
        ...(px < 14 ? { fontSize: px, padding: '3px 6px 4px' } : null),
        ...(Math.abs(b.dx + go[i]) > 1 ? { marginLeft: Math.round(b.dx + go[i]) * 1 } : null),
      },
    }
  })
  return out
}
/** The width of a box, kept up to date, and again once the typeface has arrived. */
export const useWidth = (again?: any) => {
  const box = useRef<HTMLDivElement>(null),
    [W, setW] = useState(360),
    [, ready] = useState(0)
  useEffect(() => {
    let live = true
    document.fonts?.ready.then(() => live && ready(1))
    return () => {
      live = false
    }
  }, [])
  useEffect(() => {
    const el = box.current
    if (!el) return
    const f = () => setW(el.clientWidth || 360)
    f()
    const o = new ResizeObserver(f)
    o.observe(el)
    return () => o.disconnect()
  }, [again])
  return [box, W] as const
}

/* ---------- the court: a still from the website's own 3D court, with people standing on it */
export type View = 'tall' | 'side' | 'corner' | 'low' | 'plan'
export type Turf = 'blue' | 'green' | 'violet' | 'pink' | 'clay' | 'mint' | 'brick'
export type Seat = {
  who?: Name | null
  x: number
  z: number
  name?: boolean | string
  under?: boolean
  say?: string
  ghost?: boolean
  out?: boolean
  k?: number
  mark?: 'yes' | 'no' | 'wait'
  delay?: number
}
/** Where four people stand. z > 0 is the near half on `tall`, the left half on every other view. */
export const CORNERS: [number, number][] = [
  [-2.4, 6],
  [2.4, 6],
  [-2.4, -5.4],
  [2.4, -5.4],
]
/** The same four on the wide views, spread so nobody hides anybody. */
export const WIDE: [number, number][] = [
  [-3, 7.4],
  [2.9, 4.2],
  [-3, -7],
  [2.9, -4.2],
]
/** Pushed back to the glass, so a painted score can be read. */
export const BACK: [number, number][] = [
  [-3, 8.6],
  [3.2, 8.4],
  [-3, -8.6],
  [3.2, -8.4],
]
export const seats = (
  who: (Name | null)[],
  view: View = 'side',
  extra: Partial<Seat> = {},
  back = false,
): Seat[] =>
  (view === 'tall' ? CORNERS : back ? BACK : WIDE).map(([x, z], i) => ({
    who: who[i],
    x,
    z,
    ghost: !who[i],
    name: !!who[i],
    under: view !== 'tall' && x > 0,
    ...extra,
  }))
type Plate = { w: number; h: number; feet: number[]; head: number[] }
const at = (H: number[], x: number, z: number) => {
  const k = H[6] * x + H[7] * z + H[8]
  return [(H[0] * x + H[1] * z + H[2]) / k, (H[3] * x + H[4] * z + H[5]) / k]
}
/** By night the sky goes dark and the turf takes the colour of the moment instead. */
export const NIGHT_TURF: Record<string, Turf> = {
  lilac: 'violet',
  pink: 'pink',
  green: 'green',
  orange: 'clay',
  lime: 'green',
  violet: 'violet',
  page: 'green',
  chalk: 'blue',
  night: 'blue',
}
export const SkyContext = createContext<{ sky: string; keep?: boolean }>({ sky: 'page' })
export function Court({
  view = 'side',
  turf: day = 'blue',
  flood,
  people = [],
  coin = 1.7,
  ball,
  paint,
  motion,
  children,
  style,
}: {
  view?: View
  turf?: Turf
  flood?: boolean
  people?: Seat[]
  coin?: number
  ball?: [x: number, z: number, up?: number] | null
  paint?: { near?: ReactNode; far?: ReactNode; size?: number; colour?: string }
  motion?: 'drop' | 'hop'
  children?: ReactNode
  style?: CSSProperties
}) {
  const { t, play, still } = useApp(),
    { sky, keep } = useContext(SkyContext),
    night = flood ?? (t === 'night' && !keep),
    turf = t === 'night' && !keep ? NIGHT_TURF[sky] : day,
    key = `${view}-${turf}-${night ? 'night' : 'day'}`,
    plate = (anchors as any)[key] as Plate
  const [box, W] = useWidth(motion ? play : 0)
  const H = (W * plate.h) / plate.w
  const place = (x: number, z: number) => {
    const [fx, fy] = at(plate.feet, x, z),
      [, hy] = at(plate.head, x, z),
      [rx] = at(plate.feet, x + (view === 'tall' ? 1 : 0), z + (view === 'tall' ? 0 : 1))
    return { left: fx * W, top: fy * H, m: Math.max(Math.abs(rx - fx) * W, ((fy - hy) * H) / 2.6) }
  }
  const stood = people.map((q) => {
      const { left, top, m } = place(q.x, q.z)
      return { q, left, top, d: Math.max(20, m * coin * (q.k ?? 1)) }
    }),
    tags = fitNames(
      stood.map(({ q, left, top, d }) => ({
        x: left,
        y: top,
        d,
        say: q.say,
        under: q.under,
        text: q.name && !q.say && (typeof q.name === 'string' ? q.name : q.who ? n(q.who) : ''),
      })),
      W,
    )
  // Lay anything flat on the turf: a 200 × 400 sheet is the 10 × 20 m court.
  const M = plate.feet,
    c = [
      (M[0] * W) / 20,
      (M[3] * H) / 20,
      0,
      M[6] / 20,
      (M[1] * W) / 20,
      (M[4] * H) / 20,
      0,
      M[7] / 20,
      0,
      0,
      1,
      0,
      (M[2] - 5 * M[0] - 10 * M[1]) * W,
      (M[5] - 5 * M[3] - 10 * M[4]) * H,
      0,
      M[8] - 5 * M[6] - 10 * M[7],
    ]
  const turn = view === 'tall' ? 0 : -90
  return (
    <div
      className={cx('court', motion && !still && 'a-' + motion)}
      ref={box}
      key={motion ? play : 0}
      style={{ aspectRatio: `${plate.w}/${plate.h}`, ...style }}
    >
      <img className="plate" src={`${A}court/${key}.webp`} alt="" draggable={false} />
      {paint && (
        <div
          className="turf"
          style={{ transform: `matrix3d(${c.map((v) => +v.toPrecision(6)).join()})` }}
          aria-hidden="true"
        >
          <span className="half far" style={{ color: paint.colour, rotate: turn + 'deg' }}>
            <span className="mask">
              <span style={{ fontSize: paint.size }}>{paint.far}</span>
            </span>
          </span>
          <span className="half near" style={{ color: paint.colour, rotate: turn + 'deg' }}>
            <span className="mask">
              <span style={{ fontSize: paint.size }}>{paint.near}</span>
            </span>
          </span>
        </div>
      )}
      {stood.map(({ q, left, top, d }, i) => {
        return (
          <div
            className="spot"
            key={(q.who ?? 'gap') + i}
            style={
              {
                left,
                top,
                '--d': d + 'px',
                '--z': Math.round(top),
                '--delay': (q.delay ?? i * 0.13) + 's',
              } as any
            }
          >
            {!q.ghost && <i className="shade" />}
            <div className="stand">
              <Coin
                who={q.who}
                ghost={q.ghost}
                out={q.out}
                size={d}
                mark={q.mark}
                style={q.ghost ? { color: '#f5f6ff' } : undefined}
              />
              {tags[i] && (
                <span className={cx('name', tags[i].under && 'under')} style={tags[i].style}>
                  {tags[i].text}
                </span>
              )}
              {q.say && <span className="say">{q.say}</span>}
            </div>
          </div>
        )
      })}
      {ball &&
        (() => {
          const { left, top, m } = place(ball[0], ball[1])
          return (
            <div className="ballp" style={{ left, top }}>
              <i className="shade" style={{ '--d': '16px' } as any} />
              <img src={A + 'ball.webp'} alt="" style={{ translate: `0 ${-(ball[2] ?? 0) * m}px` }} />
            </div>
          )
        })()}
      {children}
    </div>
  )
}
/** Balls fall across the whole screen. For a win and the Cup, nothing else. */
export const Rain = ({ n: count = 26 }: { n?: number }) => {
  const { play } = useApp()
  return (
    <div className="rain" key={play} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <img
          key={i}
          src={A + 'ball.webp'}
          alt=""
          style={{
            left: `${(i * 37) % 97}%`,
            width: 16 + ((i * 13) % 20),
            animationDelay: ((i * 7) % 11) * 0.12 + 's',
            animationDuration: 1.5 + ((i * 5) % 7) * 0.16 + 's',
          }}
        />
      ))}
    </div>
  )
}

/* ---------- buttons and small controls */
type Press = { onClick?: () => void; to?: string; params?: any }
export const usePress = ({ onClick, to, params }: Press) => {
  const { go } = useApp()
  return () => {
    onClick?.()
    if (to) go(to, params)
  }
}
export function Btn({
  children,
  soft,
  line,
  danger,
  size,
  icon: I,
  notReady,
  busy,
  className,
  style,
  ...press
}: Press & {
  children: ReactNode
  soft?: boolean
  line?: boolean
  danger?: boolean
  size?: 'sm' | 'lg'
  icon?: LucideIcon
  notReady?: boolean
  busy?: boolean
  className?: string
  style?: CSSProperties
}) {
  const f = usePress(press),
    [shake, set] = useState(0)
  return (
    <button
      key={shake}
      type="button"
      className={cx(
        'btn',
        soft && 'soft',
        line && 'line',
        danger && 'danger',
        size,
        shake > 0 && notReady && 'shake',
        busy && 'busy',
        className,
      )}
      style={style}
      data-off={notReady ? '' : undefined}
      aria-disabled={notReady || undefined}
      aria-busy={busy || undefined}
      onClick={() => (notReady ? set(shake + 1) : f())}
    >
      {busy ? <i className="spin" /> : I && <I size={20} strokeWidth={2.3} />}
      {children}
    </button>
  )
}
export const Text = ({ children, bad, ...press }: Press & { children: ReactNode; bad?: boolean }) => (
  <button type="button" className={cx('text', bad && 'bad')} onClick={usePress(press)}>
    {children}
  </button>
)
export const IconBtn = ({
  icon: I,
  label,
  count,
  ...press
}: Press & { icon: LucideIcon; label: string; count?: number }) => (
  <button
    type="button"
    className="ib"
    aria-label={count ? `${label}, ${count}` : label}
    onClick={usePress(press)}
  >
    <I size={22} strokeWidth={2.2} />
    {!!count && <span className="dot">{count}</span>}
  </button>
)
export function Seg({
  items,
  value,
  set,
  fit,
  label = 'View',
}: {
  items: (string | [string, ReactNode])[]
  value?: string
  set?: (v: string) => void
  fit?: boolean
  label?: string
}) {
  const [own, setOwn] = useState(value ?? (Array.isArray(items[0]) ? items[0][0] : (items[0] as string)))
  useEffect(() => {
    if (value !== undefined) setOwn(value)
  }, [value])
  return (
    <div className={cx('seg', fit && 'fit')} role="group" aria-label={label}>
      {items.map((x) => {
        const [k, v] = Array.isArray(x) ? x : [x, x]
        return (
          <button
            type="button"
            key={k}
            aria-pressed={own === k}
            onClick={() => {
              setOwn(k)
              set?.(k)
            }}
          >
            {v}
          </button>
        )
      })}
    </div>
  )
}
export const Chip = ({
  children,
  on,
  icon: I,
  ...press
}: Press & { children: ReactNode; on?: boolean; icon?: LucideIcon }) => (
  <button type="button" className="chip" aria-pressed={!!on} onClick={usePress(press)}>
    {I && <I size={17} strokeWidth={2.3} />}
    {children}
  </button>
)
export const Tag = ({
  children,
  tone,
}: {
  children: ReactNode
  tone?: 'lime' | 'orange' | 'ink' | 'lilac' | 'pink' | 'green' | 'violet'
}) => <span className={cx('tag', tone)}>{children}</span>
export const Switch = ({
  on,
  label,
  set,
}: {
  on?: boolean
  label: string
  set?: (v: boolean) => void
}) => {
  const [v, s] = useState(!!on)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={v}
      aria-label={label}
      className="sw"
      data-on={v ? '' : undefined}
      onClick={() => {
        s(!v)
        set?.(!v)
      }}
    />
  )
}
export const Tick = ({ on, round }: { on?: boolean; round?: boolean }) => (
  <i className={cx('tick', round && 'round')} data-on={on ? '' : undefined} aria-hidden="true">
    {on && <Check size={18} strokeWidth={3.2} />}
  </i>
)
/** In or out. There is no maybe. One press, and it can be changed until the line-up locks. */
export function Reply({
  value,
  set,
  words: w = ['I’m in', 'Can’t'],
}: {
  value?: 'yes' | 'maybe' | 'no'
  set?: (v: any) => void
  words?: string[]
}) {
  const t = useT(),
    [v, s] = useState(value)
  useEffect(() => s(value), [value])
  return (
    <div className="reply" data-set={v} role="group" aria-label="Can you play?">
      {(['yes', 'no'] as const).map((k, i) => (
        <button
          type="button"
          key={k}
          className={k}
          aria-pressed={v === k}
          onClick={() => {
            s(k)
            set?.(k)
          }}
        >
          {v === k && k === 'yes' && <Check size={19} strokeWidth={3.2} />}
          {t(i ? w[w.length - 1] : w[0])}
        </button>
      ))}
    </div>
  )
}

/* ---------- panels, rows, numbers */
export type Tone = 'lime' | 'orange' | 'lilac' | 'pink' | 'violet' | 'green'
export const Panel = ({
  children,
  tone,
  flush,
  tint,
  style,
  className,
  gap,
}: {
  children: ReactNode
  tone?: Tone
  flush?: boolean
  tint?: boolean
  style?: CSSProperties
  className?: string
  gap?: number
}) => (
  <section
    className={cx('panel', tone, flush && 'flush', tint && 'tint', className)}
    style={{ gap, ...style }}
  >
    {children}
  </section>
)
export const Rows = ({ children, bare }: { children: ReactNode; bare?: boolean }) => (
  <div className={cx('rows', bare && 'bare')}>{children}</div>
)
export function Row({
  lead,
  icon: I,
  title,
  note,
  end,
  chev,
  me,
  danger,
  children,
  ...press
}: Press & {
  lead?: ReactNode
  icon?: LucideIcon
  title?: ReactNode
  note?: ReactNode
  end?: ReactNode
  chev?: boolean
  me?: boolean
  danger?: boolean
  children?: ReactNode
}) {
  const f = usePress(press),
    on = !!(press.onClick || press.to),
    El: any = on ? 'button' : 'div'
  return (
    <El className={cx('r', me && 'me')} {...(on ? { type: 'button', onClick: f } : null)}>
      {lead}
      {I && (
        <i className="ico">
          <I size={19} strokeWidth={2.2} />
        </i>
      )}
      <span className="t">
        <b className={danger ? 'bad' : undefined}>{title}</b>
        {note && <small>{note}</small>}
      </span>
      {children}
      {end}
      {(chev ?? !!press.to) && <ChevronRight className="chev" size={20} strokeWidth={2.4} />}
    </El>
  )
}
export const Group = ({
  title,
  note,
  more,
  children,
  ...press
}: Press & { title?: ReactNode; note?: ReactNode; more?: ReactNode; children: ReactNode }) => {
  const f = usePress(press)
  return (
    <section className="group">
      {title && (
        <div className="gt">
          <h2 className="grow" style={{ font: 'inherit' }}>
            {title}
          </h2>
          {more && (
            <button type="button" className="text" onClick={f}>
              {more}
            </button>
          )}
        </div>
      )}
      {children}
      {note && <p className="gn">{note}</p>}
    </section>
  )
}
export const Stat = ({
  label,
  value,
  unit,
  note,
  size = 'md',
  colour,
}: {
  label: ReactNode
  value: ReactNode
  unit?: ReactNode
  note?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  colour?: string
}) => (
  <div className="stat">
    <span className="small q b">{label}</span>
    <span className="row g8" style={{ alignItems: 'baseline' }}>
      <span className={cx('num', size)} style={{ color: colour }}>
        {value}
      </span>
      {unit && <b>{unit}</b>}
    </span>
    {note && <span className="small q">{note}</span>}
  </div>
)
export const Meter = ({ value, colour, h }: { value: number; colour?: string; h?: number }) => (
  <span className="meter" style={{ height: h, '--mc': colour } as any}>
    <i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
  </span>
)
export const Form = ({ of, last = 5 }: { of: (0 | 1)[] | Name; last?: number }) => {
  const f = Array.isArray(of) ? of : D.form[of]
  return (
    <span
      className="form"
      role="img"
      aria-label={f
        .slice(-last)
        .map((x) => (x ? 'won' : 'lost'))
        .join(', ')}
    >
      {f.slice(-last).map((x, i) => (
        <i key={i} className={x ? undefined : 'l'}>
          {x ? 'W' : 'L'}
        </i>
      ))}
    </span>
  )
}
/** Set scores, winners in lime. */
export const Sets = ({
  teams,
  sets,
  size = 34,
  sm,
}: {
  teams: readonly (readonly Name[])[]
  sets: [number, number][]
  size?: number
  sm?: boolean
}) => (
  <div className="sets">
    {teams.map((tm, i) => [
      <Pair key={'p' + i} who={tm} size={size} />,
      <span className="cells" key={'c' + i}>
        {sets.map((s, j) => (
          <i key={j} className={cx('cell', sm && 'sm', s[i] > s[1 - i] ? 'w' : 'l')}>
            {s[i]}
          </i>
        ))}
      </span>,
    ])}
  </div>
)
export function Ticket({
  colour,
  day,
  time,
  note,
  tag,
  who,
  children,
  ...press
}: Press & {
  colour?: 'orange' | 'lilac' | 'pink' | 'green' | 'lime' | 'violet' | 'chalk' | 'night'
  day: string
  time?: string
  note?: ReactNode
  tag?: ReactNode
  who?: Name[]
  children?: ReactNode
}) {
  const f = usePress(press),
    on = !!(press.to || press.onClick),
    inner = (
      <>
        <span className="row between">
          <span className="when">
            <span className="title" style={{ fontSize: 26 }}>
              {day}
            </span>
            {time && <b className="h">{time}</b>}
          </span>
          {tag && (
            <span
              className="tag ink"
              style={{ background: 'var(--on)', color: 'var(--tk, var(--panel))' }}
            >
              {tag}
            </span>
          )}
        </span>
        {note && <span className="small q">{note}</span>}
        {who && (
          <span className="row between">
            <Coins who={who} size={32} on="var(--tk, var(--panel))" />
          </span>
        )}
        {children}
      </>
    )
  return on && !children ? (
    <button type="button" className="ticket" data-c={colour} onClick={f}>
      {inner}
    </button>
  ) : (
    <article className="ticket" data-c={colour}>
      {inner}
    </article>
  )
}
export const Note = ({
  icon: I,
  tone,
  children,
}: {
  icon?: LucideIcon
  tone?: 'lime' | 'orange' | 'err' | 'sky'
  children: ReactNode
}) => (
  <div className={cx('note', tone)} role={tone === 'err' ? 'alert' : undefined}>
    {I && <I size={20} strokeWidth={2.2} />}
    <div className="grow">{children}</div>
  </div>
)

/* ---------- charts. Lines carry their own name at the end; colour belongs to the person. */
export function Lines({
  series,
  h = 170,
  min,
  max,
  labels,
  unit = '',
  hero,
}: {
  series: { who: Name; values: number[] }[]
  h?: number
  min?: number
  max?: number
  labels?: string[]
  unit?: string
  hero?: Name
}) {
  const W = 340,
    all = series.flatMap((s) => s.values),
    lo = min ?? Math.floor(Math.min(...all) / 10) * 10,
    hi = max ?? Math.ceil(Math.max(...all) / 10) * 10,
    len = series[0].values.length,
    X = (i: number) => 6 + (i / (len - 1)) * (W - 74),
    Y = (v: number) => 10 + (1 - (v - lo) / (hi - lo)) * (h - 34)
  const ends = [...series].map((s) => ({ s, y: Y(s.values[len - 1]) })).sort((a, b) => a.y - b.y)
  ends.forEach((e, i) => {
    if (i && e.y - ends[i - 1].y < 17) e.y = ends[i - 1].y + 17
  })
  return (
    <svg
      viewBox={`0 0 ${W} ${h}`}
      width="100%"
      role="img"
      aria-label={series.map((s) => `${n(s.who)} ${s.values[len - 1]}${unit}`).join(', ')}
      style={{ display: 'block', overflow: 'visible' }}
    >
      {[lo, (lo + hi) / 2, hi].map((v) => (
        <g key={v}>
          <line x1="6" x2={W - 68} y1={Y(v)} y2={Y(v)} stroke="var(--line)" />
        </g>
      ))}
      {series.map((s) => (
        <path
          key={s.who}
          d={s.values.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('')}
          fill="none"
          stroke={PEOPLE[s.who].colour}
          strokeWidth={hero === s.who ? 4 : 2.2}
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity={hero && hero !== s.who ? 0.75 : 1}
        />
      ))}
      {ends.map(({ s, y }) => (
        <g key={s.who}>
          <circle
            cx={X(len - 1)}
            cy={Y(s.values[len - 1])}
            r={hero === s.who ? 5.5 : 4}
            fill={PEOPLE[s.who].colour}
            stroke="var(--panel)"
            strokeWidth="2"
          />
          <text x={X(len - 1) + 10} y={y + 4.5} fontSize="13" fontWeight="700" fill="var(--on)">
            {n(s.who)} {s.values[len - 1]}
            {unit}
          </text>
        </g>
      ))}
      {labels &&
        labels.map((l, i) => (
          <text
            key={l}
            x={X((i / (labels.length - 1)) * (len - 1))}
            y={h - 4}
            fontSize="12.5"
            fontWeight="600"
            fill="var(--on-2)"
            textAnchor={i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'}
          >
            {l}
          </text>
        ))}
    </svg>
  )
}
const HEAT = [COLOUR.orange, COLOUR.gridLow, COLOUR.gridEven, COLOUR.gridHigh, COLOUR.lime],
  HEATI = [COLOUR.night, COLOUR.chalk, COLOUR.chalk, COLOUR.night, COLOUR.night]
/** Five steps from losing badly to winning easily, always with the figure in it. */
export const heat = ([w, p]: [number, number]) => {
  const r = rate100(w, p),
    i = !p ? 2 : r < 30 ? 0 : r < 45 ? 1 : r <= 55 ? 2 : r <= 70 ? 3 : 4
  return { background: HEAT[i], color: HEATI[i] }
}
const rate100 = (w: number, p: number) => (p ? (100 * w) / p : 50)

/* ---------- forms */
export const Field = ({
  label,
  value,
  ph,
  help,
  err,
  focus,
  end,
  icon: I,
}: {
  label?: ReactNode
  value?: ReactNode
  ph?: string
  help?: ReactNode
  err?: ReactNode
  focus?: boolean
  end?: ReactNode
  icon?: LucideIcon
}) => (
  <div className="field">
    {label && <span className="lb">{label}</span>}
    <div
      className={cx('inp', focus && 'focus', !!err && 'err')}
      role="textbox"
      tabIndex={0}
      aria-label={typeof label === 'string' ? label : undefined}
      aria-invalid={!!err || undefined}
    >
      {I && <I size={20} strokeWidth={2.2} />}
      <span className="grow cut">{value ?? <span className="ph">{ph}</span>}</span>
      {focus && <i className="caret" />}
      {end}
    </div>
    {err ? (
      <span className="help bad" role="alert">
        {err}
      </span>
    ) : (
      help && <span className="help">{help}</span>
    )}
  </div>
)
export const Select = ({
  label,
  value,
  help,
  icon,
  ...press
}: Press & { label?: ReactNode; value: ReactNode; help?: ReactNode; icon?: LucideIcon }) => {
  const f = usePress(press)
  return (
    <div className="field">
      {label && <span className="lb">{label}</span>}
      <button type="button" className="inp" onClick={f}>
        {icon &&
          (() => {
            const I = icon
            return <I size={20} strokeWidth={2.2} />
          })()}
        <span className="grow cut">{value}</span>
        <ChevronDown size={20} strokeWidth={2.4} />
      </button>
      {help && <span className="help">{help}</span>}
    </div>
  )
}

/* ---------- chat */
export type Msg = {
  by?: Name
  text: ReactNode
  re?: [Name, string]
  reacts?: string[]
  sys?: boolean
  seen?: Name[]
  failed?: boolean
}
export function Talk({ msgs, to }: { msgs: Msg[]; to?: string }) {
  const { go } = useApp()
  return (
    <div className="talk">
      {msgs.map((m, i) =>
        m.sys ? (
          <p className="sys" key={i}>
            {m.text}
          </p>
        ) : (
          <div key={i} className={cx('msg', m.by === ME && 'mine')}>
            {m.by !== ME &&
              (msgs[i + 1]?.by === m.by ? (
                <span style={{ width: 32, flex: 'none' }} />
              ) : (
                <Coin who={m.by} size={32} />
              ))}
            <div>
              {m.by !== ME && msgs[i - 1]?.by !== m.by && <p className="by">{n(m.by!)}</p>}
              <div className="bub" onClick={to ? () => go(to) : undefined}>
                {m.re && (
                  <span className="re">
                    <b>{n(m.re[0])}</b> {m.re[1]}
                  </span>
                )}
                {m.text}
              </div>
              {m.reacts && (
                <div className="reacts">
                  {m.reacts.map((r) => (
                    <span key={r}>{r}</span>
                  ))}
                </div>
              )}
              {m.failed && (
                <p className="by" style={{ paddingTop: 4 }}>
                  <b className="bad">Not sent.</b> Press to try again
                </p>
              )}
              {m.seen && (
                <div className="row g4 end" style={{ paddingTop: 5 }}>
                  {m.seen.map((s) => (
                    <Coin key={s} who={s} size={17} ring={false} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ),
      )}
    </div>
  )
}
export const Composer = ({ value, ph = 'Say something' }: { value?: string; ph?: string }) => {
  const t = useT()
  return (
    <div className="composer">
      <div className="f">
        <span className="grow">{value ?? <span className="q">{t(ph)}</span>}</span>
        <button
          type="button"
          aria-label="Add a reaction"
          style={{ minWidth: 36, minHeight: 36, display: 'grid', placeItems: 'center' }}
        >
          <Smile size={22} strokeWidth={2.1} />
        </button>
      </div>
      <button type="button" className="send" aria-label="Send">
        <Send size={21} strokeWidth={2.3} />
      </button>
    </div>
  )
}

/* ---------- medals. The shape is the family, the colour is how rare it is. */
const SHAPES: Record<string, string> = {
  coin: 'M50 3a47 47 0 1 1 0 94a47 47 0 1 1 0-94z',
  court: 'M20 5h60a12 12 0 0 1 12 12v66a12 12 0 0 1-12 12H20A12 12 0 0 1 8 83V17A12 12 0 0 1 20 5z',
  shield: 'M50 4 90 16v34c0 24-17 38-40 46C27 88 10 74 10 50V16z',
  burst:
    'M50 2l11 11 15-6 5 15 16 3-3 16 8 13-12 11 2 16-16 3-6 15-15-5-13 9-11-12-16 1-2-16-14-8 7-15-7-14 14-8 2-16 16 1z',
  drop: 'M50 3 91 50 50 97 9 50z',
}
export const Medal = ({
  shape = 'coin',
  colour = '#cabaff',
  text,
  icon: I,
  size = 72,
  locked,
}: {
  shape?: keyof typeof SHAPES | string
  colour?: string
  text?: ReactNode
  icon?: LucideIcon
  size?: number
  locked?: boolean
}) => (
  <span
    className={cx('medal', locked && 'locked')}
    style={{ '--m': size + 'px' } as any}
    aria-hidden="true"
  >
    <svg className="sh" viewBox="0 0 100 100">
      <path d={SHAPES[shape]} fill="#0c1240" />
      <path d={SHAPES[shape]} fill={colour} transform="translate(5.5 5.5) scale(.89)" />
      <path
        d={SHAPES[shape]}
        fill="none"
        stroke="#0c1240"
        strokeWidth="2.6"
        transform="translate(12 12) scale(.76)"
      />
    </svg>
    {I ? <I className="gl" strokeWidth={2.4} /> : <b>{text}</b>}
  </span>
)

/* ---------- the shell */
export const TABS: [id: string, label: string, icon: LucideIcon][] = [
  ['home', 'Home', House],
  ['matches', 'Matches', CalendarDays],
  ['cup', 'Cup', Trophy],
  ['stats', 'Stats', ChartNoAxesColumn],
  ['squad', 'Squad', Users],
]
/** A phone on its side: the tabs move to the left edge, solid. */
export function SideTabs({ tab }: { tab: string }) {
  const { p, go } = useApp(),
    t = useT()
  return (
    <nav
      aria-label="Main"
      style={{
        flex: 'none',
        width: p === 'ios' ? 128 : 84,
        padding: p === 'ios' ? '10px 6px 14px 50px' : '10px 6px',
        display: 'flex',
        flexDirection: 'column',
        background: '#0c1240',
        color: '#f5f6ff',
      }}
    >
      {TABS.map(([id, l, I]) => (
        <button
          type="button"
          key={id}
          onClick={() => go(id)}
          aria-current={id === tab ? 'page' : undefined}
          style={{
            flex: 1,
            minHeight: 48,
            display: 'grid',
            placeContent: 'center',
            justifyItems: 'center',
            gap: 3,
            borderRadius: 18,
            fontSize: 12,
            fontWeight: 700,
            background: id === tab ? '#d8ff3e' : undefined,
            color: id === tab ? '#0c1240' : '#d5dcff',
          }}
        >
          <I size={21} strokeWidth={2.2} />
          {t(l)}
        </button>
      ))}
    </nav>
  )
}
/** Someone who hasn’t played yet: their tabs lead to the first-match pages, and the sidebar shows only what they have. */
export type Fresh = { to: Record<string, string>; name: string; who?: Name }
export function Tabs({
  tab,
  counts = {},
  fresh,
}: {
  tab?: string
  counts?: Record<string, number>
  fresh?: Fresh
}) {
  const { p, s, go } = useApp(),
    t = useT(),
    rail = p === 'android' && s !== 'phone'
  return (
    <nav className={cx('tabs', p !== 'android' && 'glass')} aria-label="Main">
      {rail && (
        <span className="rail-top">
          <img src={A + 'brand/racket-on-dark.svg'} alt="" />
        </span>
      )}
      {TABS.map(([id, l, I]) => (
        <button
          type="button"
          key={id}
          aria-current={tab === id ? 'page' : undefined}
          onClick={() => go(fresh?.to[id] ?? id)}
        >
          <i>
            <I size={p === 'android' ? 23 : 22} strokeWidth={2.2} />
            {!!counts[id] && <span className="dot">{counts[id]}</span>}
          </i>
          <span>{t(l)}</span>
        </button>
      ))}
    </nav>
  )
}
function Sidebar({
  tab,
  counts = {},
  fresh,
}: {
  tab?: string
  counts?: Record<string, number>
  fresh?: Fresh
}) {
  const { go } = useApp(),
    t = useT()
  return (
    <nav className="side" aria-label="Main">
      <img className="logo" src={A + 'brand/wordmark-line-on-dark.svg'} alt="Padel Riot" />
      {TABS.map(([id, l, I], i) => (
        <button
          type="button"
          className="nav"
          key={id}
          aria-current={tab === id ? 'page' : undefined}
          onClick={() => go(fresh?.to[id] ?? id)}
        >
          <I size={20} strokeWidth={2.2} />
          {t(l)}
          {counts[id] ? <span className="dot">{counts[id]}</span> : <kbd>{i + 1}</kbd>}
        </button>
      ))}
      <span className="grow" />
      <p className="tiny" style={{ color: '#bdc5e8', padding: '0 12px 4px' }}>
        {t('Your squads')}
      </p>
      <button type="button" className="sq" aria-current="true" onClick={() => go('squads')}>
        <i style={{ background: '#d8ff3e' }}>T</i>
        <span className="cut">The Thursday Club</span>
      </button>
      {!fresh && (
        <button type="button" className="sq" onClick={() => go('squads')}>
          <i style={{ background: '#ff9ccb' }}>L</i>
          <span className="cut">Lunch Smashers</span>
        </button>
      )}
      <button type="button" className="sq" onClick={() => go('account')} style={{ marginTop: 6 }}>
        <Coin who={fresh?.who ?? ME} size={30} />
        <span className="cut">{fresh?.name ?? 'Maya'}</span>
      </button>
    </nav>
  )
}
const Status = () => {
  const { p, s } = useApp()
  return (
    <div className="status" aria-hidden="true">
      <span>18:42</span>
      <span className="row g8">
        <Wifi size={16} strokeWidth={2.8} style={{ height: 16 }} />
        <svg viewBox="0 0 26 13" width="26" fill="none">
          <rect
            x=".75"
            y=".75"
            width="21.5"
            height="11.5"
            rx="3.4"
            stroke="currentColor"
            strokeWidth="1.5"
            opacity=".55"
          />
          <rect x="2.6" y="2.6" width="15" height="7.8" rx="1.8" fill="currentColor" />
          <path
            d="M24 4.4v4.2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity=".6"
          />
        </svg>
      </span>
    </div>
  )
}
export type PageProps = {
  sky?: Sky
  keep?: boolean
  tab?: string
  nav?: boolean
  title?: ReactNode
  squad?: boolean
  back?: boolean | string
  close?: boolean
  actions?: ReactNode
  dock?: ReactNode
  plate?: boolean
  foot?: ReactNode
  aside?: ReactNode
  counts?: Record<string, number>
  over?: ReactNode
  children?: ReactNode
  pad?: boolean
  hs?: number
  bodyStyle?: CSSProperties
  bar?: boolean
  fresh?: Fresh
}
/** How far something has slid under the header, from 0 at the top to 1 once the glass is fully there. */
export const under = (e: UIEvent<HTMLElement>, on = '.app') => {
  const el = e.currentTarget,
    // Two panes side by side share one header, so whichever has gone furthest decides.
    all = el.classList.contains('slides') ? [...el.parentElement!.querySelectorAll('.slides')] : [el],
    far = Math.max(...all.map((x) => x.scrollTop))
  if (e.target === el)
    el.closest<HTMLElement>(on)?.style.setProperty('--under', String(Math.min(1, far / GLASS.over)))
}
/** The header’s own height, so the page can start below it and still scroll behind it. */
function useHeights(on: boolean, set: (box: HTMLElement) => Record<string, number>, again?: unknown) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!on || !el) return
    const fit = () => {
      for (const [k, v] of Object.entries(set(el))) el.style.setProperty(k, v + 'px')
    }
    fit()
    const o = new ResizeObserver(fit)
    for (const x of el.querySelectorAll('.status, .topbar, .sh, .main, .main > .dock')) o.observe(x)
    return () => o.disconnect()
  }, [on, again])
  return box
}
const tall = (el: HTMLElement, q: string) => el.querySelector<HTMLElement>(q)?.offsetHeight ?? 0
/**
 * A whole screen. `sky` is the colour of the moment, `keep` holds that colour at night too (reveals and results only).
 * `dock` is the one next thing to do. `aside` is a second pane and appears from tablet up. `over` is a sheet, dialog, menu or toast.
 */
export function Page({
  sky = 'page',
  keep,
  tab,
  nav = true,
  title,
  squad,
  back,
  close,
  actions,
  dock,
  plate,
  foot,
  aside,
  counts = { matches: 1 },
  over,
  children,
  pad = true,
  hs = 1,
  bodyStyle,
  bar = true,
  fresh,
}: PageProps) {
  const app = useApp(),
    tt = useT(),
    { p, s, t, still, ts, lang } = app,
    desk = p === 'web' && s === 'wide',
    rail = p === 'android' && s !== 'phone',
    bottom = nav && s === 'phone',
    topTabs = nav && !desk && !rail && s !== 'phone'
  const native = p !== 'web',
    box = useHeights(
      true,
      (el) => ({
        ...(native && { '--st': tall(el, '.status'), '--bar': tall(el, '.topbar') }),
        '--dock': dock
          ? tall(el, '.main') - el.querySelector<HTMLElement>('.main > .dock')!.offsetTop
          : 0,
      }),
      [bar, ts, s, !!dock].join(),
    ),
    pane = native && <i className="pane" />
  // Coming back lands where you were, with the glass already there.
  useLayoutEffect(() => {
    const el = box.current?.querySelector<HTMLElement>('.main > .scroll'),
      y = app.spot?.current[app.depth ?? 0]
    if (!el || !y) return
    el.scrollTop = y
    if (native) box.current!.style.setProperty('--under', String(Math.min(1, el.scrollTop / GLASS.over)))
  }, [])
  const b = () => (typeof back === 'string' ? app.go(back) : app.back())
  const tabs = nav && !desk && <Tabs tab={tab} counts={counts} fresh={fresh} />
  const dark = sky === 'violet' || sky === 'night' || t === 'night'
  return (
    <SkyContext value={{ sky, keep }}>
      <div
        ref={box}
        className={cx('app', !!over && 'has-sheet')}
        data-under={native ? '' : undefined}
        lang={lang}
        data-p={p}
        data-s={s}
        data-t={t}
        data-sky={sky}
        data-keep={keep ? '' : undefined}
        data-still={still ? '' : undefined}
        data-big={ts > 1.2 ? '' : undefined}
        style={{ '--ts': ts, '--hs': hs } as any}
      >
        <Status />
        {topTabs && tabs}
        <div className="shell">
          {p === 'ios' && pane}
          {desk && nav && <Sidebar tab={tab} counts={counts} fresh={fresh} />}
          {rail && nav && tabs}
          <div className={cx('main', bottom && 'has-tabs')}>
            {p === 'android' && pane}
            {bar && (
              <header
                className="topbar"
                style={topTabs ? { paddingTop: p === 'web' ? 6 : 4 } : undefined}
              >
                {back && (
                  <button type="button" className="ib" aria-label="Back" onClick={b}>
                    {p === 'android' ? (
                      <ArrowLeft size={24} strokeWidth={2.2} />
                    ) : (
                      <ChevronLeft size={25} strokeWidth={2.5} />
                    )}
                  </button>
                )}
                {close && (
                  <button type="button" className="ib" aria-label="Close" onClick={() => app.back()}>
                    <X size={23} strokeWidth={2.4} />
                  </button>
                )}
                {squad ? (
                  <button type="button" className="where" onClick={() => app.go('squads')}>
                    <img src={A + `brand/racket-on-${dark ? 'dark' : 'light'}.svg`} alt="Padel Riot" />
                    {!topTabs && (
                      <span className="cut">
                        <b className="cut">The Thursday Club</b>
                      </span>
                    )}
                    {!topTabs && (
                      <ChevronDown
                        size={18}
                        strokeWidth={2.6}
                        style={{ marginLeft: -5, flex: 'none' }}
                      />
                    )}
                  </button>
                ) : (
                  <span className="ttl cut">
                    {!topTabs || !nav ? (typeof title === 'string' ? tt(title) : title) : ''}
                  </span>
                )}
                {actions}
              </header>
            )}
            <div
              className="scroll"
              onScroll={(e) => {
                if (native) under(e, '.app')
                if (app.spot && e.target === e.currentTarget)
                  app.spot.current[app.depth ?? 0] = e.currentTarget.scrollTop
              }}
            >
              <main
                className={cx('body', bottom && 'bar-under', dock && 'dock-under')}
                style={{ ...(pad ? null : { padding: 0 }), ...bodyStyle }}
              >
                {children}
              </main>
            </div>
            {foot}
            {dock && <div className={cx('dock', plate && 'plate')}>{dock}</div>}
            {bottom && tabs}
          </div>
          {aside && s !== 'phone' && (
            <aside className="aside" style={topTabs ? { paddingTop: 58 } : { paddingTop: 'var(--pad)' }}>
              <div className="in">{aside}</div>
            </aside>
          )}
        </div>
        {over && <>{over}</>}
        {(s !== 'phone' || p !== 'android' || true) && <i className="home-ind" />}
      </div>
    </SkyContext>
  )
}
/** Phone: a bottom sheet. Tablet and desktop: a centred window, or a side pane with `side`. */
export function Sheet({
  title,
  children,
  foot,
  full,
  side,
  close = true,
  lead,
}: {
  title?: ReactNode
  children?: ReactNode
  foot?: ReactNode
  full?: boolean
  side?: boolean
  close?: boolean
  lead?: ReactNode
}) {
  const { back, p, ts } = useApp(),
    native = p !== 'web',
    box = useHeights(
      native,
      (el) => ({
        '--sh': tall(el, '.sh') && el.querySelector<HTMLElement>('.sh')!.offsetTop + tall(el, '.sh'),
      }),
      ts,
    )
  return (
    <>
      <div className="veil" onClick={back} />
      <div
        ref={box}
        className={cx('sheet', full && 'full', side && 'side')}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
      >
        <i className="grab" />
        {native && <i className="pane" />}
        {(title || close) && (
          <div className="sh">
            {lead}
            <h2 className="h">{title}</h2>
            {close && (
              <button type="button" className="ib" aria-label="Close" onClick={back}>
                <X size={21} strokeWidth={2.4} />
              </button>
            )}
          </div>
        )}
        <div className="sb" onScroll={native ? (e) => under(e, '.sheet') : undefined}>
          {children}
        </div>
        {foot && <div className="sf">{foot}</div>}
      </div>
    </>
  )
}
export const Alert = ({
  title,
  children,
  acts,
}: {
  title: ReactNode
  children?: ReactNode
  acts: ReactNode
}) => {
  const { back } = useApp()
  return (
    <>
      <div className="veil" onClick={back} />
      <div className="alert" role="alertdialog" aria-modal="true">
        <h2 className="h" style={{ fontSize: 20 }}>
          {title}
        </h2>
        {children && <div style={{ color: 'var(--on-2)' }}>{children}</div>}
        <div className="acts">{acts}</div>
      </div>
    </>
  )
}
export const Menu = ({
  items,
  style,
}: {
  items: (({ icon?: LucideIcon; text: ReactNode; on?: boolean; danger?: boolean } & Press) | null)[]
  style?: CSSProperties
}) => {
  const { back, go } = useApp()
  return (
    <>
      <div className="veil" style={{ background: 'rgba(4,6,28,.35)' }} onClick={back} />
      <div className="menu" role="menu" style={style}>
        {items.map((m, i) =>
          m ? (
            <button
              type="button"
              role="menuitem"
              aria-checked={m.on}
              key={i}
              onClick={() => {
                m.onClick?.()
                if (m.to) go(m.to, m.params)
                else back()
              }}
              className={m.danger ? 'bad' : undefined}
            >
              {m.icon &&
                (() => {
                  const I = m.icon
                  return <I size={20} strokeWidth={2.2} />
                })()}
              <span className="grow">{m.text}</span>
              {m.on && <Check size={19} strokeWidth={3} />}
            </button>
          ) : (
            <hr className="hr" key={i} style={{ margin: '5px 10px' }} />
          ),
        )}
      </div>
    </>
  )
}
export const Toast = ({ children, act, ...press }: Press & { children: ReactNode; act?: string }) => {
  const f = usePress(press)
  return (
    <div className="toast" role="status">
      <span className="grow">{children}</span>
      {act && (
        <button type="button" onClick={f}>
          {act}
        </button>
      )}
    </div>
  )
}
export const Empty = ({
  art,
  title,
  children,
  act,
}: {
  art?: ReactNode
  title: ReactNode
  children?: ReactNode
  act?: ReactNode
}) => (
  <div className="col g16" style={{ padding: '8px 0' }}>
    {art}
    <h2 className="scene" style={{ fontSize: 'calc(38px * var(--hs,1))' }}>
      {title}
    </h2>
    {children && <p className="lead q">{children}</p>}
    {act}
  </div>
)
