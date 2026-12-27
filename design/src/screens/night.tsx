/* The match, the two draws, predictions and the chat. One night, from the first yes to the last excuse. */
import {
  Bell,
  BellOff,
  Ban,
  CalendarClock,
  Check,
  CircleHelp,
  Clock,
  CloudOff,
  CornerUpLeft,
  Download,
  Ellipsis,
  ExternalLink,
  Flag,
  GripVertical,
  History,
  Hourglass,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  MessageCircleOff,
  Moon,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Scale,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  Smile,
  Trash2,
  Trophy,
  UserRoundX,
  Users,
  Volume2,
  VolumeX,
  X,
  ArrowLeftRight,
  ArrowDown,
  CircleDot,
  Copy,
} from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  A,
  Alert,
  Btn,
  Chip,
  Coin,
  Coins,
  Court,
  CORNERS,
  Form,
  Group,
  IconBtn,
  Menu,
  Note,
  Page,
  Pair,
  Panel,
  Row,
  Rows,
  seats,
  Seg,
  Sets,
  Sheet as KitSheet,
  Switch,
  Tag,
  Text,
  Tick,
  Toast,
  useApp,
  usePress,
  useT,
  WIDE,
  type Seat,
  letters,
  Under,
} from '../kit'
import { D, ME, n, NIGHT, PEOPLE, type Name } from '../data'
import type { Section } from '../registry'
import anchors from '../../assets/court/anchors.json'

/** A side pane on anything wide, a bottom sheet on a phone, and long lists scroll instead of squashing. */
const Sheet = ({ side, children, ...x }: Parameters<typeof KitSheet>[0]) => {
  const { s } = useApp()
  return (
    <KitSheet {...x} side={side && s !== 'phone'}>
      <div className="col g16" style={{ flex: 'none' }}>
        {children}
      </div>
    </KitSheet>
  )
}

const WHEN = NIGHT.day + ', ' + NIGHT.time
/** Matches in a row since each last sat out. Liv's six is the story's number. */
const RUN: Record<string, number> = {
  liv: 6,
  jay: 4,
  maya: 3,
  finn: 2,
  zoe: 1,
  nico: 2,
  max: 1,
  ruby: 0,
  alba: 1,
}

const Css = () => (
  <style>{`
@keyframes nt-hop{0%,100%{transform:none}12%{transform:scale(1.12,.86)}50%{transform:translateY(var(--up,-46px)) scale(.97,1.04)}88%{transform:scale(1.12,.86)}}
@keyframes nt-in{0%{transform:translateY(-70vh)}62%{transform:none}72%{transform:scale(1.16,.82)}86%{transform:translateY(-9px)}100%{transform:none}}
@keyframes nt-count{0%{transform:scale(1.9);opacity:0}26%{transform:scale(.94);opacity:1}40%{transform:none}84%{transform:none;opacity:1}100%{transform:scale(.86);opacity:.25}}
@keyframes nt-ring{from{transform:scale(.7);opacity:.9}to{transform:scale(1.7);opacity:0}}
@keyframes nt-swap{from{transform:translateY(40%);opacity:0}}
@keyframes nt-pulse{50%{opacity:.35}}
@keyframes nt-hover{50%{transform:translateY(-9px)}}
@keyframes nt-bub{from{transform:translateY(16px) scale(.9);opacity:0}}
.nt-in{animation:nt-in .72s both;animation-delay:var(--w,0s)}
.nt-hop{animation:nt-hop var(--ms,.42s) both}
.nt-count{animation:nt-count .77s both}
.nt-ring{animation:nt-ring .55s ease-out both}
.nt-swap{animation:nt-swap .22s cubic-bezier(.2,.8,.2,1) both}
.nt-pulse{animation:nt-pulse .56s ease-in-out infinite}
.nt-hover{animation:nt-hover .5s ease-in-out infinite}
.nt-bub{animation:nt-bub .34s cubic-bezier(.3,1.5,.4,1) both}
.nt-paused *{animation-play-state:paused!important}
.app .nt-say::placeholder{color:inherit;opacity:.72}
.app .nt-drag{touch-action:none;cursor:grab}
.app .nt-drag:active{cursor:grabbing}
`}</style>
)

/* ================================================================ the show
   One clock for both draws, started by the server when the draw is saved. Every phone works out how far in it is
   and joins there, so a room full of phones lands together. The result exists before the first beat. */
const BEAT = 770,
  IN = BEAT * 3
const REST = { safe: [3300, 4140, 4960], last: 5460, end: 7650 }
const TEAM = { first: 3480, second: 4730, hop: 4900, hold: 6280, end: 7050 }
type Cue = 'count' | 'land' | 'tick' | 'hold' | 'end'

