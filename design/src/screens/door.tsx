import {
  Bell,
  BellOff,
  CalendarDays,
  Camera,
  ChartNoAxesColumn,
  Check,
  Clock,
  CloudOff,
  Copy,
  Database,
  Download,
  Ellipsis,
  EllipsisVertical,
  Eye,
  EyeOff,
  FileText,
  Globe,
  HandHelping,
  ImagePlus,
  Info,
  KeyRound,
  Languages,
  Laptop,
  Link2,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  MonitorDown,
  Moon,
  Palette,
  Pause,
  Play,
  Plus,
  QrCode,
  RotateCcw,
  Server,
  Share,
  Share2,
  ShieldCheck,
  Shuffle,
  Smartphone,
  SquarePlus,
  Sun,
  Trash2,
  TriangleAlert,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react'
import { Children, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import anchors from '../../assets/court/anchors.json'
import {
  A,
  Alert,
  Btn,
  Chip,
  Coin,
  Coins,
  Court,
  cx,
  fitNames,
  letters,
  COURT_MAX,
  courtCheck,
  free,
  shorter,
  useWidth,
  Group,
  IconBtn,
  Note,
  Page,
  Panel,
  Row,
  Rows,
  Seg,
  seats,
  Select,
  Sets,
  Sheet,
  Switch,
  Tag,
  Text,
  Tick,
  Toast,
  useApp,
  useT,
  type Seat,
  type Sky,
  type Turf,
  type View,
} from '../kit'
import { n, NIGHT, FULL, PEOPLE, SQUAD, type Name } from '../data'
import type { Journey, Screen, Section } from '../registry'

/* The idea. The court is the squad. Waiting is standing at its gate. Being let in is a hop on to it. */
const CLUB = NIGHT.squad,
  HOST = 'padel.riverside.example',
  INK = '#0c1240',
  CHALK = '#f5f6ff'
export const COLOURS = [
  '#d8ff3e',
  '#72d6ff',
  '#ff6798',
  '#af94ff',
  '#ffb13d',
  '#53e3ac',
  '#ff6333',
  '#5388ff',
  '#fbe1b9',
  '#41afad',
  '#e666ff',
  '#82d637',
  '#ffaccf',
  '#a9ffe7',
  '#c59876',
  '#d4dfff',
]
const NAMES = [
  'Lime',
  'Sky',
  'Pink',
  'Violet',
  'Amber',
  'Mint',
  'Orange',
  'Blue',
  'Sand',
  'Teal',
  'Magenta',
  'Grass',
  'Rose',
  'Ice',
  'Clay',
  'Frost',
]
export const CSS = `
@keyframes d-bounce { from { transform: translateY(-74px) } to { transform: none } } @keyframes d-under { from { transform: scale(.45); opacity: .35 } to { transform: none; opacity: 1 } }
@keyframes d-hopin { 0% { transform: translate(var(--fx),var(--fy)) } 14% { transform: translate(var(--fx),var(--fy)) scale(1.14,.8) } 52% { transform: translate(calc(var(--fx) * .4),calc(var(--fy) * .4 - 130px)) scale(.95,1.08) } 82% { transform: none } 88% { transform: scale(1.2,.76) } 94% { transform: translateY(-10px) } 100% { transform: none } }
@keyframes d-knock { 0%, 70%, 100% { transform: none } 76% { transform: translateY(-9px) } 82% { transform: scale(1.06,.93) } 88% { transform: translateY(-6px) } }
.d-bounce .ballp img { animation: d-bounce .52s cubic-bezier(.5,0,.9,.6) infinite alternate } .d-bounce .ballp .shade { animation: d-under .52s cubic-bezier(.5,0,.9,.6) infinite alternate }
.d-hopin { animation: d-hopin 1.05s cubic-bezier(.4,0,.5,1) both } .d-knock { animation: d-knock 3.4s ease-in-out infinite }
.app .d-inp { cursor: text } .app .d-inp:focus-within { box-shadow: inset 0 0 0 2.5px var(--link) } .app .d-inp.err { box-shadow: inset 0 0 0 2.5px var(--bad) } .app .d-inp :is(input,textarea) { flex: 1; min-width: 0; width: 100%; user-select: text; resize: none } .app .d-inp :is(input,textarea):focus-visible { outline: none; box-shadow: none } .app .d-inp ::placeholder { color: var(--on-2); opacity: 1; font-weight: 500 }
.app .d-beat { flex: 1; min-width: 34px; min-height: 44px; display: grid; place-items: center } .app .d-beat i { display: block; width: 100%; height: 6px; border-radius: 3px; background: var(--ink); opacity: .24 } .app .d-beat[aria-pressed=true] i { opacity: 1 }
.app .d-sw { height: 46px; border-radius: 15px; display: grid; place-items: center; color: ${INK} } .app .d-sw[aria-checked=true] { box-shadow: 0 0 0 3px var(--panel), 0 0 0 6px var(--sw) }
.d-perf { position: relative; height: 0; border-top: 2.5px dashed var(--edge); margin: 4px 0 } .d-perf::before, .d-perf::after { content: ''; position: absolute; top: -14px; width: 26px; height: 26px; border-radius: 50%; background: var(--sky) } .d-perf::before { left: -33px } .d-perf::after { right: -33px }
.app input.d-range { -webkit-appearance: none; appearance: none; width: 100%; height: 44px; background: none } .app input.d-range::-webkit-slider-runnable-track { height: 8px; border-radius: 4px; background: var(--raise) } .app input.d-range::-webkit-slider-thumb { -webkit-appearance: none; width: 30px; height: 30px; margin-top: -11px; border-radius: 50%; background: var(--lime); border: 0 }
.app .d-duo { display: grid; gap: 12px } .app[data-s=tablet] .d-duo { grid-template-columns: 1fr 1fr; gap: 14px } .app .lead, .app p { text-wrap: pretty }
.app .d-in { padding: 12px 2px; margin: -12px -2px; text-decoration: underline; text-underline-offset: 3px; font-weight: 700 }
`
const useDark = (sky: string, keep?: boolean) => {
  const { t } = useApp()
  return sky === 'violet' || sky === 'night' || (t === 'night' && !keep)
}
const useGo = (id: string) => {
  const { go } = useApp()
  return () => go(id)
}
function useSteps(times: number[]) {
  const { still, play } = useApp(),
    [i, set] = useState(still ? times.length : 0)
  useEffect(() => {
    if (still) return set(times.length)
    set(0)
    const ids = times.map((ms, k) => setTimeout(() => set(k + 1), ms))
    return () => ids.forEach(clearTimeout)
  }, [play, still])
  return [i, () => set(times.length)] as const
}

/* ---------- a coin that isn't anybody yet: what you've typed, the colour you've picked, the photo you've cropped */
export type Me = {
  chalk?: boolean
  name: string
  colour: string
  photo?: Name
  crop?: { x: number; y: number; z: number }
  phrase?: string
}
export const Token = ({
  me,
  size = 40,
  style,
}: {
  me: Me
  size?: number | string
  style?: CSSProperties
}) => {
  const c = me.crop ?? { x: 0, y: 0, z: 1 }
  return (
    <span
      className={cx('coin', me.chalk && 'pencil')}
      style={
        { '--c': typeof size === 'number' ? size + 'px' : size, '--pc': me.colour, ...style } as any
      }
      aria-hidden="true"
    >
      {me.photo ? (
        <span
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            overflow: 'hidden',
            display: 'block',
          }}
        >
          <img
            src={`${A}faces/${me.photo}.webp`}
            alt=""
            draggable={false}
            style={{ borderRadius: 0, transform: `translate(${c.x}%,${c.y}%) scale(${c.z})` }}
          />
        </span>
      ) : (
        (me.name.trim()[0] ?? '?').toUpperCase()
      )}
    </span>
  )
}
const alba = (over: Partial<Me> = {}): Me => ({ name: 'Alba', colour: PEOPLE.alba.colour, ...over }),
  indi: Me = { name: 'Indi', colour: PEOPLE.indi.colour },
  nobody: Me = { name: '?', colour: CHALK }
const maya = (photo = true): Me => ({
  name: 'Maya',
  colour: COLOURS[0],
  photo: photo ? 'maya' : undefined,
})

/** The kit's court, plus coins that stand anywhere on it, or outside its gate. */
type Extra = {
  me: Me
  x: number
  z: number
  k?: number
  name?: string
  under?: boolean
  say?: string
  from?: [number, number]
  knock?: boolean
}
const OUT = { x: 7.3, z: 0.2 } as const
const at = (H: number[], x: number, z: number) => {
  const k = H[6] * x + H[7] * z + H[8]
  return [(H[0] * x + H[1] * z + H[2]) / k, (H[3] * x + H[4] * z + H[5]) / k]
}
export function Scene({
  view,
  extra = [],
  keep,
  sky,
  coin: big = 2.1,
  bounce,
  flood,
  ...rest
}: {
  view?: View
  extra?: Extra[]
  keep?: boolean
  sky: Sky
  coin?: number
  bounce?: boolean
  flood?: boolean
  turf?: Turf
  people?: Seat[]
  ball?: any
  paint?: any
  motion?: 'drop' | 'hop'
  style?: CSSProperties
  children?: ReactNode
}) {
  const { t, s, still, play } = useApp(),
    v = view ?? (s === 'phone' ? 'side' : 'corner'),
    coin = v === 'corner' ? big * 0.82 : big,
    night = flood ?? (t === 'night' && !keep),
    p = (anchors as any)[`${v}-blue-${night ? 'night' : 'day'}`],
    ratio = p.h / p.w,
    tall = v === 'tall'
  const put = (x: number, z: number) => {
    const [fx, fy] = at(p.feet, x, z),
      [, hy] = at(p.head, x, z),
      [rx] = at(p.feet, x + (tall ? 1 : 0), z + (tall ? 0 : 1))
    return { fx, fy, m: Math.max(Math.abs(rx - fx), ((fy - hy) * ratio) / 2.6) * 100 }
  }
  const [box, W] = useWidth(play),
    stood = extra.map((e) => {
      const { fx, fy, m } = put(e.x, e.z)
      return {
        x: fx * W,
        y: fy * ratio * W,
        d: Math.max(24, (m * coin * (e.k ?? 1) * W) / 100),
        say: e.say,
        under: e.under,
        text: !e.say && e.name,
      }
    }),
    tags = fitNames(
      [
        ...stood,
        ...(rest.people ?? []).map((q) => {
          const { fx, fy, m } = put(q.x, q.z)
          return { x: fx * W, y: fy * ratio * W, d: Math.max(20, (m * coin * (q.k ?? 1) * W) / 100) }
        }),
      ],
      W,
    )
  return (
    <div ref={box} className={bounce ? 'd-bounce' : undefined}>
      <Court key={`${play}${rest.motion ?? ''}`} view={v} coin={coin} flood={flood} {...rest}>
        {extra.map((e, i) => {
          const { fx, fy, m } = put(e.x, e.z),
            d = `max(24px, ${(m * coin * (e.k ?? 1)).toFixed(2)}cqw)`,
            f = e.from && put(...e.from)
          return (
            <div
              className="spot"
              key={'x' + i}
              style={
                {
                  left: fx * 100 + '%',
                  top: fy * 100 + '%',
                  '--d': d,
                  '--z': Math.round(fy * ratio * 360) + 1,
                } as any
              }
            >
              <i className="shade" />
              <div
                className={cx('stand', !still && (f ? 'd-hopin' : e.knock && 'd-knock'))}
                style={
                  f
                    ? ({
                        '--fx': `${((f.fx - fx) * 100).toFixed(1)}cqw`,
                        '--fy': `${((f.fy - fy) * ratio * 100).toFixed(1)}cqw`,
                      } as any)
                    : undefined
                }
              >
                <Token me={e.me} size={d} />
                {tags[i] && (
                  <span
                    className={cx('name', tags[i].under && 'under', e.me.chalk && 'pencil')}
                    style={tags[i].style}
                  >
                    {tags[i].text}
                  </span>
                )}
                {e.say && <span className="say">{e.say}</span>}
              </div>
            </div>
          )
        })}
        {rest.children}
      </Court>
    </div>
  )
}
/** The squad's name, painted on its own court. One word a line, as big as it will go, kept on the net side so the coins never stand on it. */
export function paintName(name: string, faint?: boolean) {
  const w = name.trim().split(/\s+/).filter(Boolean),
    cut =
      w.length < 2
        ? 1
        : w.length > 2 && w[0].length < 4
          ? Math.ceil((w.length + 1) / 2)
          : Math.ceil(w.length / 2)
  const half = (x: string[], d: number) =>
    x.length ? (
      <span
        style={{
          display: 'block',
          textTransform: 'uppercase',
          textAlign: 'center',
          lineHeight: 1.08,
          opacity: faint ? 0.45 : 1,
          [d > 0 ? 'paddingLeft' : 'paddingRight']: Math.abs(d) * 2,
          fontSize: Math.min(74, 296 / Math.max(...x.map((q) => q.length)), 172 / x.length),
        }}
      >
        {x.map((q, i) => (
          <span key={i} style={{ display: 'block' }}>
            {q}
          </span>
        ))}
      </span>
    ) : null
  return { near: half(w.slice(0, cut), SHIFT), far: half(w.slice(cut), -SHIFT), size: 60 }
}
const SHIFT = 20,
  near = (x: string, d = SHIFT) => (
    <span
      style={{
        display: 'block',
        [d > 0 ? 'paddingLeft' : 'paddingRight']: Math.abs(d) * 2,
        textTransform: 'uppercase',
      }}
    >
      {x}
    </span>
  ),
  places = (t: (s: string) => string) => ({
    near: near(t('1st')),
    far: near(t('2nd'), -SHIFT),
    size: 78,
  })
/** Four coins right back against the glass, clear of anything painted. */
const wall = (who: (Name | null)[], over: Partial<Seat> = {}): Seat[] =>
  (
    [
      [-3.9, 9],
      [4, 9.3],
      [-3.9, -9],
      [4, -9.3],
    ] as const
  )
    .slice(0, who.length)
    .map(([x, z], i) => ({ who: who[i], ghost: !who[i], x, z, name: false, delay: 0.1 * i, ...over }))
const anon = (who: (Name | null)[], back = false): Seat[] => seats(who, 'side', { name: false }, back),
  four: (Name | null)[] = ['maya', 'finn', 'jay', 'zoe']

/* ---------- the front-door layout. Phone and tablet: words, court, one thing to press. Desktop: words on the left, the court takes the rest. */
function Mast({ sky, keep, plain }: { sky: Sky; keep?: boolean; plain?: boolean }) {
  const { p, s, t: theme } = useApp(),
    t = useT(),
    dark = useDark(sky, keep),
    desk = p === 'web' && s === 'wide'
  return (
    <header className="row between" style={{ minHeight: 56, flex: 'none' }}>
      <img
        src={`${A}brand/wordmark-line-on-${dark ? 'dark' : 'light'}.svg`}
        alt="Padel Riot"
        style={{ height: s === 'phone' ? 34 : 42 }}
      />
      {!plain && (
        <span className="row g8">
          {desk ? (
            <>
              <Btn soft size="sm" icon={Globe} to="door/language">
                English
              </Btn>
              <Btn soft size="sm" icon={theme === 'night' ? Moon : Sun} to="door/options">
                {t('Appearance')}
              </Btn>
              <Btn soft size="sm" to="door/help">
                {t('Help')}
              </Btn>
            </>
          ) : (
            <>
              <IconBtn icon={Globe} label={t('Language')} to="door/language" />
              <IconBtn icon={Ellipsis} label={t('Settings and help')} to="door/options" />
            </>
          )}
        </span>
      )}
    </header>
  )
}
const Backdrop = ({ colour, splash }: { colour: string; splash?: boolean }) => {
  const { play } = useApp()
  return (
    <div
      key={play + colour}
      className={splash ? 'a-splash' : undefined}
      style={
        {
          position: 'absolute',
          inset: 0,
          zIndex: -1,
          background: `${colour} url(${A}grain.png) 0 0/220px`,
          '--sy': '46%',
        } as any
      }
    />
  )
}
const flat = (x: ReactNode): number =>
  Children.toArray(x).reduce<number>(
    (a, c: any) => a + (typeof c?.type === 'symbol' ? flat(c.props.children) : 1),
    0,
  )
type DoorProps = {
  sky: Sky
  keep?: boolean
  mast?: boolean | 'plain'
  back?: boolean | string
  close?: boolean
  title?: ReactNode
  actions?: ReactNode
  head: string
  hs?: number
  lead?: ReactNode
  court?: ReactNode
  under?: ReactNode
  children?: ReactNode
  acts?: ReactNode
  over?: ReactNode
  strip?: ReactNode
  backdrop?: string
  tab?: string
  delay?: number
  squad?: boolean
}
/** Small phones: a smaller headline and court, so the field or the button never hides them. */
function useShort() {
  const [short, set] = useState(0)
  return [
    short,
    (el: HTMLElement | null) => {
      const a = el?.closest('.app') as HTMLElement | null
      if (a) set(a.clientHeight < 720 ? 2 : a.clientHeight < 800 ? 1 : 0)
    },
  ] as const
}
function Door({
  sky,
  keep,
  mast,
  back,
  close,
  title,
  actions,
  head,
  hs = 56,
  lead,
  court,
  under,
  children,
  acts,
  over,
  strip,
  backdrop,
  tab,
  delay = 0,
  squad,
}: DoorProps) {
  const { s } = useApp(),
    big = s !== 'phone',
    wide = s === 'wide',
    foot = !!backdrop && !wide && !!acts,
    [low, probe] = useShort(),
    mid = !!low && !big,
    short = low === 2 && !big
  const size = !big
    ? `calc(${short ? Math.min(hs, 50) : mid ? Math.min(hs, 56) : hs}px * var(--hs,1))`
    : wide
      ? `min(${hs * 1.75}px, ${tab ? 5.6 : 7.2}cqw)`
      : `min(${hs * 1.95}px, 12.6cqw)`
  const words = (
    <div className="col" style={{ gap: big ? 14 : 8, flex: 'none' }}>
      <h1 className="scene" tabIndex={-1} style={{ fontSize: size, outline: 'none' }} key={head}>
        <span className="mask" style={{ paddingBottom: 2, '--delay': delay + 's' } as any}>
          <span>{head}</span>
        </span>
      </h1>
      {lead && (
        <div
          className="lead"
          style={{ maxWidth: 580, fontSize: big ? 'calc(21px * var(--ts))' : undefined }}
        >
          {lead}
        </div>
      )}
    </div>
  )
  return (
    <Page
      sky={sky}
      keep={keep}
      nav={!!tab}
      tab={tab}
      squad={squad}
      bar={!mast}
      back={back}
      close={close}
      title={title}
      actions={actions}
      dock={foot || wide ? undefined : acts}
      foot={
        foot ? (
          <div
            className={big ? 'row' : 'col g8'}
            style={{ padding: big ? '10px var(--pad) 28px' : '6px var(--pad) 30px' }}
          >
            {acts}
          </div>
        ) : undefined
      }
      over={
        backdrop || over ? (
          <>
            {backdrop && <Backdrop colour={backdrop} splash />}
            {over}
          </>
        ) : undefined
      }
      bodyStyle={{
        paddingBottom: wide ? 28 : big ? 116 : foot || !acts ? 28 : (tab ? 118 : 54) + flat(acts) * 64,
      }}
    >
      <i ref={probe} hidden />
      <style>{CSS}</style>
      {mast && <Mast sky={sky} keep={keep} plain={mast === 'plain'} />}
      {strip}
      {wide ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `minmax(0,1fr) minmax(0,${tab ? 1.2 : 1.5}fr)`,
            gap: 36,
            alignItems: 'center',
            flex: 1,
          }}
        >
          <div className="col" style={{ gap: 22 }}>
            {words}
            {children}
            {acts && (
              <div className="row wrap" style={{ gap: 10 }}>
                {acts}
              </div>
            )}
          </div>
          <div className="col g16">
            <div style={{ marginInline: tab ? undefined : '-3% calc(2px - var(--pad))' }}>{court}</div>
            {under}
          </div>
        </div>
      ) : (
        <>
          {words}
          {court && (
            <div
              style={
                big
                  ? {
                      margin: '0 calc(var(--pad) * -.55)',
                      flex: '1 0 auto',
                      display: 'grid',
                      alignItems: 'center',
                    }
                  : short
                    ? {
                        margin: mast ? '0 auto 14px' : '-4px auto 14px',
                        width: children ? '74%' : '92%',
                        flex: 'none',
                      }
                    : { margin: '2px -4px 12px', flex: 'none' }
              }
            >
              {court}
            </div>
          )}
          {under}
          {children}
        </>
      )}
    </Page>
  )
}
/** Serious business: the explanation on one side, the form on the other. */
function Desk({
  head,
  lead,
  art,
  form,
  acts,
  back = true,
  title,
  over,
  notes,
  tall,
  snug,
}: {
  snug?: boolean
  head: string
  lead?: ReactNode
  art?: ReactNode
  form?: ReactNode
  acts?: ReactNode
  back?: boolean | string
  title?: string
  over?: ReactNode
  notes?: ReactNode
  tall?: boolean
}) {
  const { s } = useApp(),
    phone = s === 'phone',
    wide = s === 'wide',
    tab = s === 'tablet',
    words = (
      <>
        <h1
          className="scene"
          tabIndex={-1}
          style={{
            outline: 'none',
            fontSize: phone
              ? 'calc(46px * var(--hs,1))'
              : wide
                ? 'min(84px, 6.2cqw)'
                : 'min(104px, 11.4cqw)',
          }}
        >
          {head}
        </h1>
        {lead && <div className="lead">{lead}</div>}
      </>
    )
  return (
    <Page
      nav={false}
      back={back}
      title={title ?? ''}
      over={over}
      dock={wide ? undefined : acts}
      bodyStyle={{ paddingBottom: phone ? (acts ? 54 + flat(acts) * 64 : 32) : tab && acts ? 116 : 28 }}
    >
      <style>{CSS}</style>
      {phone ? (
        <>
          {words}
          {art}
          {form}
          {notes}
        </>
      ) : tab ? (
        <>
          <div className="col" style={{ gap: 14 }}>
            {words}
          </div>
          {art && (
            <div style={{ flex: '1 0 auto', display: 'grid', alignItems: 'center', margin: '6px 0' }}>
              <div style={{ width: snug ? '62%' : '100%', margin: '0 auto' }}>{art}</div>
            </div>
          )}
          {form}
          {notes}
        </>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.1fr)',
            gap: wide ? 56 : 28,
            flex: 1,
            alignItems: 'start',
            alignContent: 'center',
            paddingBottom: 30,
          }}
        >
          <div className="col g16">
            {words}
            {notes}
            {art && <div style={{ paddingTop: tall ? 8 : 20 }}>{art}</div>}
          </div>
          <div className="col g16" style={{ paddingTop: wide ? 6 : 4 }}>
            {form}
            {acts && (
              <div className="row wrap" style={{ gap: 10 }}>
                {acts}
              </div>
            )}
          </div>
        </div>
      )}
    </Page>
  )
}
/** A field you can actually type in. */
function Entry({
  label,
  value,
  set,
  ph,
  help,
  err,
  max,
  end,
  secret,
  area,
  auto,
}: {
  label?: string
  value: string
  set: (v: string) => void
  ph?: string
  help?: ReactNode
  err?: ReactNode
  max?: number
  end?: ReactNode
  secret?: boolean
  area?: boolean
  auto?: string
}) {
  const El: any = area ? 'textarea' : 'input'
  return (
    <label className="field">
      {label && (
        <span className="lb row between">
          <span>{label}</span>
          {max && value.length > max * 0.6 && (
            <span className="tiny q tab" aria-hidden="true">
              {value.length}/{max}
            </span>
          )}
        </span>
      )}
      <span
        className={cx('inp d-inp', !!err && 'err')}
        style={area ? { alignItems: 'flex-start', paddingBlock: 14 } : undefined}
      >
        <El
          value={value}
          maxLength={max}
          placeholder={ph}
          aria-label={label}
          type={area ? undefined : secret ? 'password' : 'text'}
          rows={area ? 4 : undefined}
          autoComplete={auto ?? 'off'}
          aria-invalid={!!err || undefined}
          onChange={(e: any) => set(e.target.value)}
        />
        {end}
      </span>
      {err ? (
        <span
          className="help row top"
          role="alert"
          style={{ color: 'inherit', fontWeight: 700, gap: 7 }}
        >
          <TriangleAlert size={18} strokeWidth={2.4} style={{ flex: 'none', marginTop: 1 }} />
          <span>{err}</span>
        </span>
      ) : (
        help && <span className="help">{help}</span>
      )}
    </label>
  )
}
/** Your name, and the short one they shout. The short one fills itself in until you touch it. */
export function Names({
  name,
  court,
  set,
  used = [],
  full = [],
  me,
  mine,
}: {
  name: string
  court: string
  set: (name: string, court: string) => void
  used?: string[]
  full?: string[]
  me?: string
  mine?: boolean
}) {
  const t = useT(),
    { ts } = useApp(),
    [own, hold] = useState(!!court && court !== name.trim().split(/\s+/)[0]),
    q = courtCheck(court, name, used),
    len = letters(court.trim()).length,
    bad = q.is === 'long' || q.is === 'taken' || q.is === 'blank',
    first = name.trim().split(/\s+/)[0],
    same = !!name.trim() && !free(name, full, 22)
  const say = same
    ? t('{0}’s already in. If that’s not you, add something to your name.', name.trim())
    : q.is === 'long'
      ? t('{0} too many. Nobody’s shouting all that.', q.over)
      : q.is === 'taken'
        ? t('There’s already a {0}. Two gets messy.', court.trim())
        : q.is === 'blank'
          ? t('It needs at least one letter or number.')
          : q.is === 'empty' && letters(first).length > COURT_MAX
            ? t('{0}’s a lot to shout. What’s the short one?', first)
            : t('Your court name’s what they shout. Six letters, tops.')
  const box = (
    label: string,
    v: string,
    on: (v: string) => void,
    err: boolean,
    ph: string,
    end?: ReactNode,
    max?: number,
    auto?: string,
  ) => (
    <label className="field" style={{ minWidth: 0 }}>
      <span className="lb row between" style={{ gap: 6 }}>
        <span className={ts > 1.2 ? undefined : 'cut'}>{label}</span>
        {end}
      </span>
      <span className={cx('inp d-inp', err && 'err')}>
        <input
          value={v}
          maxLength={max}
          placeholder={ph}
          aria-label={label}
          autoComplete={auto ?? 'off'}
          autoCapitalize="words"
          aria-invalid={err || undefined}
          onChange={(e) => on(e.target.value)}
        />
      </span>
    </label>
  )
  return (
    <div className="col g8">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: ts > 1.2 ? 'minmax(0,1fr)' : 'minmax(0,1.5fr) minmax(0,1fr)',
          gap: 10,
        }}
      >
        {box(
          t('Your name'),
          name,
          (v) => {
            const w = v.trim().split(/\s+/)[0] ?? ''
            set(v, own ? court : letters(w).length <= COURT_MAX ? w : '')
          },
          same,
          t('Alba de la Fuente'),
          undefined,
          22,
          'name',
        )}
        {box(
          t('Court name'),
          court,
          (v) => {
            hold(!!v)
            set(name, v)
          },
          bad && !same,
          name.trim() ? (shorter(name, used)[0] ?? '') : t('Alba'),
          len > 0 && (
            <span className="tiny tab" style={{ fontWeight: 700, flex: 'none' }} aria-hidden="true">
              {len}/{COURT_MAX}
            </span>
          ),
        )}
      </div>
      <span
        className="help row top"
        role={bad || same ? 'alert' : undefined}
        style={bad || same ? { color: 'inherit', fontWeight: 700, gap: 7 } : undefined}
      >
        {(bad || same) && (
          <TriangleAlert size={18} strokeWidth={2.4} style={{ flex: 'none', marginTop: 1 }} />
        )}
        <span>
          {say}
          {mine && !bad && !same && <> {t('Old results change to match.')}</>}
        </span>
      </span>
      {(same ? me : q.tries.length > 0) && (
        <div className="row wrap g8" role="group" aria-label={t('Court names that fit')}>
          {me && (same || q.is === 'taken') && (
            <Btn size="sm" to={me}>
              {t('That’s me')}
            </Btn>
          )}
          {!same &&
            q.tries.slice(0, me && q.is === 'taken' ? 2 : 3).map((x) => (
              <Btn
                key={x}
                soft
                size="sm"
                onClick={() => {
                  hold(true)
                  set(name, x)
                }}
              >
                {x}
              </Btn>
            ))}
        </div>
      )}
    </div>
  )
}
const shout = (court: string, name: string, used?: string[], full: string[] = []) =>
  ['ok', 'full'].includes(courtCheck(court, name, used).is) && !!name.trim() && free(name, full, 22)
const Steps = ({ items }: { items: [ReactNode, ReactNode, ReactNode?][] }) => (
  <ol className="col g16">
    {items.map(([a, b, c], i) => (
      <li key={i} className="row top" style={{ gap: 14 }}>
        <span
          className="num"
          style={{
            width: 36,
            height: 36,
            flex: 'none',
            display: 'grid',
            placeItems: 'center',
            borderRadius: 12,
            background: 'var(--raise)',
            fontSize: 20,
          }}
        >
          {i + 1}
        </span>
        <div className="grow col" style={{ gap: 6 }}>
          <b style={{ paddingTop: 6 }}>{a}</b>
          {b && <span className="small q">{b}</span>}
          {c}
        </div>
      </li>
    ))}
  </ol>
)
const Hidden = ({ label }: { label: string }) => (
  <div
    className="row between"
    style={{ padding: '12px 16px', borderRadius: 16, background: 'var(--raise)' }}
  >
    <span className="small b">{label}</span>
    <span aria-label="Hidden" role="img" style={{ display: 'flex', gap: 7 }}>
      {[0, 1, 2, 3].map((i) => (
        <i key={i} style={{ width: 13, height: 13, borderRadius: '50%', background: 'var(--on-2)' }} />
      ))}
    </span>
  </div>
)
const Square = ({ icon: I, on, size = 62 }: any) => (
  <i
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.31,
      flex: 'none',
      display: 'grid',
      placeItems: 'center',
      background: on ? 'var(--lime)' : 'var(--raise)',
      color: on ? INK : 'var(--on)',
    }}
  >
    <I size={size * 0.45} strokeWidth={2} />
  </i>
)
const Stepper = ({ value, set }: { value: number; set: (v: number) => void }) => {
  const t = useT()
  return (
    <div className="row between">
      <IconBtn icon={Minus} label={t('Fewer')} onClick={() => set(Math.max(4, value - 1))} />
      <span className="num lg" aria-live="polite">
        {value}
      </span>
      <IconBtn icon={Plus} label={t('More')} onClick={() => set(Math.min(16, value + 1))} />
    </div>
  )
}

/* ---------- 01.02 first open, 01.04 the sampler. The court is the picture and the sampler: move along and it acts out each part. */
const BEATS: { id: string; tab: string; sky: Sky; turf: Turf; h: string; p: string }[] = [
  {
    id: 'first',
    tab: 'The squad',
    sky: 'pink',
    turf: 'blue',
    h: 'Good mates. Bad losers.',
    p: 'A private padel league for your group, and nobody else.',
  },
  {
    id: 'night',
    tab: 'The night',
    sky: 'lilac',
    turf: 'blue',
    h: 'Who’s in Thursday?',
    p: 'Everyone answers in one press. If five say yes, it works out who’s due a rest.',
  },
  {
    id: 'draw',
    tab: 'The draw',
    sky: 'violet',
    turf: 'clay',
    h: 'Who’s with who?',
    p: 'The app draws the teams, once. Nobody gets to ask for another go.',
  },
  {
    id: 'chat',
    tab: 'The chat',
    sky: 'green',
    turf: 'blue',
    h: 'It starts in the chat.',
    p: 'Every match gets its own, and your catchphrase comes with you.',
  },
  {
    id: 'table',
    tab: 'The table',
    sky: 'lime',
    turf: 'blue',
    h: 'Who’s carrying who?',
    p: 'Once all four agree the score, it counts. Then you can look up the answer.',
  },
  {
    id: 'cup',
    tab: 'The Cup',
    sky: 'violet',
    turf: 'violet',
    h: 'One of you wins the Cup.',
    p: 'Swap partners every match, keep your own points. Bragging rights included.',
  },
]
const FirstActs = ({ demo = true }: { demo?: boolean }) => {
  const t = useT()
  const { s } = useApp(),
    [short, probe] = useShort(),
    two = (
      <>
        <Btn soft to="join/paste">
          {t('I’ve been invited')}
        </Btn>
        {demo && (
          <Btn soft to="demo">
            {t('Look round first')}
          </Btn>
        )}
      </>
    )
  return (
    <>
      <Btn size="lg" to="start">
        {t('Start a squad')}
      </Btn>
      <i ref={probe} style={s === 'wide' ? { flexBasis: '100%' } : { display: 'none' }} />
      {!!short && s === 'phone' ? (
        <div className="grid2" style={{ gap: 8 }}>
          {two}
        </div>
      ) : (
        two
      )}
    </>
  )
}
const Bleed = ({ children, land }: { children: ReactNode; land?: boolean }) => {
  const { s } = useApp(),
    big = s !== 'phone'
  return (
    <div
      className={land ? 'a-landed' : undefined}
      style={big ? undefined : { marginInline: 'calc(4px - var(--pad))' }}
    >
      {children}
    </div>
  )
}
function Welcome({ at: start = 0, offline }: { at?: number; offline?: boolean }) {
  const { s } = useApp(),
    t = useT(),
    [i, set] = useState(start),
    b = BEATS[i],
    big = s !== 'phone'
  const people: Seat[] =
    i === 1
      ? seats([null, 'finn', 'jay', 'zoe']).map(
          (q) => ({ ...q, mark: q.who ? 'yes' : undefined, name: false }) as Seat,
        )
      : i === 2
        ? seats(four)
        : i === 3
          ? anon(four).map((q) => ({
              ...q,
              say:
                q.who === 'jay' ? t('Left side.') : q.who === 'maya' ? t('Who has balls?') : undefined,
            }))
          : i === 4
            ? wall(four)
            : i === 5
              ? anon(['ruby', 'liv', 'nico', 'max'])
              : anon(four)
  const court = (
    <button
      type="button"
      aria-label={t('Next')}
      onClick={() => set((i + 1) % 6)}
      style={{ display: 'block', width: '100%' }}
    >
      <Bleed land={i === 0}>
        <Scene
          key={i}
          sky={b.sky}
          turf={b.turf}
          people={people}
          motion={i ? 'drop' : 'hop'}
          bounce={i === 0}
          ball={i === 0 ? [0.4, 1.2, 1.4] : null}
          paint={i === 4 ? places(t) : undefined}
        >
          {i === 5 && (
            <img
              src={A + 'cup.webp'}
              alt=""
              style={{
                position: 'absolute',
                left: '50%',
                bottom: '36%',
                width: '23%',
                transform: 'translateX(-50%)',
                zIndex: 300,
              }}
            />
          )}
        </Scene>
      </Bleed>
    </button>
  )
  const beats =
    s === 'wide' ? (
      <div
        className="row wrap"
        style={{ gap: 8, justifyContent: 'center' }}
        role="group"
        aria-label={t('What it does')}
      >
        {BEATS.map((x, k) => (
          <Chip key={x.id} on={k === i} onClick={() => set(k)}>
            {t(x.tab)}
          </Chip>
        ))}
      </div>
    ) : (
      <div className="row" style={{ gap: 6 }} role="group" aria-label={t('What it does')}>
        {BEATS.map((x, k) => (
          <button
            type="button"
            key={x.id}
            className="d-beat"
            aria-pressed={k === i}
            aria-label={t(x.tab)}
            onClick={() => set(k)}
          >
            <i />
          </button>
        ))}
      </div>
    )
  return (
    <Door
      sky={b.sky}
      mast
      head={t(b.h)}
      hs={i === 0 ? 74 : 60}
      lead={
        <span style={{ display: 'block', minHeight: big ? undefined : '2.8em' }}>
          {offline
            ? t('You’re offline, so squads will have to wait. The demo works without a signal.')
            : t(b.p)}
        </span>
      }
      court={court}
      under={beats}
      delay={i === 0 ? 0.5 : 0}
      acts={
        offline ? (
          <>
            <Btn size="lg" to="demo">
              {t('Look round the demo')}
            </Btn>
            <Btn soft icon={RotateCcw} to="welcome">
              {t('Try again')}
            </Btn>
          </>
        ) : (
          <FirstActs />
        )
      }
    />
  )
}
/** The same first screen, held still behind a sheet. */
const OverWelcome = ({ children }: { children: ReactNode }) => {
  const t = useT(),
    b = BEATS[0]
  return (
    <Door
      sky={b.sky}
      mast
      head={t(b.h)}
      hs={74}
      lead={t(b.p)}
      court={
        <Bleed>
          <Scene sky={b.sky} turf="blue" people={anon(four)} ball={[0.4, 1.2, 1.4]} />
        </Bleed>
      }
      acts={<FirstActs />}
      over={children}
    />
  )
}

/* ---------- 01.01 launch */
function Launch({ is }: { is: 'finding' | 'slow' | 'offline' | 'broken' }) {
  const t = useT(),
    { s } = useApp(),
    off = is === 'offline'
  if (is === 'finding' || is === 'slow')
    return (
      <Page
        sky="night"
        keep
        nav={false}
        bar={false}
        bodyStyle={{ justifyContent: 'center', alignItems: 'center', gap: 22, textAlign: 'center' }}
      >
        <style>{CSS}</style>
        <div style={{ width: s === 'phone' ? '100%' : 640 }}>
          <Scene sky="night" flood turf="blue" bounce ball={[0, 0.2, 1.6]} people={[]} />
        </div>
        <img src={A + 'brand/wordmark-line-on-dark.svg'} alt="Padel Riot" style={{ height: 44 }} />
        <p className="lead" role="status" style={{ minHeight: '2.8em', maxWidth: 320 }}>
          {is === 'slow' ? t('Still looking for your squad. The signal isn’t great here.') : ''}
        </p>
        {is === 'slow' && (
          <Btn soft to="launch#offline">
            {t('Show what’s saved')}
          </Btn>
        )}
      </Page>
    )
  return (
    <Door
      sky="night"
      mast
      head={off ? t('No signal. We kept Thursday.') : t('Your squad won’t open.')}
      lead={
        off
          ? t('Saved on this device today at 17:20. Replies and scores need a connection.')
          : t('Your squad is safe. Padel Riot isn’t answering at the moment, so try again in a minute.')
      }
      court={
        <Scene
          sky="night"
          flood
          turf="blue"
          people={off ? seats(four) : []}
          ball={off ? null : [3.4, 5.2, 0]}
        />
      }
      acts={
        <>
          <Btn size="lg" icon={RotateCcw} to="home">
            {t('Try again')}
          </Btn>
          <Btn soft to="squads">
            {t('All your squads')}
          </Btn>
        </>
      }
    >
      {off && (
        <Panel>
          <div className="row between">
            <span className="title">{NIGHT.day}</span>
            <span className="num">{NIGHT.time}</span>
          </div>
          <div className="row g8">
            <MapPin size={19} />
            <b>
              {NIGHT.venue}, {NIGHT.court}
            </b>
          </div>
        </Panel>
      )}
    </Door>
  )
}

/* ---------- before you sign in: language, appearance, server */
const LANGS: [string, string][] = [
  ['en', 'English'],
  ['es', 'Español'],
  ['it', 'Italiano'],
  ['fr', 'Français'],
  ['pt', 'Português'],
  ['nl', 'Nederlands'],
  ['de', 'Deutsch'],
  ['sv', 'Svenska'],
  ['da', 'Dansk'],
  ['fi', 'Suomi'],
]
function Options({ host }: { host?: boolean }) {
  const { p, t: th } = useApp(),
    t = useT()
  return (
    <OverWelcome>
      <Sheet title={t('Before you start')}>
        <div className="col g8">
          <b>{t('Appearance')}</b>
          <Seg
            label={t('Appearance')}
            value={th}
            items={[
              ['auto', t('Automatic')],
              ['day', t('Day')],
              ['night', t('Night')],
            ]}
          />
        </div>
        <Rows bare>
          <Row icon={Languages} title={t('Language')} note="English" to="door/language" />
          {p !== 'web' && (
            <Row
              icon={Server}
              title={t('Server')}
              note={host ? HOST : 'Padel Riot Cloud'}
              to="door/server"
            />
          )}
          <Row icon={HandHelping} title={t('Help without signing in')} to="door/help" />
          <Row icon={ShieldCheck} title={t('Privacy and playing fair')} to="door/about" />
          {p === 'web' && (
            <Row icon={Database} title={t('Run it on your own server')} to="host/install" />
          )}
        </Rows>
      </Sheet>
    </OverWelcome>
  )
}
function Language({ failed }: { failed?: boolean }) {
  const t = useT(),
    { s, back } = useApp(),
    [on, set] = useState('en')
  return (
    <OverWelcome>
      <Sheet title={t('Language')}>
        {failed && (
          <Note tone="err" icon={CloudOff}>
            <b>{t('{0} didn’t download.', 'Suomi')}</b>{' '}
            {t('You’re still in {0}. Choose it again to have another go.', 'English')}
          </Note>
        )}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: s === 'phone' ? '1fr 1fr' : '1fr 1fr 1fr',
            gap: 8,
          }}
          role="radiogroup"
          aria-label={t('Language')}
        >
          {LANGS.map(([k, l]) => (
            <button
              type="button"
              role="radio"
              aria-checked={on === k}
              key={k}
              lang={k}
              onClick={() => {
                set(k)
                setTimeout(back, 180)
              }}
              className="row between"
              style={{
                minHeight: 58,
                padding: '0 16px',
                borderRadius: 18,
                fontWeight: 700,
                background: on === k ? 'var(--lime)' : 'var(--raise)',
                color: on === k ? INK : 'var(--on)',
              }}
            >
              {l}
              {on === k && <Check size={19} strokeWidth={3} />}
            </button>
          ))}
        </div>
        <p className="small q">{t('Names and anything your mates have typed stay as they are.')}</p>
      </Sheet>
    </OverWelcome>
  )
}
function Servers({ is = 'pick' }: { is?: 'pick' | 'busy' | 'failed' | 'old' | 'found' }) {
  const t = useT(),
    [own, pick] = useState(is !== 'pick'),
    [url, set] = useState(is === 'pick' ? '' : HOST),
    found = is === 'found'
  const pickOne = (on: boolean, I: any, h: string, p: string, f: () => void) => (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={f}
      className="row"
      style={{
        padding: 14,
        borderRadius: 20,
        background: 'var(--raise)',
        boxShadow: on ? 'inset 0 0 0 2.5px var(--link)' : undefined,
        textAlign: 'left',
      }}
    >
      <Square icon={I} size={44} on={on} />
      <span className="grow">
        <b>{h}</b>
        <span className="small q" style={{ display: 'block' }}>
          {p}
        </span>
      </span>
      <Tick round on={on} />
    </button>
  )
  return (
    <OverWelcome>
      <Sheet
        title={found ? t('Found it') : t('Where does your squad live?')}
        foot={
          found ? (
            <>
              <Btn to="host#ready">{t('Use this server')}</Btn>
              <Btn soft to="door/server">
                {t('Not this one')}
              </Btn>
            </>
          ) : own ? (
            <Btn notReady={url.trim().length < 4} busy={is === 'busy'} to="door/server#found">
              {is === 'busy' ? t('Looking for it') : t('Find it')}
            </Btn>
          ) : (
            <Btn to="welcome">{t('Stay on Padel Riot Cloud')}</Btn>
          )
        }
      >
        {found ? (
          <>
            <div className="row">
              <Square icon={Server} on />
              <div className="grow">
                <b className="h cut" style={{ display: 'block' }}>
                  {HOST}
                </b>
                <span className="small q">{t('Up to date, with one squad on it')}</span>
              </div>
            </div>
            <p>
              {t(
                'You’ll see this server’s squads from now on. Your Cloud squads stay signed in, and you can switch back whenever you like.',
              )}
            </p>
          </>
        ) : (
          <div className="col g8" role="radiogroup" aria-label={t('Server')}>
            {pickOne(!own, Globe, 'Padel Riot Cloud', t('We look after it. You’re here now.'), () =>
              pick(false),
            )}
            {pickOne(
              own,
              Server,
              t('Somebody’s own server'),
              t('A mate runs it. They’ll have sent you the address.'),
              () => pick(true),
            )}
          </div>
        )}
        {own && !found && (
          <Entry
            label={t('Server address')}
            value={url}
            set={set}
            ph="padel.yourclub.com"
            help={t('You can paste an invite or a setup link here too.')}
            err={
              is === 'failed'
                ? t(
                    'Nothing answered at that address. Check it with whoever runs it. You’re still on Padel Riot Cloud.',
                  )
                : is === 'old'
                  ? t('That server needs updating before this app can use it. Its website still works.')
                  : undefined
            }
          />
        )}
      </Sheet>
    </OverWelcome>
  )
}
const Elsewhere = () => {
  const t = useT(),
    end = (I: any, name: string, note: string, on?: boolean) => (
      <div className="col g4 c" style={{ alignItems: 'center', width: 124 }}>
        <Square icon={I} on={on} size={66} />
        <b className="small" style={{ overflowWrap: 'anywhere', marginTop: 4 }}>
          {name}
        </b>
        <span className="tiny q">{note}</span>
      </div>
    )
  return (
    <OverWelcome>
      <Sheet
        title={t('This invite is for another server')}
        foot={
          <>
            <Btn to="join">{t('Switch and carry on')}</Btn>
            <Btn soft to="welcome">
              {t('Not now')}
            </Btn>
          </>
        }
      >
        <div className="row top" style={{ justifyContent: 'center', gap: 14, padding: '6px 0 2px' }}>
          {end(Globe, 'Padel Riot Cloud', t('You’re here'))}
          <img src={A + 'ball.webp'} alt="" width={30} style={{ marginTop: 18 }} />
          {end(Server, HOST, t('The invite’s here'), true)}
        </div>
        <p>
          {t(
            'Only carry on if you trust whoever sent it. Your Cloud squads stay signed in, and we’ll keep hold of the invite while you switch.',
          )}
        </p>
      </Sheet>
    </OverWelcome>
  )
}

/* ---------- 01.13 start a squad. Two answers, one button. The court is yours as you type. */
const Practice = ({ n: k }: { n: number }) => {
  const t = useT()
  return (
    <div
      className="row between"
      style={{
        flex: 'none',
        padding: '6px 6px 6px 14px',
        borderRadius: 18,
        background: 'color-mix(in srgb, var(--ink) 12%, transparent)',
      }}
    >
      <span className="small b">{t('Practice, step {0} of 4. None of it’s real.', k)}</span>
      <Btn soft size="sm" to="host/install">
        {t('Leave')}
      </Btn>
    </div>
  )
}
function Start({
  squad: s0 = '',
  nick: n0 = '',
  full: f0 = '',
  err,
  busy,
  host,
  practice,
}: {
  squad?: string
  nick?: string
  full?: string
  err?: string
  busy?: boolean
  host?: boolean
  practice?: boolean
}) {
  const { s } = useApp(),
    t = useT(),
    [squad, name] = useState(s0),
    [nick, call] = useState(n0),
    [full, sign] = useState(f0),
    ok = !!squad.trim() && shout(nick, full),
    big = s !== 'phone',
    gaps: [number, number][] = [
      [3.9, 9],
      [-3.9, -9],
      [3.9, -9],
    ]
  return (
    <Door
      sky="orange"
      back
      title={big ? '' : t('Start a squad')}
      strip={practice ? <Practice n={1} /> : undefined}
      head={
        err
          ? t('That didn’t work.')
          : ok
            ? t('Now that’s a club.')
            : t('What do you lot call yourselves?')
      }
      hs={46}
      lead={
        big
          ? t('The group chat name will do. It goes on your court, and you can change it later.')
          : undefined
      }
      court={
        <Scene
          sky="orange"
          turf="blue"
          coin={2.3}
          people={gaps.map(([x, z]) => ({ who: null, ghost: true, x, z }))}
          paint={paintName(squad || t('Your squad'), !squad.trim())}
          extra={[
            {
              me: nick.trim() ? { name: nick, colour: COLOURS[0] } : nobody,
              x: -3.9,
              z: 9,
              name: nick.trim() || t('You'),
            },
          ]}
        />
      }
      acts={
        <Btn
          size="lg"
          notReady={!ok}
          busy={busy}
          to={practice ? 'host/practice#key' : 'start/done'}
          params={practice ? undefined : { is: 'one', squad: squad.trim(), nick: nick.trim() }}
        >
          {busy ? t('Painting the lines') : t('Start the squad')}
        </Btn>
      }
    >
      <div className="d-duo">
        <Entry
          label={t('Squad name')}
          value={squad}
          set={name}
          max={42}
          ph={t('The group chat name will do')}
        />
        <Names
          name={full}
          court={nick}
          set={(a, b) => {
            sign(a)
            call(b)
          }}
        />
      </div>
      {err && (
        <Note tone="err" icon={CloudOff}>
          <b>{t('We couldn’t start it.')}</b>{' '}
          {t('Nothing’s been made and your names are still here, so try again.')}
        </Note>
      )}
      <p className="small q" style={{ maxWidth: 580 }}>
        {host ? (
          t('You’ll be the organiser. It’s free, and it all stays on {0}.', HOST)
        ) : (
          <>
            {t(
              'You’ll be the organiser. Free to start. After your first month, saving scores is £1.49 a month each. Nothing’s charged unless you choose it.',
            )}{' '}
            <button type="button" className="d-in" onClick={useGo('pass')}>
              {t('How passes work')}
            </button>
            .
          </>
        )}{' '}
        {t('Play fair, and only use photos people are happy with.')}
      </p>
    </Door>
  )
}