let audio: AudioContext | undefined
/** Made on the device from plain tones. Off until somebody turns it on. */
function sound(kind: Cue, k = 0) {
  if (!audio) return
  const a = audio,
    now = a.currentTime,
    note = (
      hz: number,
      to: number,
      vol: number,
      len: number,
      wait = 0,
      type: OscillatorType = 'sine',
    ) => {
      const o = a.createOscillator(),
        g = a.createGain(),
        s = now + wait
      o.type = type
      o.frequency.setValueAtTime(hz, s)
      o.frequency.exponentialRampToValueAtTime(to, s + len * 0.8)
      g.gain.setValueAtTime(0.0001, s)
      g.gain.exponentialRampToValueAtTime(vol, s + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, s + len)
      o.connect(g).connect(a.destination)
      o.start(s)
      o.stop(s + len + 0.05)
    }
  if (kind === 'tick') note(860 + 30 * k, 520, 0.03, 0.06, 0, 'triangle')
  if (kind === 'count') {
    note(170, 52, 0.17, 0.3)
    note(320 + 70 * k, 320 + 70 * k, 0.07, 0.28, 0.03)
  }
  if (kind === 'land') {
    note(210, 48, 0.18, 0.28)
    note(610, 600, 0.05, 0.24, 0.05)
  }
  if (kind === 'hold')
    for (let i = 0; i < 6; i++)
      note(210 * 2 ** (i / 6), 260 * 2 ** (i / 6), 0.03, 0.22, i * 0.12, 'triangle')
  if (kind === 'end') {
    note(120, 44, 0.2, 0.5)
    ;[262, 330, 392, 523, 659].forEach((f, i) =>
      note(f, f, 0.07, 0.9, 0.05 * i, i % 2 ? 'sine' : 'triangle'),
    )
  }
}
function useShow(
  end: number,
  cues: [number, Cue, number?][],
  at?: number,
  held?: boolean,
  stopped?: boolean,
) {
  const { still } = useApp(),
    frozen = held || still,
    [t, set] = useState(frozen ? (at ?? end) : (at ?? 0)),
    [run, go] = useState(!frozen && t < end),
    [fresh, touched] = useState(!!held && !stopped),
    [loud, setLoud] = useState(false),
    ear = useRef(false)
  ear.current = loud
  useEffect(() => {
    if (!run) return
    const zero = performance.now() - t
    let id = 0,
      prev = t - 1,
      drawn = -99
    const tick = (now: number) => {
      const x = Math.min(end, now - zero)
      if (ear.current && !document.hidden)
        for (const [c, k, i] of cues) if (c > prev && c <= x && x - c < 140) sound(k, i)
      prev = x
      if (x - drawn > 28 || x >= end) {
        drawn = x
        set(x)
      }
      if (x < end) id = requestAnimationFrame(tick)
      else go(false)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [run])
  return {
    t,
    run: run || fresh,
    loud,
    done: t >= end,
    pause: () => {
      touched(false)
      go(fresh ? false : !run)
    },
    skip: () => {
      touched(false)
      go(false)
      set(end)
      if (ear.current) sound('end')
    },
    replay: () => {
      set(0)
      go(false)
      setTimeout(() => go(true), 30)
    },
    hear: () => {
      if (!loud) {
        try {
          audio ??= new AudioContext()
          void audio.resume()
        } catch {}
      }
      setLoud(!loud)
    },
  }
}
/** The size of whatever is left between the headline and the buttons. */
function useBox() {
  const ref = useRef<HTMLDivElement>(null),
    [b, set] = useState({ w: 361, h: 440 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const f = () => set({ w: el.clientWidth, h: el.clientHeight })
    f()
    const o = new ResizeObserver(f)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return [ref, b] as const
}

type Plate = { w: number; h: number; feet: number[] }
type Set3 = {
  x: number
  y: number
  w: number
  view: 'tall' | 'corner'
  turf: string
  light: 'day' | 'night'
}
const plateOf = (c: Set3) => (anchors as any)[`${c.view}-${c.turf}-${c.light}`] as Plate
/** A spot on a court, measured from the middle of the stage. `m` is one metre there, in pixels. */
function spot(c: Set3, x: number, z: number) {
  const p = plateOf(c),
    H = p.feet,
    f = (a: number, b: number) => {
      const k = H[6] * a + H[7] * b + H[8]
      return [(H[0] * a + H[1] * b + H[2]) / k, (H[3] * a + H[4] * b + H[5]) / k]
    },
    h = (c.w * p.h) / p.w,
    [fx, fy] = f(x, z),
    [gx] = c.view === 'tall' ? f(x + 1, z) : f(x, z + 1)
  return { x: c.x + (fx - 0.5) * c.w, y: c.y + (fy - 0.5) * h, m: Math.abs(gx - fx) * c.w }
}
const MOVE = 'cubic-bezier(.3,1.25,.4,1)',
  at0: CSSProperties = { position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 }
const Ground = ({ c, dim = 1 }: { c: Set3; dim?: number }) => {
  const p = plateOf(c),
    h = (600 * p.h) / p.w
  return (
    <div
      style={{
        ...at0,
        transform: `translate(${c.x}px,${c.y}px) scale(${c.w / 600})`,
        transition: `transform .62s ${MOVE}`,
        zIndex: 1,
      }}
    >
      <img
        src={`${A}court/${c.view}-${c.turf}-${c.light}.webp`}
        alt=""
        style={{
          position: 'absolute',
          width: 600,
          left: -300,
          top: -h / 2,
          opacity: dim,
          transition: 'opacity .3s',
        }}
      />
    </div>
  )
}
/** A person anywhere on the stage. Position, size and hop are separate so they can overlap. */
const Flyer = ({
  who,
  x,
  y,
  size,
  z = 5,
  tag = true,
  lit,
  safe,
  run,
  hop,
  up = 46,
  ms = 420,
  wait,
  enter,
  float,
  quiet,
}: {
  who: Name
  x: number
  y: number
  size: number
  z?: number
  tag?: boolean | 'top'
  lit?: boolean
  safe?: boolean
  run?: number
  hop?: number | string
  up?: number
  ms?: number
  wait?: number
  enter?: boolean
  float?: boolean
  quiet?: boolean
}) => (
  <div
    style={{
      ...at0,
      transform: `translate(${x}px,${y}px)`,
      transition: `transform ${ms}ms ${MOVE}`,
      zIndex: z,
    }}
  >
    <div className={enter ? 'nt-in' : undefined} style={{ '--w': (wait ?? 0) + 's' } as any}>
      <div
        key={hop}
        className={hop ? 'nt-hop' : undefined}
        style={{ '--up': -up + 'px', '--ms': ms + 'ms' } as any}
      >
        <div className={float ? 'nt-hover' : undefined}>
          <div
            style={{
              transform: `scale(${size / 100})`,
              transition: `transform ${ms}ms ${MOVE}`,
              opacity: quiet ? 0.5 : 1,
            }}
          >
            <Coin
              who={who}
              size={100}
              style={{
                position: 'absolute',
                left: -50,
                top: -50,
                outline: lit ? '7px solid #d8ff3e' : undefined,
                outlineOffset: 7,
              }}
            />
          </div>
          {tag && (
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: tag === 'top' ? -size / 2 - 30 : size / 2 + 6,
                transform: 'translateX(-50%)',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '3px 9px 4px',
                borderRadius: 9,
                whiteSpace: 'nowrap',
                font: "700 14px/1.25 'DM Sans'",
                background: safe || lit ? '#d8ff3e' : '#080d33',
                color: safe || lit ? '#0c1240' : '#f5f6ff',
              }}
            >
              {safe && <Check size={14} strokeWidth={3.4} />}
              {n(who)}
              {run !== undefined && (
                <b style={{ font: '400 16px/1 Anton', color: safe || lit ? '#0c1240' : '#d8ff3e' }}>
                  {run}
                </b>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  </div>
)
const Gap = ({ x, y, size, hot }: { x: number; y: number; size: number; hot?: boolean }) => (
  <div
    style={{
      ...at0,
      transform: `translate(${x}px,${y}px)`,
      transition: `transform .62s ${MOVE}`,
      zIndex: 3,
    }}
  >
    <i
      className={hot ? 'nt-pulse' : undefined}
      style={{
        position: 'absolute',
        width: size,
        height: size,
        left: -size / 2,
        top: -size / 2,
        borderRadius: '50%',
        border: `${Math.max(2, size / 22)}px dashed ${hot ? '#d8ff3e' : '#f5f6ff'}`,
        opacity: hot ? 1 : 0.8,
        display: 'grid',
        placeItems: 'center',
        font: `400 ${size * 0.5}px/1 Anton`,
        color: hot ? '#d8ff3e' : '#f5f6ff',
      }}
    >
      ?
    </i>
  </div>
)
const Big = ({
  children,
  size,
  x = 0,
  y = 0,
  cls,
  colour = '#f5f6ff',
}: {
  children: ReactNode
  size: number
  x?: number
  y?: number
  cls?: string
  colour?: string
}) => (
  <div style={{ ...at0, transform: `translate(${x}px,${y}px)`, zIndex: 9 }}>
    <div style={{ position: 'absolute', transform: 'translate(-50%,-50%)' }}>
      <div
        key={String(children)}
        className={cls}
        style={{ font: `400 ${size}px/1.1 Anton`, color: colour }}
      >
        {children}
      </div>
    </div>
  </div>
)
const Bench = ({ x, y, w }: { x: number; y: number; w: number }) => (
  <svg
    viewBox="0 0 120 40"
    width={w}
    style={{
      position: 'absolute',
      left: `calc(50% + ${x - w / 2}px)`,
      top: `calc(50% + ${y}px)`,
      zIndex: 4,
    }}
    aria-hidden="true"
  >
    <path d="M4 4h112v11H4z" fill="#f5f6ff" />
    <path d="M16 15h9v24h-9zM95 15h9v24h-9z" fill="#8d99cc" />
  </svg>
)

/** Four abreast on the net: chosen, but on nobody’s side yet. The sit-out ends here and the team draw starts here. */
const LINE: [number, number][] = [
  [-4.5, 0],
  [-1.5, 0],
  [1.5, 0],
  [4.5, 0],
]
type Show = ReturnType<typeof useShow>
/** The frame round either draw: sound, pause, progress, skip, then replay and what to do next. */
function Stage({
  show,
  sky,
  head,
  line,
  label,
  end,
  children,
  done,
  by = true,
  note,
}: {
  show: Show
  sky: 'night' | 'violet'
  head: ReactNode
  line?: ReactNode
  label: string
  end: number
  children: (b: { w: number; h: number }) => ReactNode
  done: ReactNode
  by?: ReactNode
  note?: ReactNode
}) {
  const { s, ts } = useApp(),
    t = useT(),
    [box, b] = useBox(),
    phone = s === 'phone'
  return (
    <Page
      sky={sky}
      keep
      nav={false}
      close
      bodyStyle={{
        paddingBottom: phone ? (ts > 1.2 && show.done ? 244 : 190) : 104,
        height: '100%',
        gap: 4,
      }}
      actions={
        <>
          <IconBtn
            icon={show.loud ? Volume2 : VolumeX}
            label={show.loud ? t('Sound on') : t('Sound off')}
            onClick={show.hear}
          />
          {show.done ? (
            <IconBtn icon={RotateCcw} label={t('Watch it again')} onClick={show.replay} />
          ) : (
            <IconBtn
              icon={show.run ? Pause : Play}
              label={show.run ? t('Pause') : t('Carry on')}
              onClick={show.pause}
            />
          )}
        </>
      }
      dock={
        <div
          className="col g8"
          style={{
            width: '100%',
            minHeight: phone ? 140 : 64,
            justifyContent: 'flex-end',
            alignItems: phone ? 'stretch' : 'center',
          }}
        >
          {show.done ? (
            <>
              {by && (
                <p className="small c" style={{ color: 'var(--ink-2)', paddingBottom: 2 }}>
                  {by === true ? t('Maya drew this at 18:42. It can’t be drawn again.') : by}
                </p>
              )}
              <div
                className={phone ? 'col g8' : 'row mid'}
                style={phone ? undefined : { width: '100%' }}
              >
                {done}
              </div>
            </>
          ) : (
            <>
              <div
                role="progressbar"
                aria-label={label}
                aria-valuenow={Math.round((100 * show.t) / end)}
                style={{
                  height: 6,
                  borderRadius: 3,
                  background: 'color-mix(in srgb,var(--ink) 22%,transparent)',
                  overflow: 'hidden',
                  width: phone ? '100%' : 420,
                  marginBottom: 8,
                }}
              >
                <i
                  style={{
                    display: 'block',
                    height: '100%',
                    borderRadius: 3,
                    background: 'var(--lime)',
                    transformOrigin: '0 0',
                    transform: `scaleX(${show.t / end})`,
                  }}
                />
              </div>
              <Btn soft onClick={show.skip}>
                {t('Skip to the end')}
              </Btn>
            </>
          )}
        </div>
      }
    >
      <Css />
      <div
        className="col g4 c"
        style={{
          alignItems: 'center',
          justifyContent: 'flex-end',
          minHeight: `calc(${phone ? 128 : 116}px * var(--ts))`,
          flex: 'none',
        }}
      >
        <h1 className="scene nt-swap" key={String(head)}>
          {head}
        </h1>
        <p className="lead" style={{ color: 'var(--ink-2)', minHeight: '1.4em' }}>
          {line}
        </p>
      </div>
      <div
        ref={box}
        className={!show.run && !show.done ? 'nt-paused' : undefined}
        data-wide-ok=""
        style={{ position: 'relative', flex: 1, minHeight: 0 }}
        aria-hidden="true"
      >
        {children(b)}
        {note}
      </div>
      <p
        role="status"
        style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}
      >
        {show.done ? head : t('The draw is running')}
      </p>
    </Page>
  )
}

/* ---------------------------------------------------------------- who sits out */
type RestP = {
  how?: 'rotation' | 'random'
  at?: number
  held?: boolean
  stopped?: boolean
  all?: Name[]
  four?: Name[]
  view?: 'maya' | 'liv'
  replay?: boolean
  reduced?: boolean
  join?: boolean
}
function DrawRest({
  how = 'rotation',
  at,
  held,
  stopped,
  all = ['maya', 'jay', 'liv', 'zoe', 'finn'],
  four = ['zoe', 'finn', 'maya', 'jay'],
  view = 'maya',
  replay,
  reduced,
  join,
}: RestP) {
  const t = useT(),
    { s } = useApp(),
    wide = s === 'wide',
    two = four.length === 8,
    plan = two ? [3, 2, 2] : [1, 1, 1]
  const cues: [number, Cue, number?][] = [
    [1, 'count', 0],
    [BEAT, 'count', 1],
    [BEAT * 2, 'count', 2],
    ...REST.safe.map((x) => [x, 'land'] as [number, Cue]),
    [REST.end - 815, 'hold'],
    [REST.end, 'end'],
    ...Array.from(
      { length: 20 },
      (_, i) => [IN + 125 + i * 124, 'tick', i % 6] as [number, Cue, number],
    ),
  ]
  const show = useShow(REST.end, cues, reduced ? REST.end : at, held || reduced, stopped),
    x = show.t,
    off = all.filter((w) => !four.includes(w)),
    me: Name = view
  const landed = REST.safe.filter((k) => x >= k).length,
    safe = show.done ? four.length : plan.slice(0, landed).reduce((a, b) => a + b, 0),
    left = four.length - safe,
    next = four.slice(safe, safe + (plan[landed] ?? 1)),
    last = x >= REST.last && !show.done
  const ringed = all.filter((w) => !four.slice(0, safe).includes(w)),
    soon = REST.safe[landed]
  const lit =
    x < IN || show.done
      ? null
      : last
        ? ringed[Math.floor((x - REST.last) / (x > REST.last + 1100 ? 280 : 151)) % ringed.length]
        : landed < 3 && x > soon - 260
          ? next[0]
          : ringed[Math.floor(x / 113) % ringed.length]
  const done = show.done,
    just = safe ? four[safe - 1] : null,
    out = off[0],
    count = x < IN ? 3 - Math.floor(x / BEAT) : 0
  const run = (w: Name) => (how === 'rotation' ? RUN[w] : undefined),
    word = (k: number) =>
      [
        t('No'),
        t('One'),
        t('Two'),
        t('Three'),
        t('Four'),
        t('Five'),
        t('Six'),
        t('Seven'),
        t('Eight'),
        t('Nine'),
      ][k]
  const head = done
    ? off.length > 1
      ? t('{0} are up first next time.', off.map(n).join(' & '))
      : out === me
        ? t('You’re resting. Feet up.')
        : t('{0}. Feet up.', n(out))
    : count
      ? t('{0} of you. {1} places.', word(all.length), word(four.length))
      : last
        ? ringed.length === 2
          ? t('{0} or {1}?', ...ringed.map((w) => (w === me ? t('You') : n(w))))
          : t('One place left.')
        : landed
          ? just === me
            ? t('You’re safe.')
            : two
              ? t('{0} places left.', word(left))
              : t('{0}’s safe.', n(just!))
          : how === 'rotation'
            ? t('Longest run sits down.')
            : t('Pure luck, this one.')
  const line = done
    ? reduced
      ? undefined
      : how === 'rotation'
        ? off.length > 1
          ? undefined
          : out === me
            ? t('Six in a row. That’s the longest run.')
            : t('Six in a row. That’s the longest run.')
        : t('Picked at random. Nobody chose it.')
    : count
      ? join
        ? t('Maya just drew it. You’ve joined partway.')
        : how === 'rotation'
          ? t('The number is matches in a row.')
          : t('Everyone has the same chance.')
      : last
        ? t('One place left')
        : landed && !two
          ? how === 'rotation'
            ? t('{0} in a row', word(RUN[just!]))
            : t('{0} places left', word(left))
          : two
            ? t('Two courts tonight')
            : t('{0} places', word(four.length))
  return (
    <Stage
      show={show}
      sky="night"
      label={t('Who sits out')}
      end={REST.end}
      head={head}
      line={line}
      by={replay ? t('Maya drew this on Monday at 18:42. Same draw.') : true}
      done={
        view === 'liv' ? (
          <>
            <Btn size="lg" to="predict">
              {t('Call the score')}
            </Btn>
            <Btn soft to="match/reserve#join">
              {t('Be first reserve')}
            </Btn>
          </>
        ) : replay ? (
          <>
            <Btn size="lg" to="match">
              {t('Back to the match')}
            </Btn>
            <Btn soft to="match/picks">
              {t('See the record')}
            </Btn>
          </>
        ) : (
          <>
            <Btn size="lg" icon={Shuffle} to="draw/pairs">
              {t('Sort the teams')}
            </Btn>
            <Btn soft to="match#four">
              {t('Back to the match')}
            </Btn>
          </>
        )
      }
    >
      {({ w: W, h: H }) => {
        const N = all.length,
          face = Math.min(wide ? 118 : s === 'tablet' ? 128 : 84, (wide ? 1180 : W * 2.7) / (N + 1.4)),
          rx = wide ? Math.min(W * 0.4, H * 0.98) : W / 2 - face / 2 - (s === 'tablet' ? 70 : 4),
          ry = H / 2 - face / 2 - 20,
          k = two ? 2 : 1,
          asp = 1282 / 900
        const fit = (h: number, w: number) => Math.min(h / asp, w),
          ring = fit(
            H * (two ? (wide ? 0.46 : 0.34) : wide ? 0.56 : 0.46),
            wide ? W * 0.4 : (W * 0.44) / (two ? 1.15 : 1),
          ),
          end = wide
            ? fit(H * (two ? 0.9 : 0.97), W * (two ? 0.27 : 0.4))
            : fit(H * (two ? 0.54 : 0.84), W * (two ? 0.5 : 0.9)),
          mid = wide ? fit(H * 0.94, W * 0.4) : fit(H * (two ? 0.46 : 0.56), W * (two ? 0.46 : 0.62))
        const cw = done ? end : last ? mid : ring,
          cy = done ? (wide ? 0 : -H * (two ? 0.2 : 0.075)) : last ? (wide ? 0 : -H * 0.21) : -6,
          cx = wide && (done || last) ? -W * (two ? 0.1 : 0.13) : 0
        const courts: Set3[] = Array.from({ length: k }, (_, i) => ({
            x: cx + (k === 1 ? 0 : (i - 0.5) * cw * 1.02),
            y: cy,
            w: cw,
            view: 'tall',
            turf: i ? 'violet' : 'blue',
            light: 'night',
          })),
          spots = LINE
        const place = (i: number) => {
          const c = courts[Math.floor(i / 4)],
            q = spot(c, ...spots[i % 4]),
            size = q.m * 2.75
          if (!two && (done || last)) {
            const net = spot(c, 0, 0),
              gap = Math.min(done ? 132 : 96, W * (done ? 0.205 : 0.16))
            return { x: net.x + ((i % 4) - 1.5) * gap, y: net.y - gap * 0.3, size: gap * 0.82 }
          }
          return { x: q.x, y: q.y - size * 0.32, size }
        }
        return (
          <>
            {courts.map((c, i) => (
              <Ground key={i} c={c} dim={count ? [0.8, 0.55, 0.3][count - 1] : 1} />
            ))}
            {four.map((w, i) => i >= safe && !count && <Gap key={w} {...place(i)} hot={last} />)}
            {!count && !last && !done && !two && (
              <Big
                size={ring * (two ? 0.7 : 0.5)}
                y={cy + ring * (two ? 0 : 0.36)}
                cls="nt-swap"
                colour="#d8ff3e"
              >
                {left}
              </Big>
            )}
            {all.map((w, i) => {
              const a = (i * 2 * Math.PI) / N,
                j = four.indexOf(w),
                home = j >= 0 && j < safe
              if (home) {
                const p = place(j)
                return (
                  <Flyer
                    key={w}
                    who={w}
                    {...p}
                    z={20 + Math.round(p.y / 20)}
                    hop={'in'}
                    up={90}
                    ms={520}
                    tag={done && !two ? 'top' : false}
                    safe={!done}
                  />
                )
              }
              if (last) {
                const q = ringed.indexOf(w),
                  gap = Math.min(wide ? 230 : W * 0.44, (wide ? W * 0.36 : W * 0.92) / ringed.length),
                  size = Math.min(gap * 0.82, H * (wide ? 0.36 : 0.3))
                return (
                  <Flyer
                    key={w}
                    who={w}
                    x={(wide ? W * 0.24 : 0) + (q - (ringed.length - 1) / 2) * gap}
                    y={wide ? 0 : H * 0.29}
                    size={size}
                    run={run(w)}
                    lit={w === lit}
                    quiet={w !== lit}
                    ms={360}
                    z={40}
                  />
                )
              }
              if (done) {
                const q = off.indexOf(w),
                  size = off.length > 1 ? face : face * 1.12
                return (
                  <Flyer
                    key={w}
                    who={w}
                    x={
                      wide
                        ? W * (two ? 0.34 : 0.22) + (q - (off.length - 1) / 2) * size * 1.15
                        : (q - (off.length - 1) / 2) * size * 1.2
                    }
                    y={wide ? -size * 0.2 : H / 2 - size * 0.5 - (s === 'tablet' ? 62 : 38)}
                    size={size}
                    tag={off.length > 1 ? 'top' : false}
                    ms={520}
                    hop="sit"
                    up={30}
                    z={40}
                  />
                )
              }
              return (
                <Flyer
                  key={w}
                  who={w}
                  x={rx * Math.sin(a)}
                  y={-ry * Math.cos(a) - 8}
                  size={face}
                  run={run(w)}
                  lit={w === lit}
                  enter={x < IN}
                  wait={0.08 + i * (1.3 / N)}
                  z={30}
                />
              )
            })}
            {done && (
              <Bench
                x={wide ? W * (two ? 0.34 : 0.22) : 0}
                y={wide ? face * 0.34 : H / 2 - (s === 'tablet' ? 64 : 40)}
                w={face * 1.5 * Math.max(1, off.length * 0.9)}
              />
            )}
            {done && landed > 0 && (
              <Big size={1} colour="transparent">
                .
              </Big>
            )}
            {count > 0 && (
              <Big size={Math.min(W * 0.62, H * 0.56)} y={-10} cls="nt-count">
                {count}
              </Big>
            )}
          </>
        )
      }}
    </Stage>
  )
}

/* ---------------------------------------------------------------- the teams */
/** Two people swap sides of the net, slower and slower, then hang there. */
const SWAPS = (() => {
  const out: number[] = []
  let x = TEAM.hop
  for (let i = 0; x < TEAM.hold; i++) {
    out.push(x)
    x += 150 + i * i * 7.2
  }
  return out
})()
type TeamP = {
  at?: number
  held?: boolean
  view?: 'maya' | 'liv'
  replay?: boolean
  reduced?: boolean
  how?: 'draw' | 'close' | 'manual'
}
function DrawTeams({ at, held, view = 'maya', replay, reduced, how = 'draw' }: TeamP) {
  const t = useT(),
    { s } = useApp(),
    wide = s === 'wide',
    bench = view === 'liv',
    close = how === 'close',
    four: Name[] = close ? ['maya', 'zoe', 'jay', 'finn'] : [...NIGHT.teams[0], ...NIGHT.teams[1]],
    [A1, A2, B1, B2] = four.map(n)
  const cues: [number, Cue, number?][] = [
    [1, 'count', 0],
    [BEAT, 'count', 1],
    [BEAT * 2, 'count', 2],
    [TEAM.first, 'land'],
    [TEAM.second, 'land'],
    ...SWAPS.map((x, i) => [x, 'tick', i] as [number, Cue, number]),
    [TEAM.end - 770, 'hold'],
    [TEAM.end, 'end'],
  ]
  const show = useShow(TEAM.end, cues, reduced ? TEAM.end : at, held || reduced),
    x = show.t,
    done = show.done,
    count = x < IN ? 3 - Math.floor(x / BEAT) : 0,
    a = x >= TEAM.first,
    b = x >= TEAM.second,
    swaps = SWAPS.filter((k) => x >= k).length,
    hold = x >= TEAM.hold && !done
  const head = done
    ? bench
      ? t('{0} and {1}. {2} and {3}.', A1, A2, B1, B2)
      : t('You’re with {0}.', A2)
    : count
      ? t('Four of you. Two sides.')
      : hold
        ? t('Wait for it.')
        : b
          ? t('{0} or {1}?', A2, B2)
          : a
            ? bench
              ? t('Maya’s in.')
              : t('You’re in.')
            : t('Who’s with who?')
  const line = done
    ? bench
      ? t('You’re first in reserve.')
      : close
        ? t('The closest game on form.')
        : t('Five wins from nine together.')
    : b
      ? bench
        ? t('Who’s with Maya?')
        : t('One of them’s yours')
      : a
        ? t('Now somebody for the other side')
        : ' '
  return (
    <Stage
      show={show}
      sky="violet"
      label={t('The team draw')}
      end={TEAM.end}
      head={head}
      line={line}
      by={
        replay
          ? t('Maya drew this on Monday at 18:44. Same draw.')
          : how === 'close'
            ? t('Maya chose Close game at 18:44. No second goes.')
            : t('Maya drew this at 18:44. It can’t be drawn again.')
      }
      done={
        replay ? (
          <>
            <Btn size="lg" to="match#teams">
              {t('Back to the match')}
            </Btn>
            <Btn soft to="match/picks">
              {t('See the record')}
            </Btn>
          </>
        ) : bench ? (
          <>
            <Btn size="lg" to="predict">
              {t('Call the score')}
            </Btn>
            <Btn soft to="match/chat">
              {t('Say something')}
            </Btn>
          </>
        ) : (
          <>
            <Btn size="lg" icon={MessageCircle} to="match/chat#teams">
              {t('Say something to Jay')}
            </Btn>
            <Btn soft to="predict">
              {t('Call the score')}
            </Btn>
          </>
        )
      }
    >
      {({ w: W, h: H }) => {
        const asp = wide ? 837 / 1300 : 1282 / 900,
          w0 = wide ? Math.min(H * 1.6, W * 0.9) : Math.min((H * 0.99) / asp, W * 1.02),
          c: Set3 = {
            x: 0,
            y: wide ? 0 : -4,
            w: done ? w0 : w0 * 0.94,
            view: wide ? 'corner' : 'tall',
            turf: 'clay',
            light: 'day',
          },
          big = wide ? 3.2 : 3
        const sp = wide ? WIDE : CORNERS,
          place = (i: number) => {
            const q = spot(c, ...sp[i]),
              size = q.m * big
            return { x: q.x, y: q.y - size * 0.34, size }
          },
          net = (i: number) => {
            const q = wide ? spot(c, i ? 3.6 : -2.4, 0) : spot(c, i ? 4.7 : 0.3, 0)
            return { x: q.x, y: q.y - q.m * (wide ? 2.4 : 0.6), size: q.m * big * (wide ? 1.3 : 1.05) }
          }
        const row = (i: number) => {
          const gap = Math.min(132, W * 0.205)
          return {
            x: (i - 1.5) * gap,
            y: wide ? H * 0.36 : spot(c, 0, 0).y - gap * 0.3,
            size: gap * 0.82,
          }
        }
        const seat = (i: number) =>
          done
            ? place(i)
            : i === 0 && a
              ? place(0)
              : i === 2 && b
                ? place(2)
                : count || !b
                  ? row(i)
                  : hold
                    ? net(i === 1 ? 0 : 1)
                    : place((i === 1) === (swaps % 2 === 1) ? 1 : 3)
        return (
          <>
            <Ground c={c} dim={count ? [0.95, 0.7, 0.42][count - 1] : 1} />
            {!count &&
              !done &&
              sp.map(
                (_, i) =>
                  !(i === 0 && a) &&
                  !(i === 2 && b) && <Gap key={i} {...place(i)} hot={hold && (i === 1 || i === 3)} />,
              )}
            {four.map((w, i) => {
              const p = seat(i),
                on = (i === 0 && a) || (i === 2 && b) || done,
                moving = b && !done && (i === 1 || i === 3)
              return (
                <Flyer
                  key={w}
                  who={w}
                  {...p}
                  z={hold && moving ? 60 : 10 + Math.round((p.y + H) / 14)}
                  enter={!a}
                  wait={0.1 + i * 0.18}
                  hop={
                    done && (i === 1 || i === 3)
                      ? 'end'
                      : moving && !hold
                        ? swaps
                        : on && !(i % 2)
                          ? 'on'
                          : undefined
                  }
                  up={done ? 130 : on ? 120 : 64}
                  ms={moving && !hold ? Math.max(140, 150 + swaps * swaps * 5) : 480}
                  float={hold && moving}
                  lit={hold && moving}
                  tag={wide ? ((on ? sp[i][0] > 0 : i > 1) ? (on ? true : 'top') : 'top') : 'top'}
                />
              )
            })}
            {count > 0 && (
              <Big
                size={Math.min(W * 0.5, H * (wide ? 0.6 : 0.36))}
                y={wide ? -H * 0.05 : H * 0.18}
                cls="nt-count"
              >
                {count}
              </Big>
            )}
          </>
        )
      }}
    </Stage>
  )
}

/* ================================================================ the match */
type M = {
  by?: Name
  text: ReactNode
  re?: [Name, string]
  reacts?: [string, Name[]][]
  sys?: boolean
  seen?: Name[]
  failed?: boolean
  sending?: boolean
  excuse?: boolean
  gone?: boolean
  fresh?: boolean
  at?: string
}
const TALK: M[] = [
  { sys: true, text: 'Finn booked Court 2. Thursday, 19:00.' },
  { by: 'zoe', text: 'I’m in. New racket.', at: '17:51' },
  {
    by: 'jay',
    text: 'Another one?',
    re: ['zoe', 'New racket.'],
    reacts: [['😂', ['finn', 'liv', 'maya']]],
  },
  { by: 'finn', text: 'It’s not the racket.', reacts: [['Off the glass.', ['zoe']]] },
  { by: 'maya', text: 'I’m on the left.', at: '18:20' },
  {
    by: 'jay',
    text: 'You’re really not.',
    reacts: [['💀', ['finn', 'zoe']]],
    seen: ['finn', 'zoe', 'liv'],
  },
]
const AFTER: M[] = [
  { sys: true, text: 'Maya and Finn won 6–4, 3–6, 7–5.' },
  {
    by: 'jay',
    text: 'Windy indoors.',
    excuse: true,
    reacts: [
      ['😂', ['finn', 'liv', 'ruby']],
      ['👏', ['maya']],
    ],
  },
  {
    by: 'zoe',
    text: 'I had the new racket for nothing.',
    at: '09:20',
    reacts: [['💀', ['jay', 'finn']]],
  },
  { by: 'finn', text: 'It’s never been the racket.', seen: ['jay', 'zoe', 'liv', 'ruby'] },
]
const inOut = (
  v: 'yes' | 'no' | undefined,
  set: (v: 'yes' | 'no') => void,
  t: (s: string) => string,
) => (
  <div
    className="reply"
    data-set={v}
    role="group"
    aria-label={t('Can you play?')}
    style={{ gridTemplateColumns: '1.35fr 1fr', width: '100%' }}
  >
    <button type="button" className="yes" aria-pressed={v === 'yes'} onClick={() => set('yes')}>
      {v === 'yes' && <Check size={19} strokeWidth={3.2} />}
      {v === 'yes' ? t('You’re in') : t('I’m in')}
    </button>
    <button type="button" className="no" aria-pressed={v === 'no'} onClick={() => set('no')}>
      {v === 'no' ? t('You’re out') : t('Can’t')}
    </button>
  </div>
)
/** The last thing anybody said, on the court view. One press opens the chat. */
const Peek = ({ m = TALK[5], count = 3 }: { m?: M; count?: number }) => {
  const t = useT(),
    f = usePress({ to: 'match/chat' })
  return (
    <button
      type="button"
      onClick={f}
      aria-label={t('Open the chat')}
      className="row"
      style={{
        width: '100%',
        minHeight: 56,
        padding: '8px 14px 8px 10px',
        borderRadius: 20,
        background: 'var(--panel)',
        color: 'var(--on)',
        textAlign: 'left',
        flex: 'none',
      }}
    >
      <Coin who={m.by} size={36} />
      <span className="grow cut">
        <b>{n(m.by!)}</b> {m.text}
      </span>
      {count > 0 && (
        <span className="dot" style={{ position: 'static', boxShadow: 'none' }}>
          {count}
        </span>
      )}
    </button>
  )
}
/** Reactions to the match itself. Whose they are is on them, not behind a hover. */
const Reacts = ({ of }: { of: [string, Name[]][] }) => {
  const t = useT(),
    f = usePress({ to: 'match/react' }),
    g = usePress({ to: 'match/react#who' })
  return (
    <div className="row wrap g8" role="group" aria-label={t('Reactions')}>
      {of.map(([e, who]) => (
        <button
          type="button"
          key={e}
          onClick={g}
          aria-label={`${e} ${who.map(n).join(', ')}`}
          className="row g8"
          style={{
            minHeight: 48,
            padding: '4px 12px',
            borderRadius: 16,
            background: 'var(--panel)',
            color: 'var(--on)',
            fontWeight: 700,
          }}
        >
          <span style={{ fontSize: /[a-z]/i.test(e) ? 15 : 20 }}>{e}</span>
          <Coins who={who} size={24} />
        </button>
      ))}
      <button
        type="button"
        onClick={f}
        aria-label={t('React to the match')}
        style={{
          width: 48,
          height: 48,
          borderRadius: 16,
          display: 'grid',
          placeItems: 'center',
          background: 'var(--panel)',
          color: 'var(--on)',
        }}
      >
        <Smile size={22} strokeWidth={2.2} />
      </button>
    </div>
  )
}
const MREACT: [string, Name[]][] = [
  ['🔥', ['finn', 'zoe']],
  ['Vamos.', ['max']],
]
/** What's riding on it: only things the record already knows. */
const Stakes = ({ liv }: { liv?: boolean }) => {
  const t = useT()
  return (
    <>
      <Group title={t('What’s riding on it')}>
        <div className="grid2">
          <Panel tone="lime" gap={6}>
            <Coins who={['maya', 'finn']} size={38} on="var(--lime)" />
            <span className="row g8" style={{ alignItems: 'baseline' }}>
              <b className="num md">5</b>
              <b>{t('of {0}', 9)}</b>
            </span>
            <span className="small q">
              {liv ? t('Maya and Finn’s wins together') : t('You and Finn’s wins together')}
            </span>
          </Panel>
          <Panel tone="lilac" gap={6}>
            <Coins who={['jay', 'zoe']} size={38} on="var(--lilac)" />
            <span className="row g8" style={{ alignItems: 'baseline' }}>
              <b className="num md">4</b>
              <b>{t('of {0}', 5)}</b>
            </span>
            <span className="small q">{t('Jay and Zoe’s wins together')}</span>
          </Panel>
        </div>
      </Group>
      <Rows>
        <Row
          lead={<Coin who="maya" size={38} />}
          title={liv ? t('Maya’s won seven in a row') : t('You’ve won seven in a row')}
          note={
            liv
              ? t('Win this and Maya goes top of the league')
              : t('Win this and you go top of the league')
          }
          to="player"
        />
        <Row
          lead={<Coin who="jay" size={38} />}
          title={t('Jay’s top by 0.3 points')}
          note={liv ? t('Has beaten Maya 9 times, and lost 11') : t('You’re 11–9 up on Jay')}
          to="player"
        />
        <Row
          icon={Trophy}
          title={t('Winter Cup, match 4 of 8')}
          note={
            liv
              ? t('Maya’s last one. Win, and only Ruby and Max can catch up.')
              : t('Your last one. Win, and only Ruby and Max can catch you.')
          }
          to="cup"
        />
      </Rows>
    </>
  )
}

const Head = ({ on, count = 3 }: { on: string; count?: number }) => {
  const { go } = useApp(),
    t = useT()
  return (
    <Seg
      value={on}
      set={(v) => go(v === 'court' ? 'match' : 'match/' + v)}
      items={[
        ['court', t('Court')],
        [
          'chat',
          <>
            {t('Chat')}
            {count > 0 && <span className="dot">{count}</span>}
          </>,
        ],
        ['details', t('Details')],
      ]}
    />
  )
}
const Who = ({ is }: { is?: string }) => {
  const t = useT(),
    run = (w: Name) => (
      <span className="small q" style={{ whiteSpace: 'nowrap' }}>
        {t('{0} in a row', RUN[w])}
      </span>
    ),
    drop = is === 'vacancy',
    ask = !is || ['open', 'in', 'five', 'vacancy'].includes(is)
  const full = is === 'two' || is === 'social',
    yes: Name[] =
      is === 'two'
        ? ['maya', 'finn', 'jay', 'zoe', 'liv', 'nico', 'max', 'ruby', 'alba']
        : is === 'social'
          ? ['maya', 'finn', 'jay', 'ruby', 'liv', 'nico', 'zoe', 'max']
          : is === 'open'
            ? ['finn', 'jay', 'zoe']
            : drop
              ? ['maya', 'finn', 'jay', 'liv']
              : ['maya', 'finn', 'jay', 'zoe', 'liv'],
    wait: Name[] = full ? [] : is === 'open' ? ['maya', 'liv', 'nico', 'max'] : ['nico', 'max'],
    no: Name[] = full ? [] : drop ? ['ruby', 'zoe'] : ['ruby']
  return (
    <Group
      title={
        full
          ? t('All {0} of you are in', yes.length)
          : t('{0} in, {1} out, {2} quiet', yes.length, no.length, wait.length)
      }
      more={ask ? t('Nudge') : undefined}
      to={ask ? 'match/nudge' : undefined}
    >
      <Rows>
        {yes.map((w) => (
          <Row
            key={w}
            lead={<Coin who={w} size={38} mark="yes" />}
            title={w === ME ? t('You') : n(w)}
            note={
              w === 'maya'
                ? t('Organiser')
                : w === 'finn'
                  ? t('Booked the court')
                  : w === 'liv' &&
                      is !== 'open' &&
                      is !== 'five' &&
                      !['two', 'social', 'in'].includes(is ?? '')
                    ? t('First reserve')
                    : undefined
            }
            end={run(w)}
            to="player"
            chev={false}
          />
        ))}
        {no.map((w) => (
          <Row
            key={w}
            lead={<Coin who={w} size={38} mark="no" />}
            title={n(w)}
            note={t('Can’t make it')}
            to="player"
            chev={false}
          />
        ))}
        {wait.length > 0 && (
          <Row
            lead={<Coins who={wait.filter((w) => w !== ME)} size={34} />}
            title={wait.map((w) => (w === ME ? t('You') : n(w))).join(', ')}
            note={t('Haven’t replied')}
            to={ask ? 'match/nudge' : undefined}
          />
        )}
      </Rows>
    </Group>
  )
}
const More = () => {
  const t = useT()
  return (
    <Rows>
      <Row
        icon={MapPin}
        title={`${NIGHT.venue}, ${NIGHT.court}`}
        note={t('Thursday 7 January, 19:00 to 20:30')}
        to="match/booking"
      />
      <Row
        icon={History}
        title={t('Pick history')}
        note={t('Who picked what, when, and how')}
        to="match/picks"
      />
      <Row icon={Bell} title={t('Chat alerts')} note={t('On, in your inbox')} to="chat/mute" />
    </Rows>
  )
}
const Details = ({ is }: { is?: string }) => {
  const t = useT()
  return (
    <>
      <Who is={is} />
      <Group title={t('How’s everyone feeling?')}>
        <Reacts of={MREACT} />
      </Group>
      <More />
    </>
  )
}

type MatchP = {
  is?:
    | 'open'
    | 'in'
    | 'five'
    | 'four'
    | 'sealed'
    | 'teams'
    | 'bench'
    | 'vacancy'
    | 'changed'
    | 'playing'
    | 'forgot'
    | 'over'
    | 'two'
    | 'social'
    | 'offline'
    | 'gone'
  over?: ReactNode
  pane?: ReactNode
  tab?: 'court' | 'details'
}
function Match({ is = 'five', over, pane, tab = 'court' }: MatchP) {
  const { s } = useApp(),
    t = useT(),
    phone = s === 'phone',
    wide = s === 'wide',
    [r, set] = useState<'yes' | 'no' | undefined>(is === 'open' ? undefined : 'yes'),
    all: (Name | null)[] = ['maya', 'finn', 'jay', 'zoe'],
    abreast = ['open', 'in', 'five', 'four', 'vacancy', 'changed', 'forgot'].includes(is),
    tall = phone || abreast,
    view = tall ? 'tall' : 'corner'
  const S = (
    {
      open: {
        sky: 'lilac',
        h: r === 'yes' ? t('That’s four.') : r === 'no' ? t('Still three.') : t('Three in. One more.'),
        p:
          r === 'no'
            ? t('Change your mind any time before it’s picked.')
            : t('Thursday 7 January, 19:00. Riverside Padel.'),
        four: [r === 'yes' ? 'maya' : null, 'finn', 'jay', 'zoe'],
      },
      in: { sky: 'lilac', h: t('That’s four.'), p: t('Lock it now, or wait for a fifth.'), four: all },
      five: {
        sky: 'pink',
        h: t('Five of you. Four places.'),
        p: t('Liv’s played six in a row, so Liv’s due a rest.'),
        four: [...all, 'liv'],
      },
      four: {
        sky: 'pink',
        h: t('You four. Who’s with who?'),
        p: t('Liv’s resting, and first in reserve.'),
        four: all,
        liv: true,
      },
      sealed: {
        sky: 'violet',
        h: t('The teams are out.'),
        p: t('Maya drew them earlier. No spoilers here.'),
        four: [null, null, null, null],
      },
      teams: {
        sky: 'green',
        h: t('You and Finn. Jay and Zoe.'),
        p: t('Calls close at 19:00 on Thursday.'),
        four: all,
      },
      bench: {
        sky: 'green',
        h: t('Feet up. Five points going.'),
        p: t('Maya and Finn play Jay and Zoe.'),
        four: all,
        liv: true,
      },
      vacancy: {
        sky: 'pink',
        h: t('Zoe’s out. One place open.'),
        p: t('Liv has until 19:42 to take it.'),
        four: ['maya', 'finn', 'jay', null],
      },
      changed: {
        sky: 'pink',
        h: t('Liv’s in for Zoe.'),
        p: t('New four, so the teams need sorting again.'),
        four: ['maya', 'finn', 'jay', 'liv'],
      },
      playing: {
        sky: 'night',
        h: t('On court. Phones away.'),
        p: t('Until 20:30. Any of you can add the score.'),
        four: all,
      },
      forgot: {
        sky: 'orange',
        h: t('Who actually played?'),
        p: t('Only three said yes. The score needs four.'),
        four: ['maya', 'finn', 'jay', null],
      },
      over: {
        sky: 'lime',
        h: t('You and Finn, two sets to one.'),
        p: t('All four agreed. It counts.'),
        four: all,
      },
      two: {
        sky: 'pink',
        h: t('Nine of you. Two courts.'),
        p: t('Eight places, and a score for each court.'),
        four: all,
      },
      social: {
        sky: 'green',
        h: t('Eight of you. One court.'),
        p: t('Game 1 of 14. You partner everyone once.'),
        four: ['maya', 'ruby', 'liv', 'max'],
      },
      offline: {
        sky: 'page',
        h: t('You and Finn. Jay and Zoe.'),
        p: t('Saved at 17:20. Nothing here can change until you’re back online.'),
        four: all,
      },
      gone: {
        sky: 'page',
        h: t('This one’s off.'),
        p: t('Finn cancelled it at 16:10. The court itself is still booked with the club.'),
        four: [],
      },
    } as any
  )[is] as { sky: any; h: string; p: string; four: (Name | null)[]; liv?: boolean }
  const paint = is === 'over' ? { near: '2', far: '1' } : undefined,
    bench: Seat[] = S.liv
      ? [
          {
            who: 'liv',
            x: tall ? (abreast ? 0 : 6) : 6.6,
            z: tall ? (abreast ? 7.4 : 0.6) : 0,
            name: true,
            under: !phone || abreast,
            k: 1,
          },
        ]
      : []
  const people: Seat[] = [
    ...(abreast
      ? S.four.map((w, i) => ({
          who: w,
          x: (i - (S.four.length - 1) / 2) * (S.four.length > 4 ? 2.55 : 2.93),
          z: 0,
          name: w ? true : undefined,
          ghost: !w || undefined,
          under: S.four.length > 4 && i % 2 === 1,
        }))
      : phone && paint
        ? all.map((w, i) => ({ who: w, x: CORNERS[i][0] * 1.4, z: CORNERS[i][1] * 1.3, name: true }))
        : is === 'gone'
          ? []
          : seats(S.four, phone ? 'tall' : 'side', {}, !!paint)),
    ...bench,
  ]
  const act: ReactNode = (
    {
      open: inOut(r, set, t),
      in: (
        <Btn size="lg" icon={Lock} to="draw/pick#four">
          {t('Lock the four')}
        </Btn>
      ),
      five: (
        <Btn size="lg" icon={Shuffle} to="draw/pick">
          {t('Pick who sits out')}
        </Btn>
      ),
      four: (
        <Btn size="lg" icon={Shuffle} to="draw/pairs">
          {t('Sort the teams')}
        </Btn>
      ),
      sealed: (
        <>
          <Btn size="lg" icon={Play} to="draw/teams#later">
            {t('Watch the draw')}
          </Btn>
          <Btn soft to="match#teams">
            {t('Just tell me')}
          </Btn>
        </>
      ),
      teams: (
        <Btn size="lg" to="predict">
          {t('Call the score')}
        </Btn>
      ),
      bench: (
        <Btn size="lg" to="predict#bench">
          {t('Call the score')}
        </Btn>
      ),
      vacancy: (
        <Btn size="lg" to="match/reserve#watch">
          {t('See who’s next')}
        </Btn>
      ),
      changed: (
        <Btn size="lg" icon={Shuffle} to="draw/pairs#again">
          {t('Sort the teams again')}
        </Btn>
      ),
      playing: (
        <>
          <Btn size="lg" to="score/add">
            {t('Add the score')}
          </Btn>
          <Btn soft icon={ArrowLeftRight} to="match/swap">
            {t('Someone can’t play')}
          </Btn>
        </>
      ),
      forgot: (
        <Btn size="lg" to="match/played">
          {t('Say who played')}
        </Btn>
      ),
      over: (
        <Btn size="lg" icon={Share2} to="share/result">
          {t('Send the proof')}
        </Btn>
      ),
      two: (
        <Btn size="lg" icon={Lock} to="draw/pick#two">
          {t('Fill both courts')}
        </Btn>
      ),
      social: (
        <Btn size="lg" to="predict">
          {t('Call the score')}
        </Btn>
      ),
      offline: (
        <Btn soft icon={RefreshCw} to="match#teams">
          {t('Try again')}
        </Btn>
      ),
      gone: (
        <Btn size="lg" to="poll/new">
          {t('Find another night')}
        </Btn>
      ),
    } as any
  )[is]
  const twoBtn = is === 'sealed' || is === 'playing'
  const courtBox =
    is === 'two' ? (
      <div className={phone ? 'row g4' : 'row g16'} style={{ alignItems: 'flex-start' }}>
        {(
          [
            ['Court 2', 'blue'],
            ['Court 3', 'violet'],
          ] as [string, any][]
        ).map(([c, turf]) => (
          <div key={c} className="grow c">
            <b className="h">{c}</b>
            <Court
              view={phone ? 'tall' : 'corner'}
              turf={turf}
              people={seats([null, null, null, null], phone ? 'tall' : 'side')}
              coin={phone ? 2.6 : 2}
            />
          </div>
        ))}
      </div>
    ) : (
      <Court
        view={view}
        turf={is === 'gone' ? 'mint' : is === 'forgot' ? 'green' : is === 'sealed' ? 'clay' : 'blue'}
        flood={S.sky === 'night' ? true : undefined}
        people={people}
        paint={paint}
        coin={abreast ? (S.four.length > 4 ? 2.2 : 2.5) : phone ? 2.2 : 2.2}
        motion={is === 'changed' ? 'drop' : undefined}
        style={
          phone
            ? { width: '69%', margin: '0 auto' }
            : abreast
              ? { width: 'min(100%,400px)' }
              : { width: wide ? 'min(100%,820px)' : '100%' }
        }
      />
    )
  const crowd =
    is === 'two' ? (
      <div
        className="row wrap"
        style={{ gap: '10px 2px', justifyContent: phone ? 'center' : 'flex-start' }}
      >
        {(['maya', 'finn', 'jay', 'zoe', 'liv', 'nico', 'max', 'ruby', 'alba'] as Name[]).map((w) => (
          <span key={w} className="col g4 c small b" style={{ alignItems: 'center', width: 70 }}>
            <Coin who={w} size={46} />
            <Under>{n(w)}</Under>
          </span>
        ))}
      </div>
    ) : is === 'social' ? (
      <Group title={t('Resting this game')}>
        <Panel>
          <div className="row between">
            <Coins who={['jay', 'finn', 'zoe', 'nico']} size={44} />
            <span className="small q" style={{ textAlign: 'right' }}>
              {t('Back on for game two')}
            </span>
          </div>
        </Panel>
      </Group>
    ) : null
  const under = (
    <>
      {crowd}
      {(is === 'teams' || is === 'bench') && <Stakes liv={is === 'bench'} />}
      {is === 'over' && (
        <>
          <Panel>
            <Sets teams={NIGHT.teams} sets={NIGHT.sets} />
          </Panel>
          <Rows>
            <Row
              lead={<Coin who="liv" size={40} />}
              title={t('Liv called it. Exactly.')}
              note={t('Five points from the bench')}
              to="predict#settled"
            />
            <Row
              lead={<Coin who="jay" size={40} />}
              title={t('“Windy indoors.”')}
              note={t('Excuse of the night')}
              to="match/chat#excuse"
            />
          </Rows>
        </>
      )}
      {is === 'playing' && (
        <Rows>
          <Row
            lead={<Coin who="liv" size={40} />}
            title={t('Liv’s in reserve')}
            note={t('One swap allowed, if someone’s hurt, late or missing')}
            to="match/swap"
          />
        </Rows>
      )}
      {is === 'vacancy' && (
        <Rows>
          <Row
            lead={<Coin who="liv" size={40} mark="wait" />}
            title={t('Liv’s being asked')}
            note={t('Until 19:42. Every score call has been wiped.')}
            to="match/reserve#watch"
          />
        </Rows>
      )}
    </>
  )
  const live = is !== 'gone' && is !== 'offline',
    late = is === 'teams' || is === 'bench' || is === 'over',
    mine =
      is === 'over'
        ? ([
            ['👏', ['liv', 'ruby', 'max']],
            ['🔥', ['finn']],
          ] as [string, Name[]][])
        : MREACT
  if (phone)
    return (
      <Page
        back
        title={WHEN}
        sky={S.sky}
        nav={false}
        over={over}
        actions={live ? <IconBtn icon={Ellipsis} label={t('More')} to="match/more" /> : undefined}
        dock={tab === 'court' ? act : undefined}
        bodyStyle={twoBtn ? { paddingBottom: 176 } : undefined}
      >
        {live && <Head on={tab} />}
        {is === 'offline' && (
          <Note icon={CloudOff} tone="orange">
            {t('No connection. This is the copy on this device.')}
          </Note>
        )}
        {tab === 'details' ? (
          <Details is={is} />
        ) : (
          <>
            <div className="stage">
              <h1 className="scene">{S.h}</h1>
              <p className="lead" style={{ maxWidth: 520 }}>
                {S.p}
              </p>
            </div>
            {courtBox}
            {live && <Peek m={is === 'over' ? AFTER[3] : undefined} count={is === 'over' ? 2 : 3} />}
            {under}
            {late && <Reacts of={mine} />}
          </>
        )}
      </Page>
    )
  return (
    <Page
      back
      title={WHEN}
      sky={S.sky}
      tab="matches"
      over={over}
      actions={live ? <IconBtn icon={Ellipsis} label={t('More')} to="match/more" /> : undefined}
      aside={live ? (pane ?? <Pane msgs={is === 'over' ? AFTER : TALK} />) : undefined}
    >
      {is === 'offline' && (
        <Note icon={CloudOff} tone="orange">
          {t('No connection. This is the copy on this device.')}
        </Note>
      )}
      <div className="stage" style={{ gap: 8 }}>
        <h1
          className={wide ? 'shout' : 'scene'}
          style={wide ? { fontSize: 'calc(72px * var(--hs,1))' } : undefined}
        >
          {S.h}
        </h1>
        <p className="lead" style={{ maxWidth: 560 }}>
          {S.p}
        </p>
        <div
          className="row wrap g8"
          style={{ padding: '4px 0 2px', maxWidth: is === 'open' ? 420 : undefined }}
        >
          {act}
        </div>
        {!abreast && courtBox}
      </div>
      {abreast ? (
        <div className={wide ? 'cols' : 'col g16'} style={wide ? { alignItems: 'start' } : undefined}>
          <div style={wide ? undefined : { width: '62%', margin: '0 auto' }}>{courtBox}</div>
          <div className="col g16">
            {under}
            <Who is={is} />
            <Reacts of={MREACT} />
            <More />
          </div>
        </div>
      ) : (
        is !== 'gone' && (
          <div className={wide ? 'cols' : 'col g16'}>
            <div className="col g16">
              {under}
              {!late && <Who is={is} />}
            </div>
            <div className="col g16">
              {late && is !== 'over' && <Who is={is} />}
              {live && <Reacts of={mine} />}
              <More />
            </div>
          </div>
        )
      )}
    </Page>
  )
}

/* ---------- small things over the match */
const Booking = ({ is }: { is?: string }) => {
  const t = useT(),
    two = is === 'two'
  return (
    <Match
      is={two ? 'two' : 'teams'}
      over={
        <Sheet
          side
          title={t('Where and when')}
          foot={
            <>
              <Btn icon={ExternalLink}>{t('Open in Playtomic')}</Btn>
              <Btn soft icon={CalendarClock}>
                {t('Add to calendar')}
              </Btn>
            </>
          }
        >
          <p className="title" style={{ fontSize: 34 }}>
            {t('Thursday 7 January')}
            <br />
            <span style={{ color: 'var(--link)' }}>{t('{0} to {1}', '19:00', '20:30')}</span>
          </p>
          <Rows>
            <Row
              icon={MapPin}
              title="Riverside Padel"
              note={two ? t('Courts 2 and 3') : t('Court 2')}
              onClick={() => {}}
              chev
            />
            <Row icon={Clock} title={t('90 minutes')} note={t('UK time')} />
            <Row
              lead={<Coin who="finn" size={34} />}
              title={t('{0} added this', 'Finn')}
              note={t('The club takes the booking and the money. We don’t.')}
              to="player"
            />
          </Rows>
          {two ? (
            <Rows>
              <Row
                icon={CircleDot}
                title={t('Court 3')}
                note={t('Same time. Its own four, its own score.')}
                to="match"
              />
            </Rows>
          ) : (
            <Rows>
              <Row
                icon={Pencil}
                title={t('Change the details')}
                note={t('It’s a Cup match, so you can still move it. The teams stay.')}
                to="match/edit"
              />
            </Rows>
          )}
        </Sheet>
      }
    />
  )
}
const Nudge = ({ is }: { is?: string }) => {
  const t = useT(),
    sent = is === 'copied'
  return (
    <Match
      is="five"
      over={
        <>
          <Sheet
            side
            title={t('Give them a nudge')}
            foot={
              <>
                <Btn icon={Share2}>{t('Choose where to send it')}</Btn>
                <Btn soft icon={Copy} to="match/nudge#copied">
                  {t('Copy the message')}
                </Btn>
              </>
            }
          >
            <div className="row">
              <Coins who={['nico', 'max']} size={52} />
              <div className="grow">
                <b className="h">{t('{0} haven’t replied', 'Nico and Max')}</b>
                <p className="small q">{t('You send it. The app won’t message them for you.')}</p>
              </div>
            </div>
            <Panel tone="lime" gap={6}>
              <b>{t('Padel, Thursday 7 January, 19:00, Riverside.')}</b>
              <p>{t('Five in already. Nico, Max: yes or no?')}</p>
              <p className="small" style={{ overflowWrap: 'anywhere' }}>
                cloud.padelriot.app/match/thursday
              </p>
            </Panel>
            <p className="small q">
              {t(
                'The link opens the match for people already in the squad. It doesn’t let anyone new in.',
              )}
            </p>
          </Sheet>
          {sent && <Toast>{t('Copied. Over to you.')}</Toast>}
        </>
      }
    />
  )
}
const MoreMenu = ({ is }: { is?: string }) => {
  const t = useT(),
    { s } = useApp(),
    mine = is !== 'player'
  return (
    <Match
      is="teams"
      over={
        <Menu
          style={{ top: s === 'phone' ? 108 : 80, right: s === 'phone' ? 14 : s === 'wide' ? 430 : 360 }}
          items={[
            { icon: History, text: t('Pick history'), to: 'match/picks' },
            { icon: Bell, text: t('Chat alerts'), to: 'chat/mute' },
            { icon: CalendarClock, text: t('Same time next week'), to: 'match/new' },
            ...(mine ? [{ icon: Pencil, text: t('Edit the booking'), to: 'match/booking' }] : []),
            null,
            { icon: LogOut, text: t('Give up my place'), to: 'match/leave' },
            ...(mine
              ? [{ icon: Trash2, text: t('Cancel the match'), danger: true, to: 'match/calloff' }]
              : []),
          ]}
        />
      }
    />
  )
}
const Leave = ({ is = 'next' }: { is?: 'next' | 'asked' | 'nobody' }) => {
  const t = useT(),
    { back } = useApp()
  return (
    <Match
      is="teams"
      over={
        <Alert
          title={t('Give up your place?')}
          acts={
            <>
              <Btn danger to="matches">
                {t('Give it up')}
              </Btn>
              <Btn soft onClick={back}>
                {t('Stay in')}
              </Btn>
            </>
          }
        >
          <p>
            {is === 'next'
              ? t('{0} is first reserve and takes it straight away.', 'Liv')
              : is === 'asked'
                ? t('{0} gets asked first. Nobody moves until a reserve says yes.', 'Liv')
                : t('Nobody’s in reserve, so they’ll be one short.')}
          </p>
          <p style={{ paddingTop: 8 }}>
            {t(
              'Come back later and you join the end of the queue. The others keep their places. Every score call is wiped.',
            )}
          </p>
        </Alert>
      }
    />
  )
}
const Cancel = ({ is = 'cup' }: { is?: 'match' | 'result' | 'cup' }) => {
  const t = useT(),
    { back } = useApp(),
    r = is === 'result'
  return (
    <Match
      is={r ? 'over' : 'teams'}
      over={
        <Alert
          title={r ? t('Remove this result?') : t('Cancel Thursday’s match?')}
          acts={
            <>
              <Btn danger to={r ? 'match#playing' : 'match#gone'}>
                {r ? t('Remove the result') : t('Cancel the match')}
              </Btn>
              <Btn soft onClick={back}>
                {r ? t('Keep it') : t('Keep the match')}
              </Btn>
            </>
          }
        >
          <p>
            {r
              ? t(
                  '6–4, 3–6, 7–5 goes for good. The table, streaks, badges and score calls are worked out again without it.',
                )
              : t('The squad gets told. Replies, teams and score calls go with it.')}
            {is === 'cup' && ' ' + t('The Winter Cup will need another match in its place.')}
          </p>
          {!r && (
            <p style={{ paddingTop: 8 }}>
              {t('The court stays booked. Cancel that with Riverside yourself.')}
            </p>
          )}
        </Alert>
      }
    />
  )
}
/** Five quick ones, your squad's phrases, then anything else. */
const Picker = ({ mine }: { mine?: string }) => {
  const t = useT(),
    { back } = useApp(),
    [on, set] = useState(mine),
    pick = (e: string) => {
      set(on === e ? undefined : e)
      setTimeout(back, 260)
    }
  return (
    <div className="col g16">
      <div
        role="group"
        aria-label={t('Quick reactions')}
        style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 6 }}
      >
        {['🔥', '👏', '😂', '🏆', '💀'].map((e) => (
          <button
            type="button"
            key={e}
            aria-pressed={on === e}
            aria-label={e}
            onClick={() => pick(e)}
            style={{
              minHeight: 54,
              borderRadius: 16,
              fontSize: 28,
              textAlign: 'center',
              background: on === e ? 'var(--lime)' : 'var(--raise)',
            }}
          >
            {e}
          </button>
        ))}
        <button
          type="button"
          aria-label={t('Any emoji')}
          style={{
            minHeight: 54,
            borderRadius: 16,
            display: 'grid',
            placeItems: 'center',
            background: 'var(--raise)',
            color: 'var(--on)',
          }}
        >
          <Plus size={24} strokeWidth={2.4} />
        </button>
      </div>
      <div className="chips wrap">
        {(['maya', 'finn', 'jay', 'liv', 'zoe', 'max'] as Name[]).map((w) => {
          const e = PEOPLE[w].phrase
          return (
            <button
              type="button"
              key={w}
              className="chip"
              aria-pressed={on === e}
              onClick={() => pick(e)}
            >
              <Coin who={w} size={22} ring={false} />
              {e}
            </button>
          )
        })}
      </div>
    </div>
  )
}
const MatchReact = ({ is }: { is?: string }) => {
  const t = useT()
  return (
    <Match
      is="teams"
      over={
        is === 'who' ? (
          <Sheet
            side
            title={t('Who said what')}
            foot={
              <Btn soft to="match/react">
                {t('Add yours')}
              </Btn>
            }
          >
            <Rows>
              <Row
                lead={<Coin who="finn" size={40} />}
                title="Finn"
                end={<span style={{ fontSize: 24 }}>🔥</span>}
              />
              <Row
                lead={<Coin who="zoe" size={40} />}
                title="Zoe"
                end={<span style={{ fontSize: 24 }}>🔥</span>}
              />
              <Row
                lead={<Coin who="max" size={40} />}
                title="Max"
                end={<Tag tone="lilac">Vamos.</Tag>}
              />
            </Rows>
          </Sheet>
        ) : (
          <Sheet side title={t('React to the match')}>
            <Picker mine={is === 'mine' ? '🔥' : undefined} />
            <p className="small q">
              {t('One each. Picking another swaps it, pressing it again takes it off.')}
            </p>
          </Sheet>
        )
      }
    />
  )
}

/* ================================================================ choosing the four */
/** One bar per match in a row. The longest one sits down. */
const Queue = ({ who, off, say }: { who: Name[]; off: Name[]; say?: string }) => {
  const t = useT()
  return (
    <div className="col" style={{ gap: 6 }}>
      {who.map((w) => {
        const out = off.includes(w)
        return (
          <div
            key={w}
            className="row"
            style={{
              minHeight: 54,
              padding: '7px 12px 7px 10px',
              borderRadius: 18,
              background: out ? 'var(--pink)' : 'var(--panel)',
              color: out ? 'var(--night)' : 'var(--on)',
            }}
          >
            <Coin who={w} size={36} />
            <b
              style={{
                flex: 'none',
                width: `calc(${Math.max(42, ...who.map((x) => letters(x === ME ? t('You') : n(x)).length * 13))}px * var(--ts,1))`,
              }}
              className="cut"
            >
              {w === ME ? t('You') : n(w)}
            </b>
            <span className="grow row" style={{ gap: 3 }} aria-hidden="true">
              {Array.from({ length: RUN[w] }, (_, i) => (
                <i
                  key={i}
                  style={{
                    width: 11,
                    height: 24,
                    minWidth: 5,
                    borderRadius: 4,
                    background: out ? 'var(--night)' : 'var(--link)',
                  }}
                />
              ))}
            </span>
            {out && <span className="small b">{say ?? t('Sits out')}</span>}
            <b className="num sm" style={{ width: 22, textAlign: 'right' }}>
              {RUN[w]}
            </b>
          </div>
        )
      })}
    </div>
  )
}
type PickP = {
  is?:
    | 'turns'
    | 'random'
    | 'confirm'
    | 'sending'
    | 'four'
    | 'social'
    | 'two'
    | 'friendly'
    | 'cup'
    | 'blocked'
    | 'beaten'
    | 'member'
    | 'unsure'
}
function PickFour({ is = 'turns' }: PickP) {
  const t = useT(),
    { s, back } = useApp(),
    [how, set] = useState<string>(
      is === 'random' || is === 'confirm' ? 'random' : is === 'social' ? 'social' : 'turns',
    ),
    wide = s !== 'phone',
    eight = is === 'two',
    social = how === 'social',
    [cup, setCup] = useState(is !== 'friendly' && is !== 'blocked')
  if (is === 'beaten')
    return (
      <Match
        is="four"
        over={
          <Alert
            title={t('Finn got there first')}
            acts={
              <>
                <Btn to="draw/rest#later">{t('Watch it')}</Btn>
                <Btn soft to="match#four">
                  {t('See the four')}
                </Btn>
              </>
            }
          >
            {t('Finn locked the four at 18:41. There’s only ever one pick, so yours didn’t go through.')}
          </Alert>
        }
      />
    )
  if (is === 'unsure')
    return (
      <Match
        is="five"
        over={
          <Alert
            title={t('The signal dropped')}
            acts={
              <>
                <Btn icon={RefreshCw} to="match#four">
                  {t('Check now')}
                </Btn>
                <Btn soft onClick={back}>
                  {t('Leave it')}
                </Btn>
              </>
            }
          >
            {t(
              'Your pick may have gone through. Check before anyone tries again. It can’t happen twice.',
            )}
          </Alert>
        }
      />
    )
  if (is === 'member')
    return (
      <Match
        is="five"
        over={
          <Sheet side title={t('Who sits out?')}>
            <Queue who={['liv', 'jay', 'maya', 'finn', 'zoe']} off={['liv']} />
            <Note icon={Lock}>
              {t('Anyone who’s in can lock the four. You said you can’t play, so it’s up to them.')}
            </Note>
          </Sheet>
        }
      />
    )
  const title = eight
    ? t('Who’s on which court?')
    : is === 'four'
      ? t('Lock the four?')
      : t('Who sits out?')
  const lock = eight
    ? t('Fill both courts')
    : is === 'four'
      ? t('Lock the four')
      : social
        ? t('Lock all eight')
        : how === 'random'
          ? t('Draw at random')
          : is === 'blocked'
            ? t('Play it as a friendly')
            : is === 'cup'
              ? t('Rest Zoe, lock the four')
              : t('Rest Liv, lock the four')
  const go = eight
    ? 'draw/rest#two'
    : is === 'four'
      ? 'match#four'
      : social
        ? 'match#social'
        : how === 'random'
          ? 'draw/pick#confirm'
          : 'draw/rest'
  const sheet = (
    <Sheet
      side
      title={title}
      foot={
        <>
          <Btn size="lg" busy={is === 'sending'} icon={how === 'random' ? Shuffle : Lock} to={go}>
            {is === 'sending' ? t('Locking it') : lock}
          </Btn>
          <p className="small c q" style={{ flex: wide ? 1 : undefined, alignSelf: 'center' }}>
            {t('One pick. No second goes.')}
          </p>
        </>
      }
    >
      {is !== 'four' && !eight && (
        <Seg
          value={how}
          set={set}
          label={t('How to pick')}
          items={[
            ['turns', t('Fair turns')],
            ['random', t('Random')],
            ...(is === 'social' ? [['social', t('Social eight')] as [string, ReactNode]] : []),
          ]}
        />
      )}
      {is === 'four' ? (
        <>
          <div className="grid4">
            {NIGHT.four.map((w) => (
              <span
                key={w}
                className="col g4 c b"
                style={{
                  alignItems: 'center',
                  minWidth: 0,
                  fontSize: NIGHT.four.some((x) => letters(n(x)).length > 8)
                    ? 'calc(12.5px * var(--ts,1))'
                    : undefined,
                }}
              >
                <Coin who={w} size={60} />
                <span className="cut" style={{ maxWidth: '100%' }}>
                  {w === ME ? t('You') : n(w)}
                </span>
              </span>
            ))}
          </div>
          <p>
            {t(
              'Exactly four of you, so nobody sits out. Anyone who says yes after this goes in reserve.',
            )}
          </p>
        </>
      ) : eight ? (
        <>
          <p>{t('Eight places, nine of you. Shortest run gets on first, and one person sits out.')}</p>
          {(
            [
              ['Court 2', ['ruby', 'zoe', 'max', 'alba']],
              ['Court 3', ['finn', 'nico', 'maya', 'jay']],
            ] as [string, Name[]][]
          ).map(([c, w], i) => (
            <Panel key={c} tone={i ? 'violet' : 'lilac'} gap={8}>
              <b className="h">{c}</b>
              <div className="grid4">
                {w.map((x) => (
                  <span key={x} className="col g4 c small b" style={{ alignItems: 'center' }}>
                    <Coin who={x} size={46} />
                    {x === ME ? t('You') : n(x)}
                  </span>
                ))}
              </div>
            </Panel>
          ))}
          <Queue who={['liv']} off={['liv']} />
          <p className="small q">
            {t('One reserve list covers both courts. Friendlies only, so neither counts for the Cup.')}
          </p>
        </>
      ) : social ? (
        <>
          <div className="row wrap mid" style={{ gap: 9 }}>
            {(['maya', 'finn', 'jay', 'ruby', 'liv', 'nico', 'zoe', 'max'] as Name[]).map((w) => (
              <Coin key={w} who={w} size={wide ? 38 : 62} />
            ))}
          </div>
          <div className="grid3">
            {(
              [
                ['14', t('games')],
                ['7', t('each')],
                ['1', t('court')],
              ] as [string, string][]
            ).map(([a, b], i) => (
              <Panel key={b} tone={(['lime', 'lilac', 'pink'] as const)[i]} gap={2}>
                <b className="num md">{a}</b>
                <b className="small">{b}</b>
              </Panel>
            ))}
          </div>
          <p>
            {t(
              'You partner everyone once and face everyone twice, if the same eight stay to the end. It picks the pairs too.',
            )}
          </p>
          <p className="small q">
            {t(
              'Somebody may rest twice in a row. It’s one court and a friendly. For two games at once, book two courts.',
            )}
          </p>
        </>
      ) : how === 'random' ? (
        <>
          <div className="row mid" style={{ gap: 8, padding: '6px 0' }}>
            {NIGHT.yes.map((w) => (
              <span key={w} className="col g4 c small b" style={{ alignItems: 'center' }}>
                <Coin who={w} size={56} />
                {w === ME ? t('You') : n(w)}
              </span>
            ))}
          </div>
          <Panel tone="lilac">
            <b className="num lg">{t('{0} in {1}', 4, 5)}</b>
            <p>
              {t(
                'That’s everyone’s chance of playing. Runs don’t count, and neither does who presses the button.',
              )}
            </p>
          </Panel>
          {cup && (
            <p className="small q">
              {t(
                'On a Cup night, anyone who’d run out of games to play goes in first. Tonight that’s nobody.',
              )}
            </p>
          )}
        </>
      ) : (
        <>
          {is === 'cup' && (
            <Note icon={Trophy}>
              <b>{t('The Cup decides this one.')}</b>{' '}
              {t(
                'Everyone gets four Cup games, and Zoe’s already had three. It goes back to turns after.',
              )}
            </Note>
          )}
          <Queue
            who={['liv', 'jay', 'maya', 'finn', 'zoe']}
            off={is === 'blocked' ? [] : [is === 'cup' ? 'zoe' : 'liv']}
          />
          <p className="small q">
            {t(
              'Matches in a row since you last sat out. Longest rests first. Saying you can’t play isn’t a rest.',
            )}
          </p>
        </>
      )}
      {is === 'blocked' && (
        <Note icon={Trophy} tone="orange">
          <b>{t('This can’t count for the Winter Cup.')}</b>{' '}
          {t('You’ve had all four of your Cup games. Play it as a friendly, or sit out.')}
        </Note>
      )}
      {!eight && is !== 'four' && (
        <Rows>
          {!social && (
            <Row
              icon={Trophy}
              title={cup ? t('Counts for the Winter Cup') : t('Just a friendly')}
              note={
                cup ? t('Match 4 of 8. Everyone plays four.') : t('Counts in the league, not the Cup')
              }
              end={
                is === 'blocked' ? undefined : (
                  <Switch on={cup} set={setCup} label={t('Counts for the Winter Cup')} />
                )
              }
            />
          )}
          <Row
            icon={Users}
            title={t('If someone drops out')}
            note={t('First reserve goes straight in')}
            to="draw/rules"
          />
        </Rows>
      )}
    </Sheet>
  )
  return (
    <Match
      is={eight ? 'two' : is === 'four' ? 'in' : 'five'}
      over={
        is === 'confirm' ? (
          <Alert
            title={t('Draw it at random?')}
            acts={
              <>
                <Btn icon={Shuffle} to="draw/rest#random">
                  {t('Draw it')}
                </Btn>
                <Btn soft onClick={back}>
                  {t('Not yet')}
                </Btn>
              </>
            }
          >
            {t('One of the five sits out. Nobody can draw again, including you.')}
          </Alert>
        ) : (
          sheet
        )
      }
    />
  )
}
const Rules = ({ ask: on }: { ask?: boolean }) => {
  const t = useT(),
    [ask, set] = useState(!!on),
    [cut, setCut] = useState('60')
  return (
    <Match
      is="five"
      over={
        <Sheet side title={t('If someone drops out')} foot={<Btn to="draw/pick">{t('Keep these')}</Btn>}>
          <Rows>
            {(
              [
                [
                  false,
                  t('First reserve goes straight in'),
                  t('No questions. They said yes, so they play.'),
                ],
                [
                  true,
                  t('Ask the reserves in turn'),
                  t('Each gets a while to say yes before the next.'),
                ],
              ] as [boolean, string, string][]
            ).map(([v, a, b]) => (
              <Row
                key={a}
                lead={<Tick round on={ask === v} />}
                title={a}
                note={b}
                onClick={() => set(v)}
                chev={false}
              />
            ))}
          </Rows>
          {ask && (
            <>
              <Group title={t('Stop asking')}>
                <Seg
                  value={cut}
                  set={setCut}
                  items={[
                    ['0', t('At the start')],
                    ['30', t('30 min before')],
                    ['60', t('An hour before')],
                  ]}
                />
              </Group>
              <Group title={t('How long each person gets')}>
                <div className="grid3">
                  {(
                    [
                      ['1 h', t('a day or more to go')],
                      ['30 min', t('six hours or more')],
                      ['5 min', t('any later')],
                    ] as [string, string][]
                  ).map(([a, b], i) => (
                    <Panel
                      key={a}
                      tone={(['lilac', 'pink', 'lime'] as const)[i]}
                      gap={4}
                      style={{ padding: 13 }}
                    >
                      <b className="num sm">{a}</b>
                      <span className="small">{b}</span>
                    </Panel>
                  ))}
                </div>
              </Group>
              <Note icon={Moon}>
                {t('The clock stops from 22:00 to 08:00, so nobody loses a place in their sleep.')}
              </Note>
            </>
          )}
          <p className="small q">
            {t('This locks with the four. Two-court nights always use the first one.')}
          </p>
        </Sheet>
      }
    />
  )
}

/* ================================================================ choosing the teams */
const Times = ({ k }: { k: number }) => {
  const t = useT()
  return (
    <span className="small b" style={{ textAlign: 'right', lineHeight: 1.25, flex: 'none' }}>
      {t('{0} games', k)}
      <br />
      {t('together')}
    </span>
  )
}
type Sp = [[Name, Name], [Name, Name]]
const SPLITS: Sp[] = [
  [
    ['maya', 'finn'],
    ['jay', 'zoe'],
  ],
  [
    ['maya', 'jay'],
    ['finn', 'zoe'],
  ],
  [
    ['maya', 'zoe'],
    ['finn', 'jay'],
  ],
]
const Split = ({
  of,
  on,
  onClick,
  end,
  tight,
}: {
  tight?: boolean
  of: Sp
  on?: boolean
  onClick?: () => void
  end?: ReactNode
}) => {
  const t = useT(),
    E: any = onClick ? 'button' : 'div'
  return (
    <E
      {...(onClick ? { type: 'button', role: 'radio', 'aria-checked': !!on, onClick } : null)}
      className="row g8"
      style={{
        width: '100%',
        minHeight: 64,
        padding: '9px 14px',
        borderRadius: 20,
        background: on ? 'var(--lime)' : 'var(--panel)',
        color: on ? 'var(--night)' : 'var(--on)',
        textAlign: 'left',
      }}
    >
      <Coins who={of[0]} size={tight ? 25 : 34} on={on ? 'var(--lime)' : undefined} />
      <b className="grow small" style={{ lineHeight: 1.3 }}>
        {of[0].map((w) => (w === ME ? t('You') : n(w))).join(' & ')}
        <br />
        {of[1].map(n).join(' & ')}
      </b>
      {!(tight && end) && (
        <Coins who={of[1]} size={tight ? 25 : 34} on={on ? 'var(--lime)' : undefined} />
      )}
      {end}
      {onClick && <Tick round on={on} />}
    </E>
  )
}
/** Drag anyone onto anyone, or press one and then the other. Both do the same swap. */
function Corners({ order, set }: { order: Name[]; set: (o: Name[]) => void }) {
  const t = useT(),
    { s } = useApp(),
    [ref, b] = useBox(),
    [held, hold] = useState<number | null>(null),
    [d, drag] = useState<{ i: number; x: number; y: number } | null>(null),
    phone = true,
    start = useRef<{ x: number; y: number } | null>(null)
  const c: Set3 = {
      x: 0,
      y: 0,
      w: phone ? Math.min(b.w * 0.86, b.h / 1.424) : Math.min(b.w, b.h * 1.553),
      view: phone ? 'tall' : 'corner',
      turf: 'clay',
      light: 'day',
    },
    at = (i: number) => {
      const q = spot(c, ...(phone ? CORNERS : WIDE)[i]),
        size = Math.max(56, q.m * (phone ? 2.7 : 2.9))
      return { x: q.x, y: q.y - size * 0.3, size }
    }
  const swap = (i: number, j: number) => {
      const o = [...order]
      ;[o[i], o[j]] = [o[j], o[i]]
      set(o)
      hold(null)
    },
    press = (i: number) => (held === null ? hold(i) : held === i ? hold(null) : swap(held, i))
  const drop = (i: number, x: number, y: number) => {
    const j = [0, 1, 2, 3]
      .filter((k) => k !== i)
      .find((k) => Math.hypot(at(k).x - x, at(k).y - y) < at(k).size * 0.9)
    if (j !== undefined) swap(i, j)
  }
  return (
    <div
      ref={ref}
      data-wide-ok=""
      style={{ position: 'relative', height: s === 'phone' ? 'min(46vh,430px)' : 540 }}
      role="group"
      aria-label={t('Who stands where')}
    >
      <Ground c={c} />
      {order.map((w, i) => {
        const p = at(i),
          me = d?.i === i,
          x = me ? p.x + d.x : p.x,
          y = me ? p.y + d.y : p.y
        return (
          <div
            key={w}
            style={{
              ...at0,
              transform: `translate(${x}px,${y}px)`,
              transition: me ? 'none' : `transform .42s ${MOVE}`,
              zIndex: me ? 60 : 10 + i,
            }}
          >
            <button
              type="button"
              className="nt-drag"
              aria-pressed={held === i}
              aria-label={t('{0}, with {1}. Press, then press who to swap with.', n(w), n(order[i ^ 1]))}
              onPointerDown={(e) => {
                start.current = { x: e.clientX, y: e.clientY }
                e.currentTarget.setPointerCapture(e.pointerId)
              }}
              onPointerMove={(e) => {
                if (!start.current) return
                const k = (ref.current!.getBoundingClientRect().width || 1) / b.w,
                  dx = (e.clientX - start.current.x) / k,
                  dy = (e.clientY - start.current.y) / k
                if (Math.hypot(dx, dy) > 6 || d) drag({ i, x: dx, y: dy })
              }}
              onPointerUp={() => {
                start.current = null
                if (d) {
                  drop(i, p.x + d.x, p.y + d.y)
                  drag(null)
                } else press(i)
              }}
              onDragStart={(e) => e.preventDefault()}
              onPointerCancel={() => {
                start.current = null
                drag(null)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  press(i)
                }
              }}
              style={{
                position: 'absolute',
                left: -p.size / 2,
                top: -p.size / 2,
                width: p.size,
                height: p.size,
                borderRadius: '50%',
                scale: me || held === i ? '1.14' : '1',
                transition: 'scale .25s',
              }}
            >
              <Coin
                who={w}
                size={p.size}
                style={{ outline: held === i ? '5px solid #d8ff3e' : undefined, outlineOffset: 5 }}
              />
            </button>
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: -p.size / 2 - 31,
                transform: 'translateX(-50%)',
                padding: '3px 9px 4px',
                borderRadius: 9,
                background: '#0c1240',
                color: '#f5f6ff',
                font: "700 14px/1.25 'DM Sans'",
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
              }}
            >
              {w === ME ? t('You') : n(w)}
            </span>
          </div>
        )
      })}
    </div>
  )
}
type PairP = { is?: 'draw' | 'close' | 'new' | 'pick' | 'swapped' | 'confirm' | 'again' | 'watching' }
function Pairs({ is = 'draw' }: PairP) {
  const t = useT(),
    { s, back } = useApp(),
    wide = s === 'wide',
    phone = s === 'phone',
    [how, set] = useState(
      is === 'close' || is === 'new' ? 'close' : is === 'pick' || is === 'swapped' ? 'pick' : 'draw',
    ),
    [o, setO] = useState<Name[]>(
      is === 'swapped' ? ['maya', 'zoe', 'jay', 'finn'] : ['maya', 'finn', 'jay', 'zoe'],
    )
  const sub = (a: Name, b: Name) =>
      SPLITS.map((x) => x.map((p) => p.map((w) => (w === a ? b : w)))) as Sp[],
    four: Name[] =
      is === 'again'
        ? ['maya', 'finn', 'jay', 'liv']
        : is === 'new'
          ? ['maya', 'alba', 'jay', 'zoe']
          : NIGHT.four,
    splits = is === 'again' ? sub('zoe', 'liv') : is === 'new' ? sub('finn', 'alba') : SPLITS,
    mate = o[o.indexOf('maya') ^ 1],
    same = SPLITS.findIndex((x) => x[0].includes(mate))
  const form = (w: Name) => D.form[w].reduce((a, b) => a + b, 0 as number),
    games = (k: number) => <Times k={k} />
  if (is === 'watching')
    return (
      <Match
        is="four"
        over={
          <Sheet side title={t('Who’s with who?')}>
            <p>
              {t(
                'Any of the four on court can sort the teams, and so can Maya. You’ll see it when they do.',
              )}
            </p>
            <Rows>
              {NIGHT.four.map((w) => (
                <Row
                  key={w}
                  lead={<Coin who={w} size={40} />}
                  title={n(w)}
                  note={
                    w === 'maya'
                      ? t('Organiser, and playing')
                      : w === 'finn'
                        ? t('Booked it, and playing')
                        : t('Playing')
                  }
                />
              ))}
            </Rows>
          </Sheet>
        }
      />
    )
  const lock =
      how === 'pick'
        ? t('Lock these pairs')
        : how === 'close'
          ? t('Lock the closest')
          : t('Draw the teams'),
    go = how === 'pick' ? 'match#teams' : how === 'close' ? 'draw/teams#close' : 'draw/teams'
  const left =
    how === 'pick' ? (
      <Corners order={o} set={setO} />
    ) : (
      <Court
        view="tall"
        turf="clay"
        people={four.map((w, i) => ({ who: w, x: [-4.4, -1.5, 1.5, 4.4][i], z: 0, name: true }))}
        coin={2.5}
        style={{ width: phone ? '64%' : wide ? 400 : 380, margin: '0 auto' }}
      />
    )
  const right =
    how === 'draw' ? (
      <>
        <p className="lead">
          {is === 'again'
            ? t('Liv’s in, so the old teams don’t stand. One of these three, each as likely.')
            : t('One of these three, each as likely as the others.')}
        </p>
        <div className="col g8">
          {splits.map((x, i) => (
            <Split key={i} of={x} />
          ))}
        </div>
      </>
    ) : how === 'close' ? (
      is === 'new' ? (
        <>
          <p className="lead">
            {t('Alba’s only played twice here, so there isn’t enough form to go on.')}
          </p>
          <p>
            {t('Until everyone’s had five games, it goes for the pairs who’ve played together least.')}
          </p>
          <div className="col g8">
            {[0, 2, 1].map((i, k) => (
              <Split key={i} of={splits[i]} on={!k} end={games([14, 16, 20][k])} />
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="lead">{t('Wins from everyone’s last ten. Zoe’s had a rough patch.')}</p>
          <Panel>
            <div className="grid4">
              {four.map((w) => (
                <span key={w} className="col g4 c" style={{ alignItems: 'center' }}>
                  <Coin who={w} size={48} />
                  <b className="num md">{form(w)}</b>
                  <span className="small q">{t('of {0}', 10)}</span>
                </span>
              ))}
            </div>
          </Panel>
          <p>
            {t(
              'Whoever gets Zoe, the gap’s the same. So it goes to the pairs who’ve played together least.',
            )}
          </p>
          <div className="col g8">
            {[2, 1, 0].map((i, k) => (
              <Split key={i} of={splits[i]} on={!k} end={games([18, 20, 22][k])} />
            ))}
          </div>
          <p className="small q">{t('It aims for an even game. It isn’t a rating of anybody.')}</p>
        </>
      )
    ) : (
      <>
        <p className="lead">{t('Drag someone onto someone, or press one and then the other.')}</p>
        <div className="col g8" role="radiogroup" aria-label={t('The three ways to split you')}>
          {SPLITS.map((x, i) => (
            <Split key={i} of={x} on={same === i} onClick={() => setO([...x[0], ...x[1]])} />
          ))}
        </div>
      </>
    )
  return (
    <Page
      sky="violet"
      back
      title={WHEN}
      nav={!phone}
      tab="matches"
      over={
        is === 'confirm' ? (
          <Alert
            title={t('Draw the teams?')}
            acts={
              <>
                <Btn icon={Shuffle} to="draw/teams">
                  {t('Draw them')}
                </Btn>
                <Btn soft onClick={back}>
                  {t('Not yet')}
                </Btn>
              </>
            }
          >
            {t('Whatever comes out stands. They only change if one of the four drops out.')}
          </Alert>
        ) : undefined
      }
      dock={
        <Btn size="lg" icon={how === 'pick' ? Lock : how === 'close' ? Scale : Shuffle} to={go}>
          {lock}
        </Btn>
      }
    >
      <Css />
      <h1 className="scene">
        {is === 'again'
          ? t('New four. New teams.')
          : how === 'pick'
            ? t('Go on then, you pick.')
            : how === 'close'
              ? t('Make it close.')
              : t('Who’s with who?')}
      </h1>
      <div style={{ maxWidth: 620 }}>
        <Seg
          value={how}
          set={set}
          label={t('How to sort the teams')}
          items={[
            ['draw', t('Draw')],
            ['close', t('Close game')],
            ['pick', t('You pick')],
          ]}
        />
      </div>
      {wide ? (
        <div className="cols" style={{ alignItems: 'start' }}>
          <div>{left}</div>
          <div className="col g16">{right}</div>
        </div>
      ) : (
        <>
          {how !== 'close' && left}
          {right}
        </>
      )}
    </Page>
  )
}

/* ================================================================ who picked what */
const Rec = ({ children, k }: { children: ReactNode; k: string }) => (
  <div className="row top" style={{ padding: '10px 0' }}>
    <span className="small q" style={{ width: 104, flex: 'none', paddingTop: 1 }}>
      {k}
    </span>
    <div className="grow b">{children}</div>
  </div>
)
function Record({
  sum = 'ok',
  close,
  teams,
}: {
  sum?: 'ok' | 'checking' | 'bad' | 'sample'
  close?: boolean
  teams?: boolean
}) {
  const t = useT(),
    { s } = useApp(),
    tight = s === 'tablet'
  return (
    <>
      <div className="col g8">
        <h2 className="title" style={{ fontSize: 32 }}>
          {teams ? t('Maya and Finn') : close ? t('Close game') : t('Liv rested')}
        </h2>
        <p>
          {teams
            ? t('There are three ways to split four people. Each was as likely, and this one came out.')
            : close
              ? t(
                  'Zoe had three wins from ten and the other three had seven, so every split left the same gap. It went to the pairs who’d played together least.',
                )
              : t('Liv had played six in a row. Nobody else had played more than four.')}
        </p>
      </div>
      {teams ? (
        <div className="col g8">
          {[0, 1, 2].map((i) => (
            <Split key={i} of={SPLITS[i]} on={!i} tight={tight} />
          ))}
        </div>
      ) : close ? (
        <div className="col g8">
          {[2, 1, 0].map((i, k) => (
            <Split key={i} of={SPLITS[i]} on={!k} tight={tight} end={<Times k={[18, 20, 22][k]} />} />
          ))}
        </div>
      ) : (
        <Queue who={['liv', 'jay', 'maya', 'finn', 'zoe']} off={['liv']} />
      )}
      <Panel gap={0}>
        <Rec k={t('How')}>
          {close ? t('Close game') : teams ? t('Drawn at random') : t('Fair turns')}
        </Rec>
        <hr className="hr" />
        <Rec k={t('Who pressed it')}>Maya</Rec>
        <hr className="hr" />
        <Rec k={t('When')}>{t('Monday 4 January, {0}', close || teams ? '18:44' : '18:42')}</Rec>
        <hr className="hr" />
        <Rec k={t('In at the time')}>Maya, Finn, Jay, Zoe{close || teams ? '' : ', Liv'}</Rec>
        <hr className="hr" />
        <Rec k={t('Reserves')}>Liv</Rec>
      </Panel>
      {sum === 'ok' ? (
        <Note icon={ShieldCheck}>
          <b>{t('Nothing’s been changed since.')}</b>{' '}
          {t('The signature matches your squad’s key, and this record follows on from the one before.')}
        </Note>
      ) : sum === 'checking' ? (
        <Note icon={Hourglass}>{t('Checking the signature')}</Note>
      ) : sum === 'bad' ? (
        <Note icon={ShieldAlert} tone="err">
          <b>{t('We couldn’t check this one.')}</b>{' '}
          {t(
            'The record may be fine. Ask Maya to open it, and if it still won’t check, contact whoever hosts your squad.',
          )}
        </Note>
      ) : (
        <Note icon={CircleHelp}>
          {t('This is a sample squad. Its records stay on this device and aren’t signed.')}
        </Note>
      )}
      <Btn icon={Play} to={close || teams ? 'draw/teams#later' : 'draw/rest#later'}>
        {t('Watch it back')}
      </Btn>
    </>
  )
}
function Hist({
  is = 'list',
}: {
  is?: 'list' | 'record' | 'teams' | 'close' | 'checking' | 'bad' | 'sample' | 'replaced' | 'empty'
}) {
  const t = useT(),
    { s, p } = useApp(),
    phone = s === 'phone',
    sum = is === 'checking' ? 'checking' : is === 'bad' ? 'bad' : is === 'sample' ? 'sample' : 'ok',
    detail = ['record', 'teams', 'close', 'checking', 'bad', 'sample'].includes(is)
  if (phone && detail)
    return (
      <Page sky="page" back title={t('Pick record')} nav={false}>
        <Record sum={sum as any} close={is === 'close'} teams={is === 'teams'} />
      </Page>
    )
  const step = (
    time: string,
    who: Name,
    a: string,
    b: string,
    faces: Name[],
    to?: string,
    watch?: string,
  ) => (
    <Panel key={time + a} gap={10}>
      <div className="row">
        <Coin who={who} size={40} />
        <div className="grow">
          <b className="h">{a}</b>
          <p className="small q">{b}</p>
        </div>
        <b className="num sm">{time}</b>
      </div>
      <div className="row wrap between">
        <Coins who={faces} size={34} />
        <span className="row g8">
          {watch && (
            <Btn size="sm" icon={Play} to={watch}>
              {t('Watch')}
            </Btn>
          )}
          {to && (
            <Btn size="sm" soft to={to}>
              {t('Record')}
            </Btn>
          )}
        </span>
      </div>
    </Panel>
  )
  return (
    <Page
      sky="page"
      back
      title={t('Pick history')}
      nav={!phone}
      tab="matches"
      aside={
        is === 'empty' ? undefined : (
          <div className="scroll">
            <div className="col g16" style={{ padding: 20 }}>
              <Record sum={sum as any} close={is === 'close'} teams={is === 'teams'} />
            </div>
          </div>
        )
      }
    >
      <h1 className="scene">{is === 'empty' ? t('Nothing picked yet.') : t('No funny business.')}</h1>
      <p className="lead q" style={{ maxWidth: 540 }}>
        {is === 'empty'
          ? t('Once somebody locks the four, how it was done shows up here for good.')
          : t('Every pick is kept, signed and in order. None of them can be done twice.')}
      </p>
      {is === 'empty' && (
        <Court
          view={phone ? 'tall' : 'corner'}
          turf="mint"
          people={seats([null, null, null, null], phone ? 'tall' : 'side')}
          coin={2.2}
          style={phone ? { width: '78%', margin: '0 auto' } : { maxWidth: 760 }}
        />
      )}
      {is !== 'empty' && (
        <Group title={t('Monday 4 January')}>
          {step(
            '18:42',
            'maya',
            t('Maya rested Liv'),
            t('Fair turns. Six in a row.'),
            NIGHT.four,
            'match/picks#record',
            'draw/rest#later',
          )}
          {step(
            '18:44',
            'maya',
            t('Maya drew the teams'),
            t('At random. One in three.'),
            NIGHT.four,
            'match/picks#teams',
            'draw/teams#later',
          )}
        </Group>
      )}
      {is === 'replaced' && (
        <Group title={t('Tuesday 5 January')}>
          {step('12:10', 'zoe', t('Zoe dropped out'), t('Every score call was wiped'), [
            'maya',
            'finn',
            'jay',
          ])}
          {step(
            '12:31',
            'liv',
            t('Liv took the place'),
            t('First reserve, 21 minutes after being asked'),
            ['maya', 'finn', 'jay', 'liv'],
            'match/picks#record',
          )}
        </Group>
      )}
      {is !== 'empty' && p === 'web' && (
        <div className="row wrap">
          <Btn soft icon={Download}>
            {t('Download the records')}
          </Btn>
          <p className="small q grow" style={{ minWidth: 200 }}>
            {t(
              'A signature shows if a record was edited later. It doesn’t prove the shuffle was lucky or unlucky.',
            )}
          </p>
        </div>
      )}
    </Page>
  )
}

/* ================================================================ somebody drops out */
/** Counts down for real, unless the squad's asleep. */
const Count = ({ from, stop, size }: { from: number; stop?: boolean; size?: number }) => {
  const { still } = useApp(),
    [x, set] = useState(from)
  useEffect(() => {
    if (still || stop) return
    const id = setInterval(() => set((v) => Math.max(0, v - 1)), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <b className="num xl" role="timer" style={{ fontVariantNumeric: 'tabular-nums', fontSize: size }}>
      {Math.floor(x / 60)}:{String(x % 60).padStart(2, '0')}
    </b>
  )
}
type ResP = {
  is?: 'turn' | 'paused' | 'shared' | 'missed' | 'filled' | 'late' | 'join' | 'joined' | 'watch' | 'none'
}
function Reserve({ is = 'turn' }: ResP) {
  const t = useT(),
    { s } = useApp(),
    phone = s === 'phone',
    gap: (Name | null)[] = ['maya', 'finn', 'jay', null]
  const S = (
      {
        turn: ['pink', t('Zoe’s out. Want in?'), t('You’re first reserve, so it’s yours to take.')],
        paused: [
          'night',
          t('Sleep on it.'),
          t('Zoe dropped out at 21:42. It’s your place to take, and the clock’s asleep too.'),
        ],
        shared: [
          'pink',
          t('First to press it plays.'),
          t('Everyone’s had a turn, so it’s open to all of you.'),
        ],
        missed: [
          'pink',
          t('You missed your turn.'),
          t('Nico’s being asked now. If nobody takes it, it opens up to everyone, you included.'),
        ],
        filled: [
          'page',
          t('Nico got there first.'),
          t('The place has gone. You’re still in reserve if anyone else drops out.'),
        ],
        late: ['page', t('Too late to swap.'), t('Offers stopped at 18:00, an hour before the start.')],
        join: [
          'green',
          t('Want to be on call?'),
          t('If someone drops out you get asked first, because you’re top of the list.'),
        ],
        joined: ['green', t('You’re on call.'), t('First in line. We’ll ask if anyone drops out.')],
        watch: [
          'pink',
          t('Zoe’s out. Liv’s been asked.'),
          t('You can’t hurry it. If Liv passes, it moves on by itself.'),
        ],
        none: [
          'orange',
          t('Nobody on the bench.'),
          t('Zoe’s out and there’s no reserve. Nico and Max still haven’t replied.'),
        ],
      } as Record<string, [any, string, string]>
    )[is],
    on = ['turn', 'paused', 'shared'].includes(is)
  const act =
    is === 'turn' ? (
      <>
        <Btn size="lg" to="match#changed">
          {t('I’ll play')}
        </Btn>
        <Btn soft to="match">
          {t('Not this one')}
        </Btn>
      </>
    ) : is === 'paused' ? (
      <>
        <Btn size="lg" to="match#changed">
          {t('I’ll play')}
        </Btn>
        <Btn soft to="match">
          {t('Not this one')}
        </Btn>
      </>
    ) : is === 'shared' ? (
      <Btn size="lg" to="match#changed">
        {t('I’ll play')}
      </Btn>
    ) : is === 'join' ? (
      <>
        <Btn size="lg" to="match/reserve#joined">
          {t('Put me on call')}
        </Btn>
        <Btn soft to="match#bench">
          {t('No thanks')}
        </Btn>
      </>
    ) : is === 'joined' ? (
      <>
        <Btn size="lg" to="predict#bench">
          {t('Call the score')}
        </Btn>
        <Btn soft to="match/reserve#join">
          {t('Take me off call')}
        </Btn>
      </>
    ) : is === 'none' ? (
      <Btn size="lg" to="match/nudge">
        {t('Give them a nudge')}
      </Btn>
    ) : (
      <Btn soft to="match">
        {t('Back to the match')}
      </Btn>
    )
  const clock =
    is === 'turn' ? (
      <Panel tone="lime" gap={4}>
        <b>{t('Left to say yes')}</b>
        <Count from={2530} />
        <p>{t('Until 19:42. After that it’s Nico’s turn.')}</p>
      </Panel>
    ) : is === 'paused' ? (
      <Panel tone="lilac" gap={4}>
        <span className="row g8">
          <Moon size={20} strokeWidth={2.4} />
          <b>{t('Stopped until 08:00')}</b>
        </span>
        <Count from={2530} stop />
        <p>
          {t('It starts again in the morning with the same time left. Say yes now if you already know.')}
        </p>
      </Panel>
    ) : is === 'watch' ? (
      <Panel tone="lime" gap={4}>
        <b>{t('Liv’s turn')}</b>
        <Count from={2530} />
        <p>{t('Until 19:42')}</p>
      </Panel>
    ) : null
  const line = (
    <Group title={t('Who gets asked, in order')}>
      <Rows>
        {is === 'none' ? (
          <Row
            lead={<Coins who={['nico', 'max']} size={36} />}
            title={t('Nico, Max')}
            note={t('Haven’t replied, so they can’t be asked')}
          />
        ) : (
          <>
            <Row
              lead={
                <Coin
                  who="liv"
                  size={40}
                  mark={['missed', 'shared', 'join', 'joined'].includes(is) ? undefined : 'wait'}
                />
              }
              title="Liv"
              note={
                is === 'shared'
                  ? t('Can take it now')
                  : is === 'missed'
                    ? t('Missed the hour. Back in if it opens up.')
                    : is === 'join'
                      ? t('Rested this one, so first in line')
                      : is === 'joined'
                        ? t('First in line')
                        : t('Being asked now')
              }
            />
            <Row
              lead={<Coin who="nico" size={40} />}
              title="Nico"
              note={
                is === 'shared'
                  ? t('Can take it now')
                  : is === 'missed'
                    ? t('Being asked until 20:42')
                    : t('Next, for an hour')
              }
            />
            <Row
              lead={<Coin who="max" size={40} />}
              title="Max"
              note={is === 'shared' ? t('Can take it now') : t('Then it’s open to all three')}
            />
          </>
        )}
      </Rows>
    </Group>
  )
  const court = (
    <Court
      view={phone ? 'side' : 'corner'}
      turf="blue"
      flood={S[0] === 'night' ? true : undefined}
      people={
        is === 'filled'
          ? seats(['maya', 'finn', 'jay', 'nico'])
          : is === 'join' || is === 'joined'
            ? [...seats(NIGHT.four), { who: 'liv', x: 6.6, z: 0, name: true, under: true }]
            : seats(gap)
      }
      coin={2.1}
      style={{ maxWidth: 760 }}
    />
  )
  const fine =
    is === 'turn' || is === 'paused'
      ? t(
          'Saying no is final for this place. Missing your turn isn’t. The others keep their places and score calls are cleared.',
        )
      : is === 'join'
        ? t(
            'You’ll get between five minutes and an hour to answer, depending how close it is. The clock stops from 22:00 to 08:00.',
          )
        : undefined
  return (
    <Page
      sky={S[0]}
      back
      title={WHEN}
      nav={!phone}
      tab="matches"
      dock={act}
      bodyStyle={
        phone && (on || is === 'join' || is === 'joined') && is !== 'shared'
          ? { paddingBottom: 180 }
          : undefined
      }
    >
      <div className="stage">
        <h1 className="scene">{S[1]}</h1>
        <p className="lead" style={{ maxWidth: 540 }}>
          {S[2]}
        </p>
      </div>
      {s !== 'wide' ? (
        <>
          {court}
          {clock}
          {fine && <p className="small q">{fine}</p>}
          {is !== 'filled' && is !== 'late' && line}
        </>
      ) : (
        <div className="cols" style={{ gridTemplateColumns: '1.9fr 1fr', alignItems: 'start' }}>
          <div>{court}</div>
          <div className="col g16">
            {clock}
            {fine && <p className="small q">{fine}</p>}
            {is !== 'filled' && is !== 'late' && line}
          </div>
        </div>
      )}
    </Page>
  )
}
type SwapP = { is?: 'form' | 'waiting' | 'asked' | 'expired' | 'done' | 'others' }
function Swap({ is = 'form' }: SwapP) {
  const t = useT(),
    { s, back } = useApp(),
    [off, setOff] = useState<Name>('zoe'),
    [why, setWhy] = useState('hurt'),
    phone = s === 'phone'
  if (is === 'asked' || is === 'done')
    return (
      <Page
        sky={is === 'done' ? 'pink' : 'night'}
        back
        title={WHEN}
        nav={!phone}
        tab="matches"
        dock={
          is === 'done' ? (
            <Btn size="lg" to="match">
              {t('Back to the match')}
            </Btn>
          ) : (
            <>
              <Btn size="lg" to="match/swap#done">
                {t('I’m on my way')}
              </Btn>
              <Btn soft to="match">
                {t('Can’t, sorry')}
              </Btn>
            </>
          )
        }
        bodyStyle={phone && is === 'asked' ? { paddingBottom: 180 } : undefined}
      >
        <div className="stage">
          <h1 className="scene">
            {is === 'done' ? t('Liv’s on for Zoe.') : t('Zoe’s hurt. Can you step in?')}
          </h1>
          <p className="lead" style={{ maxWidth: 540 }}>
            {is === 'done'
              ? t('Liv said yes at 19:14. That’s the one swap for tonight.')
              : t('Maya’s asked you. It only happens if you say yes.')}
          </p>
        </div>
        <div
          className={s !== 'wide' ? 'col g16' : 'cols'}
          style={s === 'wide' ? { alignItems: 'start' } : undefined}
        >
          <Court
            view={is === 'done' ? 'tall' : phone ? 'side' : 'corner'}
            turf="blue"
            flood={is === 'asked' ? true : undefined}
            people={
              is === 'done'
                ? (['maya', 'finn', 'jay', 'liv'] as Name[]).map((w, i) => ({
                    who: w,
                    x: (i - 1.5) * 2.93,
                    z: 0,
                    name: true,
                  }))
                : seats(['maya', 'finn', 'jay', null])
            }
            coin={is === 'done' ? 2.5 : 2.1}
            motion={is === 'done' ? 'drop' : undefined}
            style={
              is === 'done' ? { width: phone ? '80%' : 'min(100%,400px)', margin: '0 auto' } : undefined
            }
          />
          <div className="col g16">
            {is === 'asked' && (
              <Panel tone="lime" gap={4}>
                <b>{t('Left to say yes')}</b>
                <Count from={552} />
              </Panel>
            )}
            {is === 'done' && (
              <Rows>
                <Row
                  lead={<Coin who="zoe" size={40} out />}
                  title={t('Zoe’s off')}
                  note={t('Hurt, and done for tonight')}
                />
                <Row
                  lead={<Coin who="liv" size={40} mark="yes" />}
                  title={t('Liv’s on')}
                  note={t('Seventh in a row')}
                />
              </Rows>
            )}
            <p className="small q">
              {is === 'done'
                ? t('Every score call made for the old four has been wiped.')
                : t('If you say yes, you take that spot and every score call is wiped.')}
            </p>
          </div>
        </div>
      </Page>
    )
  if (is === 'waiting' || is === 'expired' || is === 'others')
    return (
      <Match
        is="playing"
        over={
          <Sheet
            side
            title={is === 'expired' ? t('Liv didn’t answer') : t('Waiting for Liv')}
            foot={
              is === 'expired' ? (
                <Btn to="match/swap">{t('Ask someone else')}</Btn>
              ) : is === 'others' ? undefined : (
                <Btn soft onClick={back}>
                  {t('Take it back')}
                </Btn>
              )
            }
          >
            <div className="row mid" style={{ gap: 18, padding: '8px 0' }}>
              <Coin who="zoe" size={84} out />
              <ArrowLeftRight size={28} strokeWidth={2.4} />
              <Coin who="liv" size={84} />
            </div>
            {is === 'expired' ? (
              <p>{t('Ten minutes went by, so nothing’s changed. Zoe’s still down as playing.')}</p>
            ) : (
              <>
                <Panel tone="lime" gap={4}>
                  <b>{t('Left for Liv to say yes')}</b>
                  <Count from={552} />
                </Panel>
                <p>
                  {is === 'others'
                    ? t('Maya’s asked Liv to come on for Zoe, who’s hurt. Only Liv can say yes.')
                    : t('Only Liv can say yes. Until then Zoe’s still down as playing.')}
                </p>
              </>
            )}
          </Sheet>
        }
      />
    )
  return (
    <Match
      is="playing"
      over={
        <Sheet
          side
          title={t('Who can’t play?')}
          foot={
            <Btn icon={ArrowLeftRight} to="match/swap#waiting">
              {t('Ask Liv')}
            </Btn>
          }
        >
          <div className="grid4" role="radiogroup" aria-label={t('Who can’t play?')}>
            {NIGHT.four.map((w) => (
              <button
                type="button"
                role="radio"
                aria-checked={off === w}
                key={w}
                onClick={() => setOff(w)}
                className="col g8 c b"
                style={{
                  alignItems: 'center',
                  padding: '12px 4px 10px',
                  borderRadius: 20,
                  background: off === w ? 'var(--loss)' : 'var(--panel)',
                  color: off === w ? 'var(--night)' : 'var(--on)',
                }}
              >
                <Coin who={w} size={52} />
                <Under>{w === ME ? t('You') : n(w)}</Under>
              </button>
            ))}
          </div>
          <Group title={t('What happened?')}>
            <Seg
              value={why}
              set={setWhy}
              items={[
                ['hurt', t('Hurt')],
                ['late', t('Running late')],
                ['gone', t('No-show')],
              ]}
            />
          </Group>
          <Group title={t('Who’s coming on?')}>
            <Rows>
              <Row
                lead={<Coin who="liv" size={40} />}
                title="Liv"
                note={t('First reserve, and said yes to tonight')}
                end={<Tick round on />}
              />
            </Rows>
          </Group>
          <p className="small q">
            {t(
              '{0} has ten minutes to answer. One swap a match. The others keep their places. Every score call is wiped if the swap goes through.',
              'Liv',
            )}
          </p>
        </Sheet>
      }
    />
  )
}
function Played({ full, sure }: { full?: boolean; sure?: boolean }) {
  const t = useT(),
    { s, back } = useApp(),
    phone = s === 'phone',
    [who, set] = useState<(Name | null)[]>(
      full ? ['maya', 'finn', 'jay', 'nico'] : ['maya', 'finn', 'jay', null],
    ),
    ok = who.every(Boolean)
  const tap = (w: Name) =>
    set((o) => {
      const i = o.indexOf(w)
      if (i >= 0) return o.map((x, k) => (k === i ? null : x))
      const j = o.indexOf(null)
      return j < 0 ? o : o.map((x, k) => (k === j ? w : x))
    })
  const faces = (
    <div
      style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 8 }}
      role="group"
      aria-label={t('Who was there?')}
    >
      {(['maya', 'finn', 'jay', 'zoe', 'liv', 'nico', 'max', 'ruby'] as Name[]).map((w) => {
        const i = who.indexOf(w),
          on = i >= 0
        return (
          <button
            type="button"
            key={w}
            aria-pressed={on}
            onClick={() => tap(w)}
            className="col g8 c b"
            style={{
              alignItems: 'center',
              padding: '12px 4px 10px',
              borderRadius: 20,
              background: on ? 'var(--lime)' : 'var(--panel)',
              color: on ? 'var(--night)' : 'var(--on)',
            }}
          >
            <Coin who={w} size={50} />
            <Under>{w === ME ? t('You') : n(w)}</Under>
          </button>
        )
      })}
    </div>
  )
  return (
    <Page
      sky="orange"
      back
      title={WHEN}
      nav={!phone}
      tab="matches"
      over={
        sure ? (
          <Alert
            title={t('Is this who played?')}
            acts={
              <>
                <Btn to="score/add">{t('Yes, add the score')}</Btn>
                <Btn soft onClick={back}>
                  {t('Not quite')}
                </Btn>
              </>
            }
          >
            {t(
              'You and Finn against Jay and Nico. It’s saved as a friendly, and the pairs can’t be changed afterwards.',
            )}
          </Alert>
        ) : undefined
      }
      dock={
        <Btn size="lg" icon={Lock} notReady={!ok} to="match/played#sure">
          {ok ? t('That’s who played') : t('One more to find')}
        </Btn>
      }
    >
      <div className="stage">
        <h1 className="scene">{t('Who was really there?')}</h1>
        <p className="lead" style={{ maxWidth: 540 }}>
          {t('You first, then your partner, then the other two. Press a face to take it off.')}
        </p>
      </div>
      <div
        className={s !== 'wide' ? 'col g16' : 'cols'}
        style={s === 'wide' ? { gridTemplateColumns: '1.9fr 1fr', alignItems: 'start' } : undefined}
      >
        <Court view={phone ? 'side' : 'corner'} turf="blue" people={seats(who)} coin={2.1} />
        <div className="col g16">
          {faces}
          <p className="small q">{t('This is for saying what happened, not for drawing again.')}</p>
        </div>
      </div>
    </Page>
  )
}

/* ================================================================ calling the score */
type Pred = { is?: 'open' | 'called' | 'more' | 'bench' | 'revealed' | 'settled' | 'wiped' | 'missed' }
const CALLS: [Name, string, number][] = [
  ['liv', '2–1', 5],
  ['maya', '2–0', 3],
  ['finn', '2–0', 3],
  ['ruby', '1–2', 0],
  ['jay', '0–2', 0],
]
function Predict({ is = 'open' }: Pred) {
  const t = useT(),
    { s } = useApp(),
    phone = s === 'phone',
    liv = is === 'bench',
    [v, set] = useState<string | undefined>(is === 'called' || is === 'more' ? '2–0' : undefined),
    [more, open] = useState(is === 'more'),
    shut = is === 'revealed' || is === 'settled' || is === 'missed',
    settled = is === 'settled'
  const A2 = liv ? t('Maya & Finn') : t('You & Finn'),
    shown = settled ? '2–1' : v,
    [a, b] = shown ? shown.split('–') : []
  const opt = (c: string, sm?: boolean) => (
    <button
      type="button"
      key={c}
      role="radio"
      aria-checked={v === c}
      aria-label={t('{0} sets to {1}', c[0], c[2])}
      onClick={() => set(v === c ? undefined : c)}
      style={{
        minHeight: sm ? 56 : 84,
        borderRadius: 22,
        textAlign: 'center',
        font: `400 ${sm ? 26 : 42}px/1 Anton`,
        background: v === c ? 'var(--lime)' : 'var(--panel)',
        color: v === c ? 'var(--night)' : 'var(--on)',
        transition: 'background .2s',
      }}
    >
      {c}
    </button>
  )
  const head =
    is === 'revealed'
      ? t('Three for you. Two against.')
      : settled
        ? t('Liv called it exactly.')
        : is === 'missed'
          ? t('No calls this time.')
          : is === 'wiped'
            ? t('New four. Call it again.')
            : v
              ? t('Sealed.')
              : liv
                ? t('Bench duty. How’s it going?')
                : t('How’s this going to go?')
  const sub =
    is === 'revealed'
      ? t('It’s 19:00, so everyone can see. No take-backs.')
      : settled
        ? t('Right winner is three points. Right score is two more.')
        : is === 'missed'
          ? t('Calls closed at 19:00 and nobody made one.')
          : is === 'wiped'
            ? t('Liv’s in for Zoe, so every call so far has gone.')
            : v
              ? t('Nobody sees it until 19:00 on Thursday. Press another to change it.')
              : t('Three points for the winner, two more for the score. Secret until 19:00 on Thursday.')
  const people: Seat[] =
    is === 'wiped' ? seats(['maya', 'finn', 'jay', 'liv']) : seats(NIGHT.four, 'side', {}, !!shown)
  const court = (
    <Court
      view={!phone ? 'corner' : is === 'missed' ? 'tall' : 'side'}
      turf="blue"
      people={phone && is === 'missed' ? seats(NIGHT.four, 'tall') : people}
      paint={shown ? { near: a, far: b } : undefined}
      coin={2}
      style={phone && is === 'missed' ? { width: '80%', margin: '0 auto' } : { maxWidth: 780 }}
    >
      {v && !shut && (
        <span
          className="a-stamp"
          style={{
            position: 'absolute',
            zIndex: 900,
            left: '50%',
            top: '24%',
            marginLeft: -62,
            padding: '4px 14px 6px',
            borderRadius: 12,
            background: 'var(--lime)',
            color: 'var(--night)',
            font: '400 30px/1.1 Anton',
            transform: 'rotate(-3deg)',
          }}
        >
          {t('Sealed')}
        </span>
      )}
    </Court>
  )
  const pick = (
    <div role="radiogroup" aria-label={t('Your call')} className="col g8">
      <div className="grid2">
        <div className="col g8">
          <span className="row g8">
            <Coins who={['maya', 'finn']} size={28} on="var(--sky)" />
            <b className="small">{A2}</b>
          </span>
          {opt('2–0')}
          {opt('2–1')}
        </div>
        <div className="col g8">
          <span className="row g8">
            <Coins who={is === 'wiped' ? ['jay', 'liv'] : ['jay', 'zoe']} size={28} on="var(--sky)" />
            <b className="small">{is === 'wiped' ? t('Jay & Liv') : t('Jay & Zoe')}</b>
          </span>
          {opt('0–2')}
          {opt('1–2')}
        </div>
      </div>
      {more ? (
        <>
          <p className="small q" style={{ paddingTop: 6 }}>
            {t('If you run out of time, or play all three')}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 6 }}>
            {['1–0', '1–1', '0–1', '3–0', '0–3'].map((c) => opt(c, true))}
          </div>
        </>
      ) : (
        <Text onClick={() => open(true)}>{t('Something else')}</Text>
      )}
    </div>
  )
  const who = (
    <Rows>
      <Row
        lead={<Coins who={liv || is === 'wiped' ? ['finn'] : ['liv', 'ruby', 'finn']} size={36} />}
        title={
          is === 'wiped'
            ? t('Finn’s already called it again')
            : liv
              ? t('Finn’s called it')
              : t('Liv, Ruby and Finn have called it')
        }
        note={t('Who, but not what. That’s sealed too.')}
        end={<Lock size={20} />}
      />
    </Rows>
  )
  const side = (list: typeof CALLS, tone: 'lime' | 'lilac' | undefined, name: string) => (
    <Panel tone={tone} gap={10}>
      <b>{name}</b>
      {list.map(([w, c, p]) => (
        <div className="row g8" key={w}>
          <Coin who={w} size={38} />
          <span className={settled || !phone ? 'grow row g8' : 'grow col'} style={{ minWidth: 0 }}>
            <b className="grow cut" style={{ maxWidth: '100%' }}>
              {w === ME ? t('You') : n(w)}
            </b>
            <b className="num sm">{c}</b>
          </span>
          {settled && (
            <span
              className="tag ink"
              style={
                p
                  ? { background: 'var(--lime)', color: 'var(--night)' }
                  : { background: 'var(--night)', color: 'var(--chalk)' }
              }
            >
              {p ? t('+{0}', p) : t('0')}
            </span>
          )}
        </div>
      ))}
    </Panel>
  )
  const board = (
    <>
      <div className={phone && !settled ? 'grid2' : 'col'}>
        {side(CALLS.slice(0, 3), settled ? undefined : 'lime', t('You & Finn'))}
        {side(CALLS.slice(3), 'lilac', t('Jay & Zoe'))}
      </div>
      {settled && (
        <Rows>
          <Row
            icon={Trophy}
            title={t('Prediction league')}
            note={t('Everyone’s points, season so far')}
            to="stats"
          />
        </Rows>
      )}
    </>
  )
  return (
    <Page
      sky={settled ? 'lime' : 'green'}
      back
      title={shut ? t('The calls') : t('Call the score')}
      nav={!phone}
      tab="matches"
      dock={
        shut || v ? (
          <Btn soft={!v} size="lg" to={settled ? 'match#over' : 'match#teams'}>
            {t('Back to the match')}
          </Btn>
        ) : undefined
      }
    >
      <Css />
      <div className="stage">
        <h1 className="scene">{head}</h1>
        <p className="lead" style={{ maxWidth: 560 }}>
          {sub}
        </p>
      </div>
      {s !== 'wide' ? (
        <>
          {court}
          {is === 'missed' ? null : shut ? (
            board
          ) : (
            <>
              {pick}
              {who}
            </>
          )}
        </>
      ) : (
        <div className="cols" style={{ gridTemplateColumns: '1.9fr 1fr', alignItems: 'start' }}>
          <div>{court}</div>
          <div className="col g16">
            {is === 'missed' ? null : shut ? (
              board
            ) : (
              <>
                {pick}
                {who}
              </>
            )}
          </div>
        </div>
      )}
    </Page>
  )
}

/* ================================================================ the chat */
const React1 = ({ r }: { r: [string, Name[]] }) => {
  const f = usePress({ to: 'chat/reacted' })
  return (
    <button
      type="button"
      onClick={f}
      aria-label={`${r[0]} ${r[1].map(n).join(', ')}`}
      className="row g4"
      style={{ minHeight: 40, padding: '3px 6px' }}
    >
      <span
        className="row g4"
        style={{
          padding: '3px 8px 3px 9px',
          borderRadius: 12,
          background: 'var(--night)',
          color: 'var(--chalk)',
          minHeight: 30,
          boxShadow: '0 0 0 1.5px color-mix(in srgb,var(--chalk) 26%,transparent)',
        }}
      >
        <b style={{ fontSize: /[a-z]/i.test(r[0]) ? 14 : 17, lineHeight: 1.2 }}>{r[0]}</b>
        <Coins who={r[1]} size={18} on="var(--night)" />
      </span>
    </button>
  )
}
function Thread({ msgs, retry }: { msgs: M[]; retry?: () => void }) {
  const t = useT(),
    { go } = useApp()
  return (
    <div className="talk" role="log" aria-label={t('Match chat')} style={{ gap: 9 }}>
      {msgs.map((m, i) => {
        if (m.sys)
          return (
            <p className="sys" key={i}>
              {m.text}
            </p>
          )
        const mine = m.by === ME,
          last = msgs[i + 1]?.by !== m.by || !!msgs[i + 1]?.excuse,
          first = msgs[i - 1]?.by !== m.by,
          reacts = m.reacts && (
            <div
              className={cxr('row g4 wrap', mine && 'end')}
              style={{ margin: '-9px 0 -4px 4px', position: 'relative' }}
            >
              {m.reacts.map((r) => (
                <React1 key={r[0]} r={r} />
              ))}
            </div>
          )
        return (
          <div key={i} className="col" style={{ gap: 9 }}>
            {m.fresh && (
              <p className="row g8 small b" style={{ padding: '4px 0' }}>
                <i
                  style={{
                    flex: 1,
                    height: 2,
                    borderRadius: 2,
                    background: 'currentColor',
                    opacity: 0.35,
                  }}
                />
                {t('New')}
                <i
                  style={{
                    flex: 1,
                    height: 2,
                    borderRadius: 2,
                    background: 'currentColor',
                    opacity: 0.35,
                  }}
                />
              </p>
            )}
            {m.excuse ? (
              <div className={i > 4 ? 'nt-bub' : undefined} style={{ alignSelf: 'stretch' }}>
                <button
                  type="button"
                  onClick={() => go('chat/actions')}
                  className="panel orange"
                  style={{
                    width: '100%',
                    padding: '16px 18px 18px',
                    textAlign: 'left',
                    rotate: '-1.2deg',
                    background: 'var(--orange)',
                    color: 'var(--night)',
                    gap: 8,
                  }}
                >
                  <span className="row g8">
                    <Coin who={m.by} size={34} />
                    <b className="grow">{t('{0}’s excuse of the night', n(m.by!))}</b>
                  </span>
                  <span
                    style={
                      {
                        font: '400 44px/1.05 Anton',
                        textTransform: 'uppercase',
                        textWrap: 'balance',
                      } as any
                    }
                  >
                    {m.text}
                  </span>
                </button>
                {reacts && <div style={{ paddingTop: 4 }}>{reacts}</div>}
              </div>
            ) : (
              <div
                className={cxr('msg', mine && 'mine', i > 5 && 'nt-bub')}
                style={{ alignItems: 'flex-end' }}
              >
                {!mine &&
                  (last ? <Coin who={m.by} size={32} /> : <span style={{ width: 32, flex: 'none' }} />)}
                <div>
                  {first && !mine && (
                    <p className="by">
                      {n(m.by!)}
                      {m.at && <span style={{ fontWeight: 500 }}> {m.at}</span>}
                    </p>
                  )}
                  <div
                    className="bub"
                    role="button"
                    tabIndex={0}
                    aria-label={t(
                      '{0}: {1}. Press for reactions and replies.',
                      n(m.by!),
                      String(m.text),
                    )}
                    onClick={() => go(mine ? 'chat/actions#mine' : 'chat/actions')}
                    onKeyDown={(e) =>
                      e.key === 'Enter' && go(mine ? 'chat/actions#mine' : 'chat/actions')
                    }
                    style={{ opacity: m.sending ? 0.6 : 1 }}
                  >
                    {m.gone && (
                      <span className="re">
                        <i style={{ fontStyle: 'italic' }}>{t('This message was removed')}</i>
                      </span>
                    )}
                    {m.re && (
                      <span className="re">
                        <b>{n(m.re[0])}</b> {m.re[1]}
                      </span>
                    )}
                    {m.text}
                  </div>
                  {reacts}
                  {m.failed && (
                    <button
                      type="button"
                      onClick={retry}
                      className="small b"
                      style={{ minHeight: 44, display: 'flex', alignItems: 'center', gap: 6 }}
                    >
                      <RefreshCw size={16} strokeWidth={2.6} />
                      {t('Not sent. Press to try again.')}
                    </button>
                  )}
                  {m.seen && (
                    <div
                      className={cxr('row g4', mine && 'end')}
                      role="img"
                      aria-label={t('Read by {0}', m.seen.map(n).join(', '))}
                      style={{ paddingTop: 6 }}
                    >
                      <span className="small q" style={{ fontSize: 13 }}>
                        {t('Seen')}
                      </span>
                      {m.seen.map((w) => (
                        <Coin key={w} who={w} size={20} ring={false} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
const cxr = (...a: any[]) => a.filter(Boolean).join(' ')
type ChatIs =
  | 'busy'
  | 'empty'
  | 'reply'
  | 'teams'
  | 'failed'
  | 'draft'
  | 'excuse'
  | 'muted'
  | 'off'
  | 'offMember'
  | 'paused'
  | 'scrolled'
  | 'removed'
  | 'long'
  | 'offline'
const SAY: Record<string, string[]> = {
  busy: ['Who has balls?', 'Running late', 'Can we play till ten?'],
  teams: ['Bring a towel, Jay', 'Left side’s mine', 'Loser buys chips'],
  excuse: ['Same time Thursday?', 'Rematch', 'Sure, Jay'],
}
/** Messages, then whatever you're about to say. It really sends, so you can feel it. */
function useChat(is: ChatIs) {
  const base: M[] =
    is === 'empty'
      ? [TALK[0]]
      : is === 'excuse'
        ? AFTER
        : is === 'teams'
          ? [
              ...TALK.slice(1, 6).map((m, i) => (i === 4 ? { ...m, seen: undefined } : m)),
              { sys: true, text: 'Maya drew the teams. Maya and Finn, Jay and Zoe.' },
              { by: 'jay', text: 'Fine. I’m on the left, though.', seen: ['finn', 'zoe'] },
            ]
          : is === 'failed' || is === 'offline'
            ? [
                ...TALK.map((m) => ({ ...m, seen: undefined })),
                { by: 'maya', text: 'Bring a towel, Jay.', failed: true },
              ]
            : is === 'removed'
              ? [
                  ...TALK.slice(0, 4),
                  { by: 'liv', text: 'Who has balls?', gone: true, seen: ['finn', 'jay', 'zoe'] },
                ]
              : is === 'scrolled'
                ? [
                    ...TALK.slice(0, 4),
                    { by: 'maya', text: 'I’m on the left.', at: '18:20' },
                    { by: 'jay', text: 'You’re really not.', fresh: true, reacts: TALK[5].reacts },
                    { by: 'jay', text: 'Ask Finn.' },
                  ]
                : TALK
  const LONG =
    'Right. I’ve got a new grip, I’ve watched four videos about the bandeja, I’ve told everyone at work, and I’ve moved a dentist appointment. If anybody drops out before Thursday they’re explaining it to my dentist. Also somebody else is bringing the balls this time, because it’s been me since October. Sorry.'
  const [msgs, set] = useState(base),
    [text, type] = useState(
      is === 'draft' ? 'Bring a towel, J' : is === 'reply' ? 'Watch me' : is === 'long' ? LONG : '',
    ),
    [re, quote] = useState<[Name, string] | null>(is === 'reply' ? ['jay', 'You’re really not.'] : null)
  const send = () => {
    const v = text.trim()
    if (!v || v.length > 300) return
    set((m) => [
      ...m.map((x) => ({ ...x, seen: undefined })),
      { by: ME, text: v, re: re ?? undefined, sending: true },
    ])
    type('')
    quote(null)
    setTimeout(() => set((m) => m.map((x) => ({ ...x, sending: false }))), 500)
  }
  return {
    msgs,
    text,
    type,
    re,
    quote,
    send,
    retry: () => set((m) => m.map((x) => ({ ...x, failed: false }))),
  }
}
const Say = ({
  c,
  is,
  chips = true,
}: {
  c: ReturnType<typeof useChat>
  is: ChatIs
  chips?: boolean
}) => {
  const t = useT(),
    { go, s, p } = useApp(),
    n0 = c.text.length,
    over = n0 > 300,
    row = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const el = row.current
    if (el) {
      el.style.height = 'auto'
      el.style.height = Math.min(132, el.scrollHeight) + 'px'
    }
  }, [c.text])
  return (
    <div style={{ flex: 'none' }}>
      {chips && !c.text && !c.re && is !== 'failed' && is !== 'offline' && (
        <div className="chips" style={{ margin: 0, padding: '2px 12px 4px' }}>
          {(SAY[is] ?? SAY.busy).map((x) => (
            <button
              type="button"
              className="chip"
              key={x}
              onClick={() => {
                c.type(t(x))
                row.current?.focus()
              }}
            >
              {t(x)}
            </button>
          ))}
        </div>
      )}
      {c.re && (
        <div
          className="row g8"
          style={{
            margin: '0 12px',
            padding: '4px 4px 4px 12px',
            borderRadius: 16,
            background: 'color-mix(in srgb,currentColor 12%,transparent)',
          }}
        >
          <CornerUpLeft size={19} strokeWidth={2.4} />
          <span className="grow cut small">
            <b>{n(c.re[0])}</b> {c.re[1]}
          </span>
          <button
            type="button"
            aria-label={t('Don’t reply to this')}
            onClick={() => c.quote(null)}
            style={{ width: 44, height: 44, display: 'grid', placeItems: 'center' }}
          >
            <X size={19} strokeWidth={2.6} />
          </button>
        </div>
      )}
      {is === 'draft' && (
        <p className="small q" style={{ padding: '0 18px' }}>
          {t('You left this here earlier')}
        </p>
      )}
      {is === 'empty' && (
        <p className="small q" style={{ padding: '4px 18px 0' }}>
          {t('It keeps the last 60 messages. Older ones drop off.')}
        </p>
      )}
      {n0 >= 260 && (
        <p className="small b" role="status" style={{ padding: '0 18px 2px', textAlign: 'right' }}>
          {over ? t('{0} too many', n0 - 300) : t('{0} left', 300 - n0)}
        </p>
      )}
      <div className="composer" style={{ paddingBottom: s === 'phone' && p !== 'web' ? 30 : 12 }}>
        <div className="f" style={{ minWidth: 0 }}>
          <textarea
            ref={row}
            rows={1}
            aria-label={t('Message')}
            value={c.text}
            onChange={(e) => c.type(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                c.send()
              }
              if (e.key === 'Escape') c.quote(null)
            }}
            className="nt-say"
            placeholder={t('Say something')}
            style={{
              flex: 1,
              minWidth: 0,
              resize: 'none',
              outline: 'none',
              lineHeight: 1.35,
              color: 'inherit',
              fontWeight: 500,
              maxHeight: 132,
              scrollbarWidth: 'none',
              userSelect: 'text',
            }}
          />
          <button
            type="button"
            aria-label={t('Squad phrases')}
            onClick={() => go('chat/phrases')}
            style={{ display: 'grid', placeItems: 'center' }}
          >
            <Smile size={22} strokeWidth={2.1} />
          </button>
        </div>
        <button
          type="button"
          className="send"
          aria-label={t('Send')}
          aria-disabled={!c.text.trim() || over || undefined}
          onClick={c.send}
          style={{ opacity: c.text.trim() && !over ? 1 : 0.55 }}
        >
          <Send size={21} strokeWidth={2.3} />
        </button>
      </div>
    </div>
  )
}
/** What sits where the messages would be, when there can't be any. */
const Shut = ({ is }: { is: ChatIs }) => {
  const t = useT()
  return (
    <div className="col g16" style={{ padding: '18px var(--pad)', flex: 1, justifyContent: 'center' }}>
      <MessageCircleOff size={44} strokeWidth={2} />
      <h2 className="scene" style={{ fontSize: 40, color: 'inherit' }}>
        {t('Chat’s switched off.')}
      </h2>
      <p className="lead" style={{ opacity: 0.86 }}>
        {is === 'off'
          ? t(
              'Nobody in The Thursday Club can post. Turn it on and every match gets its own chat, for everyone in the squad.',
            )
          : t('Maya turned it off for the whole squad. Only Maya can turn it back on.')}
      </p>
      {is === 'off' && (
        <Btn icon={MessageCircle} to="match/chat#empty">
          {t('Turn chat on for everyone')}
        </Btn>
      )}
    </div>
  )
}
const Paused = () => {
  const t = useT(),
    { s } = useApp()
  return (
    <div style={{ padding: '6px 12px 28px', flex: 'none' }}>
      <Note icon={Ban} tone={s === 'phone' ? 'sky' : undefined}>
        {t(
          'You can’t post for now. Maya limited it. You can still read, reply to matches, play and add scores.',
        )}
      </Note>
    </div>
  )
}
const MutedRow = () => {
  const t = useT(),
    f = usePress({ to: 'chat/mute#off' })
  return (
    <button
      type="button"
      onClick={f}
      className="row g8 small b"
      style={{ width: '100%', minHeight: 44, padding: '4px 16px', justifyContent: 'center' }}
    >
      <BellOff size={17} strokeWidth={2.4} />
      {t('Muted. Stays out of your inbox.')}
    </button>
  )
}
/** The chat beside the court, on anything wider than a phone. */
function Pane({ msgs, is = 'busy' }: { msgs?: M[]; is?: ChatIs }) {
  const t = useT(),
    c = useChat(msgs === AFTER ? 'excuse' : is),
    ref = useRef<HTMLDivElement>(null),
    shut = is === 'off' || is === 'offMember'
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 1e6
  }, [c.msgs.length])
  return (
    <>
      <Css />
      <div className="row between" style={{ padding: '16px 16px 8px 18px', flex: 'none' }}>
        <h2 className="h">{t('Thursday’s chat')}</h2>
        <Coins who={['finn', 'jay', 'zoe', 'liv']} size={26} />
      </div>
      <hr className="hr" />
      {is === 'muted' && <MutedRow />}
      {is === 'offline' && (
        <div style={{ padding: '10px 12px 0' }}>
          <Note icon={CloudOff} tone="orange">
            {t('You’re offline. This stays here until you send it.')}
          </Note>
        </div>
      )}
      {shut ? (
        <Shut is={is} />
      ) : (
        <>
          <div className="scroll" ref={ref}>
            {is === 'empty' && (
              <div className="col g8" style={{ padding: '20px 18px 4px' }}>
                <h2 className="title" style={{ fontSize: 34 }}>
                  {t('Somebody say something.')}
                </h2>
                <p>{t('Lifts, balls, blame. Everyone in the squad can read it.')}</p>
              </div>
            )}
            <Thread msgs={c.msgs} retry={c.retry} />
          </div>
          {is === 'paused' ? <Paused /> : <Say c={c} is={is} />}
        </>
      )}
    </>
  )
}
function Chat({ is = 'busy', over }: { is?: ChatIs; over?: ReactNode }) {
  const t = useT(),
    { s } = useApp(),
    c = useChat(is),
    end = useRef<HTMLDivElement>(null),
    shut = is === 'off' || is === 'offMember',
    sky = is === 'excuse' ? 'lime' : is === 'teams' ? 'green' : 'lilac'
  useEffect(() => {
    if (is !== 'scrolled') end.current?.scrollIntoView({ block: 'end' })
  }, [c.msgs.length])
  if (s !== 'phone')
    return (
      <Match
        is={is === 'excuse' ? 'over' : is === 'teams' || is === 'busy' ? 'teams' : 'five'}
        over={over}
        pane={<Pane is={is} />}
      />
    )
  return (
    <Page
      back
      title={WHEN}
      sky={sky as any}
      nav={false}
      over={over}
      foot={shut ? undefined : is === 'paused' ? <Paused /> : <Say c={c} is={is} />}
      actions={<IconBtn icon={Ellipsis} label={t('More')} to="match/more" />}
      bodyStyle={{ padding: 0, gap: 0 }}
    >
      <Css />
      <div
        style={{
          padding: '4px var(--pad) 6px',
          position: 'sticky',
          top: 0,
          zIndex: 5,
          background: 'var(--sky)',
        }}
      >
        <Head on="chat" count={0} />
        {is === 'muted' && <MutedRow />}
        {is === 'offline' && (
          <div style={{ paddingTop: 8 }}>
            <Note icon={CloudOff} tone="orange">
              {t('You’re offline. This stays on your device until you send it.')}
            </Note>
          </div>
        )}
      </div>
      {shut ? (
        <Shut is={is} />
      ) : (
        <>
          <span className="grow" />
          {is === 'empty' && (
            <div className="col g8" style={{ padding: '0 var(--pad) 10px' }}>
              <h2 className="scene">{t('Somebody say something.')}</h2>
              <p className="lead">{t('Lifts, balls, blame. Everyone in the squad can read it.')}</p>
            </div>
          )}
          <Thread msgs={c.msgs} retry={c.retry} />
          <div ref={end} />
        </>
      )}
      {is === 'scrolled' && (
        <button
          type="button"
          className="row g8 b"
          style={{
            position: 'sticky',
            bottom: 10,
            alignSelf: 'center',
            minHeight: 44,
            padding: '4px 16px 4px 12px',
            borderRadius: 22,
            background: 'var(--night)',
            color: 'var(--chalk)',
            zIndex: 6,
          }}
          onClick={() => end.current?.scrollIntoView({ behavior: 'smooth' })}
        >
          <ArrowDown size={18} strokeWidth={2.8} />
          {t('2 new from Jay')}
        </button>
      )}
    </Page>
  )
}

/* ---------- things you do to one message */
const Quoted = ({ by = 'jay' as Name, text = 'You’re really not.' }) => (
  <Panel tone="lilac" style={{ padding: '12px 14px' }}>
    <div className="row">
      <Coin who={by} size={36} />
      <div className="grow">
        <b className="small">{n(by)}</b>
        <p>{text}</p>
      </div>
    </div>
  </Panel>
)
const Actions = ({
  is = 'organiser',
}: {
  is?: 'organiser' | 'player' | 'mine' | 'picked' | 'excuse'
}) => {
  const t = useT(),
    mine = is === 'mine',
    ex = is === 'excuse'
  return (
    <Chat
      is={ex ? 'excuse' : 'busy'}
      over={
        <Sheet title={mine ? t('Your message') : ex ? t('Jay’s excuse') : t('Jay’s message')}>
          <Quoted
            by={mine ? 'maya' : 'jay'}
            text={mine ? t('I’m on the left.') : ex ? t('Windy indoors.') : t('You’re really not.')}
          />
          {!mine && <Picker mine={is === 'picked' ? '😂' : undefined} />}
          <Rows>
            <Row icon={CornerUpLeft} title={t('Reply')} to="match/chat#reply" chev={false} />
            <Row icon={Copy} title={t('Copy')} onClick={() => {}} />
            {!mine && <Row icon={Smile} title={t('Who reacted')} to="chat/reacted" chev={false} />}
            {is === 'player' && (
              <Row
                icon={Flag}
                title={t('Report it')}
                note={t('Privately, to Maya')}
                to="chat/report"
                chev={false}
              />
            )}
            {is !== 'player' && (
              <Row
                icon={Trash2}
                danger
                title={mine ? t('Remove it') : t('Remove it for everyone')}
                note={mine ? undefined : t('Because you’re the organiser')}
                to={mine ? 'chat/remove#mine' : 'chat/remove'}
                chev={false}
              />
            )}
          </Rows>
        </Sheet>
      }
    />
  )
}
const Reacted = () => {
  const t = useT()
  return (
    <Chat
      over={
        <Sheet title={t('Who reacted')}>
          <Quoted />
          <Rows>
            {(['finn', 'zoe'] as Name[]).map((w) => (
              <Row
                key={w}
                lead={<Coin who={w} size={40} />}
                title={n(w)}
                end={<span style={{ fontSize: 24 }}>💀</span>}
                to="player"
                chev={false}
              />
            ))}
          </Rows>
        </Sheet>
      }
    />
  )
}
const Phrases = () => {
  const t = useT()
  return (
    <Chat
      over={
        <Sheet title={t('Say it the short way')}>
          <div className="grid2">
            {(['maya', 'finn', 'jay', 'ruby', 'liv', 'nico', 'zoe', 'max'] as Name[]).map((w) => (
              <button
                type="button"
                key={w}
                className="row g8 b"
                style={{
                  minHeight: 58,
                  padding: '8px 12px',
                  borderRadius: 18,
                  background: 'var(--panel)',
                  color: 'var(--on)',
                }}
              >
                <Coin who={w} size={34} />
                {PEOPLE[w].phrase}
              </button>
            ))}
          </div>
          <p className="small q">{t('Everyone’s got one. Change yours in your profile.')}</p>
        </Sheet>
      }
    />
  )
}
const Report = ({ is = 'ask' }: { is?: 'ask' | 'maya' | 'sent' }) => {
  const t = useT(),
    { back } = useApp()
  return (
    <Chat
      over={
        is === 'sent' ? (
          <Toast>{t('Reported. Only Maya can see that.')}</Toast>
        ) : (
          <Alert
            title={is === 'maya' ? t('Report the organiser?') : t('Report this message?')}
            acts={
              <>
                {is === 'maya' ? (
                  <Btn to="support">{t('Contact Padel Riot')}</Btn>
                ) : (
                  <Btn danger to="chat/report#sent">
                    {t('Report it')}
                  </Btn>
                )}
                <Btn soft onClick={back}>
                  {t('Leave it')}
                </Btn>
              </>
            }
          >
            {is === 'maya'
              ? t(
                  'Reports normally go to Maya. As this is about Maya, it goes to the people who run the service.',
                )
              : t('Maya will see the message and that you reported it. Jay won’t be told.')}
          </Alert>
        )
      }
    />
  )
}
const Remove = ({ is = 'theirs' }: { is?: 'theirs' | 'mine' }) => {
  const t = useT(),
    { back } = useApp()
  return (
    <Chat
      over={
        <Alert
          title={is === 'mine' ? t('Remove your message?') : t('Remove Jay’s message?')}
          acts={
            <>
              <Btn danger to="match/chat#removed">
                {t('Remove it')}
              </Btn>
              <Btn soft onClick={back}>
                {t('Keep it')}
              </Btn>
            </>
          }
        >
          {t(
            'It goes for everyone, and can’t come back. Replies stay, without the bit they’re quoting.',
          )}
        </Alert>
      }
    />
  )
}
const Mute = ({ on: o = true }: { on?: boolean }) => {
  const t = useT(),
    [on, set] = useState(o)
  return (
    <Chat
      is={on ? 'busy' : 'muted'}
      over={
        <Sheet title={t('Chat alerts')}>
          <Rows>
            <Row
              icon={on ? Bell : BellOff}
              title={t('Chat in your inbox')}
              note={on ? t('New messages show up there') : t('Muted for The Thursday Club')}
              end={<Switch on={on} set={set} label={t('Chat in your inbox')} />}
            />
          </Rows>
          <p>
            {t(
              'Chat never buzzes your phone, muted or not. This only decides whether it shows in your inbox.',
            )}
          </p>
          <Text to="alerts">{t('All your alerts')}</Text>
        </Sheet>
      }
    />
  )
}
const Excuse = ({ is = 'write' }: { is?: 'write' | 'ready' | 'long' | 'taken' }) => {
  const t = useT(),
    [v, set] = useState(
      is === 'ready' ? 'Windy indoors.' : is === 'long' ? 'The sun was in my eyes indoors somehow.' : '',
    ),
    words = v.trim() ? v.trim().split(/\s+/).length : 0,
    bad = words > 6 || v.length > 48
  if (is === 'taken')
    return (
      <Chat
        is="excuse"
        over={
          <Sheet
            title={t('Excuse of the night')}
            foot={
              <Btn soft to="match/chat#excuse">
                {t('Back to the chat')}
              </Btn>
            }
          >
            <p className="title" style={{ fontSize: 36 }}>
              {t('Jay’s already used it.')}
            </p>
            <p>
              {t(
                'One excuse a match, and it went on the wind. You can still blame the racket in the chat.',
              )}
            </p>
          </Sheet>
        }
      />
    )
  return (
    <Chat
      is="excuse"
      over={
        <Sheet
          title={t('What’s the excuse?')}
          foot={
            <Btn size="lg" notReady={!v.trim() || bad} to="match/chat#excuse">
              {t('Go with that')}
            </Btn>
          }
        >
          <Panel tone="orange" style={{ rotate: '-1.2deg', minHeight: 130 }}>
            <span className="row g8">
              <Coin who="jay" size={34} />
              <b>{t('Jay’s excuse of the night')}</b>
            </span>
            <textarea
              aria-label={t('Your excuse')}
              rows={2}
              value={v}
              onChange={(e) => set(e.target.value.replace(/\n/g, ''))}
              className="nt-say"
              placeholder={t('Six words, tops')}
              style={{
                width: '100%',
                resize: 'none',
                outline: 'none',
                font: '400 40px/1.08 Anton',
                textTransform: 'uppercase',
                color: 'inherit',
                userSelect: 'text',
              }}
            />
          </Panel>
          <p className={cxr('small b', bad && 'bad')} role="status">
            {bad ? t('{0} words. Six is the limit.', words) : t('{0} of 6 words', words)}
          </p>
          <div className="chips wrap">
            {['The glass moved.', 'Windy indoors.', 'Wrong shoes.'].map((x) => (
              <button
                type="button"
                key={x}
                className="chip"
                aria-pressed={v === t(x)}
                onClick={() => set(t(x))}
              >
                {t(x)}
              </button>
            ))}
          </div>
          <p className="small q">{t('One per match, losers only. The best ones turn up in Wrapped.')}</p>
        </Sheet>
      }
    />
  )
}

/* ================================================================ the list */
const ev = (id: string, device = 'iphone', theme: 'dark' | 'light' = 'dark') => ({ device, theme, id }),
  web = (id: string) => ev(id, 'web-phone')
/** [id, readable name, params, reg] */
const st = (...x: [string, string, any?, string[]?][]) =>
  x.map(([id, name, params, reg]) => ({ id, name, params: params ?? { is: id }, reg }))
const NINE: Name[] = ['maya', 'finn', 'jay', 'zoe', 'liv', 'nico', 'max', 'ruby', 'alba'],
  EIGHT: Name[] = ['ruby', 'zoe', 'max', 'alba', 'finn', 'nico', 'maya', 'jay']

export default {
  screens: [
    {
      id: 'match',
      title: 'The match',
      section: 'Match',
      kind: 'page',
      status: 'changed',
      render: (p) => <Match {...p} />,
      states: st(
        ['five', 'Five for four places'],
        ['open', 'Can you play?', undefined],
        ['in', 'Four in', undefined],
        ['four', 'Four picked, no teams yet'],
        ['sealed', 'Teams are out, not watched yet'],
        ['teams', 'Teams are out', undefined],
        ['bench', 'Teams, from the bench', undefined],
        ['vacancy', 'Someone dropped out'],
        ['changed', 'A reserve stepped in'],
        ['playing', 'On court'],
        ['forgot', 'Fewer than four said yes'],
        ['over', 'The day after'],
        ['two', 'Two courts'],
        ['social', 'Social eight'],
        ['offline', 'No connection'],
        ['gone', 'Called off'],
      ),
      why: 'The page is now the court with your friends on it, and it changes as the night does. Before, it was a list of closed drawers with no faces, so nobody could see who was playing without opening one.',
      build: {
        all: 'One headline, one court, one button, all from the match’s stage: replies, picked, teams, start time, score. Order after that: last chat message, what’s riding on it, reactions. Stand the four abreast on the net until teams exist, so nobody reads sides into it. The lines about streaks, head to head, league gap and Cup come from the record already sent with the squad; leave out any that aren’t true tonight. “Sealed” shows once per person per draw, saved on the device. Phones have Court, Chat and Details. Put chat beside the court from 768 px on the web, from 768 pt on iPad and in the expanded Android width class. Use tabs in smaller windows and for accessibility sizes that need the space. A sealed draw stays sealed everywhere until this person’s watched it or skipped it: here, on Home, in the Cup, in chat, in the inbox and on the lock screen.',
        web: 'Match.tsx. Split into Court, Thread and Details. The court is a picture with buttons on top, sized with container queries. The chat pane is an aside with its own scroll.',
      },
      motion: ['Hop', 'Drop in'],
    },
    {
      id: 'match/details',
      title: 'Match details',
      section: 'Match',
      kind: 'page',
      status: 'changed',
      render: (p) => <Match tab="details" {...p} />,
      states: st(
        ['five', 'Before the pick'],
        ['open', 'Waiting on replies'],
        ['teams', 'Teams are out'],
        ['vacancy', 'Someone dropped out'],
      ),
      why: 'Who’s in, who’s out and who’s gone quiet, with faces. The number on the right is matches in a row, so the sit-out never comes as a surprise.',
      build: {
        all: 'Order: in, out, quiet. Matches in a row comes from the rotation count the draw already uses. Nudge appears for the organiser only. On tablets and computers this isn’t a tab, it’s a column under the court.',
        web: 'Match.tsx, second column.',
      },
    },
    {
      id: 'match/more',
      title: 'More for this match',
      section: 'Match',
      kind: 'sheet',
      status: 'changed',
      render: (p) => <MoreMenu {...p} />,
      states: st(['organiser', 'Organiser'], ['player', 'Player']),
      why: 'The rare jobs live in one menu, with the two that can’t be undone at the bottom.',
      build: { web: 'Existing menu component in Match.tsx.' },
    },
    {
      id: 'match/leave',
      title: 'Give up my place',
      section: 'Match',
      kind: 'dialog',
      status: 'changed',
      render: (p) => <Leave {...p} />,
      states: st(
        ['next', 'First reserve goes straight in'],
        ['asked', 'Reserves get asked'],
        ['nobody', 'Nobody in reserve'],
      ),
      why: 'It says who gets the place, by name, and that coming back means the end of the queue. The browser has this now; both apps need it.',
      build: {
        all: 'The wording follows the reserve rule locked with the four and whether anyone’s in reserve. An automatic replacement takes the same place. Timed reserves must opt in and accept before the cutoff. The other players stay where they are. Score calls are cleared.',
        web: 'Match.tsx. Keep the route, change the words.',
      },
    },
    {
      id: 'match/nudge',
      title: 'Give them a nudge',
      section: 'Match',
      kind: 'sheet',
      status: 'changed',
      render: (p) => <Nudge {...p} />,
      states: st(['ready', 'Ready to send'], ['copied', 'Copied']),
      why: 'You see exactly who it’s for and what it says before you send it. The app never messages them itself, and now says so.',
      build: {
        all: 'Names everyone with no reply. The message and link come from the server as now.',
        web: 'navigator.share, with Copy as the fallback.',
      },
      motion: ['Toast'],
    },
    {
      id: 'match/booking',
      title: 'Where and when',
      section: 'Match',
      kind: 'sheet',
      status: 'changed',
      render: (p) => <Booking {...p} />,
      states: st(['one', 'One court'], ['two', 'Two courts']),
      why: 'Everything you need in the car park: time, court, who booked it, and the club’s own app one press away.',
      build: {
        all: 'Venue opens the maps app. The link opens only if the server accepted its address.',
        web: 'The existing .ics download.',
      },
    },
    {
      id: 'match/calloff',
      title: 'Call off a match or remove a result',
      section: 'Match',
      kind: 'dialog',
      status: 'changed',
      render: (p) => <Cancel {...p} />,
      states: st(['cup', 'A Cup match'], ['match', 'A friendly'], ['result', 'A finished result']),
      why: 'It names what disappears. For a result, that’s the table, streaks and badges being worked out again, which the old wording left out.',
      build: {
        all: 'Organiser. Whoever booked it can also cancel before the four are picked. The nights section has the same dialog for a booking with no replies.',
        web: 'Match.tsx and Decision.tsx. Red button, cancel gets focus.',
      },
    },
    {
      id: 'match/react',
      title: 'React to the match',
      section: 'Match',
      kind: 'sheet',
      status: 'changed',
      render: (p) => <MatchReact {...p} />,
      states: st(['pick', 'Pick one'], ['mine', 'You already did'], ['who', 'Who said what']),
      why: 'Reactions took up more of the screen than the match did. Now they’re one small row with faces, and the picker opens when you want it.',
      build: {
        all: 'One per person per match. The squad’s own phrases sit next to the emoji. Names for match reactions are already sent to the browser; both apps only get a count, so add a player ID to each one (no new permission).',
        web: 'ThreadTools.tsx. Names are a press, not a hover.',
      },
    },

    {
      id: 'draw/pick',
      title: 'Who sits out?',
      section: 'Match',
      kind: 'sheet',
      status: 'changed',
      render: (p) => <PickFour {...p} />,
      states: st(
        ['turns', 'Fair turns', undefined],
        ['random', 'Random', undefined],
        ['confirm', 'Sure about random?', undefined],
        ['four', 'Exactly four', undefined],
        ['social', 'Social eight', undefined],
        ['two', 'Two courts', undefined],
        ['friendly', 'Just a friendly', undefined],
        ['cup', 'The Cup decides', undefined],
        ['blocked', 'It can’t count for the Cup'],
        ['sending', 'Locking it'],
        ['beaten', 'Someone got there first'],
        ['unsure', 'The signal dropped'],
        ['member', 'You’re not in, so you can’t pick'],
      ),
      why: 'You can see the reason before you press: one bar per match in a row, and the longest one sits down. It’s one pick, and the button says who it rests.',
      build: {
        all: 'Bars are the rotation count the server already uses. Show the actual number of people, places and courts everywhere: two courts say eight places and Social eight says 14 games, 7 each. Fair turns doesn’t need a second confirmation because the outcome is on the button. Random does. A Cup’s equal games come before turns. When that changes who rests, give the reason above the list. On success the draw starts from the server’s time. If someone else locked it first, say who and offer to watch theirs.',
        web: 'MatchLineup.tsx. Side sheet from tablet up.',
      },
    },
    {
      id: 'draw/rules',
      title: 'If someone drops out',
      section: 'Match',
      kind: 'sheet',
      status: 'changed',
      render: (p) => <Rules {...p} />,
      states: st(['straight', 'First reserve goes in', {}], ['ask', 'Ask in turn', { ask: true }]),
      why: 'Two choices in plain words. The cut-off and the time limits only turn up if you pick the one that uses them.',
      build: {
        all: 'Locks with the four. Cut-off is 0, 30 or 60 minutes. Turn length is 1 h, 30 min or 5 min by how much time is left, paused 22:00 to 08:00 UK time. Two courts always go straight in.',
        web: 'MatchLineup.tsx.',
      },
    },
    {
      id: 'draw/rest',
      title: 'The sit-out draw',
      section: 'Match',
      kind: 'full',
      status: 'changed',
      render: (p) => <DrawRest {...p} />,
      states: st(
        ['live', 'Plays through', {}],
        ['count', 'Three, two, one', { at: 900, held: true }],
        ['ring', 'Four places left', { at: 2900, held: true }],
        ['safe', 'Finn’s safe', { at: 4300, held: true }],
        ['last', 'Jay or Liv?', { at: 6000, held: true }],
        ['end', 'Liv sits out', { at: REST.end }],
        ['paused', 'Paused', { at: 4300, stopped: true }],
        ['joined', 'Opened partway through', { at: 3500, join: true }],
        ['later', 'Watching it later', { at: REST.end, replay: true }],
        ['liv', 'On Liv’s phone', { at: REST.end, view: 'liv' }],
        [
          'random',
          'Drawn at random',
          { at: REST.end, how: 'random', four: ['jay', 'liv', 'zoe', 'maya'] },
        ],
        ['two', 'Two courts, nine people', { at: 4300, held: true, all: NINE, four: EIGHT }],
        ['two-end', 'Two courts, settled', { at: REST.end, all: NINE, four: EIGHT }],
        ['still', 'Reduced motion', { reduced: true }],
      ),
      why: 'The ring everyone likes stays. Safe people now fly onto a real court, with their run of matches on their name, so the room can see it’s fair while it’s happening. It ends on Liv with a proper face and a bench, and the other four stand in a line, because the teams aren’t picked yet.',
      build: {
        all:
          'Total 7.65 s from the server’s draw time, 2.31 s of it the count. The build measured on an iPhone took 8.2 s from press to result with about 2.8 s of countdown; the difference is the request and the opening animation, so start the show underneath the request and don’t animate the controls in. ' +
          'CHOREOGRAPHY. 0 ms: lights at 20 percent, “3” scales 1.5 to 1 (380 ms, 0.2 0.9 0.3 1), heavy tap, low thud. Faces drop into the ring one by one, 0.08 s then 1.3 s shared between them. 770 ms: “2”, lights 45 percent, tap, thud. 1540 ms: “1”, lights 70 percent, tap, thud. 2310 ms: lights full, places left painted on court, a ring runs round the undecided every 113 ms, light tick each. 3300, 4140, 4960 ms: that person flies from the ring to the net (520 ms, 0.22 1 0.36 1, 90 px arc), medium tap, landing note, number on court drops by one. 5460 ms: court lifts, the last two grow side by side (360 ms), the ring flicks between them every 151 ms and then every 280 ms after 1.1 s. 6835 ms: ticks stop, half a second of nothing, a rising note. 7650 ms: the safe one flies to the line, the other drops onto the bench (520 ms), success haptic, two-note finish, the button appears. ' +
          'ORDER. Fair turns: shortest run lands first. Random: the server’s order, no numbers shown. Two courts: three, two, two, then the last. ' +
          'WHO SEES WHAT. Whoever locks it: straight into the show. Anyone with the match open: joins at the server’s clock, partway if they’re late. Anyone later: the match page says it’s done and offers Watch the draw or Just tell me, once. After that it’s in Pick history. ' +
          'CONTROLS. Close, sound, pause and skip work from the first frame. Skip goes to the result. A replay is the same draw. Sound is off until turned on. Reduced motion shows the result straight away, no count. Screen readers hear the start and the result, not every tick.',
        web: 'Theatre.tsx. Keep the ring and the timings. Transforms only, on one requestAnimationFrame clock. sound.ts. navigator.vibrate where it exists.',
      },
      motion: ['Lights down', 'Sit-out draw'],
    },
    {
      id: 'draw/pairs',
      title: 'Who’s with who?',
      section: 'Match',
      kind: 'page',
      status: 'changed',
      render: (p) => <Pairs {...p} />,
      states: st(
        ['draw', 'Draw', undefined],
        ['confirm', 'Sure?', undefined],
        ['close', 'Close game', undefined],
        ['new', 'Close game, not enough form', undefined],
        ['pick', 'You pick', undefined],
        ['swapped', 'You pick, after a swap', undefined],
        ['again', 'After a reserve steps in'],
        ['watching', 'Not yours to pick'],
      ),
      why: 'There are only ever three ways to split four people, so it shows all three. Picking your own means dragging a face onto a face, or pressing two. Close game shows its working in wins, not a hidden score.',
      build: {
        all: 'Anyone on court can do this, and the organiser. Close game: wins from everyone’s last ten, plus games together. If anyone has fewer than five, it goes to the pairs who’ve played together least and says so. The server decides; the numbers on screen must be the ones it saved with the pick.',
        web: 'MatchLineup.tsx. Pointer events with a 6 px threshold, Enter or Space to pick up and swap.',
      },
    },
    {
      id: 'draw/teams',
      title: 'The team draw',
      section: 'Match',
      kind: 'full',
      status: 'changed',
      render: (p) => <DrawTeams {...p} />,
      states: st(
        ['live', 'Plays through', {}],
        ['count', 'Three, two, one', { at: 900, held: true }],
        ['first', 'You’re in', { at: 3700, held: true }],
        ['swap', 'Finn or Zoe?', { at: 5600, held: true }],
        ['hold', 'Wait for it', { at: 6600, held: true }],
        ['end', 'You’re with Finn', { at: TEAM.end }],
        ['later', 'Watching it later', { at: TEAM.end, replay: true }],
        ['liv', 'On Liv’s phone', { at: TEAM.end, view: 'liv' }],
        ['close', 'After Close game', { at: TEAM.end, how: 'close' }],
        ['still', 'Reduced motion', { reduced: true }],
      ),
      why: 'The net is the drama. The last two people jump back and forth across it, slower each time, hang there, and land. The answer is a place on court, and your side is always the near one.',
      build: {
        all:
          'Total 7.05 s from the server’s draw time, 2.31 s of it the count. Measured today: 7.6 s from press to result. ' +
          'CHOREOGRAPHY. 0, 770, 1540 ms: the same three beats as the sit-out, over a clay court, with the four standing in the line they ended on. 3480 ms: the first person flies to the near left (480 ms, 0.22 1 0.36 1, 120 px arc), medium tap, landing note. 4730 ms: the second flies to the far side, tap, note. 4900 ms: the last two swap sides of the net, 150 ms apart at first and longer each time, a tick per swap, notes climbing. 6280 ms: both stop above the net and grow by a third, ticks stop, rising note, no haptic. 7050 ms: both drop together (480 ms, 130 px arc), heavy tap then success, two-note finish, the headline says who you’re with. ' +
          'WHO SEES WHAT. The viewer’s side is always near, so two phones side by side are mirrored but land people at the same moment. The reserve sees both pairs by name. Your first button is the chat, because that’s what everyone does next. ' +
          'You pick skips this show: there’s nothing to reveal. Controls, late joiners, replays, sound and reduced motion work as in the sit-out.',
        web: 'Theatre.tsx. Transforms only.',
      },
      motion: ['Lights down', 'Team draw'],
    },
    {
      id: 'match/picks',
      title: 'Pick history',
      section: 'Match',
      kind: 'page',
      status: 'changed',
      render: (p) => <Hist {...p} />,
      states: st(
        ['list', 'What happened'],
        ['record', 'The sit-out record', undefined],
        ['teams', 'The team draw record', undefined],
        ['close', 'A Close game record', undefined],
        ['replaced', 'After a reserve stepped in'],
        ['checking', 'Checking the signature'],
        ['bad', 'Couldn’t check it'],
        ['sample', 'Sample squad'],
        ['empty', 'Nothing yet'],
      ),
      why: 'If anyone thinks it was a fix, this is where they look. Who, how, when and why in a sentence, with the same bars as the pick, and the show one press away.',
      build: {
        all: 'Reads the saved pick, never works it out again. Say a signature shows whether a record was edited and nothing more. No button here draws anything.',
        web: 'MatchAudit.tsx. The download stays in the browser only.',
      },
    },

    {
      id: 'match/reserve',
      title: 'In reserve',
      section: 'Match',
      kind: 'page',
      status: 'changed',
      render: (p) => <Reserve {...p} />,
      states: st(
        ['turn', 'Your turn', undefined],
        ['paused', 'Your turn, overnight', undefined],
        ['shared', 'Open to everyone in reserve', undefined],
        ['missed', 'You missed it'],
        ['filled', 'Someone else took it'],
        ['late', 'Past the cut-off'],
        ['join', 'Want to be on call?', undefined],
        ['joined', 'You’re on call'],
        ['watch', 'The organiser’s view', undefined],
        ['none', 'Nobody in reserve', undefined],
      ),
      why: 'One question, one clock. Overnight it stops, and it says so, because losing a place in your sleep would be a rotten way to find out.',
      build: {
        all: 'The clock counts to the server’s deadline. Turns are 1 h, 30 min or 5 min, stopped from 22:00 to 08:00. Saying no is final for that vacancy, missing a turn isn’t. Never show an offer to someone who’s already playing. Count in squad time. A shared offer or a cutoff before the clock restarts still ends at the real cutoff. This is one of the few things that sends a push.',
        web: 'Reserve.tsx.',
      },
    },
    {
      id: 'match/swap',
      title: 'Someone can’t play',
      section: 'Match',
      kind: 'sheet',
      status: 'changed',
      render: (p) => <Swap {...p} />,
      states: st(
        ['form', 'Who and why', undefined],
        ['waiting', 'Waiting for Liv', undefined],
        ['asked', 'On Liv’s phone', undefined],
        ['expired', 'Liv didn’t answer', undefined],
        ['others', 'Everyone else’s view', undefined],
        ['done', 'Liv’s on', undefined],
      ),
      why: 'It’s used in a car park with one hand, so it’s three presses: who, why, ask. Nothing changes until the reserve says yes.',
      build: {
        all: 'After the start, before the end, teams set, no score, one per match. The named reserve has ten minutes. The named reserve takes the same spot. The other players keep their places and the score calls are cleared.',
        web: 'MatchLineup.tsx.',
      },
    },
    {
      id: 'match/played',
      title: 'Who played?',
      section: 'Match',
      kind: 'page',
      status: 'changed',
      render: (p) => <Played {...p} />,
      states: st(
        ['three', 'One still to find', {}],
        ['full', 'Four on court', { full: true }],
        ['sure', 'Sure?', { full: true, sure: true }],
      ),
      why: 'Press faces onto a court instead of filling in four dropdowns. It’s orange because something’s missing.',
      build: {
        all: 'Organiser only, after the start. With too few replies, record a friendly for four or eight. For a vacancy, retain the other players, any locked pairs and the Cup rules. Use existing members only. If the organiser is off court, a player adds the score.',
        web: 'MatchLineup.tsx.',
      },
    },
    {
      id: 'predict',
      title: 'Call the score',
      section: 'Match',
      kind: 'page',
      status: 'changed',
      render: (p) => <Predict {...p} />,
      states: st(
        ['open', 'Not called yet', undefined],
        ['called', 'Sealed', undefined],
        ['more', 'Other scores', undefined],
        ['bench', 'From the bench', undefined],
        ['wiped', 'Wiped by a new line-up'],
        ['revealed', 'Opened at the start', undefined],
        ['settled', 'Who got it right', undefined],
        ['missed', 'Nobody called it', undefined],
      ),
      why: 'Pick a score and it’s painted on the court, then sealed. You can see who’s called it but never what, so nobody copies Liv.',
      build: {
        all: 'Saves on press, changeable until the start. Before then the server sends names only; keep it that way. Three points for the winner, two more for the score. Any change of line-up wipes every call. The person sitting out is told it’s their job; the four on court never are.',
        web: 'Picks.tsx.',
      },
      motion: ['Paint the score', 'Stamp'],
    },

    {
      id: 'match/chat',
      title: 'Match chat',
      section: 'Chat',
      kind: 'page',
      status: 'changed',
      render: (p) => <Chat {...p} />,
      states: st(
        ['busy', 'Before the match', undefined],
        ['teams', 'Just after the draw', undefined],
        ['empty', 'Nobody’s said anything'],
        ['reply', 'Replying', undefined],
        ['long', 'Too long', undefined],
        ['draft', 'Your message is still here', undefined],
        ['failed', 'It didn’t send', undefined],
        ['offline', 'No connection', undefined],
        ['scrolled', 'New ones below'],
        ['excuse', 'The day after', undefined],
        ['removed', 'A quoted message has gone'],
        ['muted', 'Muted'],
        ['off', 'Switched off, organiser', undefined],
        ['offMember', 'Switched off, player', undefined],
        ['paused', 'You can’t post', undefined],
      ),
      why: 'It’s a chat now, not a form. One press from the match, the box is always at the bottom, and what you’ve typed is still there when you come back. The iPhone app used to bin it if you swiped the page away.',
      build: {
        all: 'Up to 60 messages, 300 characters, oldest first, opened at the first unread. Keep the draft per match on the device until it’s sent. A press on a message opens its actions; a swipe right replies. The seen coins sit under the last message each person has read. Reactions carry their owners’ faces. No typing dots, no online dots, no push. Announce new messages politely to screen readers (C4).',
        web: 'MatchThread.tsx and ChatEntry.tsx. role="log", draft in localStorage by match. Beside the court from tablet up.',
      },
      motion: ['Drop in'],
    },
    {
      id: 'chat/actions',
      title: 'Message actions',
      section: 'Chat',
      kind: 'sheet',
      status: 'changed',
      render: (p) => <Actions {...p} />,
      states: st(
        ['organiser', 'Someone else’s, you organise'],
        ['player', 'Someone else’s, you play'],
        ['picked', 'You’ve reacted', undefined],
        ['mine', 'Your own'],
        ['excuse', 'An excuse'],
      ),
      why: 'Reactions first, because that’s what nearly everyone wants. Taking something down is last and red.',
      build: {
        all: 'Pressing or holding a message opens it. Organisers see Remove, players see Report. The reaction row is the five quick ones, your squad’s phrases, then any emoji; the old text box for that is gone.',
        web: 'ThreadTools.tsx. Menu beside the message with a mouse, sheet on a phone.',
      },
    },
    {
      id: 'chat/reacted',
      title: 'Who reacted',
      section: 'Chat',
      kind: 'sheet',
      status: 'changed',
      render: () => <Reacted />,
      why: 'On a phone browser you couldn’t find out who’d reacted, because it only showed on hover.',
      build: {
        all: 'The player for each reaction is already in the message on every platform.',
        web: 'ThreadTools.tsx. Press, not hover.',
      },
    },
    {
      id: 'chat/phrases',
      title: 'Squad phrases',
      section: 'Chat',
      kind: 'sheet',
      status: 'proposed',
      render: () => <Phrases />,
      why: 'Everyone has a two-word phrase and hardly any way to use it. This drops one into the message.',
      build: {
        all: 'Uses the phrases already on each profile. Sends as an ordinary message, so nothing changes on the server.',
        web: 'Popover above the box.',
      },
    },
    {
      id: 'chat/excuse',
      title: 'Excuse of the night',
      section: 'Chat',
      kind: 'sheet',
      status: 'changed',
      render: (p) => <Excuse {...p} />,
      states: st(
        ['write', 'Go on then'],
        ['ready', 'Ready'],
        ['long', 'Too many words'],
        ['taken', 'Already used'],
      ),
      why: 'You write it on the card it’ll be printed on. Six words, because the short ones are funnier.',
      build: {
        all: 'Losing side only, once the score’s agreed, one per match, six words and 48 characters.',
        web: 'Excuses.tsx.',
      },
    },
    {
      id: 'chat/report',
      title: 'Report a message',
      section: 'Chat',
      kind: 'dialog',
      status: 'changed',
      render: (p) => <Report {...p} />,
      states: st(['ask', 'Sure?'], ['maya', 'It’s about the organiser'], ['sent', 'Reported']),
      why: 'It says who’ll see it. If it’s about the organiser it doesn’t go to the organiser.',
      build: {
        all: 'Other people’s messages only. The server already refuses a report about the organiser; show the way to the host instead of an error.',
        web: 'ThreadTools.tsx.',
      },
    },
    {
      id: 'chat/remove',
      title: 'Remove a message',
      section: 'Chat',
      kind: 'dialog',
      status: 'changed',
      render: (p) => <Remove {...p} />,
      states: st(['theirs', 'Someone else’s'], ['mine', 'Your own']),
      why: 'Says what happens to the replies, which used to be a mystery.',
      build: {
        all: 'Author or organiser. A reply to a removed message keeps its own words and loses the quote.',
        web: 'ThreadTools.tsx.',
      },
    },
    {
      id: 'chat/mute',
      title: 'Chat alerts',
      section: 'Chat',
      kind: 'sheet',
      status: 'changed',
      render: (p) => <Mute {...p} />,
      states: st(['on', 'On', { on: true }], ['off', 'Muted', { on: false }]),
      why: 'People mute it because they think it buzzes. It never has, so it says that.',
      build: {
        all: 'One setting per squad, not per match. Muting takes chat out of the inbox.',
        web: 'MatchThread.tsx.',
      },
    },
  ],
  journeys: [
    {
      id: 'night-draw',
      title: 'From five yeses to two teams',
      who: 'Maya, organiser',
      goal: 'Pick the four and the teams without a row',
      steps: [
        { screen: 'match', state: 'five', does: 'Sees five faces and four places.' },
        {
          screen: 'draw/pick',
          state: 'turns',
          does: 'Sees Liv has played six in a row, and rests Liv.',
        },
        { screen: 'draw/rest', state: 'live', does: 'Watches it with everyone else.' },
        { screen: 'draw/pairs', state: 'draw', does: 'Chooses a straight draw.' },
        { screen: 'draw/teams', state: 'live', does: 'Gets Finn.' },
        { screen: 'match/chat', state: 'teams', does: 'Tells Jay to bring a towel.' },
      ],
      edges: [
        {
          when: 'Finn presses it first',
          screen: 'draw/pick',
          state: 'beaten',
          then: 'Maya watches Finn’s draw. There’s only one.',
        },
        {
          when: 'The signal drops while it’s sending',
          screen: 'draw/pick',
          state: 'unsure',
          then: 'Check before trying again.',
        },
        {
          when: 'Exactly four said yes',
          screen: 'draw/pick',
          state: 'four',
          then: 'Nobody sits out, so there’s no show.',
        },
        {
          when: 'The Cup says someone else rests',
          screen: 'draw/pick',
          state: 'cup',
          then: 'It gives the reason, and the button names them.',
        },
        {
          when: 'The Cup line-up breaks the equal count',
          screen: 'draw/pick',
          state: 'blocked',
          then: 'Play it as a friendly.',
        },
        {
          when: 'Motion is turned down',
          screen: 'draw/rest',
          state: 'still',
          then: 'Straight to the result.',
        },
      ],
    },
    {
      id: 'night-late',
      title: 'Missing the draw',
      who: 'Finn, stuck at work',
      goal: 'See the draw without having it spoiled',
      steps: [
        { screen: 'match', state: 'sealed', does: 'Opens the match at ten and isn’t told.' },
        { screen: 'draw/teams', state: 'later', does: 'Watches the same draw.' },
        { screen: 'match/picks', state: 'list', does: 'Checks how Liv ended up resting.' },
        { screen: 'match/picks', state: 'record', does: 'Reads the reason and moves on.' },
      ],
      edges: [
        {
          when: 'Finn opens it while it’s running',
          screen: 'draw/rest',
          state: 'joined',
          then: 'Joins at the same moment as everyone else.',
        },
        {
          when: 'The signature won’t check',
          screen: 'match/picks',
          state: 'bad',
          then: 'Says so and who to ask.',
        },
      ],
    },
    {
      id: 'night-bench',
      title: 'Resting, and making the best of it',
      who: 'Liv, sitting out',
      goal: 'Stay part of the night',
      steps: [
        { screen: 'draw/rest', state: 'liv', does: 'Finds out, with a bench.' },
        { screen: 'match/reserve', state: 'join', does: 'Goes on call.' },
        { screen: 'match', state: 'bench', does: 'Sees the teams.' },
        { screen: 'predict', state: 'bench', does: 'Calls it 2–1 to Maya and Finn.' },
        { screen: 'predict', state: 'revealed', does: 'Sees everyone’s calls at seven.' },
        { screen: 'predict', state: 'settled', does: 'Takes all five points.' },
      ],
      edges: [
        {
          when: 'The line-up changes',
          screen: 'predict',
          state: 'wiped',
          then: 'Every call goes, so Liv makes it again.',
        },
        { when: 'Nobody calls it', screen: 'predict', state: 'missed', then: 'Closed. No points.' },
      ],
    },
    {
      id: 'night-drop',
      title: 'Zoe drops out the day before',
      who: 'Zoe, then Liv',
      goal: 'Keep the match on',
      steps: [
        { screen: 'match/leave', state: 'asked', does: 'Zoe gives up the place.' },
        { screen: 'match/reserve', state: 'turn', does: 'Liv has an hour to answer, and does.' },
        { screen: 'match', state: 'changed', does: 'Everyone sees Liv in Zoe’s place.' },
        { screen: 'draw/pairs', state: 'again', does: 'Maya draws new teams.' },
      ],
      edges: [
        {
          when: 'It’s twenty to ten at night',
          screen: 'match/reserve',
          state: 'paused',
          then: 'The clock stops at ten and starts again at eight.',
        },
        {
          when: 'Liv doesn’t answer',
          screen: 'match/reserve',
          state: 'missed',
          then: 'Nico’s asked, then it opens to all.',
        },
        {
          when: 'There’s nobody in reserve',
          screen: 'match/reserve',
          state: 'none',
          then: 'Maya nudges whoever hasn’t replied.',
        },
        {
          when: 'It’s past the cut-off',
          screen: 'match/reserve',
          state: 'late',
          then: 'No more offers.',
        },
      ],
    },
    {
      id: 'night-hurt',
      title: 'Zoe’s hurt ten minutes in',
      who: 'Maya and Liv, at the club',
      goal: 'Get Liv on court',
      steps: [
        { screen: 'match', state: 'playing', does: 'Maya presses Someone can’t play.' },
        { screen: 'match/swap', state: 'form', does: 'Zoe, hurt, ask Liv.' },
        { screen: 'match/swap', state: 'asked', does: 'Liv says yes from the bench.' },
        {
          screen: 'match/swap',
          state: 'done',
          does: 'Liv takes Zoe’s spot. The other players keep their places and score calls are cleared.',
        },
      ],
      edges: [
        {
          when: 'Liv doesn’t see it',
          screen: 'match/swap',
          state: 'expired',
          then: 'Nothing changes. Ask someone else.',
        },
        {
          when: 'Only three ever said yes',
          screen: 'match/played',
          state: 'three',
          then: 'Maya puts the real four on court afterwards.',
        },
      ],
    },
    {
      id: 'night-talk',
      title: 'A bit of chat',
      who: 'Jay',
      goal: 'Have the last word',
      steps: [
        { screen: 'match', state: 'teams', does: 'Presses the last message.' },
        { screen: 'match/chat', state: 'reply', does: 'Swipes a message to reply.' },
        { screen: 'chat/actions', state: 'picked', does: 'Laughs at Finn.' },
        { screen: 'chat/excuse', state: 'ready', does: 'Loses, and blames the wind.' },
        { screen: 'match/chat', state: 'excuse', does: 'Sees it land on a card.' },
      ],
      edges: [
        {
          when: 'It doesn’t send',
          screen: 'match/chat',
          state: 'failed',
          then: 'It stays put. Press to try again.',
        },
        {
          when: 'Jay wanders off mid-sentence',
          screen: 'match/chat',
          state: 'draft',
          then: 'The words are still there.',
        },
        {
          when: 'Someone goes too far',
          screen: 'chat/report',
          state: 'ask',
          then: 'Maya sees it, Jay isn’t told.',
        },
        {
          when: 'Chat’s been switched off',
          screen: 'match/chat',
          state: 'offMember',
          then: 'Says who can turn it back on.',
        },
      ],
    },
    {
      id: 'night-eight',
      title: 'Nine people, two courts',
      who: 'Maya',
      goal: 'Get nearly everyone a game',
      steps: [
        { screen: 'match', state: 'two', does: 'Sees nine people and eight places.' },
        { screen: 'draw/pick', state: 'two', does: 'Fills both courts.' },
        { screen: 'draw/rest', state: 'two', does: 'Watches eight people land.' },
      ],
      edges: [
        {
          when: 'There’s only one court for eight',
          screen: 'draw/pick',
          state: 'social',
          then: 'Social eight: 14 short games, seven each.',
        },
      ],
    },
  ],
} satisfies Section