/* ---------- 01.14 to 01.17: yours. The court fills as people join. */
function Yours({
  is = 'one',
  squad = CLUB,
  nick = 'Maya',
  practice,
  over,
}: {
  is?: 'one' | 'two' | 'four'
  squad?: string
  nick?: string
  practice?: number
  over?: ReactNode
}) {
  const t = useT(),
    { s } = useApp(),
    one = is === 'one',
    done = is === 'four',
    who: (Name | null)[] = one
      ? [null, null, null]
      : is === 'two'
        ? ['finn', null, null]
        : ['finn', 'jay', 'zoe'],
    spots: [number, number][] = [
      [3.9, 9],
      [-3.9, -9],
      [3.9, -9],
    ],
    me: Me = { name: nick, colour: COLOURS[0], photo: one ? undefined : 'maya' },
    sky: Sky = done ? 'lime' : 'pink'
  return (
    <Door
      sky={sky}
      mast="plain"
      strip={practice ? <Practice n={practice} /> : undefined}
      head={
        one ? t('One in. Three to go.') : done ? t('Four. That’s a match.') : t('Finn’s in. That’s two.')
      }
      hs={60}
      lead={
        one
          ? t('It’s your court, {0}. Everyone who joins gets a coin on it.', nick)
          : done
            ? t(
                'Find a night that suits, or put in the court you’ve booked. More people can join any time.',
              )
            : t('Two more and you can play. The rest will want in once they see it.')
      }
      court={
        <Scene
          sky={sky}
          turf="blue"
          coin={2.3}
          motion="drop"
          paint={paintName(squad)}
          people={who.map((w, i) => ({
            who: w,
            ghost: !w,
            x: spots[i][0],
            z: spots[i][1],
            name: !!w,
            under: spots[i][0] > 0,
            delay: 0.15 + i * 0.12,
          }))}
          extra={[{ me, x: -3.9, z: 9, name: nick }]}
        />
      }
      acts={
        done ? (
          <>
            <Btn size="lg" to="poll/new">
              {t('Find a night')}
            </Btn>
            <Btn soft to="match/new">
              {t('We’ve got a court')}
            </Btn>
          </>
        ) : practice ? (
          <Btn size="lg" to="host/practice#knock">
            {t('Pretend to send the invite')}
          </Btn>
        ) : (
          <>
            <Btn size="lg" icon={UserPlus} to="first/mates">
              {t('Put your mates on it')}
            </Btn>
            <Btn soft to="first/home#blank">
              {t('Later')}
            </Btn>
          </>
        )
      }
      over={over}
    >
      {!practice && (
        <Rows>
          <Row
            icon={KeyRound}
            title={t('Save your way back in')}
            note={t('There’s no password, so do this today')}
            to="start/key"
          />
          <Row
            lead={<Token me={me} size={34} />}
            title={t('Make your coin')}
            note={t('A photo or your initial, and a catchphrase')}
            to="door/coin"
          />
          <Row
            icon={MapPin}
            title={t('Where do you play?')}
            note={t('Your usual court and the house rules')}
            to="start/finish"
          />
        </Rows>
      )}
      {s === 'wide' && <b className="q">{one ? t('1 player') : t('{0} players', done ? 4 : 2)}</b>}
    </Door>
  )
}
function Key({
  is = 'fresh',
  player,
}: {
  is?: 'fresh' | 'saved' | 'gone' | 'practice'
  player?: boolean
}) {
  const { p } = useApp(),
    t = useT(),
    [ok, tick] = useState(is === 'saved'),
    out = player ? 'home' : 'start/done'
  const sheet = (
    <Sheet
      title={is === 'gone' ? t('That link only shows once') : t('Save your way back in')}
      foot={
        is === 'gone' ? (
          <>
            <Btn to="start/key">{t('Make a new link')}</Btn>
            <Btn soft to={out}>
              {t('Not now')}
            </Btn>
          </>
        ) : is === 'practice' ? (
          <Btn to="host/practice#invite">{t('Pretend it’s saved')}</Btn>
        ) : ok ? (
          <Btn to={out}>{t('Done')}</Btn>
        ) : (
          <>
            <Btn icon={p === 'web' ? Download : p === 'ios' ? Share : Share2} onClick={() => tick(true)}>
              {p === 'web' ? t('Download the file') : t('Save it somewhere safe')}
            </Btn>
            <Btn soft to={out}>
              {t('Remind me tomorrow')}
            </Btn>
          </>
        )
      }
    >
      {is === 'gone' ? (
        <p>
          {t(
            'For privacy we can’t show it again. A new link works straight away and the old one stops working. You stay signed in here.',
          )}
        </p>
      ) : (
        <>
          <p>
            {player
              ? t(
                  'There’s no password and no email here. If you lose every device, this private link brings your profile back.',
                )
              : t(
                  'There’s no password and no email here. If you lose every device, this private link brings your profile and your squad back.',
                )}
          </p>
          <div
            className="row"
            style={{
              padding: 16,
              borderRadius: 20,
              background: ok ? 'var(--lime)' : 'var(--raise)',
              color: ok ? INK : undefined,
            }}
          >
            <KeyRound size={28} strokeWidth={2.2} style={{ flex: 'none' }} />
            <div className="grow">
              <b>{ok ? t('Saved') : t('Private link for {0}', player ? 'Ruby' : 'Maya')}</b>
              <span className="small" style={{ display: 'block', color: ok ? INK : 'var(--on-2)' }}>
                {ok
                  ? t('We’ll stop reminding you.')
                  : t('Hidden, in case somebody’s looking over your shoulder')}
              </span>
            </div>
            {ok ? (
              <span className="a-stamp">
                <Check size={28} strokeWidth={3.4} />
              </span>
            ) : (
              <button
                type="button"
                aria-label={t('Copy the link')}
                onClick={() => tick(true)}
                style={{ width: 44, height: 44, display: 'grid', placeItems: 'center' }}
              >
                <Copy size={21} />
              </button>
            )}
          </div>
          <Rows bare>
            <Row
              icon={Lock}
              title={t('A password manager is ideal')}
              note={t('A locked note works too')}
            />
            <Row
              icon={X}
              title={t('Never the group chat')}
              note={
                player
                  ? t('Anyone who has it can sign in as you')
                  : t('Anyone who has it can take over the squad')
              }
            />
          </Rows>
        </>
      )}
    </Sheet>
  )
  return is === 'practice' ? (
    <Yours practice={2} squad="The Lob Club" over={sheet} />
  ) : player ? (
    <Recover is="done" over={sheet} />
  ) : (
    <Yours over={sheet} />
  )
}
function Finish({ host, warn }: { host?: boolean; warn?: boolean }) {
  const t = useT(),
    { s } = useApp(),
    [venue, set] = useState(host ? '' : NIGHT.venue),
    [count, seat] = useState(8)
  return (
    <Desk
      snug
      title={t('House rules')}
      head={t('The boring bit. It’s short.')}
      lead={t('You can change all of this later, and none of it stops you playing.')}
      art={
        s === 'phone' ? undefined : (
          <Scene
            sky="page"
            turf="blue"
            view="side"
            people={wall(four)}
            paint={paintName(venue || t('Your court'), !venue)}
          />
        )
      }
      over={
        warn ? (
          <Alert
            title={t('Turn photos off for everyone?')}
            acts={
              <>
                <Btn danger to="start/finish">
                  {t('Delete all photos')}
                </Btn>
                <Btn soft to="start/finish">
                  {t('Keep photos')}
                </Btn>
              </>
            }
          >
            {t(
              'Everybody’s photo is deleted from the squad, and coins go back to initials. You can’t get the photos back.',
            )}
          </Alert>
        ) : undefined
      }
      form={
        <>
          <Entry
            label={t('Where do you usually play?')}
            value={venue}
            set={set}
            max={80}
            ph={t('Club or venue')}
            help={t('We’ll fill it in when somebody adds a match.')}
          />
          <Select label={t('Your time zone')} value={t('London, where it’s 18:42')} />
          {host && (
            <Panel>
              <b>{t('Most players this squad can have')}</b>
              <Stepper value={count} set={seat} />
              <span className="small q">
                {t('Between 4 and 16. When it’s full, invites stop working.')}
              </span>
            </Panel>
          )}
          <Rows>
            <Row
              title={t('Match chat')}
              note={t('Every match gets its own')}
              end={<Switch on label={t('Match chat')} />}
            />
            <Row
              title={t('Photos on coins')}
              note={t('Anyone with a working invite can see them')}
              end={<Switch on={!warn} label={t('Photos on coins')} />}
            />
            <Row
              title={t('Anyone can add past results')}
              note={t('Otherwise it’s just you')}
              end={<Switch label={t('Anyone can add past results')} />}
            />
            {host && (
              <Row
                title={t('Share anonymous counts')}
                note={t('Never names or scores')}
                end={<Switch label={t('Share anonymous counts')} />}
              />
            )}
          </Rows>
          <Rows>
            <Row
              icon={Palette}
              title={t('Squad colours and badge')}
              note={t('Make it look like yours')}
              to="squad/style"
            />
          </Rows>
        </>
      }
      acts={
        <Btn size="lg" to="start/done">
          {t('Save the house rules')}
        </Btn>
      }
    />
  )
}

/* ---------- 84.01 to 84.04 the invitation. What Maya sends is what Alba opens. */
const N = 25,
  dot = (x: number, y: number) => {
    const f = (a: number, b: number) => {
        const d = Math.max(Math.abs(x - a), Math.abs(y - b))
        return d > 4 ? null : d === 4 || d === 2 ? 0 : 1
      },
      c = f(3, 3) ?? f(21, 3) ?? f(3, 21)
    return c !== null && c !== undefined
      ? 0
      : (x * 7 + y * 13 + ((x * y) % 5) * 3 + ((x ^ y) % 7)) % 5 < 2
        ? 1
        : 0
  }
/** A drawing of a QR code. It opens nothing. */
const Qr = ({ size = 220 }: { size?: number | string }) => (
  <span
    role="img"
    aria-label="Invite code"
    style={{
      position: 'relative',
      display: 'block',
      width: size,
      aspectRatio: '1',
      padding: '6%',
      borderRadius: 24,
      background: CHALK,
    }}
  >
    <svg viewBox={`0 0 ${N} ${N}`} width="100%" height="100%" aria-hidden="true">
      {Array.from({ length: N * N }, (_, i) => {
        const x = i % N,
          y = (i / N) | 0
        return dot(x, y) && !(Math.abs(x - 12) < 4 && Math.abs(y - 12) < 4) ? (
          <rect key={i} x={x + 0.03} y={y + 0.03} width=".94" height=".94" rx=".28" fill={INK} />
        ) : null
      })}
      {[
        [0, 0],
        [18, 0],
        [0, 18],
      ].map(([x, y]) => (
        <g key={x + '-' + y} fill={INK}>
          <rect x={x + 0.5} y={y + 0.5} width="6" height="6" rx="1.7" fill="none" stroke={INK} />
          <rect x={x + 2} y={y + 2} width="3" height="3" rx=".9" />
        </g>
      ))}
    </svg>
    <img
      src={A + 'brand/racket-on-light.svg'}
      alt=""
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: '16%',
        transform: 'translate(-50%,-50%)',
      }}
    />
  </span>
)
function Ticket({ first }: { first?: boolean }) {
  const t = useT(),
    { s } = useApp(),
    big = s !== 'phone'
  return (
    <Panel style={{ padding: 20, gap: 14, borderRadius: 28, overflow: 'hidden' }}>
      <b style={{ color: 'var(--on-2)' }}>{t('{0} wants you in', 'Maya')}</b>
      <h2 className="title" style={{ fontSize: big ? 60 : 46, color: 'var(--lime)' }}>
        {CLUB}
      </h2>
      <Coins who={first ? ['maya'] : SQUAD} size={big ? 46 : 38} />
      <b>{first ? t('1 player so far') : t('{0} players. Next match Thursday.', 8)}</b>
      <div className="d-perf" />
      <div className="row between">
        <span className="small q">{t('Good until Wed 6 Jan, 18:42')}</span>
        <Tag tone="lime">{t('You approve')}</Tag>
      </div>
    </Panel>
  )
}
const Sent = () => {
  const t = useT()
  return (
    <div className="col g8">
      <b className="small">{t('What lands in the group chat')}</b>
      <div
        style={{
          background: 'var(--panel)',
          borderRadius: '24px 24px 6px 24px',
          padding: 8,
          color: 'var(--on)',
        }}
      >
        <img
          src={A + 'brand/invite-preview.png'}
          alt=""
          style={{ display: 'block', width: '100%', borderRadius: 17 }}
        />
        <p style={{ padding: '10px 8px 4px' }}>
          {t(
            'Join {0} on Padel Riot. We pick the teams, keep the score and settle who’s carrying who. Pick your court name and I’ll let you in.',
            CLUB,
          )}
        </p>
        <p className="small" style={{ padding: '0 8px 6px', color: 'var(--link)', fontWeight: 700 }}>
          {t('Your private link goes here')}
        </p>
      </div>
    </div>
  )
}
type InviteState = 'none' | 'ready' | 'first' | 'copied' | 'full' | 'demo' | 'fresh' | 'busy'
function Invite({ is = 'ready', over }: { is?: InviteState; over?: ReactNode }) {
  const { s, p } = useApp(),
    t = useT(),
    big = s !== 'phone',
    wide = s === 'wide',
    none = is === 'none' || is === 'busy',
    stop = is === 'full' || is === 'demo',
    live = !none && !stop
  const main = none ? (
    <Btn size="lg" busy={is === 'busy'} to="invite#fresh">
      {is === 'busy' ? t('Making it') : t('Make an invite')}
    </Btn>
  ) : is === 'full' ? (
    <Btn size="lg" to="organiser">
      {t('Make more room')}
    </Btn>
  ) : is === 'demo' ? (
    <Btn size="lg" to="start">
      {t('Start a real one')}
    </Btn>
  ) : (
    <Btn size="lg" icon={p === 'ios' ? Share : Share2} to="invite/send">
      {t('Send the invite')}
    </Btn>
  )
  const other = (z?: 'lg') => (
    <>
      <Btn size={z} soft icon={Copy} to="invite#copied">
        {t('Copy link')}
      </Btn>
      <Btn size={z} soft icon={QrCode} to="invite/qr">
        {t('Show a code')}
      </Btn>
    </>
  )
  return (
    <Page
      sky="pink"
      back
      title={big ? '' : t('Invite players')}
      nav={big}
      tab="squad"
      over={is === 'copied' ? <Toast>{t('Copied. Paste it wherever they’ll see it.')}</Toast> : over}
      dock={big ? undefined : main}
      bodyStyle={{ paddingBottom: big ? 28 : 118 }}
    >
      <style>{CSS}</style>
      <div
        style={
          big
            ? {
                display: 'grid',
                gridTemplateColumns: 'minmax(0,1.15fr) minmax(0,1fr)',
                gap: wide ? 40 : 22,
                alignItems: 'start',
              }
            : { display: 'contents' }
        }
      >
        <div className="col g8" style={big ? { gridColumn: '1/-1' } : undefined}>
          <h1
            className="scene"
            style={{ fontSize: big ? 'min(112px, 10.5cqw)' : 'calc(56px * var(--hs,1))' }}
          >
            {is === 'full'
              ? t('The squad’s full.')
              : is === 'demo'
                ? t('This lot aren’t real.')
                : is === 'first'
                  ? t('Get them in here.')
                  : t('Who’s missing?')}
          </h1>
          <p className="lead">
            {is === 'full'
              ? t(
                  'All 8 places are taken, so nobody new can ask to join. Make room first. You can have up to 16.',
                )
              : is === 'demo'
                ? t('Invites only work in a squad of your own. It takes a minute to start one.')
                : none
                  ? t('One link for everyone. It lasts 48 hours, and nobody’s in until you say so.')
                  : is === 'fresh'
                    ? t('Here’s your new link. It works for 48 hours, and any older one has stopped.')
                    : t('One link for everyone. Nobody’s in until you say so.')}
          </p>
        </div>
        <div className="col g16">
          {!live ? (
            <Scene
              sky="pink"
              turf="blue"
              people={anon(four)}
              extra={
                is === 'demo'
                  ? []
                  : [
                      {
                        me: is === 'full' ? indi : nobody,
                        ...OUT,
                        name: is === 'full' ? 'Indi' : t('Your mate'),
                        under: true,
                      },
                    ]
              }
            />
          ) : (
            <div className={is === 'fresh' ? 'a-landed' : undefined}>
              <Ticket first={is === 'first'} />
            </div>
          )}
          {big ? (
            <div className={wide ? 'row wrap' : 'col'} style={{ gap: 10 }}>
              {main}
              {live && (wide ? other() : <div className="grid2">{other()}</div>)}
            </div>
          ) : (
            live && <div className="grid2">{other()}</div>
          )}
        </div>
        <div className="col g16" style={undefined}>
          {live && is !== 'first' && (
            <Group title={t('At the gate')} more={t('Review')} to="requests">
              <Rows>
                <Row
                  lead={<Token me={indi} size={40} />}
                  title={t('{0} wants in', 'Indi')}
                  note={t('Asked 2 hours ago')}
                  to="requests"
                />
              </Rows>
            </Group>
          )}
          {is === 'full' && (
            <Rows>
              <Row lead={<Coins who={SQUAD} size={28} />} end={<span className="num sm">8/8</span>} />
              <Row
                lead={<Token me={indi} size={38} />}
                title={t('Indi’s still waiting')}
                note={t('There’s no room to let them in yet')}
                to="requests#full"
              />
            </Rows>
          )}
          {live && big && <Sent />}
          {live && (
            <Rows>
              <Row
                icon={RotateCcw}
                title={t('Swap it for a new link')}
                note={t('The old one stops working')}
                to="invite/replace"
              />
              <Row
                icon={X}
                danger
                title={t('Cancel the invite')}
                note={t('Anyone still waiting is turned away')}
                to="invite/cancel"
              />
            </Rows>
          )}
          <Rows>
            <Row
              icon={Smartphone}
              title={t('Adding your own tablet or laptop?')}
              note={t('That needs a device link, not an invite')}
              to="account"
            />
          </Rows>
        </div>
      </div>
    </Page>
  )
}
function Send() {
  const { p } = useApp(),
    t = useT()
  return (
    <Invite
      over={
        <Sheet
          title={t('Send the invite')}
          foot={
            p === 'web' ? (
              <>
                <Btn icon={Copy} to="invite#copied">
                  {t('Copy the message')}
                </Btn>
                <Btn soft icon={Mail} to="invite#copied">
                  {t('Put it in an email')}
                </Btn>
              </>
            ) : (
              <>
                <Btn icon={p === 'ios' ? Share : Share2} to="invite">
                  {t('Choose where to send it')}
                </Btn>
                <Btn soft icon={Copy} to="invite#copied">
                  {t('Copy the message')}
                </Btn>
              </>
            )
          }
        >
          <Sent />
          <p className="small q">
            {t(
              'Send it to people you know. Until Wednesday at 18:42, anyone who has the link can see the squad’s photos and ask to join.',
            )}
          </p>
        </Sheet>
      }
    />
  )
}
function QrPage() {
  const t = useT(),
    { s } = useApp(),
    big = s !== 'phone',
    words = (
      <div className="col g16">
        <h1 className="shout" style={{ fontSize: big ? 'min(112px, 9.4cqw)' : 60 }}>
          {t('Scan this. I’ll let you in.')}
        </h1>
        <p className="lead">
          {t('For whoever’s standing next to you. It stops working on Wednesday at 18:42.')}
        </p>
      </div>
    ),
    code = (
      <div
        style={{
          padding: big ? 24 : 16,
          borderRadius: 40,
          background: INK,
          width: big ? 'min(100%, 500px)' : '92%',
        }}
      >
        <Qr size="100%" />
        <p
          className="title c"
          style={{ color: '#d8ff3e', padding: '16px 0 4px', fontSize: big ? 40 : 30 }}
        >
          {CLUB}
        </p>
      </div>
    )
  return (
    <Page sky="lime" keep close nav={false} title="">
      <div
        style={
          big
            ? {
                display: 'grid',
                gridTemplateColumns: s === 'wide' ? '1fr 1fr' : '1fr',
                gap: 40,
                alignItems: 'center',
                justifyItems: s === 'wide' ? undefined : 'start',
                flex: 1,
              }
            : { display: 'contents' }
        }
      >
        {words}
        <div style={{ display: 'grid', placeItems: 'center', width: '100%', flex: big ? undefined : 1 }}>
          {code}
        </div>
      </div>
    </Page>
  )
}

/** On a phone with little else to say, the court stands up and fills the space. */
const Tall = ({ on, w = '88%', children }: { on: boolean; w?: string; children: ReactNode }) =>
  on ? <div style={{ width: w, margin: '0 auto' }}>{children}</div> : <>{children}</>

/* ---------- 02.04 to 02.06 the private invitation. Alba opens it. */
type JoinState =
  | 'open'
  | 'typing'
  | 'plain'
  | 'first'
  | 'checking'
  | 'taken'
  | 'busy'
  | 'full'
  | 'expired'
  | 'offline'
  | 'already'
  | 'long'
  | 'short'
  | 'same'
const IN = ['Maya', 'Finn', 'Jay', 'Ruby', 'Liv', 'Nico', 'Zoe', 'Max']
function Join({ is = 'open' }: { is?: JoinState }) {
  const t = useT(),
    { s } = useApp(),
    tall = s === 'phone' && (is === 'checking' || is === 'already' || is === 'offline'),
    [nick, call] = useState(
      is === 'taken'
        ? 'Finn'
        : is === 'same'
          ? 'Finn'
          : is === 'long'
            ? 'Albatross'
            : is === 'typing' || is === 'busy'
              ? 'Alba'
              : '',
    ),
    [full, sign] = useState(
      is === 'taken'
        ? 'Finn Byrne'
        : is === 'same'
          ? FULL.finn
          : is === 'short'
            ? 'Alessandra Fuente'
            : is === 'open' || is === 'plain' || is === 'first'
              ? ''
              : FULL.alba,
    )
  const dead = {
    checking: [
      t('Checking your invite.'),
      t('We don’t show who’s in a squad until the invite checks out.'),
    ],
    full: [
      t('No room at the court.'),
      t(
        'This squad’s full at the moment. Ask whoever sent the invite to make room, then open it again.',
      ),
    ],
    expired: [
      t('This invite’s finished.'),
      t('They last 48 hours, or until the organiser swaps them. Ask whoever sent it for a new one.'),
    ],
    offline: [
      t('We couldn’t check that.'),
      t('You lost signal on the way. Nothing’s been sent, so try again when it’s back.'),
    ],
    already: [t('You’re already in.'), t('This invite is for {0}, and you’ve got a place there.', CLUB)],
  }[is as string]
  if (dead)
    return (
      <Door
        sky={is === 'already' ? 'lime' : 'pink'}
        mast
        head={dead[0]}
        hs={60}
        lead={dead[1]}
        court={
          <Tall on={tall}>
            <Scene
              view={tall ? 'tall' : undefined}
              sky="pink"
              turf="blue"
              bounce={is === 'checking'}
              people={
                is === 'already' ? seats(['alba', 'finn', 'jay', 'zoe'], tall ? 'tall' : 'side') : []
              }
              ball={
                is === 'already' || is === 'full'
                  ? null
                  : is === 'checking'
                    ? [0, 0.2, 1.6]
                    : [2.8, 4.6, 0]
              }
              paint={is === 'full' ? { near: near(t('Full')), size: 78 } : undefined}
              extra={
                is === 'already' || is === 'checking' || tall
                  ? []
                  : [{ me: nobody, ...OUT, name: t('You'), under: true }]
              }
            />
          </Tall>
        }
        acts={
          is === 'checking' ? undefined : is === 'already' ? (
            <Btn size="lg" to="first/home#p-busy">
              {t('Go to the squad')}
            </Btn>
          ) : is === 'offline' ? (
            <>
              <Btn size="lg" icon={RotateCcw} to="join">
                {t('Try again')}
              </Btn>
              <Btn soft to="welcome">
                {t('Not now')}
              </Btn>
            </>
          ) : (
            <>
              <Btn size="lg" to="join/paste">
                {t('I’ve got another link')}
              </Btn>
              <Btn soft to="welcome">
                {t('Go to the front page')}
              </Btn>
            </>
          )
        }
      >
        {(is === 'expired' || is === 'full') && (
          <Rows>
            <Row
              icon={Smartphone}
              title={t('Played here before?')}
              note={t('You don’t need an invite to come back')}
              to="join/paste#before"
            />
          </Rows>
        )}
      </Door>
    )
  const ok = shout(
    nick,
    full,
    IN,
    SQUAD.map((w) => FULL[w]),
  )
  return (
    <Door
      sky="pink"
      mast
      head={t('{0} wants you in.', 'Maya')}
      hs={64}
      lead={
        <>
          <b>{CLUB}.</b>{' '}
          {is === 'first'
            ? t('1 player so far. You’d be the second.')
            : t('{0} players, and the next match is on Thursday.', 8)}
        </>
      }
      court={
        <Scene
          sky="pink"
          turf="blue"
          coin={2.2}
          motion="drop"
          paint={paintName(CLUB)}
          people={is === 'plain' || is === 'first' ? [] : wall(['finn', 'maya', 'zoe', 'jay'])}
          extra={[
            {
              me: nick.trim() ? alba({ name: nick }) : nobody,
              ...OUT,
              k: 1.1,
              name: nick.trim() || t('You'),
              under: true,
              knock: !!nick.trim(),
            },
          ]}
        />
      }
      acts={
        <Btn size="lg" notReady={!ok} busy={is === 'busy'} to="join/waiting">
          {is === 'busy' ? t('Asking Maya') : t('Ask to join')}
        </Btn>
      }
    >
      <Names
        name={full}
        court={nick}
        set={(a, b) => {
          sign(a)
          call(b)
        }}
        used={IN}
        full={SQUAD.map((w) => FULL[w])}
        me="join/paste#before"
      />
      <p className="small q" style={{ maxWidth: 580 }}>
        {t(
          'Maya has to say yes. First month’s free. Then it’s £1.49 a month to save scores, only if you choose it.',
        )}{' '}
        <button type="button" className="d-in" onClick={useGo('pass')}>
          {t('How passes work')}
        </button>
        . {t('Play fair, and only use photos people are happy with.')}
      </p>
    </Door>
  )
}
function Paste({ is = 'empty' }: { is?: 'empty' | 'device' | 'bad' | 'before' }) {
  const { p, s } = useApp(),
    t = useT(),
    [v, set] = useState(is === 'bad' ? t('See you Thursday, bring balls') : ''),
    before = is === 'before'
  return (
    <Desk
      snug={!before}
      head={before ? t('Then don’t join twice.') : t('Got a link?')}
      lead={
        before
          ? t('You’d end up with two of you on the table. Come back as yourself instead.')
          : t('Opening it on this device is all it takes. Or paste it here, whole message and all.')
      }
      art={
        s === 'phone' ? undefined : (
          <Scene
            sky="page"
            turf="blue"
            view="side"
            people={anon(four)}
            extra={[{ me: { name: '?', colour: '#ff9ccb' }, ...OUT, name: t('You'), under: true }]}
          />
        )
      }
      form={
        <>
          {!before && (
            <>
              {is === 'device' ? (
                <Note icon={Smartphone} tone="lime">
                  <b>{t('That’s a link for one of your own devices.')}</b> {t('Next, check it’s you.')}
                </Note>
              ) : (
                <Entry
                  area
                  label={t('Your private link')}
                  value={v}
                  set={set}
                  ph={t('Paste the link or the whole message')}
                  err={
                    is === 'bad'
                      ? t('There’s no Padel Riot link in that. Copy the whole message and try again.')
                      : undefined
                  }
                />
              )}
              {p !== 'web' && is !== 'device' && (
                <Btn soft icon={Copy} to="join">
                  {t('Paste from the clipboard')}
                </Btn>
              )}
            </>
          )}
          <Group title={before ? t('Which one’s you?') : t('Played here before?')}>
            <Rows>
              <Row
                icon={Smartphone}
                title={t('I’m still signed in somewhere')}
                note={t('There, open My devices and choose Add a device')}
                to={before ? 'door/link' : 'join/paste#before'}
              />
              <Row
                icon={KeyRound}
                title={t('I saved a private link')}
                note={t('Paste it and your profile comes back')}
                to={before ? 'recover' : 'join/paste#before'}
              />
              <Row
                icon={UserPlus}
                title={t('I’ve lost everything')}
                note={t('Your organiser can reconnect you in a minute')}
                to={before ? 'door/help' : 'join/paste#before'}
              />
            </Rows>
          </Group>
        </>
      }
      acts={
        before ? (
          <Btn size="lg" to="join/paste">
            {t('Paste my link')}
          </Btn>
        ) : (
          <Btn
            size="lg"
            notReady={!v.trim() && is !== 'device'}
            to={is === 'device' ? 'door/link' : 'join'}
          >
            {is === 'device' ? t('Carry on') : t('Open it')}
          </Btn>
        )
      }
    />
  )
}

/* ---------- 02.07 to 02.10 at the gate */
type WaitState = 'asked' | 'ready' | 'on' | 'none' | 'blocked' | 'check' | 'withdraw' | 'permission'
function Waiting({ is = 'asked' }: { is?: WaitState }) {
  const { p } = useApp(),
    t = useT(),
    made = is !== 'asked' && is !== 'none',
    me = alba(made ? { photo: 'alba', phrase: PEOPLE.alba.phrase } : {}),
    ask = !['on', 'none', 'blocked'].includes(is)
  const how =
    is === 'on' ? (
      <Note icon={Check} tone="lime">
        <b>{t('We’ll buzz you once, when Maya says yes.')}</b>{' '}
        {t('Match alerts are still off. You choose those later.')}
      </Note>
    ) : is === 'none' ? (
      <Note icon={Clock}>
        <b>{t('This server can’t send alerts.')}</b>{' '}
        {t('Open the app whenever you like. It checks every time, and you’ll go straight in.')}
      </Note>
    ) : is === 'blocked' ? (
      <Note icon={BellOff}>
        <b>{t('Notifications are off for Padel Riot.')}</b>{' '}
        {p === 'web'
          ? t('Allow them in your browser’s site settings, or just open this page again later.')
          : t('Allow them in Settings, or just open the app again later.')}
      </Note>
    ) : null
  return (
    <Door
      sky="lilac"
      mast
      head={t('Nearly in.')}
      hs={84}
      lead={t('Maya’s been asked. The second they say yes, you’re on this court.')}
      court={
        <Scene
          sky="lilac"
          turf="blue"
          coin={2.2}
          paint={paintName(CLUB)}
          people={wall(['finn', 'maya', 'zoe', 'jay'])}
          extra={[{ me, ...OUT, k: 1.2, name: 'Alba', under: true, knock: true }]}
        />
      }
      acts={
        ask ? (
          <Btn size="lg" icon={Bell} to="join/waiting#permission">
            {t('Tell me when I’m in')}
          </Btn>
        ) : is === 'blocked' && p !== 'web' ? (
          <Btn size="lg">{t('Open Settings')}</Btn>
        ) : (
          <Btn size="lg" soft to="first/taste#guest">
            {t('Play a pretend night')}
          </Btn>
        )
      }
      over={
        is === 'check' ? (
          <Sheet
            title={t('Maya wants to be sure it’s you')}
            foot={<Btn icon={Copy}>{t('Copy the number')}</Btn>}
          >
            <p>{t('Send Maya these four digits in a private message. Never in the group chat.')}</p>
            <Hidden label={t('Your check number')} />
            <Text>{t('Show it')}</Text>
          </Sheet>
        ) : is === 'withdraw' ? (
          <Alert
            title={t('Take back your request?')}
            acts={
              <>
                <Btn danger to="welcome">
                  {t('Take it back')}
                </Btn>
                <Btn soft to="join/waiting">
                  {t('Keep waiting')}
                </Btn>
              </>
            }
          >
            {t(
              'Maya won’t see it any more, and your coin goes too. You can ask again while the invite works.',
            )}
          </Alert>
        ) : is === 'permission' ? (
          <Alert
            title={
              p === 'web'
                ? t('{0} wants to send you notifications', 'cloud.padelriot.app')
                : t('“Padel Riot” would like to send you notifications')
            }
            acts={
              <>
                <Btn to="join/waiting#on">{t('Allow')}</Btn>
                <Btn soft to="join/waiting#blocked">
                  {t('Don’t allow')}
                </Btn>
              </>
            }
          >
            {p === 'ios'
              ? t(
                  'Notifications may include alerts, sounds and icon badges. These can be configured in Settings.',
                )
              : null}
          </Alert>
        ) : undefined
      }
    >
      {how}
      <Rows>
        <Row
          lead={<Token me={me} size={44} />}
          title={made ? `“${me.phrase}”` : t('Make your coin while you wait')}
          note={
            made
              ? t('Change the photo, colour or catchphrase')
              : t('A photo or your initial, and a catchphrase')
          }
          to={made ? 'door/coin#done' : 'door/coin'}
        />
        <Row
          icon={ShieldCheck}
          title={t('Maya not sure it’s you?')}
          note={t('You’ve got a check number for that')}
          to="join/waiting#check"
        />
      </Rows>
      <div className="row between wrap" style={{ gap: 4 }}>
        <span className="small q">{t('Open until tomorrow, 18:42')}</span>
        <Text to="join/waiting#withdraw">{t('Take it back')}</Text>
      </div>
    </Door>
  )
}

/* ---------- 02.09 the coin editor. The whole screen turns your colour. */
type CoinState = 'start' | 'crop' | 'done' | 'long' | 'nophotos' | 'failed' | 'saved'
function CoinEditor({ is = 'start' }: { is?: CoinState }) {
  const { s } = useApp(),
    t = useT(),
    made = is === 'done' || is === 'saved',
    [mode, setMode] = useState(is === 'crop' || made ? 'photo' : 'initial'),
    [has, got] = useState(is === 'crop' || made),
    [c, pick] = useState(is === 'long' ? 9 : 8),
    [phrase, say] = useState(is === 'long' ? 'Absolutely mine' : made ? 'Tranquila.' : ''),
    [crop, move] = useState({ x: 0, y: is === 'crop' ? 4 : 0, z: is === 'crop' ? 1.3 : 1.02 }),
    [grab, hold] = useState<[number, number] | null>(null)
  const words = phrase.trim(),
    bad = words.length > 10 || words.split(/\s+/).length > 2,
    photo = mode === 'photo' && has,
    colour = COLOURS[c],
    me: Me = { name: 'Alba', colour, photo: photo ? 'alba' : undefined, crop, phrase },
    big = s !== 'phone',
    wide = s === 'wide',
    grid = photo && (is === 'crop' || !!grab),
    size = wide ? 330 : big ? 326 : 178
  const drag = (e: any) => {
    if (!grab) return
    const k = 100 / size,
      lim = (crop.z - 1) * 50 + 6,
      clamp = (v: number) => Math.max(-lim, Math.min(lim, v))
    move((q) => ({
      ...q,
      x: clamp(q.x + (e.clientX - grab[0]) * k),
      y: clamp(q.y + (e.clientY - grab[1]) * k),
    }))
    hold([e.clientX, e.clientY])
  }
  const stage = (
    <div style={{ position: 'relative', flex: 'none', alignSelf: 'center', paddingTop: big ? 46 : 32 }}>
      {words && (
        <span
          style={{
            position: 'absolute',
            zIndex: 3,
            ...(words.length > 10 ? { right: 0 } : { left: '62%' }),
            top: 0,
            padding: big ? '12px 20px' : '9px 15px',
            borderRadius: '20px 20px 20px 4px',
            background: CHALK,
            color: INK,
            fontWeight: 800,
            fontSize: big ? 24 : 18,
            whiteSpace: 'nowrap',
          }}
        >
          {words.slice(0, 16)}
        </span>
      )}
      <div
        onPointerDown={(e) => photo && hold([e.clientX, e.clientY])}
        onPointerUp={() => hold(null)}
        onPointerLeave={() => hold(null)}
        onPointerMove={drag}
        style={{
          position: 'relative',
          padding: big ? 14 : 9,
          borderRadius: '50%',
          background: INK,
          touchAction: 'none',
          cursor: photo ? 'grab' : undefined,
        }}
      >
        <Token me={me} size={size} style={{ boxShadow: 'none' }} />
        {grid && (
          <svg
            viewBox="0 0 100 100"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
            aria-hidden="true"
          >
            <path d="M36 8v84M64 8v84M8 36h84M8 64h84" stroke={CHALK} strokeWidth=".6" opacity=".8" />
          </svg>
        )}
      </div>
    </div>
  )
  const look = (
    <div
      className="row between"
      style={{
        padding: '10px 16px',
        borderRadius: 18,
        background: 'color-mix(in srgb, #0c1240 11%, transparent)',
        color: INK,
        gap: 14,
      }}
    >
      <span className="small b">{t('How they’ll see you')}</span>
      <span className="row" style={{ gap: 14 }}>
        <Token me={me} size={24} style={{ boxShadow: `0 0 0 2px ${INK}` }} />
        <Token me={me} size={34} style={{ boxShadow: `0 0 0 2px ${INK}` }} />
        <Token me={me} size={48} style={{ boxShadow: `0 0 0 2px ${INK}` }} />
      </span>
    </div>
  )
  const controls = (
    <>
      <Panel gap={14}>
        {is === 'nophotos' ? (
          <p className="small q">{t('This squad doesn’t use photos, so everybody’s an initial.')}</p>
        ) : (
          <Seg
            label={t('What’s on your coin')}
            value={mode}
            set={(v) => {
              setMode(v)
              if (v === 'photo') got(true)
            }}
            items={[
              ['photo', t('Photo')],
              ['initial', t('Initial')],
            ]}
          />
        )}
        {is === 'failed' && (
          <Note tone="err" icon={Camera}>
            <b>{t('We couldn’t read that photo.')}</b>{' '}
            {t('Try another one, or stick with your initial.')}
          </Note>
        )}
        {photo && (
          <div className="col g8">
            <div className="row">
              <b className="small" style={{ flex: 'none' }}>
                {t('Zoom')}
              </b>
              <input
                className="d-range"
                type="range"
                min="1"
                max="2.2"
                step="0.01"
                value={crop.z}
                onChange={(e) => move({ ...crop, z: +e.target.value })}
                aria-label={t('Zoom the photo')}
              />
            </div>
            <div className="grid2">
              <Btn soft size="sm" icon={ImagePlus}>
                {t('Another one')}
              </Btn>
              <Btn
                soft
                size="sm"
                icon={Trash2}
                onClick={() => {
                  got(false)
                  setMode('initial')
                }}
              >
                {t('Remove it')}
              </Btn>
            </div>
            <span className="small q">
              {t('Drag the photo to move it. Anyone with a working invite can see it.')}
            </span>
          </div>
        )}
        <div className="col g8">
          <div className="row between">
            <b>{t('Your colour')}</b>
            <span className="small q">{t(NAMES[c])}</span>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0,1fr))',
              gap: 10,
              padding: 3,
            }}
            role="radiogroup"
            aria-label={t('Your colour')}
          >
            {COLOURS.map(
              (x, i) =>
                i > 7 && (
                  <button
                    type="button"
                    key={x}
                    className="d-sw"
                    role="radio"
                    aria-checked={i === c}
                    aria-label={t(NAMES[i])}
                    onClick={() => pick(i)}
                    style={{ '--sw': x, background: x } as any}
                  >
                    {i === c && <Check size={22} strokeWidth={3.4} />}
                  </button>
                ),
            )}
          </div>
          <div className="row between">
            <span className="small q">{t('Already taken by')}</span>
            <Coins who={SQUAD} size={26} />
          </div>
        </div>
      </Panel>
      <Panel gap={12}>
        <Entry
          label={t('Your catchphrase')}
          value={phrase}
          set={say}
          ph={t('What you say when it hits the net')}
          err={bad ? t('Two words and ten characters at most.') : undefined}
          help={t('Up to two words and ten characters. They can throw it back at you in the chat.')}
        />
        <div className="chips wrap">
          {['My shout.', 'Unlucky.', 'Long!'].map((x) => (
            <Chip key={x} on={phrase === t(x)} onClick={() => say(t(x))}>
              {t(x)}
            </Chip>
          ))}
        </div>
      </Panel>
    </>
  )
  const save = (
    <Btn size="lg" notReady={bad} to="join/waiting#ready">
      {t('That’s me')}
    </Btn>
  )
  return (
    <Page
      sky="lime"
      keep
      nav={false}
      close
      title={big ? '' : t('Your coin')}
      over={
        <>
          <Backdrop colour={colour} />
          {is === 'saved' && <Toast>{t('Saved. It goes everywhere your name does.')}</Toast>}
        </>
      }
      foot={
        wide ? undefined : (
          <div
            className={big ? 'row' : 'col'}
            style={{ padding: big ? '8px var(--pad) 26px' : '6px var(--pad) 30px' }}
          >
            {save}
          </div>
        )
      }
    >
      <style>{CSS}</style>
      {big ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)',
            gap: wide ? 56 : 24,
            alignItems: 'center',
            flex: 1,
          }}
        >
          <div className="col g24">
            <h1 className="scene" style={{ fontSize: wide ? 'min(92px, 7cqw)' : 64 }}>
              {t('So this is Alba.')}
            </h1>
            {stage}
            {look}
          </div>
          <div className="col g16">
            {controls}
            {wide && <div className="row">{save}</div>}
          </div>
        </div>
      ) : (
        <>
          {stage}
          {look}
          {controls}
        </>
      )}
    </Page>
  )
}

/* ---------- 02.11 the moment. The gate, the hop, the splash of your colour. */
function Arrival({
  who = 'alba',
  mine,
  is = 'live',
}: {
  who?: 'alba' | 'indi'
  mine?: boolean
  is?: 'live' | 'later' | 'quiet'
}) {
  const { s } = useApp(),
    t = useT(),
    [i, skip] = useSteps(is === 'later' ? [0, 500, 1600] : [900, 1950, 2800]),
    [reply, say] = useState<string | null>(null),
    landed = i >= 2,
    done = i >= 3,
    q = PEOPLE[who],
    me: Me = who === 'alba' ? alba({ photo: 'alba', phrase: q.phrase }) : indi,
    big = s !== 'phone',
    quiet = is === 'quiet',
    tall = !mine && !big
  const head =
    i === 0
      ? mine
        ? t('Maya says…')
        : t('Go on, then.')
      : i === 1
        ? t('In you come.')
        : mine
          ? t('You’re\u00a0in, {0}.', q.name)
          : t('{0}’s in.', q.name)
  const lead = !done
    ? ''
    : mine
      ? quiet
        ? t('Welcome to {0}. Nothing’s booked yet, so have a look round.', CLUB)
        : t('Welcome to {0}. You’re player number nine.', CLUB)
      : who === 'alba'
        ? t('That’s nine of you. We’ve told Alba they can come in.')
        : t('That’s ten of you. We’ve told Indi they can come in.')
  return (
    <Door
      sky={landed ? 'lime' : 'night'}
      keep
      mast="plain"
      backdrop={landed ? q.colour : undefined}
      head={head}
      hs={
        (mine ? 74 : 92) *
        Math.min(1, 6 / Math.max(6, letters(q.name).length)) *
        (mine || letters(q.name).length < 6 ? 1 : 0.86)
      }
      lead={
        <span role="status" style={{ display: 'block', minHeight: big ? '1.4em' : '2.8em' }}>
          {lead}
        </span>
      }
      court={
        <Tall on={tall} w="74%">
          <Scene
            view={tall ? 'tall' : undefined}
            sky="lime"
            keep
            flood={!landed}
            turf="blue"
            coin={2.3}
            motion={landed ? 'hop' : undefined}
            people={
              tall
                ? wall(four, { name: landed }).map((q) => ({
                    ...q,
                    x: q.x * 0.82,
                    z: q.z * 0.86,
                    under: q.z > 0,
                  }))
                : seats(four, 'side', { name: landed })
            }
            extra={[
              i >= 1
                ? {
                    me,
                    x: tall ? 0 : 0.3,
                    z: 0.3,
                    k: 1.35,
                    name: landed ? q.name : undefined,
                    under: true,
                    from: i === 1 ? [OUT.x, OUT.z] : undefined,
                    say: done && me.phrase ? me.phrase : undefined,
                  }
                : { me, ...OUT, k: 1.25, knock: true },
            ]}
          />
        </Tall>
      }
      acts={
        !done ? (
          <Btn soft onClick={skip}>
            {t('Skip')}
          </Btn>
        ) : mine ? (
          quiet ? (
            <>
              <Btn size="lg" to="first/home#p-nothing">
                {t('Go to the squad')}
              </Btn>
              <Btn soft to="first/taste#guest">
                {t('Play a pretend night')}
              </Btn>
            </>
          ) : reply ? (
            <>
              <Btn size="lg" to="first/home#p-said">
                {t('Go to the squad')}
              </Btn>
              <Btn soft icon={Bell} to="alerts">
                {t('Choose your alerts')}
              </Btn>
            </>
          ) : (
            <>
              <Btn size="lg" onClick={() => say('yes')}>
                {t('I’m in for Thursday')}
              </Btn>
              <Btn soft onClick={() => say('no')}>
                {t('Can’t make it')}
              </Btn>
            </>
          )
        ) : who === 'alba' ? (
          <>
            <Btn size="lg" to="requests">
              {t('Indi’s still waiting')}
            </Btn>
            <Btn soft to="squad">
              {t('Back to the squad')}
            </Btn>
          </>
        ) : (
          <Btn size="lg" to="squad">
            {t('Back to the squad')}
          </Btn>
        )
      }
    >
      {mine && done && !quiet && (
        <Panel>
          <div className="row between">
            <span className="title">{NIGHT.day}</span>
            <span className="num">{NIGHT.time}</span>
          </div>
          {reply ? (
            <div className="row">
              <Token me={{ ...me }} size={34} />
              <b className="grow">
                {reply === 'yes' ? t('You’re in the running.') : t('Next time, then.')}
              </b>
              <Text onClick={() => say(null)}>{t('Change it')}</Text>
            </div>
          ) : (
            <p className="small q">
              {t(
                'Riverside Padel, Court 2. Five are in for four places, so saying yes puts you in the running.',
              )}
            </p>
          )}
        </Panel>
      )}
      {mine && done && quiet && (
        <Rows>
          <Row
            lead={<Coins who={SQUAD.slice(0, 5)} size={34} />}
            end={<b>{t('and {0} more', 3)}</b>}
            to="squad"
          />
        </Rows>
      )}
    </Door>
  )
}

/* ---------- 84.05 and 84.06 who's at the gate */
type ReqState = 'one' | 'two' | 'check' | 'decline' | 'clash' | 'full' | 'gone' | 'none'
function Requests({ is = 'one' }: { is?: ReqState }) {
  const { s } = useApp(),
    t = useT(),
    big = s !== 'phone',
    two = is === 'two',
    none = is === 'none' || is === 'gone',
    stuck = is === 'clash' || is === 'full'
  const one = (me: Me, note: string) => (
    <Panel>
      <div className="row">
        <Token me={me} size={54} />
        <div className="grow">
          <b className="h">{me.name}</b>
          {(me.name === 'Alba' || me.name === 'Indi') && (
            <span className="small b" style={{ display: 'block' }}>
              {FULL[me.name === 'Alba' ? 'alba' : 'indi']}
            </span>
          )}
          <span className="small q" style={{ display: 'block' }}>
            {note}
          </span>
        </div>
      </div>
      <div className="row g8">
        <Btn
          size="sm"
          to={me.name === 'Alba' ? 'requests/in' : 'requests/in#indi'}
          style={{ flex: 1.4 }}
        >
          {t('Let {0} in', me.name)}
        </Btn>
        <Btn size="sm" soft to="requests#decline" style={{ flex: 1 }}>
          {t('Not them')}
        </Btn>
      </div>
    </Panel>
  )
  return (
    <Door
      sky={none ? 'chalk' : 'pink'}
      back
      title={big ? '' : t('At the gate')}
      tab={big ? 'squad' : undefined}
      head={
        none ? t('Nobody’s waiting.') : two ? t('Two at the gate.') : t('{0}’s at the gate.', 'Indi')
      }
      hs={60}
      lead={
        is === 'gone'
          ? t('Indi’s request ran out before anyone answered. They can ask again with the same link.')
          : none
            ? t(
                'When somebody opens your invite and asks to join, they turn up here and in your notifications.',
              )
            : two
              ? t('Let in the ones you know. They’re told straight away.')
              : t('They asked 2 hours ago, with your invite. The request runs out tomorrow at 16:40.')
      }
      court={
        <Tall on={none && !big} w="78%">
          <Scene
            view={none && !big ? 'tall' : undefined}
            sky={none ? 'chalk' : 'pink'}
            turf="blue"
            coin={2.2}
            paint={none && !big ? undefined : paintName(CLUB)}
            people={
              none && !big ? seats(four, 'tall', { name: false }) : wall(['finn', 'maya', 'zoe', 'jay'])
            }
            extra={
              none
                ? []
                : two
                  ? [
                      { me: alba(), x: OUT.x, z: 2.3, k: 1.15, name: 'Alba', under: true, knock: true },
                      { me: indi, x: OUT.x, z: -2, k: 1.15, name: 'Indi', under: true, knock: true },
                    ]
                  : [{ me: indi, ...OUT, k: 1.3, name: 'Indi', under: true, knock: true }]
            }
          />
        </Tall>
      }
      acts={
        none ? (
          <Btn size="lg" to="invite">
            {t('Send the invite again')}
          </Btn>
        ) : two ? undefined : is === 'full' ? (
          <>
            <Btn size="lg" to="organiser">
              {t('Make more room')}
            </Btn>
            <Btn soft to="requests#decline">
              {t('Not them')}
            </Btn>
          </>
        ) : is === 'clash' ? (
          <Btn size="lg" soft to="requests#decline">
            {t('Clear the request')}
          </Btn>
        ) : (
          <>
            <Btn size="lg" to="requests/in#indi">
              {t('Let {0} in', 'Indi')}
            </Btn>
            <Btn soft to="requests#decline">
              {t('Not them')}
            </Btn>
          </>
        )
      }
      over={
        is === 'decline' ? (
          <Alert
            title={t('Turn {0} away?', 'Indi')}
            acts={
              <>
                <Btn danger to="requests#none">
                  {t('Turn them away')}
                </Btn>
                <Btn soft to="requests">
                  {t('Keep them waiting')}
                </Btn>
              </>
            }
          >
            {t(
              'Their request closes. They can ask again while your invite works, so swap the link if you don’t want that.',
            )}
          </Alert>
        ) : is === 'check' ? (
          <Sheet
            title={t('Is it really {0}?', 'Indi')}
            foot={
              <>
                <Btn to="requests/in#indi">{t('It matches, let them in')}</Btn>
                <Btn soft to="requests#decline">
                  {t('It doesn’t match')}
                </Btn>
              </>
            }
          >
            <p>
              {t(
                'Message Indi privately and ask for their check number. If it’s the same as this one, it’s them.',
              )}
            </p>
            <Hidden label={t('Indi’s check number')} />
            <Text>{t('Show it')}</Text>
            <Note icon={Info}>
              {t(
                'Don’t send this number to anyone, and keep it out of the group chat. They read theirs to you.',
              )}
            </Note>
          </Sheet>
        ) : undefined
      }
    >
      {is === 'clash' && (
        <Note tone="err" icon={Info}>
          <b>{t('There’s already an Indi in the squad.')}</b>{' '}
          {t(
            'If it’s somebody new, ask them to try again with another court name. If it’s the same Indi on a new phone, reconnect them instead.',
          )}
        </Note>
      )}
      {is === 'full' && (
        <Note tone="err" icon={Info}>
          <b>{t('All 8 places are taken.')}</b> {t('Make room and Indi can come straight in.')}
        </Note>
      )}
      {two && (
        <div className={s === 'tablet' ? 'cols' : 'col'}>
          {one(alba(), t('Asked just now. Photo ready'))}
          {one(indi, t('Asked 2 hours ago'))}
        </div>
      )}
      {!none && !two && !stuck && (
        <Rows>
          <Row
            icon={ShieldCheck}
            title={t('Not sure it’s Indi?')}
            note={t('Check with them privately first')}
            to="requests#check"
          />
          <Row
            icon={ImagePlus}
            title={t('Give them a photo to start with')}
            note={t('They can change it, or use their initial')}
            onClick={() => 0}
            chev
          />
        </Rows>
      )}
    </Door>
  )
}

/* ---------- 02.01 your squads */
function Club({
  name,
  colour,
  turf,
  note,
  tag,
  to,
  span,
}: {
  span?: boolean
  name: string
  colour: string
  turf: Turf
  note: string
  tag?: string
  to: string
}) {
  const { s } = useApp(),
    big = s !== 'phone'
  return (
    <button
      type="button"
      onClick={useGo(to)}
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 30,
        background: colour,
        color: INK,
        padding: '20px 20px 18px',
        height: big ? 330 : 184,
        gridColumn: span ? '1/-1' : undefined,
        textAlign: 'left',
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
      }}
    >
      <span
        className="title"
        style={{
          fontSize: big ? 50 : 40,
          position: 'relative',
          zIndex: 2,
          maxWidth: '78%',
          lineHeight: 1.04,
        }}
      >
        {name}
      </span>
      <b style={{ position: 'relative', zIndex: 2, marginTop: 'auto', maxWidth: big ? '100%' : '48%' }}>
        {note}
      </b>
      {tag && (
        <span
          className="tag"
          style={{ position: 'absolute', right: 18, top: 20, background: INK, color: CHALK, zIndex: 3 }}
        >
          {tag}
        </span>
      )}
      <img
        src={`${A}court/side-${turf}-day.webp`}
        alt=""
        style={{
          position: 'absolute',
          right: big ? -140 : -150,
          bottom: big ? 62 : -26,
          width: big ? 360 : 300,
          opacity: tag ? 0.45 : 1,
        }}
      />
    </button>
  )
}
function Lobby({ is = 'several' }: { is?: 'several' | 'waiting' | 'one' | 'elsewhere' | 'none' }) {
  const { s, p } = useApp(),
    t = useT(),
    big = s !== 'phone',
    none = is === 'none',
    cold = none || is === 'waiting'
  return (
    <Page sky="chalk" nav={false} bar={!cold} back title="" bodyStyle={{ paddingBottom: 36, gap: 16 }}>
      <style>{CSS}</style>
      {cold && <Mast sky="chalk" />}
      <h1 className="scene" style={{ fontSize: big ? 'min(100px, 9cqw)' : 'calc(58px * var(--hs,1))' }}>
        {none
          ? t('No squads here yet.')
          : is === 'one'
            ? t('Just the one lot, then.')
            : t('Which lot tonight?')}
      </h1>
      {none && (
        <>
          <p className="lead">{t('Start one, or open a link somebody sent you.')}</p>
          <div style={{ maxWidth: 820 }}>
            <Scene sky="chalk" turf="blue" people={anon([null, null, null, null])} />
          </div>
        </>
      )}
      {!none && (
        <div className={s === 'wide' ? 'cols three' : 'cols'}>
          <Club name={CLUB} colour="#cabaff" turf="blue" note={t('Thu 7 Jan, 19:00')} to="home" />
          {is !== 'one' && (
            <Club
              name="Lunch Smashers"
              colour="#ff9ccb"
              turf="clay"
              note={t('Nothing booked')}
              to="home#quiet"
            />
          )}
          {is === 'waiting' && (
            <Club
              span={s === 'tablet'}
              name="The Lob Club"
              colour="#ffb13d"
              turf="green"
              note={t('Zoe has to say yes')}
              tag={t('Waiting')}
              to="join/waiting"
            />
          )}
        </div>
      )}
      {is === 'elsewhere' && (
        <Rows>
          <Row
            icon={Server}
            title={t('2 more on another server')}
            note={t('padel.example.org. Switch to see them')}
            to="door/server"
          />
        </Rows>
      )}
      <div className={big ? 'cols' : 'col g16'}>
        <Rows>
          <Row
            icon={Link2}
            title={t('I’ve got a link')}
            note={t('An invite, or one for your own device')}
            to="join/paste"
          />
          <Row
            icon={Plus}
            title={t('Start another squad')}
            note={t('They stay completely separate')}
            to="start"
          />
        </Rows>
        <Rows>
          <Row
            icon={Play}
            title={t('Look round the demo')}
            note={t('Nothing you do there is real')}
            to="demo"
          />
          {p !== 'web' ? (
            <Row
              icon={Server}
              title={t('Server')}
              note={t('Padel Riot Cloud. Each one keeps its own squads')}
              to="door/server"
            />
          ) : (
            <Row
              icon={Laptop}
              title={t('Missing one?')}
              note={t('Add this browser from a device that’s signed in')}
              to="join/paste#before"
            />
          )}
        </Rows>
      </div>
    </Page>
  )
}

/* ---------- 02.13 link this device, 02.14 recover, 02.15 it ended */
function LinkDevice({ is = 'ask' }: { is?: 'ask' | 'plain' | 'busy' | 'used' | 'done' | 'limit' }) {
  const { p, s } = useApp(),
    t = useT(),
    k = p === 'web' ? 0 : s === 'phone' ? 1 : 2,
    done = is === 'done',
    bad = is === 'used' || is === 'limit'
  const box = (I: any, name: string, on?: boolean) => (
    <div className="col g8" style={{ alignItems: 'center', width: 118 }}>
      <Square icon={I} on={on} size={88} />
      <b className="small c">{name}</b>
    </div>
  )
  return (
    <Desk
      snug={done}
      head={
        done
          ? t('Same you. Second screen.')
          : is === 'used'
            ? t('That link’s been used.')
            : is === 'limit'
              ? t('That’s eight devices already.')
              : [t('Add this browser?'), t('Add this phone?'), t('Add this tablet?')][k]
      }
      lead={
        done
          ? t('You’re signed in to {0} here too. Your other device still is as well.', CLUB)
          : is === 'used'
            ? t('Device links work once, for ten minutes. Make another on the device that’s signed in.')
            : is === 'limit'
              ? t(
                  'Eight is the most you can have in one squad. Sign out an old one, then open a new link.',
                )
              : t('You’ll be signed in here as well as there. It doesn’t make a second you.')
      }
      art={
        s === 'phone' && !done ? undefined : bad ? (
          <Scene sky="page" turf="blue" view="side" people={[]} ball={[3, 4.8, 0]} />
        ) : (
          <Scene
            sky="page"
            turf="blue"
            view="side"
            people={
              is === 'plain' ? anon([null, null, null, null]) : seats(['maya', 'finn', 'jay', 'zoe'])
            }
          />
        )
      }
      form={
        bad ? (
          <Rows>
            <Row
              icon={Smartphone}
              title={t('On your signed-in device')}
              note={
                is === 'limit'
                  ? t('Account, My devices, then sign out one you don’t use')
                  : t('Account, My devices, Add a device')
              }
            />
            <Row
              icon={KeyRound}
              title={t('No other device?')}
              note={t('Use your private link, or ask your organiser')}
              to="join/paste#before"
            />
          </Rows>
        ) : (
          <Panel style={{ padding: 22, gap: 20 }}>
            <div className="row top" style={{ justifyContent: 'center', gap: 16 }}>
              {box(Smartphone, t('Already you'), true)}
              <span
                className={is === 'busy' ? 'spin' : undefined}
                style={{
                  width: 30,
                  height: 30,
                  marginTop: 30,
                  flex: 'none',
                  background: `url(${A}ball.webp) center/cover`,
                }}
              />
              {box(k ? Smartphone : Laptop, done ? t('Also you') : t('This one'), done)}
            </div>
            {is === 'plain' ? (
              <div className="row">
                <Square icon={Server} size={46} />
                <div className="grow">
                  <b>Padel Riot Cloud</b>
                  <span className="small q" style={{ display: 'block' }}>
                    {t('One link, for one player in one squad')}
                  </span>
                </div>
              </div>
            ) : (
              <div className="row">
                <Token me={maya()} size={46} />
                <div className="grow">
                  <b>Maya</b>
                  <span className="small q" style={{ display: 'block' }}>
                    {CLUB}
                  </span>
                </div>
              </div>
            )}
          </Panel>
        )
      }
      notes={
        !bad &&
        !done && (
          <p className="small q">
            {t('Only do this on a device you trust. If you didn’t make this link yourself, stop here.')}
          </p>
        )
      }
      acts={
        done ? (
          <Btn size="lg" to="first/home#p-busy">
            {t('Go to the squad')}
          </Btn>
        ) : bad ? (
          <Btn size="lg" to="join/paste">
            {t('Paste a new link')}
          </Btn>
        ) : (
          <>
            <Btn size="lg" busy={is === 'busy'} to="door/link#done">
              {is === 'busy' ? t('Signing you in') : t('Yes, this is mine')}
            </Btn>
            <Btn soft to="welcome">
              {t('No, stop')}
            </Btn>
          </>
        )
      }
    />
  )
}
function Recover({
  is = 'ask',
  over,
}: {
  is?: 'ask' | 'checking' | 'old' | 'offline' | 'organiser' | 'done'
  over?: ReactNode
}) {
  const t = useT(),
    { s } = useApp(),
    org = is === 'organiser',
    [mine, tick] = useState(false),
    me: Me = org ? maya() : { name: 'Ruby', colour: PEOPLE.ruby.colour, photo: 'ruby' },
    checking = is === 'checking',
    done = is === 'done',
    phone = s === 'phone',
    asking = is === 'ask' || org
  const who = (
    <Panel style={{ padding: 22, alignItems: 'center', textAlign: 'center' }}>
      <Token me={me} size={phone ? 92 : s === 'tablet' ? 260 : 190} />
      <b className="title" style={{ fontSize: phone ? 38 : 54, marginTop: 8 }}>
        {me.name}
      </b>
      <span className="q">{org ? t('Organiser of {0}', CLUB) : CLUB}</span>
    </Panel>
  )
  const H: any = {
    done: [
      t('Welcome back, {0}.', 'Ruby'),
      t('Everything’s where you left it. Your old link has stopped working, so save the new one now.'),
    ],
    old: [
      t('That link’s out of date.'),
      t('Only your newest private link works. If you can’t find it, your organiser can reconnect you.'),
    ],
    offline: [
      t('We couldn’t check it.'),
      t('Nothing’s changed, and your link still works. Try again when you’ve got signal.'),
    ],
    checking: [t('Finding your profile.'), t('We show you who it belongs to before anything changes.')],
    ask: [t('Is this you?'), t('This brings your profile back on this device.')],
  }[org ? 'ask' : is]
  return (
    <Desk
      over={over}
      head={H[0]}
      lead={H[1]}
      art={
        !phone && asking ? (
          who
        ) : checking ? (
          <Scene sky="page" turf="blue" view="side" people={[]} ball={[0, 0.2, 1.6]} bounce />
        ) : done ? (
          <Scene
            sky="page"
            turf="blue"
            view="side"
            motion="drop"
            people={seats(['ruby', 'finn', 'jay', 'zoe'])}
          />
        ) : undefined
      }
      form={
        checking ? (
          <Panel>
            <div className="row" role="status" style={{ minHeight: 60 }}>
              <span className="spin" />
              <b>{t('Checking your private link')}</b>
            </div>
          </Panel>
        ) : is === 'old' || is === 'offline' ? (
          <Rows>
            <Row
              icon={Smartphone}
              title={t('Still signed in somewhere?')}
              note={t('A device link is quicker')}
              to="join/paste#before"
            />
            <Row icon={HandHelping} title={t('Get help without signing in')} to="door/help" />
          </Rows>
        ) : done ? (
          <div
            className="row"
            style={{ padding: 20, borderRadius: 24, background: 'var(--lime)', color: INK }}
          >
            <Token me={me} size={64} style={{ boxShadow: `0 0 0 3px ${INK}` }} />
            <div className="grow">
              <b className="h">{CLUB}</b>
              <span className="small" style={{ display: 'block', fontWeight: 600 }}>
                {t('Signed in here. Signed out everywhere else.')}
              </span>
            </div>
          </div>
        ) : (
          <>
            {phone && who}
            <Rows>
              <Row
                icon={Smartphone}
                title={t('Your other devices are signed out')}
                note={t('Handy if one’s been lost or stolen')}
              />
              <Row
                icon={KeyRound}
                title={t('You get a new private link')}
                note={t('This one stops working')}
              />
              {org && (
                <Row
                  icon={UserPlus}
                  title={t('The invite and anyone waiting are cleared')}
                  note={t('So is any offer to hand the squad over')}
                />
              )}
            </Rows>
            <button
              type="button"
              role="checkbox"
              aria-checked={mine}
              onClick={() => tick(!mine)}
              className="row"
              style={{ minHeight: 48, textAlign: 'left' }}
            >
              <Tick on={mine} />
              <b>{t('This is my profile')}</b>
            </button>
          </>
        )
      }
      acts={
        done ? (
          <>
            <Btn size="lg" icon={KeyRound} to="start/key#player">
              {t('Save my new link')}
            </Btn>
            <Btn soft to="home">
              {t('Go to the squad')}
            </Btn>
          </>
        ) : checking ? undefined : is === 'old' ? (
          <Btn size="lg" to="join/paste">
            {t('Paste a newer one')}
          </Btn>
        ) : is === 'offline' ? (
          <Btn size="lg" icon={RotateCcw} to="recover">
            {t('Try again')}
          </Btn>
        ) : (
          <>
            <Btn size="lg" notReady={!mine} to="recover#done">
              {t('Bring my profile back')}
            </Btn>
            <Btn soft to="welcome">
              {t('That’s not me')}
            </Btn>
          </>
        )
      }
    />
  )
}
function Ended({ is = 'out' }: { is?: 'out' | 'declined' | 'expired' }) {
  const t = useT(),
    ask = is !== 'out'
  return (
    <Door
      sky="chalk"
      mast
      head={
        is === 'expired'
          ? t('Nobody answered.')
          : is === 'declined'
            ? t('That request’s closed.')
            : t('This device is signed out.')
      }
      hs={58}
      lead={
        is === 'expired'
          ? t('Requests last a day. Give Maya a shout, then ask again.')
          : is === 'declined'
            ? t(
                'Either Maya closed it or the invite was cancelled. If you think it’s a mistake, talk to Maya.',
              )
            : t(
                'It can’t open {0} any more. It may have been signed out from another device, or you may no longer be in the squad.',
                CLUB,
              )
      }
      court={
        <Scene
          sky="chalk"
          turf="blue"
          people={[]}
          extra={[
            {
              me: ask ? alba() : { name: 'Ruby', colour: PEOPLE.ruby.colour },
              ...OUT,
              k: 1.1,
              name: t('You'),
              under: true,
            },
          ]}
        />
      }
      acts={
        ask ? (
          <>
            <Btn size="lg" to="join">
              {is === 'expired' ? t('Ask again') : t('Open the invite again')}
            </Btn>
            <Btn soft to="welcome">
              {t('Go to the front page')}
            </Btn>
          </>
        ) : (
          <>
            <Btn size="lg" to="join/paste#before">
              {t('Get back in')}
            </Btn>
            <Btn soft to="welcome">
              {t('Go to the front page')}
            </Btn>
          </>
        )
      }
    >
      {!ask && (
        <Group title={t('Still signed in here')}>
          <Rows>
            <Row
              lead={
                <i className="ico" style={{ background: '#ff9ccb', color: INK, font: '400 18px Anton' }}>
                  L
                </i>
              }
              title="Lunch Smashers"
              to="home#quiet"
            />
          </Rows>
        </Group>
      )}
    </Door>
  )
}

/* ---------- 01.03 and 01.09 to 01.12 your own server */
function Host({ is = 'fresh' }: { is?: 'fresh' | 'ready' }) {
  const t = useT(),
    { p } = useApp(),
    fresh = is === 'fresh'
  return (
    <Door
      sky={fresh ? 'orange' : 'pink'}
      mast
      head={fresh ? t('A court with nobody on it.') : t('This court’s taken.')}
      hs={64}
      lead={
        fresh
          ? t('Your server’s running. If you installed it, set up the first squad now.')
          : t(
              'There’s already a squad on this server. You’ll need an invite, or a link from a device that’s signed in.',
            )
      }
      court={
        <Scene
          sky={fresh ? 'orange' : 'pink'}
          turf="blue"
          people={fresh ? anon([null, null, null, null], true) : []}
          paint={fresh ? undefined : paintName(t('Members only'))}
          extra={fresh ? [] : [{ me: nobody, ...OUT, name: t('You'), under: true }]}
          ball={fresh ? [0.4, 1.4, 1.2] : null}
          bounce={fresh}
        />
      }
      acts={
        fresh ? (
          <>
            <Btn size="lg" to="host/code">
              {t('Set up the first squad')}
            </Btn>
            <Btn soft to="join/paste">
              {t('I’ve been invited')}
            </Btn>
          </>
        ) : (
          <>
            <Btn size="lg" to="join/paste">
              {t('I’ve got a link')}
            </Btn>
            <Btn soft to="demo">
              {t('Look round the demo')}
            </Btn>
          </>
        )
      }
    >
      <Rows>
        <Row
          icon={Server}
          title={HOST}
          note={fresh ? t('Your own server, not Padel Riot Cloud') : t('Run by somebody in the squad')}
          to={p === 'web' ? undefined : 'door/server'}
        />
      </Rows>
    </Door>
  )
}
function Code({ is = 'empty' }: { is?: 'empty' | 'wrong' | 'lost' | 'used' }) {
  const t = useT(),
    { p, s } = useApp(),
    [v, set] = useState(is === 'wrong' ? 'xxxxxxxxxxxx' : ''),
    [see, show] = useState(false),
    used = is === 'used'
  return (
    <Desk
      snug={is === 'lost'}
      head={used ? t('That code’s been used.') : t('Prove it’s your server.')}
      lead={
        used
          ? t(
              'Somebody’s already set up the squad here. If it was you, use a device link or your private link.',
            )
          : t('Installing Padel Riot gave you a setup code. You need it once, for the first squad.')
      }
      art={
        s === 'phone' && is === 'lost' && p === 'web' ? undefined : (
          <Scene
            sky="page"
            turf="blue"
            view="side"
            people={anon([null, null, null, null], true)}
            paint={paintName(t('First squad'), true)}
          />
        )
      }
      form={
        used ? (
          <Rows>
            <Row
              icon={Smartphone}
              title={t('I’m still signed in somewhere')}
              note={t('Make a device link there')}
              to="join/paste#before"
            />
            <Row icon={KeyRound} title={t('I saved my private link')} to="recover#organiser" />
          </Rows>
        ) : (
          <>
            <Entry
              secret={!see}
              label={t('Setup code')}
              value={v}
              set={set}
              ph={t('Paste it here')}
              end={
                <button
                  type="button"
                  aria-label={see ? t('Hide it') : t('Show it')}
                  onClick={() => show(!see)}
                  style={{
                    width: 44,
                    height: 44,
                    display: 'grid',
                    placeItems: 'center',
                    marginRight: -8,
                  }}
                >
                  {see ? <EyeOff size={21} /> : <Eye size={21} />}
                </button>
              }
              err={
                is === 'wrong'
                  ? t(
                      'That isn’t the code this server was given. Check for a missing character at either end.',
                    )
                  : undefined
              }
              help={t('Keep it to yourself. Nobody else in the squad needs it.')}
            />
            {p === 'web' &&
              (is === 'lost' ? (
                <Panel style={{ padding: 20, gap: 16 }}>
                  <b className="h">{t('Lost the code? It depends how you installed it.')}</b>
                  <Steps
                    items={[
                      [
                        t('From the browser'),
                        t(
                          'In Cloudflare, open your Worker’s settings and replace the secret called RIOT_SETUP_CODE. Deploy it, then come back.',
                        ),
                      ],
                      [t('With the desktop installer'), t('Open it again from the same folder.')],
                      [t('On your own machine'), t('It’s in the settings you started the server with.')],
                    ]}
                  />
                  <span className="small q">
                    {t(
                      'This only works before the first squad exists. After that, use your private link.',
                    )}
                  </span>
                </Panel>
              ) : (
                <Rows>
                  <Row
                    icon={Info}
                    title={t('Lost the code?')}
                    note={t('You can replace it until the first squad exists')}
                    to="host/code#lost"
                  />
                </Rows>
              ))}
            {p !== 'web' && (
              <Rows>
                <Row
                  icon={Globe}
                  title={t('Lost the code?')}
                  note={t('Open the server’s address in a browser. It shows you how to replace it')}
                />
              </Rows>
            )}
          </>
        )
      }
      acts={
        used ? (
          <Btn size="lg" to="join/paste#before">
            {t('Get back in')}
          </Btn>
        ) : (
          <Btn size="lg" notReady={!v} to="start#host">
            {t('Unlock setup')}
          </Btn>
        )
      }
    />
  )
}
function Trouble({ is }: { is: 'database' | 'wrong' | 'unavailable' | 'missing' }) {
  const t = useT()
  const X: any = {
    database: [
      t('Nowhere to keep score.'),
      t('The app’s online, but it isn’t connected to a database yet.'),
      [
        [t('Open your project in Cloudflare'), t('Go to Settings, then Bindings.')],
        [t('Add a D1 database'), t('Call the variable DB and choose your database.')],
        [t('Deploy it again'), t('Then come back here and check.')],
      ],
    ],
    wrong: [
      t('That database isn’t ours.'),
      t('It belongs to another project, or to a newer Padel Riot. We haven’t changed anything in it.'),
      [
        [t('Make a new, empty D1 database'), t('Leave the other one as it is.')],
        [t('Point DB at the new one'), t('Settings, then Bindings.')],
        [t('Deploy it again'), t('Then come back here and check.')],
      ],
    ],
    unavailable: [
      t('The database isn’t answering.'),
      t('Don’t change anything yet. It’s often back in a minute or two.'),
      [
        [t('Wait a moment, then check again'), ''],
        [t('Still nothing?'), t('Look at your provider’s status page, then at the DB binding.')],
      ],
    ],
    missing: [
      t('One setting left.'),
      t('The server needs a private setup code before anyone can start the squad.'),
      [
        [t('Open your Worker in Cloudflare'), t('Go to Settings, then Variables and Secrets.')],
        [
          t('Add a secret called RIOT_SETUP_CODE'),
          t('A new random password, 24 characters, no spaces. Save it somewhere private.'),
        ],
        [t('Deploy it, then come back'), ''],
      ],
    ],
  }
  const [h, p, st] = X[is],
    { s } = useApp()
  return (
    <Desk
      back={false}
      title={t('For whoever runs this server')}
      head={h}
      lead={p}
      art={
        s === 'phone' && is !== 'unavailable' ? undefined : (
          <Scene sky="page" turf="blue" view="side" people={[]} ball={[3, 4.8, 0]} />
        )
      }
      form={
        <Panel style={{ padding: 20 }}>
          <Steps items={st} />
        </Panel>
      }
      notes={
        <p className="small q">
          {t('Just here to play? Tell whoever sent you the link. There’s nothing you need to do.')}
        </p>
      }
      acts={
        <>
          <Btn size="lg" icon={RotateCcw} to="host">
            {t('Check again')}
          </Btn>
          {is !== 'unavailable' && <Btn soft>{t('Open Cloudflare')}</Btn>}
        </>
      }
    />
  )
}
function InstallHost({ is = 'browser' }: { is?: 'browser' | 'desktop' }) {
  const t = useT(),
    { s } = useApp(),
    [way, set] = useState<string>(is),
    b = way === 'browser'
  return (
    <Desk
      head={t('Your own clubhouse.')}
      lead={t(
        'Same app, on your own account. One of you sets it up. Everyone else just opens an invite.',
      )}
      art={
        s === 'phone' ? undefined : (
          <Scene
            sky="page"
            turf="green"
            view="side"
            people={anon([null, null, null, null], true)}
            paint={paintName(t('Your server'))}
          />
        )
      }
      acts={
        <>
          <Btn size="lg" icon={b ? undefined : Download}>
            {b ? t('Open Cloudflare') : t('Download the installer')}
          </Btn>
          <Btn soft to="host/practice">
            {t('Practise first')}
          </Btn>
        </>
      }
      form={
        <>
          <Seg
            label={t('How to install')}
            value={way}
            set={set}
            items={[
              ['browser', t('In this browser')],
              ['desktop', t('On my computer')],
            ]}
          />
          <Panel style={{ padding: 20 }}>
            <Steps
              items={
                b
                  ? [
                      [
                        t('Save your setup code'),
                        t('We make one here. Only you need it, and it’s gone if you close this page.'),
                        <Hidden key="k" label={t('Setup code')} />,
                      ],
                      [
                        t('Make a private copy'),
                        t('Cloudflare asks to connect GitHub or GitLab. Keep the copy private.'),
                      ],
                      [
                        t('Open your new address'),
                        t('Paste the code, name the squad and send the invite.'),
                      ],
                    ]
                  : [
                      [t('Get Node.js 24'), t('It’s free, for Mac and Windows.')],
                      [
                        t('Unzip the installer and open it'),
                        t('It signs in to Cloudflare, makes the database and gives you a code.'),
                      ],
                      [t('Keep the folder'), t('You’ll need it to update, or if you lose the code.')],
                    ]
              }
            />
          </Panel>
          <Rows>
            <Row
              icon={Database}
              title={t('What it costs')}
              note={t('Padel Riot is free. Your provider’s limits and prices apply')}
            />
            <Row
              icon={ShieldCheck}
              title={t('Who can see it')}
              note={t('Anyone can find the front page. Only players you approve get further')}
            />
            <Row
              icon={Server}
              title={t('Rather use your own machine?')}
              note={t('Follow the server guide')}
              chev
              onClick={() => 0}
            />
          </Rows>
        </>
      }
    />
  )
}
function PracticeRun({ is = 'name' }: { is?: 'name' | 'key' | 'invite' | 'knock' | 'in' }) {
  const t = useT(),
    inn = is === 'in',
    finn: Me = { name: 'Finn', colour: PEOPLE.finn.colour }
  if (is === 'name') return <Start practice squad="The Lob Club" nick="Maya" full={FULL.maya} />
  if (is === 'key') return <Key is="practice" />
  if (is === 'invite') return <Yours practice={3} squad="The Lob Club" />
  return (
    <Door
      sky={inn ? 'lime' : 'pink'}
      mast="plain"
      strip={<Practice n={4} />}
      head={inn ? t('Finn’s in. That’s two.') : t('{0}’s at the gate.', 'Finn')}
      hs={60}
      lead={
        inn
          ? t('That’s all there is to it. Your real squad works the same way.')
          : t('You’ll see this when somebody opens your invite. Nobody gets in without you.')
      }
      court={
        <Scene
          sky={inn ? 'lime' : 'pink'}
          turf="blue"
          coin={2.3}
          paint={paintName('The Lob Club')}
          people={[
            [-3.9, -9],
            [3.9, -9],
          ].map(([x, z]) => ({ who: null, ghost: true, x, z }))}
          extra={[
            { me: maya(false), x: -3.9, z: 9, name: 'Maya' },
            inn
              ? { me: finn, x: 3.9, z: 9, name: 'Finn', under: true, from: [OUT.x, OUT.z] }
              : { me: finn, ...OUT, k: 1.15, name: 'Finn', under: true, knock: true },
          ]}
        />
      }
      acts={
        inn ? (
          <>
            <Btn size="lg" to="host/install">
              {t('Do it for real')}
            </Btn>
            <Btn soft to="host/practice">
              {t('Practise again')}
            </Btn>
          </>
        ) : (
          <Btn size="lg" to="host/practice#in">
            {t('Let {0} in', 'Finn')}
          </Btn>
        )
      }
    />
  )
}

/* ---------- 01.21 on your home screen */
const Glyph = ({ icon: I, text, on, wide }: any) => (
  <span
    className="row"
    style={{
      gap: 10,
      padding: '10px 14px',
      borderRadius: 14,
      background: on ? 'var(--lime)' : 'var(--raise)',
      color: on ? INK : 'var(--on)',
      fontWeight: 700,
      alignSelf: 'flex-start',
      width: wide ? '100%' : undefined,
      justifyContent: wide ? 'space-between' : undefined,
    }}
  >
    {wide && <span>{text}</span>}
    <I size={20} strokeWidth={2.2} />
    {!wide && text}
  </span>
)
function Install({ is }: { is: 'iphone' | 'android' | 'desktop' | 'mac' | 'inside' | 'done' }) {
  const t = useT(),
    { s, t: th } = useApp(),
    frame = th === 'night' ? '#3a4796' : INK,
    big = s !== 'phone',
    desk = is === 'desktop' || is === 'mac',
    ic = big ? 70 : 52
  const G: any = {
    iphone: [
      t('Put it on your phone.'),
      t('It opens like an app, and on an iPhone it’s the only way we can send you alerts.'),
      [
        [
          t('Press Share'),
          t('It’s in Safari’s toolbar. You might need the three dots first.'),
          <Glyph key="a" icon={Share} text={t('Share')} />,
        ],
        [
          t('Choose Add to Home Screen'),
          t('Scroll down a bit if you can’t see it.'),
          <Glyph key="b" icon={SquarePlus} text={t('Add to Home Screen')} wide />,
        ],
        [
          t('Press Add, then open it from there'),
          t('If it asks who you are, paste a device link from this browser.'),
          <Glyph key="c" icon={Check} text={t('Add')} on />,
        ],
      ],
      t('Make a device link'),
      'account',
    ],
    android: [
      t('Put it on your phone.'),
      t('It sits with your other apps and takes up almost no room.'),
      [
        [t('Press the button below'), t('Your browser asks you to confirm.')],
        [
          t('Nothing happened?'),
          t('Open the browser menu and choose Install app.'),
          <Glyph key="a" icon={EllipsisVertical} text={t('Install app')} />,
        ],
      ],
      t('Add it to my phone'),
      'install#done',
    ],
    desktop: [
      t('Give it its own window.'),
      t('Handy for the table, the chat and anything with a lot of numbers in it.'),
      [
        [t('Press the button below'), t('Chrome and Edge ask you to confirm.')],
        [
          t('Or use the address bar'),
          t('Look for this at the right-hand end.'),
          <Glyph key="a" icon={MonitorDown} text={t('Install')} />,
        ],
      ],
      t('Install Padel Riot'),
      'install#done',
    ],
    mac: [
      t('Keep it in the Dock.'),
      t('Safari can turn a site into an app. This one’s worth it.'),
      [
        [t('Open the File menu'), ''],
        [t('Choose Add to Dock'), '', <Glyph key="a" icon={SquarePlus} text={t('Add to Dock')} />],
        [
          t('Open it from the Dock'),
          t('If it asks who you are, paste a device link from this browser.'),
        ],
      ],
      t('Make a device link'),
      'account',
    ],
    inside: [
      t('Open this in your browser.'),
      t(
        'You’re looking at it inside another app, which can’t add it to your phone and might forget you.',
      ),
      [
        [t('Copy the link'), ''],
        [t('Paste it into Safari or Chrome'), t('Your invite will still be there.')],
      ],
      t('Copy the link'),
      'install',
    ],
    done: [
      t('It’s on there.'),
      t('Open it from its icon next time. You can close this tab.'),
      [],
      t('Carry on here'),
      'home',
    ],
  }
  const [h, p, st, b, to] = G[is],
    icon = (
      <span className="col g4 a-landed" style={{ alignItems: 'center' }}>
        <span
          style={{
            width: ic,
            height: ic,
            borderRadius: ic * 0.24,
            background: '#d8ff3e',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <img src={A + 'brand/racket-on-light.svg'} alt="" style={{ width: ic * 0.5 }} />
        </span>
        <b style={{ fontSize: 12.5, color: INK, whiteSpace: 'nowrap' }}>Padel Riot</b>
      </span>
    ),
    blank = (
      <span
        style={{
          width: ic,
          height: ic,
          borderRadius: ic * 0.24,
          background: 'rgba(12,18,64,.15)',
          justifySelf: 'center',
        }}
      />
    )
  const pic = desk ? (
    <div style={{ borderRadius: 20, background: frame, padding: 8 }}>
      <div className="row" style={{ gap: 6, padding: '4px 8px 10px' }}>
        {['#ff5b3d', '#ffb13d', '#55e2a3'].map((x) => (
          <i key={x} style={{ width: 11, height: 11, borderRadius: '50%', background: x }} />
        ))}
      </div>
      <div style={{ borderRadius: 13, background: '#cabaff', padding: 22 }}>
        <b className="title" style={{ color: INK, fontSize: 38 }}>
          {t('Who’s in Thursday?')}
        </b>
        <Court view="side" turf="blue" flood={false} people={anon(four)} coin={2.1} />
      </div>
    </div>
  ) : (
    <div
      aria-hidden="true"
      style={{
        height: s === 'wide' ? 440 : big ? 330 : 192,
        overflow: 'hidden',
        display: 'grid',
        placeItems: 'start center',
      }}
    >
      <div
        style={{ width: big ? 310 : 226, height: 500, borderRadius: 46, background: frame, padding: 10 }}
      >
        <div
          style={{
            height: '100%',
            borderRadius: 36,
            background: `#ff9ccb url(${A}grain.png)`,
            padding: big ? '40px 20px' : '26px 14px',
            display: 'grid',
            gridTemplateColumns: 'repeat(3,1fr)',
            gap: big ? 20 : 12,
            alignContent: 'start',
            justifyItems: 'center',
          }}
        >
          {Array.from({ length: big ? 9 : 5 }, (_, i) => (
            <span key={i} style={{ display: 'grid' }}>
              {i === 4 ? icon : blank}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
  return (
    <Desk
      snug={desk}
      head={h}
      lead={p}
      art={pic}
      tall
      form={
        st.length > 0 && (
          <Panel style={{ padding: 20 }}>
            <Steps items={st} />
          </Panel>
        )
      }
      acts={
        <>
          <Btn size="lg" to={to}>
            {b}
          </Btn>
          {is !== 'done' && (
            <Btn soft to="home">
              {t('Not now')}
            </Btn>
          )}
        </>
      }
    />
  )
}

/* ---------- 01.18 to 01.20 the demo */
function Demo({
  is = 'home',
  size: sz = 8,
}: {
  is?: 'home' | 'options' | 'reset' | 'leave'
  size?: number
}) {
  const { s } = useApp(),
    t = useT(),
    [who, be] = useState<Name>('maya'),
    [size, set] = useState(sz),
    big = s !== 'phone',
    wide = s === 'wide',
    change = useGo('demo#options'),
    leave = useGo('demo#leave')
  const things: [any, string, string, string][] = [
    [Shuffle, t('Draw the teams'), t('See who you’re stuck with'), 'draw/teams'],
    [Clock, t('Pick who sits out'), t('Five of you, four places'), 'draw/rest'],
    [Check, t('Add a score'), t('Two presses a set'), 'score/add'],
    [ChartNoAxesColumn, t('Find out who’s carrying who'), t('96 matches of evidence'), 'stats/carry'],
    [CalendarDays, t('Find a night'), t('Ask which evenings work'), 'poll/new'],
    [Trophy, t('Start a Cup'), t('Everybody plays the same number'), 'cup/start'],
  ]
  const list = (x: typeof things) => (
    <Rows>
      {x.map(([I, a, b, to]) => (
        <Row key={to} icon={I} title={a} note={b} to={to} />
      ))}
    </Rows>
  )
  const bar = (
    <div
      className="row between"
      style={{
        flex: 'none',
        padding: '6px 6px 6px 14px',
        borderRadius: 20,
        background: INK,
        color: CHALK,
        boxShadow: 'inset 0 0 0 1.5px #35408a',
      }}
    >
      <span className="row g8" style={{ minWidth: 0 }}>
        <Coin who={who} size={28} />
        <b className="small cut">{t('Demo. You’re {0}.', n(who))}</b>
      </span>
      <span className="row g4" style={{ flex: 'none' }}>
        <button
          type="button"
          className="small b"
          style={{ minHeight: 44, padding: '0 12px', color: '#d8ff3e' }}
          onClick={change}
        >
          {t('Change')}
        </button>
        <button
          type="button"
          className="small b"
          style={{ minHeight: 44, padding: '0 14px', borderRadius: 15, background: '#27316b' }}
          onClick={leave}
        >
          {t('Leave')}
        </button>
      </span>
    </div>
  )
  return (
    <Page
      tab="home"
      squad
      sky="violet"
      over={
        is === 'options' ? (
          <Sheet
            side={wide}
            title={t('Change the demo')}
            foot={
              <>
                <Btn to="demo#reset">{t('Start again with {0} of you', size)}</Btn>
                <Btn soft to="demo">
                  {t('Keep this one')}
                </Btn>
              </>
            }
          >
            <div className="col g8">
              <b>{t('Play as')}</b>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8 }}>
                {SQUAD.map((w) => (
                  <button
                    type="button"
                    key={w}
                    aria-pressed={w === who}
                    onClick={() => be(w)}
                    className="col g8"
                    style={{
                      alignItems: 'center',
                      padding: '12px 4px 9px',
                      borderRadius: 18,
                      background: w === who ? 'var(--lime)' : 'var(--raise)',
                      color: w === who ? INK : undefined,
                    }}
                  >
                    <Coin who={w} size={44} />
                    <b className="small">{n(w)}</b>
                  </button>
                ))}
              </div>
              <span className="small q">{t('Maya’s the organiser, so they get all the buttons.')}</span>
            </div>
            <div className="col g8">
              <b>{t('How many of you are there?')}</b>
              <Panel>
                <Stepper value={size} set={set} />
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(8, 17px)',
                    gap: 6,
                    justifyContent: 'center',
                  }}
                  aria-hidden="true"
                >
                  {Array.from({ length: 16 }, (_, i) => (
                    <i
                      key={i}
                      style={{
                        width: 17,
                        height: 17,
                        borderRadius: '50%',
                        background: i < size ? COLOURS[i] : 'var(--line)',
                      }}
                    />
                  ))}
                </div>
              </Panel>
              <span className="small q">{t('From 4 to 16. A new size starts a fresh demo.')}</span>
            </div>
          </Sheet>
        ) : is === 'reset' ? (
          <Alert
            title={t('Start the demo again?')}
            acts={
              <>
                <Btn danger to="demo">
                  {t('Start again')}
                </Btn>
                <Btn soft to="demo">
                  {t('Keep playing')}
                </Btn>
              </>
            }
          >
            {t(
              'Anything you’ve changed in here goes back to how it was. Your real squads aren’t touched.',
            )}
          </Alert>
        ) : is === 'leave' ? (
          <Sheet
            title={t('Seen enough?')}
            foot={
              <>
                <Btn to="start">{t('Start a squad')}</Btn>
                <Btn soft to="welcome">
                  {t('Just leave')}
                </Btn>
              </>
            }
          >
            <Court view="side" turf="blue" people={anon([null, null, null, null])} coin={2.1} />
            <p>
              {t(
                'This lot will be fine without you. Now do it with people who’ll actually answer back.',
              )}
            </p>
          </Sheet>
        ) : undefined
      }
    >
      <style>{CSS}</style>
      {bar}
      <div
        style={
          wide
            ? {
                display: 'grid',
                gridTemplateColumns: 'minmax(0,1.2fr) minmax(0,1fr)',
                gap: 36,
                alignItems: 'center',
                flex: 1,
              }
            : { display: 'contents' }
        }
      >
        <div className="col g8">
          <h1
            className="scene"
            style={{ fontSize: big ? 'min(96px, 8cqw)' : 'calc(60px * var(--hs,1))' }}
          >
            {t('Borrow our mates.')}
          </h1>
          <p className="lead">
            {t('Eight made-up players and a whole season. Break anything you like.')}
          </p>
          <Scene sky="violet" turf="clay" people={seats(four)} motion="drop" />
        </div>
        <Group title={t('Things to try')}>
          {s === 'tablet' ? (
            <div className="cols">
              {list(things.slice(0, 3))}
              {list(things.slice(3))}
            </div>
          ) : (
            list(things)
          )}
        </Group>
      </div>
    </Page>
  )
}

/* ---------- 02.12 the guided tour: one night, seven looks at the same court */
const TOUR: { sky: Sky; turf: Turf; h: string; p: string }[] = [
  {
    sky: 'lilac',
    turf: 'blue',
    h: 'Say if you’re in.',
    p: 'Somebody adds a match. You press one button, and you’re in the running for a place.',
  },
  {
    sky: 'pink',
    turf: 'blue',
    h: 'Too many? One rests.',
    p: 'It’s whoever has played the most since a rest. A night you couldn’t make doesn’t count as your rest.',
  },
  {
    sky: 'violet',
    turf: 'clay',
    h: 'One draw. No re-rolls.',
    p: 'You can watch it again, but you can’t have another go. That’s the point.',
  },
  {
    sky: 'green',
    turf: 'blue',
    h: 'Guess the score.',
    p: 'Three points for the right winner, five for the exact score. Yes, even from the bench.',
  },
  {
    sky: 'night',
    turf: 'blue',
    h: 'Play. Then own up.',
    p: 'One of you adds the score and all four agree it. If nobody argues for twelve hours, it stands.',
  },
  {
    sky: 'lime',
    turf: 'blue',
    h: 'Watch the table move.',
    p: 'Streaks, partners, rivals, and exactly how often Finn beats you.',
  },
  {
    sky: 'orange',
    turf: 'blue',
    h: 'No pointless buzzing.',
    p: 'New matches, draws and scores to check. Never the chat. You choose, on every device.',
  },
]
function Tour({ at: start = 0 }: { at?: number }) {
  const { s } = useApp(),
    t = useT(),
    [i, set] = useState(start),
    [stop, pause] = useState(true),
    x = TOUR[i],
    last = i === 6,
    big = s !== 'phone'
  useEffect(() => {
    if (stop || last) return
    const id = setTimeout(() => set(i + 1), 6000)
    return () => clearTimeout(id)
  }, [i, stop])
  const people: Seat[] =
    i === 0
      ? seats([null, 'finn', 'jay', 'zoe']).map(
          (q) => ({ ...q, mark: q.who ? 'yes' : undefined }) as Seat,
        )
      : i === 1
        ? [...anon(four), { who: 'liv', ...OUT, name: 'Liv', under: true }]
        : i === 4
          ? anon(four, true)
          : i === 5 || i === 3
            ? wall(four)
            : seats(four)
  const bars = (
    <div
      className="row"
      style={{ gap: 5, flex: 'none' }}
      role="group"
      aria-label={t('Part {0} of 7', i + 1)}
    >
      {TOUR.map((_, k) => (
        <button
          type="button"
          key={k}
          className="d-beat"
          aria-pressed={k <= i}
          aria-label={t('Part {0} of 7', k + 1)}
          onClick={() => set(k)}
        >
          <i />
        </button>
      ))}
    </div>
  )
  return (
    <Door
      sky={x.sky}
      close
      title=""
      actions={
        <IconBtn
          icon={stop ? Play : Pause}
          label={stop ? t('Play') : t('Pause')}
          onClick={() => pause(!stop)}
        />
      }
      strip={bars}
      head={t(x.h)}
      hs={68}
      lead={<span style={{ display: 'block', minHeight: big ? '2.8em' : '4.2em' }}>{t(x.p)}</span>}
      court={
        <button
          type="button"
          aria-label={t('Next')}
          onClick={() => !last && set(i + 1)}
          style={{ display: 'block', width: '100%' }}
        >
          <Scene
            key={i}
            sky={x.sky}
            turf={x.turf}
            flood={x.sky === 'night' ? true : undefined}
            people={people}
            motion={i === 4 ? 'hop' : 'drop'}
            ball={i === 4 ? [0.4, 1.6, 1.3] : null}
            paint={
              i === 3
                ? { near: near('2'), far: near('1', -SHIFT), size: 120 }
                : i === 5
                  ? places(t)
                  : undefined
            }
          />
        </button>
      }
      under={
        i === 4 && big ? (
          <Panel>
            <Sets teams={NIGHT.teams} sets={NIGHT.sets} sm size={28} />
          </Panel>
        ) : undefined
      }
      acts={
        last ? (
          <>
            <Btn size="lg" to="first/home#p-busy">
              {t('Go to the squad')}
            </Btn>
            <Btn soft icon={Bell} to="alerts">
              {t('Choose your alerts')}
            </Btn>
          </>
        ) : (
          <>
            <Btn size="lg" onClick={() => set(i + 1)}>
              {t('Next')}
            </Btn>
            {i > 0 ? (
              <Btn soft onClick={() => set(i - 1)}>
                {t('Go back')}
              </Btn>
            ) : (
              <Btn soft to="home">
                {t('Skip the tour')}
              </Btn>
            )}
          </>
        )
      }
    />
  )
}

/* ---------- 02.16 to 02.19 privacy, help and deletion from outside */
function About({ host }: { host?: boolean }) {
  const t = useT(),
    { s } = useApp(),
    tile = (tone: any, a: string, b: string, span?: boolean) => (
      <Panel
        tone={tone}
        style={{
          minHeight: s === 'phone' ? undefined : 200,
          gridColumn: span && s === 'tablet' ? '1/-1' : undefined,
        }}
      >
        <b className="title" style={{ fontSize: s === 'phone' ? 28 : 42 }}>
          {a}
        </b>
        <p style={{ fontWeight: 600 }}>{b}</p>
      </Panel>
    )
  return (
    <Page
      nav={false}
      back
      title={s === 'phone' ? t('Privacy and playing fair') : ''}
      bodyStyle={{ paddingBottom: 36, gap: 18 }}
    >
      <h1 className="scene" style={{ fontSize: s === 'phone' ? 52 : 'min(100px, 9cqw)' }}>
        {t('Who can see what.')}
      </h1>
      <p className="lead" style={{ maxWidth: 680 }}>
        {host
          ? t(
              'This squad runs on {0}. Whoever looks after it decides how long things are kept, so ask them first.',
              HOST,
            )
          : t('Squads are private. There’s no public table and nobody can look you up.')}
      </p>
      <div className={s === 'wide' ? 'cols three' : 'cols'} style={{ alignItems: 'stretch' }}>
        {tile(
          'lilac',
          t('Your squad'),
          t('Your name, coin, replies, scores and what you say in match chats.'),
        )}
        {tile(
          'pink',
          t('Someone with an invite'),
          t(
            'The squad’s name, its organiser, how many of you there are, the day of the next match, and photos if they’re on.',
          ),
        )}
        {tile('lime', t('Everybody else'), t('Nothing at all.'), true)}
      </div>
      <div className="cols">
        <Group title={t('Playing fair')}>
          <Rows>
            <Row
              icon={HandHelping}
              title={t('No harassment, no threats')}
              note={t('Anyone can report or block somebody')}
            />
            <Row
              icon={Camera}
              title={t('Ask before you use someone’s photo')}
              note={t('They can take it down themselves')}
            />
          </Rows>
        </Group>
        <Group title={t('The full version')}>
          <Rows>
            {host ? (
              <Row
                icon={Server}
                title={t('Ask whoever runs the server')}
                note={t('They hold the data, not Padel Riot')}
              />
            ) : (
              <>
                <Row
                  icon={FileText}
                  title={t('Privacy policy')}
                  note={t('Updated 24 December 2026')}
                  chev
                  onClick={() => 0}
                />
                <Row
                  icon={Trash2}
                  title={t('Delete my profile')}
                  note={t('Even if you can’t get in')}
                  to="door/delete"
                />
              </>
            )}
            <Row
              icon={MessageCircle}
              title={t('Get help')}
              note={t('Without signing in')}
              to="door/help"
            />
          </Rows>
        </Group>
      </div>
    </Page>
  )
}
function Receipt({ head, lead }: { head: string; lead: string }) {
  const t = useT(),
    { s } = useApp(),
    [ok, set] = useState(false)
  return (
    <Desk
      back={false}
      head={head}
      lead={lead}
      art={
        s === 'phone' ? undefined : (
          <Scene sky="page" turf="blue" view="side" people={[]} ball={[0.4, 1.4, 0]} />
        )
      }
      form={
        <>
          <div
            className="row"
            style={{ padding: 20, borderRadius: 24, background: 'var(--lime)', color: INK }}
          >
            <KeyRound size={30} style={{ flex: 'none' }} />
            <div className="grow">
              <b className="h">{t('Your private code')}</b>
              <span className="small" style={{ display: 'block', fontWeight: 600 }}>
                {ok
                  ? t('Copied. Put it somewhere you’ll find it.')
                  : t('Copy it before you leave. We can’t show it again.')}
              </span>
            </div>
          </div>
          <Rows>
            <Row
              icon={Clock}
              title={t('Come back here for the answer')}
              note={t('Help, then See the answer')}
              to="door/help#look"
            />
            <Row
              icon={Trash2}
              title={t('We delete it after 90 quiet days')}
              note={t('That includes everything you wrote')}
            />
          </Rows>
        </>
      }
      acts={
        <>
          <Btn size="lg" icon={ok ? Check : Copy} onClick={() => set(true)}>
            {ok ? t('Copied') : t('Copy the code')}
          </Btn>
          <Btn soft to="welcome">
            {t('Go to the front page')}
          </Btn>
        </>
      }
    />
  )
}
function Help({ is = 'new' }: { is?: 'new' | 'sent' | 'look' | 'bad' | 'reply' }) {
  const t = useT(),
    { s, go } = useApp(),
    look = is === 'look' || is === 'bad' || is === 'reply',
    T = [t('I can’t get in'), t('Delete my profile'), t('Report a concern'), t('Appeal a decision')],
    [topic, set] = useState(0),
    [msg, say] = useState(''),
    [code, put] = useState(is === 'bad' ? 'xxxx' : '')
  if (is === 'sent')
    return (
      <Receipt
        head={t('Got it.')}
        lead={t(
          'A person will read it. There’s no email here, so this private code is how you’ll see the answer.',
        )}
      />
    )
  return (
    <Desk
      snug={is === 'reply'}
      head={look ? t('Any news?') : t('Stuck outside?')}
      lead={
        look
          ? t('Paste the private code you got when you wrote to us.')
          : t('Tell us what happened. Only you and Padel Riot can read it.')
      }
      art={
        s === 'phone' ? undefined : (
          <Scene
            sky="page"
            turf="blue"
            view="side"
            people={[]}
            extra={[{ me: { name: '?', colour: '#cabaff' }, ...OUT, name: t('You'), under: true }]}
          />
        )
      }
      form={
        <>
          <Seg
            label={t('Help')}
            value={look ? 'look' : 'new'}
            set={(v) => go(v === 'look' ? 'door/help#look' : 'door/help')}
            items={[
              ['new', t('Ask something')],
              ['look', t('See the answer')],
            ]}
          />
          {is === 'reply' ? (
            <>
              <Panel>
                <div className="row between">
                  <b>{T[0]}</b>
                  <Tag tone="lime">{t('Answered')}</Tag>
                </div>
                <div className="talk" style={{ padding: 0 }}>
                  <div className="msg mine">
                    <div>
                      <div className="bub">
                        {t('Lost my phone on holiday. I never saved the private link.')}
                      </div>
                    </div>
                  </div>
                  <div className="msg">
                    <div>
                      <p className="by">Padel Riot</p>
                      <div className="bub">
                        {t(
                          'Sorry about the phone. Your organiser can reconnect you from the squad page, and you’ll keep all your results. If they’re stuck, write back here.',
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Panel>
              <Entry area label={t('Write back')} value={msg} set={say} ph={t('Anything else?')} />
            </>
          ) : look ? (
            <Entry
              secret
              label={t('Private code')}
              value={code}
              set={put}
              ph={t('Paste it here')}
              err={
                is === 'bad'
                  ? t(
                      'That code doesn’t open anything. Check you copied all of it. We delete quiet conversations after 90 days.',
                    )
                  : undefined
              }
            />
          ) : (
            <>
              <div className="col g8">
                <b className="small">{t('What’s it about?')}</b>
                <div className="chips wrap">
                  {T.map((x, i) => (
                    <Chip key={x} on={topic === i} onClick={() => set(i)}>
                      {x}
                    </Chip>
                  ))}
                </div>
              </div>
              <Entry
                area
                label={t('What happened?')}
                value={msg}
                set={say}
                ph={t('Your squad’s name and your name help')}
                help={t('Leave out private links, codes and card details.')}
              />
            </>
          )}
        </>
      }
      acts={
        is === 'reply' ? (
          <Btn size="lg" notReady={!msg} to="door/help#sent">
            {t('Send it')}
          </Btn>
        ) : look ? (
          <Btn size="lg" notReady={!code} to="door/help#reply">
            {t('See the answer')}
          </Btn>
        ) : topic === 1 ? (
          <Btn size="lg" to="door/delete">
            {t('Carry on')}
          </Btn>
        ) : (
          <Btn size="lg" notReady={!msg} to="door/help#sent">
            {t('Send it')}
          </Btn>
        )
      }
    />
  )
}
function Delete({ is = 'ask' }: { is?: 'ask' | 'sent' }) {
  const t = useT(),
    [squad, a] = useState(''),
    [nick, b] = useState(''),
    [org, c] = useState('')
  if (is === 'sent')
    return (
      <Receipt
        head={t('We’ve got your request.')}
        lead={t(
          'Nothing’s deleted yet. First we check it’s really you, and we’ll ask any questions here.',
        )}
      />
    )
  return (
    <Desk
      head={t('Delete my profile.')}
      lead={t(
        'If you can still open the app, do it there. Go to Account, then Delete my profile. It happens straight away.',
      )}
      notes={
        <Rows>
          <Row
            icon={Trash2}
            title={t('What goes')}
            note={t('Your name, photo, catchphrases, messages, predictions and every signed-in device')}
          />
          <Row
            icon={ChartNoAxesColumn}
            title={t('What stays')}
            note={t('Past scores, with “Former player” where you were')}
          />
          <Row
            icon={Info}
            title={t('Paying through a store?')}
            note={t('Cancel that in the store. This doesn’t do it for you')}
          />
        </Rows>
      }
      form={
        <Panel style={{ padding: 20, gap: 16 }}>
          <b className="h">{t('Can’t get in? Ask us to do it.')}</b>
          <Entry label={t('Squad name')} value={squad} set={a} max={42} />
          <Entry label={t('Your name there')} value={nick} set={b} max={22} />
          <Entry
            label={t('Who organises it')}
            value={org}
            set={c}
            max={22}
            help={t('It helps us check it’s you. We don’t contact them.')}
          />
        </Panel>
      }
      acts={
        <>
          <Btn size="lg" danger={!!squad && !!nick} notReady={!squad || !nick} to="door/delete#sent">
            {t('Ask for my profile to be deleted')}
          </Btn>
          <Btn soft to="door/about">
            {t('Not now')}
          </Btn>
        </>
      }
    />
  )
}

/* ---------- the registry */
type Shot = { device: string; theme: 'dark' | 'light'; id: string }
const ev = (...x: string[]): Shot[] =>
  x.map((q) => {
    const [device, theme, id] = q.split(' ')
    return { device, theme: theme as Shot['theme'], id }
  })
const st = (id: string, name: string, params: any = { is: id }, reg?: string[]) => ({
  id,
  name,
  params,
  ...(reg ? { reg } : {}),
})
const SEC = 'Getting in',
  SEC2 = 'Joining a squad',
  SEC3 = 'Inviting people'

const screens: Screen[] = [
  {
    id: 'welcome',
    title: 'First open',
    section: SEC,
    status: 'changed',
    kind: 'full',
    states: [
      st('first', 'First open', { at: 0 }),
      st('night', 'What it does: the night', { at: 1 }),
      st('draw', 'What it does: the draw', { at: 2 }),
      st('chat', 'What it does: the chat', { at: 3 }),
      st('table', 'What it does: the table', { at: 4 }),
      st('cup', 'What it does: the Cup', { at: 5 }),
      st('offline', 'No connection', { offline: true }),
    ],
    render: (p) => <Welcome key={JSON.stringify(p)} {...p} />,
    why: 'The first thing you see is a court with four people on it, one line, and two clear choices. The feature list is gone. Press the court and it acts out each part instead.',
    build: {
      all: 'One full page. Order on arrival: court lands (550 ms), headline rises, ball keeps bouncing until the first touch. Six beats, switched by hand and never automatically. Remember the beat for this visit only. “Start a squad” is the one filled button. Self-hosted servers show “Your own server” instead.',
      web: 'Replaces the opening of Landing.tsx when somebody comes to use the app. The marketing site keeps its own page and links here. On desktop the beats are named buttons under the court. Left and right arrow keys move along when the group has focus.',
    },
    motion: ['Court lands', 'Ball bounce', 'Drop in', 'Headline rise'],
    before: ev(
      'iphone light 01-welcome',
      'droid light 01-welcome',
      'ipad light 01-welcome',
      'iphone dark 02-tour',
      'web-phone light 01-welcome',
      'web-desktop dark 01-welcome',
    ),
  },
  {
    id: 'launch',
    title: 'Opening the app',
    section: SEC,
    status: 'changed',
    kind: 'full',
    states: [
      st('finding', 'Finding your squad'),
      st('slow', 'Taking a while'),
      st('offline', 'No signal, saved night'),
      st('broken', 'Couldn’t open'),
    ],
    render: (p) => <Launch key={p.is} is={p.is ?? 'finding'} />,
    why: 'A bouncing ball on a dark court replaces a blank wait. If it fails you get the saved night or a clear next step, never a spinner that goes nowhere.',
    build: {
      all: 'Show nothing for the first 200 ms, then the ball. After 4 seconds add the “still looking” line and the saved-night button. After 12 seconds or an error, show the failed state. Keep any link that opened the app and carry on with it after a retry.',
      web: 'boot.js paints the dark background and wordmark before React. Root.tsx and offline.ts supply the saved night.',
    },
    motion: ['Ball bounce'],
    before: ev('web-phone dark 01-waiting', 'iphone dark 89-saved'),
  },
  {
    id: 'door/options',
    title: 'Before you start',
    section: SEC,
    status: 'changed',
    kind: 'sheet',
    states: [st('cloud', 'On Padel Riot Cloud', {}), st('host', 'On your own server', { host: true })],
    render: (p) => <Options {...p} />,
    why: 'Everything that isn’t starting or joining lives behind one button. Appearance gains Automatic, which follows the phone and used to disappear the moment you pressed the switch.',
    build: {
      all: 'Three-way appearance: match the device (default), day, night. Applies at once and is saved on the device.',
      web: 'Theme.tsx and boot.js. On desktop Language, Appearance and Help are in the header, so this opens from Appearance.',
    },
    before: ev('iphone light 01-welcome', 'web-phone light 01-welcome'),
  },
  {
    id: 'door/language',
    title: 'Language',
    section: SEC,
    status: 'changed',
    kind: 'sheet',
    states: [st('pick', 'Choose', {}), st('failed', 'Download failed', { failed: true })],
    render: (p) => <Language {...p} />,
    why: 'All ten languages fit on one sheet, in their own names. If one doesn’t download, choosing it again works.',
    build: {
      all: 'Autonyms only, each marked with its own language for screen readers. Choosing one closes the sheet and leaves anything typed alone.',
      web: 'language.tsx. Clear the failed import before trying again; today the second press does nothing until you reload.',
    },
    before: ev('iphone dark 05-language', 'web-phone light 05-language', 'web-desktop light 81-lang'),
  },
  {
    id: 'door/server',
    title: 'Choose a server',
    section: SEC,
    status: 'changed',
    kind: 'sheet',
    only: ['ios', 'android'],
    states: [
      st('pick', 'Two choices', {}),
      st('typing', 'Checking the address', { is: 'busy' }),
      st('failed', 'Nothing there'),
      st('old', 'Server too old'),
      st('found', 'Found it'),
    ],
    render: (p) => <Servers key={p.is} {...p} />,
    why: 'Most people should never think about servers, so it starts from the one they’re on. Your own server is one more press, and it says what happens to your other squads.',
    build: {
      all: 'Accept an address, an invite or a setup link in the same field and take the address from it. HTTPS only. Keep the old server until the new one answers. Each server keeps its own sign-ins.',
    },
    before: ev(
      'iphone dark 06-server',
      'droid dark 06-server',
      'iphone light 06-switch',
      'iphone light 06-protocol',
    ),
  },
  {
    id: 'door/elsewhere',
    title: 'Invite for another server',
    section: SEC,
    status: 'changed',
    kind: 'sheet',
    only: ['ios', 'android'],
    render: () => <Elsewhere />,
    why: 'It shows where you are and where the invite is, side by side, before anything switches.',
    build: {
      all: 'Never switch without the press. Hold the invite in memory until the switch finishes, then open it. If the server doesn’t answer, use the failed state in Choose a server.',
    },
    before: ev('iphone dark 04-wrong-server', 'droid light 04-wrong-server'),
  },

  {
    id: 'start',
    title: 'Start a squad',
    section: SEC,
    status: 'changed',
    kind: 'page',
    states: [
      st('empty', 'Empty', {}),
      st('typed', 'Names typed', { squad: CLUB, nick: 'Maya', full: FULL.maya }),
      st('long', 'A long name', { squad: CLUB, nick: '', full: 'Christopher Wood' }),
      st('busy', 'Starting', { squad: CLUB, nick: 'Maya', full: FULL.maya, busy: true }),
      st('failed', 'Couldn’t start it', { squad: CLUB, nick: 'Maya', full: FULL.maya, err: 'failed' }),
      st('host', 'On your own server', { host: true, squad: CLUB, nick: 'Maya', full: FULL.maya }),
    ],
    render: (p) => <Start key={JSON.stringify(p)} {...p} />,
    why: 'Your squad, your name and what they shout. One button. The squad’s name is painted on the court as you type it and your coin lands in the corner, so the payoff comes before you press anything. The price is one plain line under the form.',
    build: {
      all: 'Paint the name live: split it over the two halves, one word a line, sized to fit. Squad name 42 characters, your name 22, court name 6 letters, all one line. The court name copies your first name until you touch it. Send once; a retry must not make a second squad. Photo, venue and settings all come later.',
      web: 'Setup.tsx. ClubPass becomes the court. Enter submits. Carry the proposed name privately to Cloud, put it in the field and keep the draft on refresh. Never pass a name to analytics. Keep older squad links working. The name is CSS matrix3d text, hidden from screen readers because the field already says it.',
    },
    motion: ['Paint the name', 'Drop in'],
    before: ev(
      'iphone dark 03-create',
      'droid light 03-create',
      'web-phone light 03-create',
      'web-desktop light 03-create',
      'web-phone dark 03-create-self',
    ),
  },
  {
    id: 'start/done',
    title: 'Your squad, filling up',
    section: SEC,
    status: 'changed',
    kind: 'page',
    states: [st('one', 'Just you'), st('two', 'Second player'), st('four', 'Enough for a match')],
    render: (p) => <Yours key={JSON.stringify(p)} {...p} />,
    why: 'A new squad is a court with three empty places, not an empty dashboard. Each person who joins drops on to it, and four of you makes a match.',
    build: {
      all: 'Shown until there are four players or the organiser presses Later; Home takes over after that. Count people properly: 1 player, 2 players. Saving the private link stays in the list until it’s done.',
      web: 'Replaces the step cards in Setup.tsx and Finish.tsx. Same live update from the squad feed.',
    },
    motion: ['Drop in'],
    before: ev(
      'iphone light 80-empty',
      'iphone light 10-fresh',
      'web-phone light 10-empty',
      'web-desktop light 10-empty',
    ),
  },
  {
    id: 'start/key',
    title: 'Save your way back in',
    section: SEC,
    status: 'changed',
    kind: 'sheet',
    states: [
      st('fresh', 'Not saved yet'),
      st('saved', 'Saved'),
      st('gone', 'Shown once already'),
      st('player', 'For a player', { player: true }),
    ],
    render: (p) => <Key key={JSON.stringify(p)} {...p} />,
    why: 'It says plainly why this matters, then does it in one press. The link itself is never on screen.',
    build: {
      all: 'Keep the link in memory only. Never log it, show it or put it in analytics. Mark as saved once the share or download finishes. “Remind me tomorrow” sets one local reminder.',
      web: 'SquadAccess.tsx. Download a small text file; copy is the second way.',
    },
    motion: ['Stamp'],
    before: ev('iphone dark 82-recovery', 'web-phone light 82-recovery'),
  },
  {
    id: 'start/finish',
    title: 'House rules',
    section: SEC,
    status: 'changed',
    kind: 'page',
    states: [
      st('cloud', 'Cloud squad', {}),
      st('host', 'Own server, with a player limit', { host: true }),
      st('photos', 'Turning photos off', { warn: true }),
    ],
    render: (p) => <Finish key={JSON.stringify(p)} {...p} />,
    why: 'The leftover settings fit on one short page and nothing depends on them. Turning photos off says what gets deleted.',
    build: {
      all: 'Venue up to 80 characters. Time zone starts from the phone. Player limit only on your own server. Save everything together, and keep what was typed if it fails.',
      web: 'Finish.tsx and SettingsFields.tsx. TimeZone.tsx supplies the list.',
    },
    before: ev('iphone dark 82-native-settings', 'iphone light 82-new-options'),
  },

  {
    id: 'squads',
    title: 'Your squads',
    section: SEC2,
    status: 'changed',
    kind: 'page',
    states: [
      st('several', 'Two squads'),
      st('waiting', 'One still waiting'),
      st('one', 'One squad'),
      st('elsewhere', 'More on another server', undefined),
      st('none', 'None on this device'),
    ],
    render: (p) => <Lobby key={p.is} {...p} />,
    why: 'Each squad is its own big court in its own colour, with the next night on it. You can tell them apart before you’ve read the name.',
    build: {
      all: 'The next night on each court is new: save it on the device whenever that squad opens, and leave the line out when there’s nothing saved. Waiting requests sit with the squads, not below them. If this device has squads on another server, say how many and where, even when there are none here.',
      web: 'Lobby.tsx. Three across on desktop. Each court is one link.',
    },
    before: ev(
      'iphone dark 04-squad-list',
      'web-phone light 04-squad-list',
      'web-desktop light 04-squad-list',
    ),
  },
  {
    id: 'join/paste',
    title: 'Got a link',
    section: SEC2,
    status: 'changed',
    kind: 'page',
    states: [
      st('empty', 'Empty'),
      st('device', 'It’s a device link'),
      st('bad', 'No link in that'),
      st('before', 'I’ve played here before', { is: 'before' }),
    ],
    render: (p) => <Paste key={p.is} {...p} />,
    why: 'One box takes any kind of link, even with the whole message round it. Coming back has its own clear way in, so nobody ends up on the table twice.',
    build: {
      all: 'Find the link inside whatever was pasted, work out what it is, and go straight there. Clear the box as soon as it’s recognised. Never save it.',
      web: 'Joining.tsx and Lobby.tsx. A paste into the box opens it at once; the button is for people who type.',
    },
    before: ev(
      'iphone dark 04-join',
      'droid light 04-join',
      'web-phone light 04-join',
      'web-desktop light 04-recovery-help',
    ),
  },
  {
    id: 'join',
    title: 'The invitation',
    section: SEC2,
    status: 'changed',
    kind: 'full',
    states: [
      st('open', 'Alba opens it'),
      st('typing', 'Name typed'),
      st('plain', 'Photos off'),
      st('first', 'Only the organiser so far'),
      st('checking', 'Checking', { is: 'checking' }),
      st('short', 'A name too long to shout', { is: 'short' }),
      st('long', 'Court name’s too long', { is: 'long' }),
      st('same', 'Same full name', { is: 'same' }),
      st('taken', 'Court name’s taken', { is: 'taken' }),
      st('busy', 'Asking'),
      st('full', 'Squad’s full', { is: 'full' }),
      st('expired', 'Expired or replaced', { is: 'expired' }),
      st('offline', 'Lost signal'),
      st('already', 'Already in'),
    ],
    render: (p) => <Join key={p.is} is={p.is} />,
    why: '“Maya wants you in.” Their court, their faces, the day of the next match, and you standing at the gate. Two boxes, and the second fills itself in. Type your name and your coin turns up.',
    build: {
      all: 'Show nothing about the squad until the invite checks out. Then: organiser, squad, player count and weekday only, never the time or place. Faces have no names and only show when photos are on. The invite survives a reload, a server switch and an install. Disable the button after one press. On Cloud, say the same price here as when you start a squad, and open “How passes work” at the price. Promise a free month only if this person gets one. On your own server, leave the money out. If the squad’s full, say so before they type anything.',
      web: 'Joining.tsx. No 3D or video here: the court is one image of about 60 KB. Focus the name field on desktop only, so phones don’t open with the keyboard up.',
    },
    motion: ['Drop in', 'Knock'],
    before: ev(
      'iphone light 04-invite-preview',
      'droid dark 04-invite-preview',
      'ipad light 04-invite-preview',
      'web-phone light 04-invite-preview',
      'web-desktop light 04-invite-preview',
      'web-phone dark 04-duplicate',
      'web-phone dark 04-invalid',
    ),
  },
  {
    id: 'join/waiting',
    title: 'At the gate',
    section: SEC2,
    status: 'changed',
    kind: 'full',
    states: [
      st('asked', 'Just asked'),
      st('ready', 'Coin made'),
      st('permission', 'Phone asks about alerts', { is: 'permission' }),
      st('on', 'Alert on', { is: 'on' }),
      st('blocked', 'Alerts blocked', { is: 'blocked' }),
      st('none', 'Server has no alerts', { is: 'none' }),
      st('check', 'Check number', { is: 'check' }),
      st('withdraw', 'Taking it back'),
    ],
    render: (p) => <Waiting key={p.is} is={p.is} />,
    why: 'You can see where you are: outside the court, with everyone else on it. It always tells you how you’ll find out, whichever way alerts turn out.',
    build: {
      all: 'Listen for the answer while it’s open and check on every return to the app. Approval plays You’re in at once. The number stays hidden until Show it, and hides again when the app goes to the background. One alert only, separate from match alerts.',
      web: 'Waiting.tsx and browserAlerts.ts. On iPhone Safari, where web alerts need the home screen, the button opens the install guide.',
    },
    motion: ['Knock'],
    before: ev(
      'iphone light 04-waiting',
      'droid dark 04-waiting',
      'ipad light 04-waiting',
      'web-phone light 04-waiting',
      'web-phone light 04-wait-check',
      'web-desktop light 04-waiting',
    ),
  },
  {
    id: 'door/coin',
    title: 'Make your coin',
    section: SEC2,
    status: 'changed',
    kind: 'full',
    states: [
      st('start', 'Starting with an initial'),
      st('crop', 'Moving the photo'),
      st('done', 'Photo, colour and phrase'),
      st('long', 'Phrase too long'),
      st('nophotos', 'Squad has photos off'),
      st('failed', 'Photo wouldn’t load'),
      st('saved', 'Saved'),
    ],
    render: (p) => <CoinEditor key={p.is} is={p.is} />,
    why: 'Your coin is you everywhere in the app, so making it gets the whole screen, in your colour. Photo or initial, sixteen colours, and a catchphrase that appears as you type it. Choosing your own colour is new.',
    build: {
      all: 'The photo is cropped to a circle, square source, saved at 180 px. Drag and zoom stay inside the edges. Phrase: up to two words and ten characters. New data: a colour chosen by the player, held from the request and kept after approval, and refused if somebody else in the squad has it. Without it, hide the colour row and show the colour they’ll get.',
      web: 'Photo.tsx, thumbnail.ts and Catchphrases.tsx share this one editor. Arrow keys move the photo, the slider zooms.',
    },
    motion: ['Colour splash'],
    before: ev('droid light 08-photo', 'ipad dark 08-photo', 'web-phone light 04-waiting'),
  },
  {
    id: 'join/in',
    title: 'You’re in',
    section: SEC2,
    status: 'changed',
    kind: 'full',
    states: [
      st('live', 'Let in while you watch'),
      st('later', 'Let in while you were away'),
      st('quiet', 'Nothing booked'),
    ],
    render: (p) => <Arrival key={p.is} mine is={p.is ?? 'live'} />,
    why: 'The best moment in the app for a new player. The gate opens, you hop on to the court, the screen turns your colour, and the first question is whether you’re in on Thursday.',
    build: {
      all: 'Plays once per squad, about 3 seconds, skippable. Order: hold at the gate 900 ms, hop 1,050 ms, land, splash the player’s colour from the landing point, phrase pops up 850 ms later. Then the next match, if there is one. Reduced motion shows the last frame. Mark it seen when it lands, not when it’s closed.',
      web: 'New step between Waiting.tsx and Home.tsx. Web Animations API; vibrate only where supported. Move focus to the headline when it lands.',
    },
    motion: ['Knock', 'Hop on', 'Colour splash', 'Phrase pop'],
    before: ev('iphone dark 08-welcome', 'droid light 08-welcome', 'ipad dark 08-welcome'),
  },

  {
    id: 'invite',
    title: 'Invite players',
    section: SEC3,
    status: 'changed',
    kind: 'page',
    states: [
      st('ready', 'Invite ready'),
      st('none', 'No invite yet'),
      st('busy', 'Making one'),
      st('fresh', 'Just made'),
      st('first', 'First invite, 1 player'),
      st('copied', 'Copied'),
      st('full', 'Squad’s full'),
      st('demo', 'In the demo'),
    ],
    render: (p) => <Invite key={p.is} is={p.is} />,
    why: 'The invite is a ticket that shows exactly what your friend will see. The rules are down to one line, because the ticket carries the rest.',
    build: {
      all: 'One live invite per squad, 48 hours, organiser only. Making one and sending it are the same page. Everything on the ticket comes from the same preview the friend gets. Say 1 player, not 1 players.',
      web: 'InviteTools.tsx. navigator.share on phones, copy first on desktop. The waiting list sits beside the ticket on wide screens.',
    },
    motion: ['Ticket lands'],
    before: ev(
      'web-phone light 84-generated',
      'web-desktop light 84-generated',
      'iphone dark 84-share',
      'web-phone light 84-invite',
      'web-phone light 84-invite-empty',
      'web-phone light 84-invite-demo',
    ),
  },
  {
    id: 'invite/send',
    title: 'Send the invite',
    section: SEC3,
    status: 'changed',
    kind: 'sheet',
    render: () => <Send />,
    why: 'You see the message and its picture as they’ll look in the chat, before you send them.',
    build: {
      all: 'The public preview card never names the squad or anyone in it. The squad’s name is only in the message the organiser chooses to send.',
      web: 'server/invite-card.ts serves the picture, public/invite-preview.png. It has no words, so one picture works in every language.',
    },
    before: ev('iphone light 84-share', 'web-phone light 84-generated'),
  },
  {
    id: 'invite/qr',
    title: 'Show a code',
    section: SEC3,
    status: 'proposed',
    kind: 'full',
    render: () => <QrPage />,
    why: 'For the person standing next to you at the court. Hold up your phone, they scan it, you let them in.',
    build: {
      all: 'New. It holds the same link as the ticket and stops working with it. Draw it on the device; never ask an outside service for it. Error correction H so the racket can sit in the middle.',
      web: 'Small local encoder, loaded only on this page. Escape closes it.',
    },
    before: ev('web-phone light 84-generated'),
  },
  {
    id: 'invite/replace',
    title: 'Swap for a new link',
    section: SEC3,
    status: 'changed',
    kind: 'dialog',
    render: () => {
      const t = useT()
      return (
        <Invite
          over={
            <Alert
              title={t('Swap this link for a new one?')}
              acts={
                <>
                  <Btn danger to="invite#fresh">
                    {t('Stop the old link')}
                  </Btn>
                  <Btn soft to="invite">
                    {t('Keep this one')}
                  </Btn>
                </>
              }
            >
              {t(
                'Anyone who hasn’t opened the old one yet will need the new one. Indi keeps their place at the gate.',
              )}
            </Alert>
          }
        />
      )
    },
    why: 'It says who it affects and who it doesn’t. The button names what stops.',
    build: {
      all: 'Web has this today; add it to the apps. If the swap fails, the old link still works, so say that.',
      web: 'InviteTools.tsx. Focus starts on Keep this one.',
    },
    before: ev('web-phone light 84-replace', 'web-desktop light 84-replace'),
  },
  {
    id: 'invite/cancel',
    title: 'Cancel the invite',
    section: SEC3,
    status: 'changed',
    kind: 'dialog',
    render: () => {
      const t = useT()
      return (
        <Invite
          over={
            <Alert
              title={t('Cancel the invite?')}
              acts={
                <>
                  <Btn danger to="invite#none">
                    {t('Cancel it and turn Indi away')}
                  </Btn>
                  <Btn soft to="requests">
                    {t('Look at Indi first')}
                  </Btn>
                  <Btn soft to="invite">
                    {t('Keep the invite')}
                  </Btn>
                </>
              }
            >
              {t(
                'The link stops working for everyone, and Indi’s request goes too. You can make another whenever you like.',
              )}
            </Alert>
          }
        />
      )
    },
    why: 'Cancelling also throws out anyone waiting. Now it says who, by name, and offers to let you look at them first.',
    build: {
      all: 'List up to three names, then a count. With nobody waiting, drop the middle button and shorten the text.',
      web: 'InviteTools.tsx. The confirm button is orange, not lime.',
    },
    before: ev('web-phone light 84-cancel', 'web-desktop light 84-cancel'),
  },
  {
    id: 'requests',
    title: 'Who’s at the gate',
    section: SEC3,
    status: 'changed',
    kind: 'page',
    states: [
      st('one', 'One waiting'),
      st('two', 'Two waiting'),
      st('check', 'Checking who it is', { is: 'check' }),
      st('decline', 'Turning them away'),
      st('clash', 'Same name as a player'),
      st('full', 'No room'),
      st('gone', 'Ran out'),
      st('none', 'Nobody'),
    ],
    render: (p) => <Requests key={p.is} is={p.is} />,
    why: 'Maya sees people, not rows: they’re standing outside the court in the colour they’ll keep. Letting one in takes a single press.',
    build: {
      all: 'Opens from the notification, the inbox and Home. Oldest first. Show the time left. The check number stays hidden until Show it. Two organiser devices can answer at once, so if it’s already been answered, say so and refresh.',
      web: 'Organiser.tsx. On desktop it opens beside the squad.',
    },
    motion: ['Knock'],
    before: ev(
      'iphone dark 84-requests',
      'droid light 84-requests',
      'web-phone dark 84-requests',
      'web-desktop light 84-requests',
      'web-phone light 84-verify',
      'iphone light 84-verify',
    ),
  },
  {
    id: 'requests/in',
    title: 'They’re in',
    section: SEC3,
    status: 'proposed',
    kind: 'full',
    states: [st('alba', 'Alba’s in', { who: 'alba' }), st('indi', 'Indi’s in', { who: 'indi' })],
    render: (p) => <Arrival key={p.who} who={p.who ?? 'alba'} />,
    why: 'Maya gets the moment too. Press Let in and Alba hops the gate and lands on the court, at the same second Alba sees it.',
    build: {
      all: 'Starts only after the server says yes. If it says no, stay on the request and say why. Same timing as You’re in. The next person waiting is the next button.',
      web: 'Overlay from Organiser.tsx. Escape or Skip ends it; focus goes to the headline.',
    },
    motion: ['Hop on', 'Colour splash', 'Phrase pop'],
    before: ev('web-phone dark 84-requests', 'iphone dark 84-requests'),
  },

  {
    id: 'tour',
    title: 'How it works',
    section: SEC2,
    status: 'changed',
    kind: 'full',
    states: TOUR.map((x, i) => st('p' + (i + 1), x.h, { at: i })),
    render: (p) => <Tour key={p.at} at={p.at} />,
    why: 'One night on one court, in seven goes. Each part changes the court instead of adding a paragraph. It never starts by itself.',
    build: {
      all: 'Start paused. Play moves on every 6 seconds. Pause when the app loses focus or a screen reader is on. New to the apps, where today there’s only a row of icons.',
      web: 'Replaces the stories in Welcome.tsx and stories.css. Left and right arrows, space to play or pause, Escape to leave.',
    },
    motion: ['Drop in', 'Headline rise'],
    before: ev(
      'web-phone dark 08-stories',
      'web-phone dark 08-story-2',
      'web-phone dark 08-story-4',
      'web-phone dark 08-story-7',
      'iphone dark 02-tour',
    ),
  },
  {
    id: 'demo',
    title: 'The demo',
    section: SEC,
    status: 'changed',
    kind: 'page',
    states: [
      st('home', 'Look round'),
      st('options', 'Change who you are and how many', { is: 'options' }),
      st('reset', 'Start again', { is: 'reset' }),
      st('leave', 'Leaving', { is: 'leave' }),
    ],
    render: (p) => <Demo key={p.is} {...p} />,
    why: 'The demo now opens on six things worth trying instead of leaving you to find them. One dark strip always says it’s a demo, who you are and how to leave.',
    build: {
      all: 'The strip stays at the top of every demo page. Everything runs on the device and nothing is sent. The full reply, scoring and approval flows must work in here; today the apps hide them.',
      web: 'Demo.tsx. On desktop the options open as a side panel.',
    },
    before: ev(
      'web-phone light 10-home',
      'web-phone light 80-squad',
      'web-phone light 01-reset',
      'web-desktop light 10-home',
    ),
  },
  {
    id: 'install',
    title: 'Put it on your phone',
    section: SEC,
    status: 'changed',
    kind: 'page',
    only: ['web'],
    states: [
      st('iphone', 'iPhone, Safari'),
      st('android', 'Android'),
      st('desktop', 'Chrome or Edge on a computer'),
      st('mac', 'Safari on a Mac'),
      st('inside', 'Inside another app'),
      st('done', 'Installed'),
    ],
    render: (p) => <Install key={p.is} is={p.is ?? 'iphone'} />,
    why: 'Three steps with the actual buttons drawn next to them, for the browser you’re in. An iPhone needs a device link afterwards, so it says that before you’re stuck.',
    build: {
      web: 'InstallGuide.tsx and installPrompt.ts. Work out the browser and show only that guide. Use the browser’s own install prompt where there is one. Offer it once, after a first reply. When the apps are in the stores, phones should be offered those first.',
    },
    motion: ['Icon lands'],
    before: ev(
      'web-phone light 01-install-ios',
      'web-phone light 01-install-android',
      'web-tablet light 01-install-ios',
    ),
  },
  {
    id: 'door/link',
    title: 'Add this device',
    section: SEC2,
    status: 'changed',
    kind: 'page',
    states: [
      st('ask', 'Is this yours?'),
      st('plain', 'Without the name'),
      st('busy', 'Signing in'),
      st('used', 'Used or run out'),
      st('limit', 'Eight devices already'),
      st('done', 'Done'),
    ],
    render: (p) => <LinkDevice key={p.is} is={p.is} />,
    why: 'It shows the two devices and whose profile it is, and says what won’t happen: there won’t be two of you.',
    build: {
      all: 'Showing the name and squad is new and needs the server to return them for a valid link. Until then use the plain version. Ten minutes, one use, eight devices. Works for one squad.',
      web: 'PlayerLink.tsx and Devices.tsx. Take the link out of the address bar as soon as it’s read.',
    },
    before: ev(
      'iphone dark 04-use-device',
      'droid light 04-use-device',
      'web-phone light 04-use-device',
      'web-desktop light 04-use-device',
    ),
  },
  {
    id: 'recover',
    title: 'Is this you?',
    section: SEC2,
    status: 'changed',
    kind: 'page',
    states: [
      st('ask', 'A player'),
      st('organiser', 'The organiser'),
      st('checking', 'Checking'),
      st('old', 'Old link'),
      st('offline', 'Couldn’t check'),
      st('done', 'Back in'),
    ],
    render: (p) => <Recover key={p.is} is={p.is} />,
    why: 'You see your own face and squad before anything happens, and the box says “This is my profile”. The iPhone asked players to confirm they owned the squad.',
    build: {
      all: 'Check the link first and show the name and squad it returns. Say what gets signed out before the press. For the organiser, also say the invite and requests are cleared. Afterwards push saving the new link.',
      web: 'SquadAccess.tsx. Keep today’s name and squad, change the words.',
    },
    before: ev(
      'iphone dark 04-recovery-confirm',
      'droid light 04-recovery-confirm',
      'web-phone dark 04-recovery-confirm',
      'web-desktop light 04-recovery-confirm',
    ),
  },
  {
    id: 'door/ended',
    title: 'Not signed in any more',
    section: SEC2,
    status: 'changed',
    kind: 'full',
    states: [
      st('out', 'Signed out'),
      st('declined', 'Request closed'),
      st('expired', 'Request ran out'),
    ],
    render: (p) => <Ended key={p.is} is={p.is} />,
    why: 'It says what happened as far as we know, what to do next, and which squads still work. An alert with only OK on it did none of that.',
    build: {
      all: 'Clear that squad’s saved data before showing this. The server doesn’t say who closed a request, so the words don’t guess. A joke would be wrong here.',
      web: 'Root.tsx for a refused session, Waiting.tsx for requests.',
    },
    before: ev(
      'iphone dark 89-removed',
      'droid light 89-removed',
      'web-phone light 89-access',
      'web-phone light 89-unavailable',
    ),
  },

  {
    id: 'host',
    title: 'Your own server',
    section: SEC,
    status: 'changed',
    kind: 'full',
    states: [st('fresh', 'New server'), st('ready', 'Already has a squad')],
    render: (p) => <Host key={p.is} is={p.is} />,
    why: 'An empty court means it’s new. “Members only” means it isn’t. Both show the server’s address so you know where you are.',
    build: {
      all: 'Pick the state from the server’s setup status. Never show the squad’s name to someone who hasn’t been let in.',
      web: 'Hosting.tsx and Lobby.tsx on self-hosted builds.',
    },
    motion: ['Ball bounce'],
    before: ev(
      'iphone dark 01-host-welcome',
      'web-phone light 04-host-return',
      'web-desktop light 04-host-return',
    ),
  },
  {
    id: 'host/code',
    title: 'Setup code',
    section: SEC,
    status: 'changed',
    kind: 'page',
    states: [
      st('empty', 'Enter it'),
      st('wrong', 'Wrong code'),
      st('lost', 'Lost the code', { is: 'lost' }),
      st('used', 'Already used'),
    ],
    render: (p) => <Code key={p.is} is={p.is} />,
    why: 'One hidden field and a sentence about where the code came from. Help for a lost code is split by how you installed it.',
    build: {
      all: 'Hidden by default, with a Show it button. Never save it or put it in an address. Lost-code help is browser only.',
      web: 'SetupCode.tsx.',
    },
    before: ev(
      'iphone dark 01-host-setup',
      'droid light 01-host-setup',
      'web-phone light 01-host-setup',
      'web-phone light 01-host-lost',
    ),
  },
  {
    id: 'host/trouble',
    title: 'Server needs attention',
    section: SEC,
    status: 'changed',
    kind: 'page',
    only: ['web'],
    states: [
      st('database', 'No database'),
      st('wrong', 'Somebody else’s database'),
      st('unavailable', 'Database not answering'),
      st('missing', 'No setup code'),
    ],
    render: (p) => <Trouble key={p.is} is={p.is ?? 'database'} />,
    why: 'Each fault gets its own three steps. Players who land here are told it isn’t their job.',
    build: {
      web: 'Hosting.tsx, from the server’s setup status. Never tell anyone to wipe a database. Check again re-reads the status without a full reload.',
    },
    before: ev(
      'web-phone light 01-database',
      'web-phone light 01-wrong-database',
      'web-phone light 01-unavailable',
      'web-phone light 01-missing',
      'web-desktop light 01-database',
    ),
  },
  {
    id: 'host/install',
    title: 'Run it yourself',
    section: SEC,
    status: 'changed',
    kind: 'page',
    only: ['web'],
    states: [st('browser', 'In the browser'), st('desktop', 'On a computer')],
    render: (p) => <InstallHost key={p.is} is={p.is} />,
    why: 'Two ways to do it, three steps each. You can practise the whole thing first.',
    build: {
      web: 'Hosting.tsx, HostUpdate.tsx and the installer page. The code is made in the browser, shown on press, and never sent anywhere. Warn before leaving if it hasn’t been saved. The website has its own page for this, at padelriot.app/#install: Cloud first, then your own server and Cloudflare side by side, four coached steps each. No court: that belongs to the squads we host. It lives in src/website/setup.',
    },
    before: ev('web-phone light 03-installer', 'web-desktop light 03-installer'),
  },
  {
    id: 'host/practice',
    title: 'Practice run',
    section: SEC,
    status: 'changed',
    kind: 'page',
    only: ['web'],
    states: [
      st('name', '1. Name it'),
      st('key', '2. Save the link'),
      st('invite', '3. Send an invite'),
      st('knock', '4. Somebody asks'),
      st('in', 'Let them in'),
    ],
    render: (p) => <PracticeRun key={p.is} is={p.is} />,
    why: 'The practice uses the real screens with a strip saying it isn’t real, so there’s nothing new to learn when you do it properly.',
    build: {
      web: 'Reuse the live components with made-up data. Nothing is saved or sent. The strip stays on every step.',
    },
    motion: ['Hop on'],
    before: ev(
      'web-phone light 03-practice',
      'web-phone light 03-practice-saved',
      'web-phone light 03-practice-invites',
      'web-phone light 03-practice-pending',
      'web-phone light 03-practice-approved',
      'web-desktop light 03-practice',
    ),
  },

  {
    id: 'door/about',
    title: 'Who can see what',
    section: SEC2,
    status: 'changed',
    kind: 'page',
    states: [st('cloud', 'Padel Riot Cloud', {}), st('host', 'Your own server', { host: true })],
    render: (p) => <About {...p} />,
    why: 'Three plain answers first: your squad, someone with an invite, everybody else. The full policy is one press away.',
    build: {
      all: 'These three lines are the promise, so they must match the server’s rules. On your own server, link to whoever runs it instead of our policies.',
      web: 'Safety.tsx and the privacy page. Works without JavaScript.',
    },
    before: ev(
      'web-phone light 07-privacy',
      'iphone dark 07-entrance-links',
      'web-desktop light 07-privacy',
    ),
  },
  {
    id: 'door/help',
    title: 'Help without signing in',
    section: SEC2,
    status: 'changed',
    kind: 'page',
    states: [
      st('new', 'Ask something'),
      st('sent', 'Sent'),
      st('look', 'See the answer', { is: 'look' }),
      st('bad', 'Code doesn’t work', { is: 'bad' }),
      st('reply', 'The answer', { is: 'reply' }),
    ],
    render: (p) => <Help key={p.is} is={p.is} />,
    why: 'Asking and reading the answer are on one page. The private code gets its own screen, because losing it means losing the answer.',
    build: {
      all: 'Cloud only. No email address anywhere. The code stays hidden and copies in one press. Ask before leaving if it hasn’t been copied.',
      web: 'The help page and server cases. Clear the code from the page when it’s closed.',
    },
    before: ev(
      'web-phone light 07-help',
      'web-phone light 07-help-reply',
      'web-desktop light 07-help',
      'iphone dark 07-support',
    ),
  },
  {
    id: 'door/delete',
    title: 'Delete my profile, from outside',
    section: SEC2,
    status: 'changed',
    kind: 'page',
    only: ['web'],
    states: [st('ask', 'Ask us'), st('sent', 'Asked')],
    render: (p) => <Delete key={p.is} is={p.is} />,
    why: 'The quick way comes first, for people who can still get in. What goes and what stays is listed before you ask.',
    build: {
      web: 'The deletion page. It creates a help case with this topic and gives a private code. Sending it deletes nothing, and both screens say so. This is the address to give the app stores.',
    },
    before: ev(
      'web-phone light 07-delete-help',
      'web-phone light 07-delete-help-form',
      'web-desktop light 07-delete-help',
    ),
  },
]

const shot = (q: string) => ev(q)[0]

const step = (screen: string, does: string, reg?: string[]) => {
  const [a, b] = screen.split('#')
  return { screen: a, ...(b ? { state: b } : {}), does, ...(reg ? { reg } : {}) }
}
const edge = (when: string, screen: string, then: string) => {
  const [a, b] = screen.split('#')
  return { when, screen: a, ...(b ? { state: b } : {}), then }
}
const journeys: Journey[] = [
  {
    id: 'door-start',
    title: 'Set a squad up',
    who: 'Maya, starting The Thursday Club',
    goal: 'A named squad, a way back in and an invite',
    steps: [
      step('welcome#first', 'Opens the app. The court lands, the ball bounces. Presses Start a squad.'),
      step('start#empty', 'Types the squad’s name and watches it get painted.'),
      step('start#typed', 'Adds a name and a court name, sees the coin land, and starts the squad.'),
      step('start/done#one', 'One player, three empty places. Presses Put your mates on it.'),
      step('invite#first', 'Checks the ticket and sends it to the group chat.'),
      step('invite/send', 'Sees the message as it’ll look, then picks where to send it.'),
      step('start/key#fresh', 'Saves the private link when reminded.'),
      step('start/finish#cloud', 'Sets the usual court and the house rules.'),
    ],
    edges: [
      edge(
        'It doesn’t go through',
        'start#failed',
        'Nothing was made. Both names are still there to try again.',
      ),
      edge(
        'Maya’s offline',
        'welcome#offline',
        'The demo still works. Starting a squad waits for a connection.',
      ),
      edge(
        'Maya closes the private link before saving it',
        'start/key#gone',
        'It can’t be shown again, so they make a new one.',
      ),
      edge(
        'Maya turns photos off',
        'start/finish#photos',
        'It says everybody’s photo will be deleted before it happens.',
      ),
    ],
  },
  {
    id: 'door-join',
    title: 'Join from an invite',
    who: 'Alba, sent a link by Maya',
    goal: 'Get in, look like themselves, and answer for Thursday',
    steps: [
      step('join#checking', 'Opens the link from the group chat.'),
      step('join#open', 'Sees who’s asking, the squad and the faces.'),
      step('join#typing', 'Types “Alba”. Their coin turns up at the gate.'),
      step('join/waiting#asked', 'Waits outside the court.'),
      step('door/coin#crop', 'Adds a photo and moves it into place.'),
      step('door/coin#done', 'Chooses sand and “Tranquila.”'),
      step('join/waiting#permission', 'Asks to be told, and allows it.'),
      step('join/waiting#on', 'Puts the phone away.'),
      step('join/in#live', 'Hops on to the court. Says yes to Thursday.'),
      step('tour#p1', 'Has a look at how it all works.'),
    ],
    edges: [
      edge(
        'There’s already a Finn',
        'join#taken',
        'Choose another name, or say you’re that Finn and add this device.',
      ),
      edge('The squad’s full', 'join#full', 'It says so before they type anything, and who can fix it.'),
      edge(
        'The invite’s run out or been swapped',
        'join#expired',
        'Paste a new one, or come back as an existing player.',
      ),
      edge('Signal drops', 'join#offline', 'Nothing was sent. Try again keeps the invite.'),
      edge('Alba’s already in this squad', 'join#already', 'Straight through, no form.'),
      edge(
        'Alba says no to alerts',
        'join/waiting#blocked',
        'It says how to change that, and that opening the app works too.',
      ),
      edge(
        'The server can’t send alerts',
        'join/waiting#none',
        'It says to come back and that they’ll go straight in.',
      ),
      edge('Photos are off', 'join#plain', 'The court has the squad’s name and no faces.'),
      edge(
        'Maya never answers',
        'door/ended#expired',
        'After a day it says so and offers to ask again.',
      ),
      edge('Maya says no', 'door/ended#declined', 'It says the request is closed without guessing why.'),
      edge('Alba changes their mind', 'join/waiting#withdraw', 'Takes the request back.'),
      edge(
        'Let in while the app was closed',
        'join/in#later',
        'A shorter arrival plays on the next open.',
      ),
    ],
  },
  {
    id: 'door-approve',
    title: 'Let somebody in',
    who: 'Maya, the organiser',
    goal: 'Let in the right people and nobody else',
    steps: [
      step('requests#two', 'Opens the notification. Two people are at the gate.'),
      step('requests/in#alba', 'Lets Alba in and watches them land.'),
      step('requests#one', 'Isn’t sure about Indi.'),
      step('requests#check', 'Messages Indi and compares the number.'),
      step('requests/in#indi', 'It matches. Indi’s in.'),
    ],
    edges: [
      edge(
        'Maya doesn’t know them',
        'requests#decline',
        'Turns them away, and is told they can ask again while the link works.',
      ),
      edge('There’s already an Indi', 'requests#clash', 'Letting in is blocked, with what to ask for.'),
      edge('The squad’s full', 'requests#full', 'Make room first. Indi stays in the queue.'),
      edge(
        'Maya leaves it more than a day',
        'requests#gone',
        'The request has run out. The same link still works.',
      ),
      edge('Nobody’s asked', 'requests#none', 'Send the invite again.'),
    ],
  },
  {
    id: 'door-link',
    title: 'Look after the invite',
    who: 'Maya, the organiser',
    goal: 'Control who can ask to join',
    steps: [
      step('invite#none', 'Makes an invite.'),
      step('invite#fresh', 'The ticket lands.'),
      step('invite/qr', 'Shows the code to somebody at the court.'),
      step('invite/replace', 'It got forwarded too far, so swaps it.'),
      step('invite/cancel', 'Everybody’s in. Cancels it.'),
    ],
    edges: [
      edge('The squad’s full', 'invite#full', 'Make more room first.'),
      edge('It’s the demo', 'invite#demo', 'Invites need a real squad, so it offers to start one.'),
      edge(
        'Finn, who isn’t the organiser, wants to invite someone',
        'invite#none',
        'Finn doesn’t get this page. The Squad tab tells them to ask Maya.',
      ),
    ],
  },
  {
    id: 'door-squads',
    title: 'Two squads, one phone',
    who: 'Maya, also in Lunch Smashers',
    goal: 'Open the right one',
    steps: [
      step('launch#finding', 'Opens the app.'),
      step('squads#several', 'Presses the squad name, then picks a court.'),
    ],
    edges: [
      edge('One request is still open', 'squads#waiting', 'It’s in the list with who has to answer.'),
      edge('No signal', 'launch#offline', 'Thursday’s details are still there.'),
      edge('The server doesn’t answer', 'launch#broken', 'Try again, or open another squad.'),
    ],
  },
  {
    id: 'door-back',
    title: 'Come back on a new phone',
    who: 'Ruby, whose old phone went in the sea',
    goal: 'Be Ruby again, not a second Ruby',
    steps: [
      step('join/paste#before', 'Says they’ve played here before.'),
      step('join/paste#empty', 'Pastes the private link they saved.'),
      step('recover#ask', 'Sees their own coin and squad. Ticks “This is my profile”.'),
      step('recover#done', 'Back in, and signed out everywhere else.'),
      step('start/key#player', 'Saves the new link.'),
    ],
    edges: [
      edge('The link’s an old one', 'recover#old', 'Paste a newer one, or ask Maya to reconnect them.'),
      edge(
        'It’s Maya, the organiser',
        'recover#organiser',
        'It also says the invite and requests will be cleared.',
      ),
      edge('No signal', 'recover#offline', 'Nothing’s changed. The link still works.'),
      edge('Ruby never saved a link', 'door/help#new', 'Asks for help without signing in.'),
    ],
  },
  {
    id: 'door-device',
    title: 'Add a laptop',
    who: 'Nico, already in on a phone',
    goal: 'Use both',
    steps: [
      step('join/paste#device', 'Pastes the link made on the phone.'),
      step('door/link#ask', 'Checks the name and squad.'),
      step('door/link#done', 'Signed in on both.'),
    ],
    edges: [
      edge('More than ten minutes have passed', 'door/link#used', 'Make another on the phone.'),
      edge('Eight devices already', 'door/link#limit', 'Sign one out first.'),
      edge(
        'The server can’t say whose link it is',
        'door/link#plain',
        'It says it’s for one player in one squad, and to stop if they didn’t make it.',
      ),
      edge(
        'This device gets signed out later',
        'door/ended#out',
        'What happened, how to get back, and what still works.',
      ),
    ],
  },
  {
    id: 'door-demo',
    title: 'Look round first',
    who: 'Liv, not convinced yet',
    goal: 'Try it without asking anyone',
    steps: [
      step('welcome#table', 'Presses through what it does.'),
      step('demo#home', 'Borrows eight mates and tries the draw.'),
      step('demo#options', 'Plays as Finn, with twelve people.'),
      step('demo#leave', 'Has seen enough and starts a squad.'),
    ],
    edges: [
      edge(
        'Liv’s made a mess of it',
        'demo#reset',
        'It goes back to how it was. Real squads aren’t touched.',
      ),
    ],
  },
  {
    id: 'door-host',
    title: 'Run it on your own server',
    who: 'Max, who would rather',
    goal: 'A working server with a squad on it',
    steps: [
      step('host/practice#name', 'Practises first.'),
      step('host/practice#knock', 'Lets a pretend Finn in.'),
      step('host/install#browser', 'Follows three steps.'),
      step('host#fresh', 'Opens the new address.'),
      step('host/code#empty', 'Enters the setup code.'),
      step('start#host', 'Names the squad.'),
      step('start/finish#host', 'Sets how many can join.'),
    ],
    edges: [
      edge('No database connected', 'host/trouble#database', 'Three steps to connect one.'),
      edge('Wrong database', 'host/trouble#wrong', 'Nothing was changed in it. Use an empty one.'),
      edge('The database is down', 'host/trouble#unavailable', 'Wait, then check again.'),
      edge('No code was set', 'host/trouble#missing', 'Add one and deploy.'),
      edge('Max lost the code', 'host/code#lost', 'Replace it, depending on how it was installed.'),
      edge('The code’s wrong', 'host/code#wrong', 'It says so and keeps what was typed.'),
      edge('Somebody set it up already', 'host/code#used', 'Get back in with a link instead.'),
    ],
  },
  {
    id: 'door-server',
    title: 'Switch server in the app',
    who: 'Zoe, joining Max’s server',
    goal: 'Open an invite from another server',
    steps: [
      step('door/elsewhere', 'Opens the invite. It’s for a different server.'),
      step('door/server#found', 'Checks the address.'),
      step('join#open', 'The invite’s still there.'),
    ],
    edges: [
      edge('Nothing answers', 'door/server#failed', 'Still on the old server. Nothing lost.'),
      edge('The server’s too old', 'door/server#old', 'Its website still works.'),
      edge('The server already has a squad and Zoe has no invite', 'host#ready', 'They’ll need a link.'),
    ],
  },
  {
    id: 'door-install',
    title: 'Put the website on a phone',
    who: 'Finn, on an iPhone',
    goal: 'An icon, and alerts that work',
    steps: [
      step('install#iphone', 'Follows the three drawn steps.'),
      step('door/link#ask', 'Opens it from the icon and links it.'),
      step('install#done', 'Closes the tab.'),
    ],
    edges: [
      edge('Finn opened it inside a chat app', 'install#inside', 'Copy the link and open it in Safari.'),
      edge('It’s Android', 'install#android', 'One press.'),
    ],
  },
  {
    id: 'door-settings',
    title: 'Read it in your own language',
    who: 'Alba, who’d rather have Español',
    goal: 'Change language and appearance before signing in',
    steps: [
      step('door/options#cloud', 'Opens the corner button and chooses night.'),
      step('door/language#pick', 'Chooses Español.'),
    ],
    edges: [
      edge(
        'The language doesn’t download',
        'door/language#failed',
        'Stays in English. Choosing it again tries again.',
      ),
    ],
  },
  {
    id: 'door-delete',
    title: 'Get help or be deleted without signing in',
    who: 'Jay, who left last year',
    goal: 'Remove their profile without the app',
    steps: [
      step('door/about#cloud', 'Reads who can see what.'),
      step('door/delete#ask', 'Says which squad and which name.'),
      step('door/delete#sent', 'Copies the private code.'),
      step('door/help#look', 'Comes back later with the code.'),
      step('door/help#reply', 'Reads the answer.'),
    ],
    edges: [
      edge(
        'The code doesn’t work',
        'door/help#bad',
        'Check it’s all there. Quiet conversations go after 90 days.',
      ),
      edge('It’s not about deleting', 'door/help#new', 'Write to a person.'),
      edge(
        'The squad’s on its own server',
        'door/about#host',
        'Whoever runs it holds the data, so ask them.',
      ),
    ],
  },
]
export default { screens, journeys } satisfies Section
