/* People: the squad, your settings, safety, running the squad, its style, and leaving. Register 80, 81, 82, 83, 85. */
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Ban,
  Bell,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock,
  CloudOff,
  Copy,
  CreditCard,
  Crown,
  Database,
  Download,
  FileUp,
  Flag,
  FlaskConical,
  Globe,
  History,
  House,
  ImageIcon,
  Info,
  KeyRound,
  Languages,
  ListOrdered,
  LogOut,
  MapPin,
  MessageCircle,
  Mic,
  Minus,
  Monitor,
  Moon,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  Quote,
  RefreshCw,
  Scissors,
  Search,
  Server,
  Settings2,
  Share2,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Tablet,
  Trash2,
  Trophy,
  Undo2,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import anchors from '../../assets/court/anchors.json'
import {
  A,
  Alert,
  Btn,
  Chip,
  Coin,
  Coins,
  cx,
  fitNames,
  letters,
  courtCheck,
  shorter,
  Court,
  useWidth,
  Field,
  Form,
  Group,
  IconBtn,
  Meter,
  Note,
  Page,
  Panel,
  Row,
  Rows,
  Seg,
  Select,
  Sheet,
  Stat,
  Tag,
  Text,
  Tick,
  Toast,
  useApp,
  useT,
  type Turf,
  type View,
  under,
  Under,
} from '../kit'
import { Names, Scene, CSS as DOOR, Token } from './door'
import { D, FULL, ME, n, NIGHT, PEOPLE, rate, SQUAD, type Name } from '../data'
import type { Section } from '../registry'

const CLUB = 'The Thursday Club'
const INK = '#0c1240'
/** Put a person's own colour (or a palette) on a surface and keep every kit part readable on it. */
const paint = (bg: string, dark = false): CSSProperties =>
  ({
    background: bg,
    color: dark ? '#f5f6ff' : INK,
    '--panel': bg,
    '--on': dark ? '#f5f6ff' : INK,
    '--on-2': dark ? '#dfe3ff' : '#1f2658',
    '--ink': dark ? '#f5f6ff' : INK,
    '--ink-2': dark ? '#dfe3ff' : '#1f2658',
    '--raise': dark ? 'rgba(255,255,255,.16)' : 'rgba(12,18,64,.13)',
    '--line': dark ? 'rgba(255,255,255,.22)' : 'rgba(12,18,64,.2)',
    '--tone': dark ? '#f5f6ff' : INK,
  }) as CSSProperties

/** Somebody without a photo: their initial, in their colour or neutral. */
const Initial = ({ who, size, grey }: { who: Name; size: number; grey?: boolean }) => (
  <span
    className="coin"
    aria-hidden="true"
    style={
      {
        '--c': size + 'px',
        '--pc': grey ? 'var(--line)' : PEOPLE[who].colour,
        boxShadow: grey ? 'none' : `0 0 0 ${size * 0.055}px ${INK}22`,
        color: grey ? 'var(--ink)' : INK,
      } as any
    }
  >
    {n(who)[0]}
  </span>
)
/** A short list of plain facts. No ticks: these aren't good or bad, they're what happens. */
const Facts = ({ of }: { of: ReactNode[] }) => (
  <ul className="col" style={{ gap: 10 }}>
    {of.map((x, i) => (
      <li className="row top" style={{ gap: 11 }} key={i}>
        <i
          aria-hidden="true"
          style={{
            flex: 'none',
            width: 9,
            height: 9,
            borderRadius: 5,
            marginTop: 8,
            background: 'var(--link)',
          }}
        />
        <span>{x}</span>
      </li>
    ))}
  </ul>
)
/** A toast that clears two stacked buttons. */
const High = ({ children }: { children: ReactNode }) => {
  const { s } = useApp()
  return (
    <div
      style={{
        position: 'absolute',
        inset: s === 'phone' ? '0 0 64px' : 0,
        zIndex: 65,
        pointerEvents: 'none',
      }}
    >
      {children}
    </div>
  )
}

/* ---------- the team photo: the kit's court with any number of people on it, and every one of them can be pressed */
type Spot = {
  who?: Name
  x: number
  z: number
  name?: boolean
  under?: boolean
  say?: string
  form?: boolean
  plain?: boolean
}
type Plate = { w: number; h: number; feet: number[]; head: number[] }
const at = (H: number[], x: number, z: number) => {
  const k = H[6] * x + H[7] * z + H[8]
  return [(H[0] * x + H[1] * z + H[2]) / k, (H[3] * x + H[4] * z + H[5]) / k]
}
/** Five bars, oldest first: tall is a win, short is a loss. The height says it as well as the colour. */
const Bars = ({ who }: { who: Name }) => (
  <span
    aria-hidden="true"
    style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 2, height: 12, marginLeft: 6 }}
  >
    {D.form[who]?.slice(-5).map((w, i) => (
      <i
        key={i}
        style={{
          width: 4,
          height: w ? 12 : 5,
          borderRadius: 1.5,
          background: w ? '#d8ff3e' : '#ff7a5e',
        }}
      />
    ))}
  </span>
)
function Pitch({
  view = 'corner',
  turf = 'blue',
  night,
  people = [],
  coin = 1.9,
  picked,
  onPick,
  drop,
  style,
}: {
  view?: View
  turf?: Turf
  night?: boolean
  people?: Spot[]
  coin?: number
  picked?: Name
  onPick?: (w: Name) => void
  drop?: boolean
  style?: CSSProperties
}) {
  const { t, still, play } = useApp(),
    tr = useT(),
    dark = night ?? t === 'night',
    key = `${view}-${turf}-${dark ? 'night' : 'day'}`,
    plate = (anchors as any)[key] as Plate
  const [box, W] = useWidth()
  const H = (W * plate.h) / plate.w,
    place = (x: number, z: number) => {
      const [fx, fy] = at(plate.feet, x, z),
        [, hy] = at(plate.head, x, z),
        [rx] = at(plate.feet, x + (view === 'tall' ? 1 : 0), z + (view === 'tall' ? 0 : 1))
      return { left: fx * W, top: fy * H, m: Math.max(Math.abs(rx - fx) * W, ((fy - hy) * H) / 2.6) }
    }
  const bars = !people.some((q) => q.who && letters(n(q.who)).length > 7) || W > 560
  const tags = fitNames(
    people.map((q) => {
      const { left, top, m } = place(q.x, q.z)
      return {
        x: left,
        y: top,
        d: Math.max(onPick ? 40 : 22, m * coin),
        say: q.say,
        under: q.under,
        more: bars && q.form && q.who && D.form[q.who] ? 34 : 0,
        text: q.name !== false && q.who && !q.say ? n(q.who) : '',
      }
    }),
    W,
  )
  return (
    <div
      ref={box}
      key={drop ? play : 0}
      className={cx('court', drop && !still && 'a-drop')}
      style={{ aspectRatio: `${plate.w}/${plate.h}`, isolation: 'isolate', ...style }}
    >
      <img className="plate" src={`${A}court/${key}.webp`} alt="" draggable={false} />
      {people.map((q, i) => {
        const { left, top, m } = place(q.x, q.z),
          d = Math.max(onPick ? 40 : 22, m * coin),
          on = !!q.who && picked === q.who,
          f = q.who && D.form[q.who]
        const inner = (
          <>
            {q.plain && q.who ? (
              <Initial who={q.who} size={d} />
            ) : (
              <Coin
                who={q.who}
                ghost={!q.who}
                size={d}
                style={
                  !q.who
                    ? { color: '#f5f6ff' }
                    : on
                      ? { boxShadow: `0 0 0 4px ${INK}, 0 0 0 8px #f5f6ff` }
                      : undefined
                }
              />
            )}
            {tags[i] && q.who && (
              <span
                className={cx('name', tags[i].under && 'under')}
                style={{ ...tags[i].style, ...(on ? { background: '#f5f6ff', color: INK } : null) }}
              >
                {tags[i].text}
                {bars && q.form && f && !on && <Bars who={q.who} />}
              </span>
            )}
            {q.say && <span className="say">{q.say}</span>}
          </>
        )
        return (
          <div
            className="spot"
            key={(q.who ?? 'gap') + i}
            style={
              {
                left,
                top,
                '--d': d + 'px',
                '--z': Math.round(top) + (q.say ? 400 : 0),
                '--delay': i * 0.09 + 's',
              } as any
            }
          >
            {q.who && <i className="shade" />}
            {onPick && q.who ? (
              <button
                type="button"
                className="stand"
                aria-pressed={on}
                aria-label={`${n(q.who)}. ${tr('Says “{0}”', PEOPLE[q.who].phrase)}${f ? '. ' + tr('Won {0} of the last five', f.slice(-5).filter(Boolean).length) : ''}`}
                onClick={() => onPick(q.who!)}
              >
                {inner}
              </button>
            ) : (
              <div className="stand">{inner}</div>
            )}
          </div>
        )
      })}
    </div>
  )
}
/** Where a squad stands for its photo. Rows on the tall court, two lines along the wide one. */
const PHOTO: Record<string, [number, number, boolean?][]> = {
  tall8: [
    [-3.3, -5.6],
    [0, -7.6],
    [3.3, -5.6],
    [-1.75, -0.7],
    [1.75, -0.7],
    [-3.1, 4.7],
    [0, 6.1],
    [3.1, 4.7],
  ],
  wide8: [
    [-2.9, 7.6],
    [-2.9, 3],
    [-2.9, -2.2],
    [-2.9, -7],
    [2.5, 5.9, true],
    [2.5, 1.5, true],
    [2.5, -3, true],
    [2.5, -7.3, true],
  ],
  tall10: [
    [-3.4, -6],
    [-0.1, -7],
    [3.4, -6],
    [-3.4, -1.5],
    [0, -2.4],
    [3.4, -1.5],
    [-3.3, 2.8],
    [3.3, 2.8],
    [-1.6, 6.4],
    [1.7, 6.4],
  ],
  wide10: [
    [-3, 8.4],
    [-3, 4.6],
    [-3, 0.6],
    [-3, -3.4],
    [-3, -7.6],
    [2.5, 7.2, true],
    [2.5, 3.5, true],
    [2.5, -0.2, true],
    [2.5, -3.9, true],
    [2.5, -7.6, true],
  ],
}
const LINE: Name[] = ['nico', 'max', 'ruby', 'jay', 'zoe', 'finn', 'maya', 'liv'],
  LINE10: Name[] = ['nico', 'max', 'ruby', 'alba', 'jay', 'indi', 'zoe', 'finn', 'maya', 'liv']
const stand = (who: Name[], tall: boolean): Spot[] => {
  const p = PHOTO[(tall ? 'tall' : 'wide') + (who.length > 8 ? 10 : 8)]
  return who.map((w, i) => ({ who: w, x: p[i][0], z: p[i][1], under: p[i][2], form: true }))
}

/* ---------- what they're like, worked out from results. Never typed in by anybody. */
const best = (w: Name) =>
  (Object.entries(D.together[w] ?? {}) as [Name, [number, number]][])
    .filter(([, v]) => v[1] >= 3)
    .sort((a, b) => rate(b[1]) - rate(a[1]) || b[1][1] - a[1][1])[0]
const foes = (w: Name) =>
  (Object.entries(D.versus[w] ?? {}) as [Name, [number, number]][])
    .filter(([k, v]) => k !== w && v[0] + v[1] >= 5)
    .sort((a, b) => b[1][0] / (b[1][0] + b[1][1]) - a[1][0] / (a[1][0] + a[1][1]))
const LIKE: Record<Name, string> = {
  maya: 'Seven wins in a row. Nobody’s said a word.',
  jay: 'Top of the table. Will bring it up.',
  finn: 'Eight wins from nine with Jay. Ask for Jay.',
  zoe: 'Dead level with Maya. Six each.',
  max: 'Five each with Zoe. Nobody’s blinking.',
  nico: 'Hasn’t replied about Thursday. Still.',
  liv: 'Six matches in a row. Due a sit-down.',
  ruby: 'Three wins on the bounce.',
  alba: 'No matches yet. Unbeaten.',
  indi: 'No matches yet. Unbeaten.',
}

/** Win rate since March, in ink on their own colour. Only drawn where there's room for it. */
const Trend = ({ who }: { who: Name }) => {
  const t = useT(),
    v = D.rates.map((x) => x[who]),
    lo = Math.min(...v),
    hi = Math.max(...v),
    pt = v.map((y, i) => [6 + (i / (v.length - 1)) * 288, 12 + (1 - (y - lo) / (hi - lo || 1)) * 66]),
    end = pt[pt.length - 1]
  return (
    <figure>
      <figcaption className="row between">
        <span className="small q">{t('Win rate since March')}</span>
        <b className="tab">{v[v.length - 1]}%</b>
      </figcaption>
      <svg
        viewBox="0 0 300 92"
        width="100%"
        aria-hidden="true"
        style={{ display: 'block', marginTop: 6, overflow: 'visible' }}
      >
        <path
          d={pt.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')}
          fill="none"
          stroke={INK}
          strokeWidth="4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle cx={end[0]} cy={end[1]} r="7" fill={INK} />
      </svg>
    </figure>
  )
}
const usTwo = (w: Name) => [D.together[ME][w], D.versus[ME][w]] as const
/** One person, in their own colour. A sheet on a phone, the second pane everywhere else. */
function Card({ who, blocked, pane }: { who: Name; blocked?: boolean; pane?: boolean }) {
  const t = useT(),
    { go, s, p } = useApp(),
    q = PEOPLE[who],
    rec = D.record[who],
    b = rec && best(who),
    f = rec ? foes(who) : [],
    me = who === ME
  const fact = (label: string, w: Name, num: string) => (
    <div className="row" style={{ minHeight: 50 }}>
      <Coin who={w} size={38} ring={false} />
      <span className="grow">
        <span className="small q" style={{ display: 'block' }}>
          {label}
        </span>
        <b>{n(w)}</b>
      </span>
      <span className="num sm">{num}</span>
    </div>
  )
  if (blocked)
    return (
      <div className="col g16" style={{ padding: pane ? '26px 22px' : '4px 0 0', flex: 1 }}>
        <span
          className="coin"
          style={{ '--c': '84px', '--pc': 'var(--raise)', color: 'var(--on)' } as any}
          aria-hidden="true"
        >
          {q.name[0]}
        </span>
        <h2 className="scene" style={{ color: 'var(--on)', fontSize: 'calc(44px * var(--hs,1))' }}>
          {q.name}
        </h2>
        <p>
          {t(
            'You’ve blocked {0}. You don’t see each other’s photo, phrases, reactions or messages. {0} hasn’t been told.',
            q.name,
          )}
        </p>
        <p className="small q">
          {t('You can still be drawn in the same match, and results still count.')}
        </p>
        <Btn soft to="squad/safety" params={{ who, is: 'blocked' }}>
          {t('Unblock {0}', q.name)}
        </Btn>
      </div>
    )
  return (
    <div
      className="col"
      style={{
        ...paint(q.colour),
        flex: 1,
        gap: 14,
        padding: pane ? '26px 22px 22px' : '6px 20px 26px',
        overflow: pane ? 'auto' : undefined,
        scrollbarWidth: 'none',
      }}
    >
      <div className="row g16" style={{ alignItems: 'flex-end' }}>
        <Coin who={who} size={pane ? 104 : 92} style={{ boxShadow: `0 0 0 5px ${INK}` }} />
        <span
          style={{
            marginBottom: 26,
            padding: '9px 14px',
            borderRadius: '17px 17px 17px 4px',
            background: '#f5f6ff',
            color: INK,
            fontWeight: 700,
          }}
        >
          {q.phrase}
        </span>
      </div>
      <div>
        <h2
          className="shout"
          style={{
            fontSize: `calc(${Math.round((pane ? 72 : 64) * Math.min(1, 5 / letters(q.name).length))}px * var(--hs,1))`,
          }}
        >
          {q.name}
        </h2>
        {FULL[who] !== q.name && (
          <b className="small" style={{ display: 'block', margin: '2px 0 4px' }}>
            {FULL[who]}
          </b>
        )}
        <p className="lead b">{t(LIKE[who])}</p>
      </div>
      {rec ? (
        <>
          <div className="row between wrap" style={{ gap: 10 }}>
            <span className="row g8" style={{ alignItems: 'baseline' }}>
              <span className="num md">{rec[0]}</span>
              <b>{t('wins from {0}', rec[1])}</b>
            </span>
            <span className="form" style={{ padding: 5, borderRadius: 11, background: INK }}>
              <Form of={who} />
            </span>
          </div>
          <div>
            <i className="hr" style={{ display: 'block' }} />
            {b && fact(t('Best with'), b[0], t('{0} of {1}', b[1][0], b[1][1]))}
            {f[0] && fact(t('Likes playing'), f[0][0], `${f[0][1][0]}–${f[0][1][1]}`)}
            {f.length > 1 &&
              fact(
                t('Would rather not play'),
                f[f.length - 1][0],
                `${f[f.length - 1][1][0]}–${f[f.length - 1][1][1]}`,
              )}
          </div>
        </>
      ) : (
        <p>
          {t(
            'Joined today. The numbers start with the first result, and stay marked as early until there are five.',
          )}
        </p>
      )}
      {pane && rec && !me && (
        <div className="row between">
          <span className="b">{t('You two')}</span>
          <span className="small b">
            {t(
              '{0} of {1} together, {2}–{3} against',
              usTwo(who)[0][0],
              usTwo(who)[0][1],
              usTwo(who)[1][0],
              usTwo(who)[1][1],
            )}
          </span>
        </div>
      )}
      {pane && rec && (s === 'tablet' || p === 'web') && <Trend who={who} />}
      <span className="grow" />
      <button
        type="button"
        className="btn"
        style={{ background: INK, color: '#d8ff3e' }}
        onClick={() => go('player', { who })}
      >
        {me ? t('See your season') : t('See {0}’s season', q.name)}
      </button>
      {me ? (
        <Text to="account/profile">{t('Edit your card')}</Text>
      ) : (
        <button
          type="button"
          className="text"
          style={{ color: INK }}
          onClick={() => go('squad/safety', { who })}
        >
          {t('Block or report {0}', q.name)}
        </button>
      )}
    </div>
  )
}

type SquadIs = 'organiser' | 'member' | 'ten' | 'crowd' | 'empty' | 'blocked'
/** Everyone past the ten on the court, in the order they last played. */
const REST = () =>
  [
    'Priya',
    'Tomasz',
    'Wilhelmina',
    'Big Dave',
    'Ines',
    'Kofi',
    'Other Finn',
    'Noor',
    'Søren',
    'Mateo',
    'Yuki',
    'Beth',
    'Olu',
    'Fran',
  ].map((name, i) => ({ name, colour: SIXTEEN[(i * 5 + 3) % SIXTEEN.length] }))
const Everyone = () => {
  const t = useT(),
    { s } = useApp(),
    [all, set] = useState(false)
  return (
    <Panel gap={14}>
      <div className="row between">
        <b className="h">{t('And fourteen more')}</b>
        <span className="small q">{t('Latest to play first')}</span>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${s === 'phone' ? 4 : 7},minmax(0,1fr))`,
          gap: '14px 6px',
        }}
      >
        {REST()
          .slice(0, all || s !== 'phone' ? 14 : 8)
          .map((q) => (
            <span key={q.name} className="col g4 c b" style={{ alignItems: 'center', minWidth: 0 }}>
              <Token me={q} size={48} />
              <Under>{q.name}</Under>
            </span>
          ))}
      </div>
      {s === 'phone' && !all && (
        <Btn soft onClick={() => set(true)}>
          {t('Show everyone')}
        </Btn>
      )}
    </Panel>
  )
}
function Squad({ is: is0 = 'organiser', who, open }: { is?: SquadIs; who?: Name; open?: boolean }) {
  const crowd = is0 === 'crowd',
    is: SquadIs = crowd ? 'ten' : is0
  const { s, t: theme, go } = useApp(),
    t = useT(),
    wide = s !== 'phone',
    tall = s !== 'wide',
    [pick, set] = useState<Name>(who ?? 'finn'),
    boss = is !== 'member',
    meet: Name = is === 'member' ? 'finn' : ME,
    none = is === 'empty'
  const people = none
    ? stand(LINE, tall).map((q, i) =>
        i === (tall ? 6 : 5) ? { ...q, who: ME, form: false } : { ...q, who: undefined },
      )
    : stand(is === 'ten' ? LINE10 : LINE, tall)
  const talker: Name = is === 'ten' ? 'max' : 'liv',
    shown = people.map((q) =>
      q.who === talker && !none && !wide && !open ? { ...q, say: PEOPLE[talker].phrase } : q,
    )
  const h = none
    ? t('Just you, so far.')
    : crowd
      ? t('Twenty-four of you. One court.')
      : is === 'ten'
        ? t('Ten of you. One court.')
        : t('Eight of you. One court.')
  const photo = (
    <Pitch
      view={tall ? 'tall' : 'corner'}
      turf={theme === 'night' ? 'pink' : 'blue'}
      people={shown}
      coin={tall ? 1.75 : is === 'ten' ? 1.75 : 2}
      picked={wide && !none ? pick : undefined}
      onPick={none ? undefined : (w) => (wide ? set(w) : go('squad/person', { who: w }))}
      drop
      style={tall ? { width: s === 'phone' ? '94%' : '100%', margin: '-4px auto 0' } : { maxWidth: 900 }}
    />
  )
  const jobs = (
    <>
      {boss && !none && (
        <Rows>
          {is !== 'ten' && (
            <Row
              lead={<Coin who="indi" size={40} />}
              title={t('Indi’s waiting to be let in')}
              note={t('Asked two hours ago')}
              to="invite"
            />
          )}
          <Row
            icon={SlidersHorizontal}
            title={t('Run the squad')}
            note={t('Members, court and chat')}
            end={<Tag tone="lime">2</Tag>}
            to="organiser"
          />
          <Row
            icon={Palette}
            title={t('Squad style')}
            note={t('Colours, badge, banter, sounds')}
            to="squad/style"
          />
        </Rows>
      )}
      {!boss && (
        <Rows>
          <Row
            lead={<Coin who="maya" size={40} />}
            title={t('Maya runs this')}
            note={t('Ask Maya to invite someone or change the court')}
            to="squad/person"
            params={{ who: 'maya' }}
          />
          <Row
            icon={Volume2}
            title={t('Squad sounds')}
            note={t('Off on this device')}
            to="account/sound"
          />
        </Rows>
      )}
    </>
  )
  const more = !none && (
    <>
      <Rows>
        <Row
          lead={<Coin who="liv" size={40} />}
          title={t('Liv’s next to sit out')}
          note={t('Six matches in a row. Nobody’s played more on the trot.')}
          to="match"
        />
      </Rows>
      <div className="grid2">
        <button
          type="button"
          className="panel violet"
          onClick={() => go('wrapped')}
          style={{ padding: 16, background: 'var(--violet)', color: 'var(--chalk)' }}
        >
          <span className="title">{t('Wrapped')}</span>
          <span className="small q">{t('December’s is ready')}</span>
        </button>
        <button
          type="button"
          className="panel lilac"
          onClick={() => go('badges')}
          style={{ padding: 16, background: 'var(--lilac)', color: INK }}
        >
          <span className="title">{t('Badges')}</span>
          <span className="small q">{t('52 of 70 found')}</span>
        </button>
      </div>
    </>
  )
  return (
    <Page
      tab="squad"
      squad
      sky="pink"
      actions={
        <>
          <IconBtn icon={Bell} label={t('Notifications')} count={2} to="inbox" />
          <button
            type="button"
            aria-label={t('Your account')}
            onClick={() => go('account')}
            style={{ minWidth: 44, minHeight: 44, display: 'grid', placeItems: 'center' }}
          >
            <Coin who={meet} size={36} />
          </button>
        </>
      }
      aside={none ? undefined : <Card key={pick} who={pick} blocked={is === 'blocked'} pane />}
      over={
        open && !wide ? (
          <div
            className="ppl"
            style={
              { display: 'contents', '--pp': is === 'blocked' ? undefined : PEOPLE[pick].colour } as any
            }
          >
            <style>
              {
                '.app .ppl .sheet{background:var(--pp,var(--panel))}.app .ppl .grab{background:color-mix(in srgb,#0c1240 45%,transparent)}'
              }
            </style>
            <Sheet close={false}>
              <div style={{ margin: is === 'blocked' ? 0 : '-4px -20px -24px' }}>
                <Card who={pick} blocked={is === 'blocked'} />
              </div>
            </Sheet>
          </div>
        ) : undefined
      }
    >
      <div className="stage">
        <div className="row between top">
          <div className="col" style={{ gap: 6 }}>
            <h1 className="scene">{h}</h1>
            <p className="lead">
              {none
                ? t(
                    'The Thursday Club needs three more before there’s a match. Send one link to the group chat.',
                  )
                : t('The Thursday Club, since March. Press someone to see what they’re like.')}
            </p>
          </div>
          {s === 'wide' && boss && !none && (
            <div style={{ flex: 'none', paddingTop: 8 }}>
              <Btn icon={UserPlus} to="invite">
                {t('Invite someone')}
              </Btn>
            </div>
          )}
        </div>
        {none && (
          <div style={{ padding: '6px 0' }}>
            <Btn size="lg" icon={UserPlus} to="invite">
              {t('Invite the others')}
            </Btn>
          </div>
        )}
        {photo}
      </div>
      {crowd && <Everyone />}
      {s === 'wide' && !none ? (
        <div className="cols">
          <div className="col">{jobs}</div>
          <div className="col">{more}</div>
        </div>
      ) : (
        <>
          {boss && !none && (
            <Btn size="lg" icon={UserPlus} to="invite">
              {t('Invite someone')}
            </Btn>
          )}
          {jobs}
          {more}
        </>
      )}
    </Page>
  )
}

/* ---------- settings: one list, one page. On a phone you go in and come back; with room, the list stays. */
type Item = {
  id: string
  icon: LucideIcon
  name: string
  val?: ReactNode
  to?: string
  bad?: boolean
  dot?: number
  params?: any
}
type Who = 'organiser' | 'member' | 'selfhost' | 'demo' | 'fresh'
const useIndex = (kind: 'you' | 'org', as: Who = 'organiser'): { title?: string; items: Item[] }[] => {
  const t = useT(),
    { p, s } = useApp(),
    phone =
      p === 'ios'
        ? s === 'phone'
          ? t('this iPhone')
          : t('this iPad')
        : p === 'android'
          ? s === 'phone'
            ? t('this phone')
            : t('this tablet')
          : t('this browser'),
    boss = as !== 'member',
    fresh = as === 'fresh',
    demo = as === 'demo',
    native = p !== 'web'
  if (kind === 'org')
    return [
      {
        title: t('People'),
        items: [
          { id: 'organiser/members', icon: Users, name: t('Members'), val: fresh ? '1' : '8' },
          { id: 'organiser/reports', icon: Flag, name: t('Reports'), dot: fresh ? 0 : 2 },
          { id: 'invite', icon: UserPlus, name: t('Invites and requests'), dot: fresh ? 0 : 1 },
          { id: 'organiser/order', icon: ListOrdered, name: t('Who rests first') },
        ],
      },
      {
        title: t('The club'),
        items: [
          { id: 'organiser/setup', icon: House, name: t('Name, court and time') },
          { id: 'organiser/rules', icon: MessageCircle, name: t('Chat, photos and old results') },
          { id: 'squad/style', icon: Palette, name: t('Squad style') },
          { id: 'organiser/history', icon: History, name: t('Match history'), val: fresh ? '0' : '96' },
        ],
      },
      ...(as === 'selfhost'
        ? [
            {
              title: t('Behind the scenes'),
              items: [
                { id: 'organiser/storage', icon: Database, name: t('Storage'), val: '43%' },
                { id: 'organiser/hosting', icon: Server, name: t('Your server'), val: '0.3.0' },
              ],
            },
          ]
        : []),
      {
        title: t('Stepping back'),
        items: [
          { id: 'organiser/handover', icon: Crown, name: t('Hand over the squad') },
          { id: 'organiser/delete', icon: Trash2, name: t('Delete The Thursday Club'), bad: true },
        ],
      },
    ]
  return [
    {
      title: t('You'),
      items: [
        { id: 'account/profile', icon: Camera, name: t('Photo, name and phrases') },
        { id: 'player', icon: Trophy, name: t('Your season'), params: { who: ME } },
        { id: 'alerts', icon: Bell, name: t('Alerts'), val: t('On') },
        ...(as === 'selfhost' || demo
          ? []
          : [{ id: 'pass', icon: CreditCard, name: t('Your pass'), val: t('Free month') }]),
        { id: 'account/devices', icon: Smartphone, name: t('Signed-in devices'), val: demo ? '1' : '3' },
        ...(demo
          ? []
          : [{ id: 'account/recovery', icon: KeyRound, name: t('A way back in'), val: t('Not saved') }]),
      ],
    },
    {
      title: t('This squad'),
      items: [
        ...(boss
          ? [{ id: 'organiser', icon: SlidersHorizontal, name: t('Run the squad'), dot: 3 }]
          : []),
        { id: 'squads', icon: Users, name: t('Switch or add a squad'), val: '2' },
        ...(native && !demo
          ? [{ id: 'account/web', icon: ArrowUpRight, name: t('Carry on in a browser') }]
          : []),
      ],
    },
    {
      title: t('This device'),
      items: [
        { id: 'account/look', icon: Sun, name: t('Light, dark and movement'), val: t('System') },
        { id: 'account/language', icon: Languages, name: t('Language'), val: 'English' },
        { id: 'account/sound', icon: Volume2, name: t('Sound'), val: t('Off') },
      ],
    },
    {
      title: t('Help'),
      items: [
        { id: 'help', icon: CircleHelp, name: t('How it works') },
        {
          id: 'support',
          icon: MessageCircle,
          name: as === 'selfhost' ? t('Ask your host') : t('Support'),
        },
        { id: 'account/about', icon: Info, name: t('About Padel Riot') },
      ],
    },
    ...(as === 'demo'
      ? [
          {
            title: t('The demo'),
            items: [
              { id: 'account/demo', icon: FlaskConical, name: t('Demo lab') },
              ...(native
                ? []
                : [{ id: 'account/decade', icon: History, name: t('Ten years of results') }]),
            ],
          },
        ]
      : []),
    {
      title: t('Leaving'),
      items: [
        {
          id: 'account/sign-out',
          icon: LogOut,
          name: as === 'demo' ? t('End the demo') : t('Sign out on {0}', phone),
        },
        ...(demo
          ? []
          : [
              boss
                ? {
                    id: 'organiser/delete',
                    icon: Trash2,
                    name: t('Delete The Thursday Club'),
                    bad: true,
                  }
                : { id: 'account/delete', icon: Trash2, name: t('Delete your profile'), bad: true },
            ]),
      ],
    },
  ]
}
const End = ({ i }: { i: Item }) =>
  i.dot ? (
    <span className="tag lime">{i.dot}</span>
  ) : i.val ? (
    <span className="small q" style={{ flex: 'none' }}>
      {i.val}
    </span>
  ) : null
/** The list as rows, for a phone. */
const Index = ({ kind, as }: { kind: 'you' | 'org'; as?: Who }) => (
  <>
    {useIndex(kind, as).map((g, k) => (
      <Group key={k} title={g.title}>
        <Rows>
          {g.items.map((i) => (
            <Row
              key={i.id}
              icon={i.icon}
              title={i.name}
              danger={i.bad}
              end={<End i={i} />}
              to={i.to ?? i.id}
              params={i.params}
            />
          ))}
        </Rows>
      </Group>
    ))}
  </>
)
/** The same list as a side pane. */
function Side({ kind, as, on }: { kind: 'you' | 'org'; as?: Who; on?: string }) {
  const { go, s } = useApp(),
    t = useT()
  return (
    <nav
      aria-label={kind === 'org' ? t('Run the squad') : t('Your account')}
      className="slides"
      onScroll={(e) => under(e)}
      style={{
        flex: 'none',
        width: s === 'wide' ? 312 : 272,
        minHeight: 0,
        overflow: 'hidden auto',
        scrollbarWidth: 'none',
        padding: s === 'wide' ? '4px 8px 24px 20px' : '4px 4px 24px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      {kind === 'org' ? (
        <button
          type="button"
          className="row g8 b"
          onClick={() => go('account')}
          style={{ minHeight: 44, padding: '0 10px' }}
        >
          <Coin who={ME} size={26} />
          {t('Your account')}
          <ChevronRight size={17} />
        </button>
      ) : null}
      {useIndex(kind, as).map((g, k) => (
        <div key={k} className="col" style={{ gap: 2 }}>
          {g.title && (
            <h2 className="small q b" style={{ padding: '0 12px 4px' }}>
              {g.title}
            </h2>
          )}
          {g.items.map((i) => {
            const here = i.id === on
            return (
              <button
                type="button"
                key={i.id}
                aria-current={here ? 'page' : undefined}
                onClick={() => go(i.id, i.params)}
                style={
                  {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 11,
                    minHeight: 46,
                    padding: '6px 12px',
                    borderRadius: 14,
                    fontWeight: 700,
                    fontSize: 'calc(15px * var(--ts))',
                    lineHeight: 1.25,
                    background: here ? 'var(--ink)' : undefined,
                    color: here ? 'var(--sky)' : i.bad ? 'var(--bad)' : undefined,
                    ...(here ? { '--ink-2': 'var(--sky)' } : null),
                  } as any
                }
              >
                <i.icon size={19} strokeWidth={2.2} style={{ flex: 'none' }} />
                <span className="grow">{i.name}</span>
                {!here && <End i={i} />}
              </button>
            )
          })}
        </div>
      ))}
    </nav>
  )
}
type SetProps = {
  on: string
  kind?: 'you' | 'org'
  as?: Who
  h?: ReactNode
  p?: ReactNode
  dock?: ReactNode
  over?: ReactNode
  children?: ReactNode
  max?: number
  actions?: ReactNode
  look?: ReactNode
  bar?: string
}
/** Every settings page. `look` is a picture of what you're changing: on top on a phone, beside the controls on a big screen. */
function Set({
  on,
  kind = 'you',
  as,
  h,
  p,
  dock,
  over,
  children,
  max = 680,
  actions,
  look,
  bar,
}: SetProps) {
  const { s } = useApp(),
    t = useT(),
    wide = s !== 'phone',
    head = h && (
      <div className="col" style={{ gap: 4 }}>
        <h1 className="scene" style={{ fontSize: `calc(${wide ? 46 : 38}px * var(--hs,1))` }}>
          {h}
        </h1>
        {p && <p className="lead q">{p}</p>}
      </div>
    )
  if (!wide)
    return (
      <Page sky="page" nav={false} back title={bar} dock={dock} over={over} actions={actions}>
        {head}
        {look}
        {children}
      </Page>
    )
  const beside = look && s === 'wide'
  return (
    <Page
      sky="page"
      tab="squad"
      title={kind === 'org' ? t('Run the squad') : t('Your account')}
      back={kind === 'org' ? 'squad' : 'squad'}
      over={over}
      actions={actions}
      pad={false}
      bodyStyle={{ flexDirection: 'row', gap: 0, height: '100%', minHeight: 0 }}
    >
      <Side kind={kind} as={as} on={on} />
      <div
        className="slides"
        onScroll={(e) => under(e)}
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          overflow: 'hidden auto',
          scrollbarWidth: 'none',
          padding: '4px var(--pad) 36px 20px',
        }}
      >
        <div className="col" style={{ gap: 16, maxWidth: beside ? 1000 : max }}>
          {head}
          {beside ? (
            <div
              className="cols"
              style={{ gridTemplateColumns: 'minmax(0,1.1fr) minmax(0,1fr)', gap: 22 }}
            >
              <div className="col g16">
                {children}
                {dock && (
                  <div className="row wrap" style={{ paddingTop: 4 }}>
                    {dock}
                  </div>
                )}
              </div>
              <div style={{ position: 'sticky', top: 0 }}>{look}</div>
            </div>
          ) : (
            <>
              {look}
              {children}
              {dock && (
                <div className="row wrap" style={{ paddingTop: 4 }}>
                  {dock}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Page>
  )
}
/** What goes and what stays. The same shape for every removal in the app. */
const GoesStays = ({ goes, stays }: { goes: ReactNode[]; stays: ReactNode[] }) => {
  const t = useT(),
    { s } = useApp(),
    col = (title: string, l: ReactNode[], bad?: boolean) => (
      <Panel gap={8}>
        <h2 className="h">{title}</h2>
        <ul className="col g8">
          {l.map((x, i) => (
            <li className="row top g8" key={i}>
              {bad ? (
                <X size={19} strokeWidth={2.8} className="bad" style={{ flex: 'none', marginTop: 2 }} />
              ) : (
                <Check
                  size={19}
                  strokeWidth={2.8}
                  className="good"
                  style={{ flex: 'none', marginTop: 2 }}
                />
              )}
              <span>{x}</span>
            </li>
          ))}
        </ul>
      </Panel>
    )
  return (
    <div className={s === 'phone' ? 'col' : 'cols'}>
      {col(t('What goes'), goes, true)}
      {col(t('What stays'), stays)}
    </div>
  )
}
const SwitchRow = ({
  icon: I,
  title,
  note,
  on,
  set,
  off,
}: {
  icon?: LucideIcon
  title: string
  note?: ReactNode
  on?: boolean
  set?: (v: boolean) => void
  off?: boolean
}) => {
  const [v, put] = useState(!!on)
  useEffect(() => put(!!on), [on])
  return (
    <button
      type="button"
      role="switch"
      aria-checked={v}
      disabled={off}
      className="r"
      style={off ? { opacity: 0.55 } : undefined}
      onClick={() => {
        put(!v)
        set?.(!v)
      }}
    >
      {I && (
        <i className="ico">
          <I size={19} strokeWidth={2.2} />
        </i>
      )}
      <span className="t">
        <b>{title}</b>
        {note && <small>{note}</small>}
      </span>
      <span className="sw" aria-hidden="true" data-on={v ? '' : undefined} />
    </button>
  )
}
/** One choice from a few, as rows with a round tick. */
const Pick = ({
  items,
  value,
  set,
}: {
  items: [string, string, ReactNode?][]
  value: string
  set?: (v: string) => void
}) => (
  <div className="rows" role="radiogroup">
    {items.map(([k, l, note]) => (
      <button
        type="button"
        role="radio"
        aria-checked={k === value}
        key={k}
        className="r"
        onClick={() => set?.(k)}
      >
        <span className="t">
          <b>{l}</b>
          {note && <small>{note}</small>}
        </span>
        <Tick round on={k === value} />
      </button>
    ))}
  </div>
)

/* ---------- your account */
function Account({ as = 'organiser' }: { as?: Who }) {
  const { s, go } = useApp(),
    t = useT(),
    me: Name = as === 'member' ? 'finn' : ME,
    q = PEOPLE[me]
  if (s !== 'phone') return <Profile as={as} home />
  return (
    <Page sky="page" back="squad" nav={false} title={t('Your account')}>
      <button
        type="button"
        onClick={() => go('account/profile')}
        className="row g16"
        style={{ ...paint(q.colour), padding: '18px 16px', borderRadius: 28, textAlign: 'left' }}
      >
        <Coin who={me} size={78} style={{ boxShadow: `0 0 0 4px ${INK}` }} />
        <span className="grow">
          <span className="scene" style={{ display: 'block', fontSize: 40 }}>
            {q.name}
          </span>
          <span className="b" style={{ display: 'block' }}>
            “{q.phrase}”
          </span>
          <span className="small" style={{ display: 'block' }}>
            {as === 'member' ? CLUB : as === 'demo' ? t('Playing the demo') : t('Runs {0}', CLUB)}
          </span>
        </span>
        <ChevronRight size={22} strokeWidth={2.4} />
      </button>
      {as === 'demo' && (
        <Note icon={FlaskConical}>
          {t('This is a made-up squad. Nothing here is saved to a real one.')}
        </Note>
      )}
      <Index kind="you" as={as} />
      {as === 'selfhost' && (
        <p className="small q" style={{ padding: '0 4px' }}>
          {t('Connected to padel.example.org. Your squad’s host looks after this server.')}
        </p>
      )}
    </Page>
  )
}
/** Anyone from before court names existed gets asked once. It's filled in, so it can be one press. */
function CourtName({ who = ME, clash }: { who?: Name; clash?: boolean }) {
  const t = useT(),
    { s } = useApp(),
    big = s !== 'phone',
    used = clash ? ['Maya'] : ['Finn', 'Jay', 'Zoe'],
    first = FULL[who].split(' ')[0],
    [full, sign] = useState(FULL[who]),
    [court, call] = useState(letters(first).length <= 6 ? first : shorter(FULL[who], used)[0]),
    ok = !!full.trim() && ['ok', 'full'].includes(courtCheck(court, full, used).is)
  return (
    <Page
      sky="lime"
      keep
      nav={false}
      title={t('One quick thing')}
      dock={
        <>
          <Btn size="lg" notReady={!ok} to="home">
            {ok ? t('Shout “{0}”', court.trim()) : t('Pick one that fits')}
          </Btn>
        </>
      }
    >
      <style>{DOOR}</style>
      <div className={big ? 'cols' : 'col g16'} style={big ? { alignItems: 'center' } : undefined}>
        <div className="stage">
          <h1 className="scene">{t('What do they shout?')}</h1>
          <p className="lead">
            {t(
              'You’ve got a court name now. It goes over your coin, on the scorecard and in the table. Your full name’s still on your card.',
            )}
          </p>
        </div>
        <Scene
          sky="lime"
          keep
          turf="blue"
          coin={2.6}
          motion="drop"
          people={[]}
          extra={[
            {
              me: {
                name: court || first,
                colour: PEOPLE[who].colour,
                photo: PEOPLE[who].face ? who : undefined,
              },
              x: 0.2,
              z: 1,
              k: 1.3,
              name: court.trim() || '?',
            },
          ]}
        />
      </div>
      <Names
        name={full}
        court={court}
        set={(a, b) => {
          sign(a)
          call(b)
        }}
        used={used}
      />
      <p className="small q">{t('Change it whenever you like. We only ask once.')}</p>
    </Page>
  )
}
type ProfileIs = 'edit' | 'taken' | 'changed' | 'saving' | 'restricted' | 'nophotos'
const YOUR = ['Mine.', 'Yours.', 'Long.', 'Again?']
function Profile({
  is = 'edit',
  as,
  home,
  over,
}: {
  is?: ProfileIs
  as?: Who
  home?: boolean
  over?: ReactNode
}) {
  const t = useT(),
    { s, t: theme } = useApp(),
    me: Name = is === 'restricted' ? 'max' : as === 'member' ? 'finn' : ME,
    q = PEOPLE[me],
    off = is === 'restricted',
    wide = s !== 'phone',
    [nick, call] = useState(is === 'taken' ? 'Jay' : q.name),
    [full, sign] = useState(FULL[me]),
    others = SQUAD.filter((w) => w !== me).map(n),
    fine = !!full.trim() && ['ok', 'full'].includes(courtCheck(nick, full, others).is)
  const look = (
    <div
      className="col g8"
      style={{ borderRadius: 28, overflow: 'hidden', ...paint(q.colour), padding: '14px 0 16px' }}
    >
      <Pitch
        view="low"
        turf="blue"
        night={false}
        people={[
          {
            who: me,
            x: 0.6,
            z: 1.8,
            name: true,
            plain: is === 'nophotos',
            say: off ? undefined : q.phrase,
          },
        ]}
        coin={s === 'phone' ? 4.6 : 4.2}
        style={{ width: '94%', margin: `${s === 'phone' ? 54 : 70}px auto 0` }}
      />
      <p className="small b c" style={{ padding: '0 16px' }}>
        {t('How everybody sees you')}
      </p>
    </div>
  )
  return (
    <Set
      on="account/profile"
      as={off ? 'member' : as}
      over={over}
      look={look}
      h={wide && home ? t('This is you.') : t('Your card')}
      p={off ? undefined : t('On court, in chat and on the table.')}
      dock={
        off ? undefined : (
          <>
            <Btn size="lg" busy={is === 'saving'} notReady={!fine} to="account">
              {is === 'changed' ? t('Save mine') : t('Save your card')}
            </Btn>
            {is === 'changed' && (
              <Btn soft to="account">
                {t('Keep the newer one')}
              </Btn>
            )}
          </>
        )
      }
    >
      {off && (
        <Note icon={ShieldCheck}>
          {t(
            'Maya has paused your posting. You can’t change your photo, name or phrases for now. You can still reply to matches, play and score.',
          )}{' '}
          <span style={{ display: 'block', paddingTop: 6 }}>
            <Text to="squad/restricted">{t('See what still works')}</Text>
          </span>
        </Note>
      )}
      {is === 'changed' && (
        <Note icon={RefreshCw} tone="orange">
          {t(
            'You changed your card on another device a minute ago. What you’ve typed here is still here. Which one do you want?',
          )}
        </Note>
      )}
      <div style={off ? { opacity: 0.5, pointerEvents: 'none' } : undefined} className="col g16">
        <Rows>
          <Row
            lead={is === 'nophotos' ? <Initial who={me} size={48} /> : <Coin who={me} size={48} />}
            title={t('Photo')}
            note={
              is === 'nophotos'
                ? t('Photos are off for this squad. You’re an M.')
                : t('Anyone with a live invite sees it')
            }
            to={is === 'nophotos' ? undefined : 'account/photo'}
          />
          <Row
            lead={
              <span
                aria-hidden="true"
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 16,
                  background: q.colour,
                  display: 'block',
                }}
              />
            }
            title={t('Colour')}
            note={t('Yours in every chart')}
            to="account/colour"
          />
        </Rows>
        <style>{DOOR}</style>
        <Names
          mine
          name={full}
          court={nick}
          set={(a, b) => {
            sign(a)
            call(b)
          }}
          used={others}
        />
        <Group title={t('Phrases')} more={t('Change them')} to="account/phrases">
          <div className="chips wrap">
            {(as === 'member' ? ['That was in.', 'Let.'] : off ? ['Vamos.'] : YOUR).map((x, i) => (
              <span
                className="tag"
                key={x}
                style={{
                  fontSize: 'calc(15px * var(--ts))',
                  padding: '9px 13px',
                  borderRadius: 13,
                  ...(i ? { background: 'var(--panel)' } : { background: q.colour, color: INK }),
                }}
              >
                {x}
              </span>
            ))}
          </div>
          <p className="small q" style={{ padding: '0 4px' }}>
            {t('The first one goes on your card. Your mates can use the rest as reactions.')}
          </p>
        </Group>
      </div>
    </Set>
  )
}
function Photo({ is = 'choose' }: { is?: 'choose' | 'crop' | 'starter' | 'failed' }) {
  const t = useT(),
    { p } = useApp(),
    src = is === 'failed' ? undefined : ME
  const body =
    is === 'crop' ? (
      <>
        <div
          style={{
            position: 'relative',
            alignSelf: 'center',
            width: 'min(100%, 300px)',
            aspectRatio: '1',
            borderRadius: 30,
            overflow: 'hidden',
            background: INK,
          }}
        >
          <img
            src={A + 'faces/maya.webp'}
            alt={t('Your new photo')}
            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.42 }}
          />
          <span
            style={{
              position: 'absolute',
              inset: 18,
              borderRadius: '50%',
              overflow: 'hidden',
              boxShadow: '0 0 0 4px #d8ff3e',
            }}
          >
            <img
              src={A + 'faces/maya.webp'}
              alt=""
              style={{ width: '113.6%', height: '113.6%', margin: '-6.8%', objectFit: 'cover' }}
            />
          </span>
        </div>
        <p className="c">{t('Drag to move it, pinch to make it bigger.')}</p>
        <div className="row mid g16">
          <Coin who={ME} size={64} />
          <Coin who={ME} size={36} />
          <Coin who={ME} size={22} />
          <span className="small q">{t('Big, small and very small')}</span>
        </div>
      </>
    ) : is === 'starter' ? (
      <>
        <div className="row g16">
          <Coin who={ME} size={96} />
          <p className="grow">
            {t('Finn picked this one for you. Keep it, choose your own, or go by your initial.')}
          </p>
        </div>
      </>
    ) : (
      <>
        {is === 'failed' && (
          <Note tone="err" icon={AlertTriangle}>
            {t('That file wouldn’t open. Try a JPG or PNG. Your old photo’s still here.')}
          </Note>
        )}
        <div className="row g16">
          <Coin who={ME} size={96} />
          <p className="grow">
            {t(
              'Your face, small and round. Anyone with a live invite to the squad can see it before they join.',
            )}
          </p>
        </div>
        <Rows>
          <Row
            icon={ImageIcon}
            title={p === 'web' ? t('Choose a file') : t('Choose a photo')}
            note={is === 'failed' ? undefined : t('You pick one. The app doesn’t see the rest.')}
            to="account/photo#crop"
          />
          <Row
            icon={Undo2}
            title={t('Go by your initial')}
            note={t('A big M in your colour')}
            to="account/profile"
          />
          <Row
            icon={Trash2}
            title={t('Remove this photo')}
            note={t('It goes for everyone, straight away')}
            danger
            to="account/profile"
          />
        </Rows>
      </>
    )
  void src
  return (
    <Profile
      over={
        <Sheet
          title={
            is === 'crop' ? t('Line it up') : is === 'starter' ? t('Is this you?') : t('Your photo')
          }
          foot={
            is === 'crop' ? (
              <>
                <Btn to="account/profile">{t('Use this photo')}</Btn>
                <Btn soft to="account/photo">
                  {t('Choose another')}
                </Btn>
              </>
            ) : is === 'starter' ? (
              <>
                <Btn to="account/profile">{t('Keep it')}</Btn>
                <Btn soft to="account/photo">
                  {t('Choose my own')}
                </Btn>
              </>
            ) : undefined
          }
        >
          {body}
        </Sheet>
      }
    />
  )
}
const SIXTEEN = [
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
  '#f7a6e8',
  '#b6d95c',
  '#c8d2ff',
  '#e8b48c',
  '#8fe0d0',
  '#ff9d9d',
]
function Colour() {
  const t = useT(),
    [c, set] = useState(SIXTEEN[0]),
    taken = new Map(SQUAD.filter((w) => w !== ME).map((w) => [PEOPLE[w].colour, w]))
  return (
    <Profile
      over={
        <Sheet title={t('Your colour')} foot={<Btn to="account/profile">{t('Use this colour')}</Btn>}>
          <p>{t('It’s your line in every chart and the ring round your face. One each.')}</p>
          <div
            role="radiogroup"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}
          >
            {SIXTEEN.map((k) => {
              const w = taken.get(k)
              return (
                <button
                  type="button"
                  role="radio"
                  key={k}
                  aria-checked={c === k}
                  disabled={!!w}
                  aria-label={w ? t('Taken by {0}', n(w)) : k}
                  onClick={() => set(k)}
                  style={{
                    position: 'relative',
                    aspectRatio: '1.25',
                    borderRadius: 20,
                    background: k,
                    color: INK,
                    display: 'grid',
                    placeItems: 'center',
                    boxShadow: c === k ? '0 0 0 3px var(--panel), 0 0 0 6px var(--on)' : undefined,
                  }}
                >
                  {w ? (
                    <Coin who={w} size={34} style={{ boxShadow: `0 0 0 2.5px ${INK}` }} />
                  ) : c === k ? (
                    <Check size={26} strokeWidth={3.4} />
                  ) : null}
                </button>
              )
            })}
          </div>
          <p className="small q">{t('The ones with a face on are taken.')}</p>
        </Sheet>
      }
    />
  )
}
function Phrases({ is = 'four' }: { is?: 'four' | 'long' | 'same' | 'full' }) {
  const t = useT(),
    l =
      is === 'four'
        ? YOUR
        : is === 'full'
          ? [...YOUR, 'Out.', 'My bad', 'Vamos', 'Lob it']
          : is === 'same'
            ? ['Mine.', 'Yours.', 'Long.', 'Mine.']
            : ['Mine.', 'Yours.', 'Long.', 'That was clearly in'],
    full = l.length === 8,
    last = l.length - 1
  return (
    <Set
      on="account/profile"
      h={t('Things you say')}
      p={t('Two words, ten characters. Yes, that’s tight.')}
      dock={
        <Btn size="lg" notReady={is === 'long' || is === 'same'} to="account/profile">
          {t('Save your phrases')}
        </Btn>
      }
    >
      <div className="col">
        {l.map((x, i) => (
          <div className="row top g8" key={i}>
            <div className="grow">
              <Field
                label={i === 0 ? t('On your card') : i === 1 ? t('For chat and reactions') : undefined}
                value={x}
                focus={i === last && is !== 'four' && !full}
                err={
                  i === last && is === 'long'
                    ? t('Too long by nine. “It was in” fits.')
                    : i === last && is === 'same'
                      ? t('You’ve already got that one.')
                      : undefined
                }
                end={
                  <span className="small q" style={{ flex: 'none' }}>
                    {x.length}/10
                  </span>
                }
              />
            </div>
            {i > 0 && (
              <button
                type="button"
                aria-label={t('Remove {0}', x)}
                className="ib"
                style={{ marginTop: i === 1 ? 32 : 5 }}
              >
                <X size={20} strokeWidth={2.4} />
              </button>
            )}
          </div>
        ))}
      </div>
      {full ? (
        <p className="q">{t('That’s all eight. Take one out to add another.')}</p>
      ) : (
        <div>
          <Btn soft size="sm" icon={Plus}>
            {t('Add another')}
          </Btn>
          <p className="small q" style={{ paddingTop: 8 }}>
            {t('{0} of 8', l.length)}
          </p>
        </div>
      )}
    </Set>
  )
}

/* ---------- this device */
function Look({ is = 'system' }: { is?: 'system' | 'still' | 'forced' }) {
  const t = useT(),
    [v, set] = useState('system'),
    [still, calm] = useState(is === 'still'),
    { p } = useApp()
  const face = (day: boolean, half?: 'l' | 'r') => (
    <span
      style={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'end center',
        background: day ? '#cabaff' : INK,
        clipPath:
          half === 'l'
            ? 'polygon(0 0,58% 0,42% 100%,0 100%)'
            : half === 'r'
              ? 'polygon(58% 0,100% 0,100% 100%,42% 100%)'
              : undefined,
      }}
    >
      <img
        src={`${A}court/corner-${day ? 'blue-day' : 'violet-night'}.webp`}
        alt=""
        style={{ width: '128%', marginBottom: day ? 16 : 10 }}
      />
    </span>
  )
  return (
    <Set on="account/look" h={t('Light, dark and movement')} p={t('Only changes this device.')}>
      <div role="radiogroup" aria-label={t('Light or dark')} className="grid3">
        {(
          [
            ['system', p === 'web' ? t('Same as my computer') : t('Same as my phone')],
            ['day', t('Light')],
            ['night', t('Dark')],
          ] as const
        ).map(([k, l]) => (
          <button
            type="button"
            role="radio"
            key={k}
            aria-checked={v === k}
            onClick={() => set(k)}
            className="col g8"
            style={{ alignItems: 'center', textAlign: 'center' }}
          >
            <span
              style={{
                position: 'relative',
                width: '100%',
                aspectRatio: '1/1.15',
                borderRadius: 24,
                overflow: 'hidden',
                boxShadow: v === k ? '0 0 0 3px var(--sky), 0 0 0 7px var(--ink)' : undefined,
              }}
            >
              {k === 'system' ? (
                <>
                  {face(true, 'l')}
                  {face(false, 'r')}
                </>
              ) : (
                face(k === 'day')
              )}
            </span>
            <span className="row g8 b" style={{ minHeight: 30 }}>
              {v === k && <Check size={18} strokeWidth={3} style={{ flex: 'none' }} />}
              {l}
            </span>
          </button>
        ))}
      </div>
      <Group
        title={t('Movement')}
        note={
          is === 'forced'
            ? undefined
            : t('You still see every draw and every result. They just arrive without the bouncing.')
        }
      >
        <Rows>
          <SwitchRow
            title={t('Less movement')}
            note={
              is === 'forced'
                ? t(
                    'On, because your device asks every app for less. Change it in your device’s settings.',
                  )
                : t('No drops, no ball rain, no sliding')
            }
            on={still || is === 'forced'}
            set={calm}
            off={is === 'forced'}
          />
        </Rows>
      </Group>
    </Set>
  )
}
const LANGS: [string, string][] = [
  ['English', 'English'],
  ['Español', 'Spanish'],
  ['Italiano', 'Italian'],
  ['Français', 'French'],
  ['Deutsch', 'German'],
  ['Português', 'Portuguese'],
  ['Nederlands', 'Dutch'],
  ['Svenska', 'Swedish'],
  ['Suomi', 'Finnish'],
  ['Dansk', 'Danish'],
]
function Language({ is = 'list' }: { is?: 'list' | 'loading' | 'failed' }) {
  const t = useT(),
    [v, set] = useState('English')
  return (
    <Set
      on="account/language"
      h={t('Language')}
      p={t('Only changes this device. Everyone else keeps theirs.')}
    >
      {is === 'failed' && (
        <Note tone="err" icon={WifiOff}>
          {t('Italian didn’t download. You’re still in English.')}{' '}
          <button
            type="button"
            className="b"
            style={{
              textDecoration: 'underline',
              textUnderlineOffset: 3,
              minHeight: 40,
              display: 'block',
            }}
          >
            {t('Try Italian again')}
          </button>
        </Note>
      )}
      <div className="rows" role="radiogroup">
        {LANGS.map(([own, en]) => (
          <button
            type="button"
            className="r"
            role="radio"
            aria-checked={v === own}
            key={own}
            onClick={() => set(own)}
          >
            <span className="t">
              <b lang="x">{own}</b>
              {own !== en && <small>{t(en)}</small>}
            </span>
            {is === 'loading' && en === 'Italian' ? (
              <i className="spin" />
            ) : (
              <Tick round on={v === own && !(is === 'loading' && en === 'Italian')} />
            )}
          </button>
        ))}
      </div>
      <p className="small q" style={{ padding: '0 4px' }}>
        {t('Phrases, greetings and chat stay in whatever language they were written.')}
      </p>
    </Set>
  )
}
const CLIPS: [string, string, number, string[]][] = [
  ['Not again', 'Finn, every week', 1.4, ['Sit-out reveal']],
  ['That was in', 'Finn, being wrong', 0.9, ['Score sent', 'Match reactions']],
  ['The Zoe laugh', 'You know the one', 2.2, ['Team reveal']],
  ['Vamos', 'Max, at the warm-up', 0.8, ['I’m in']],
]
const PlayBtn = ({ label, on, off }: { label: string; on?: boolean; off?: boolean }) => {
  const [v, s] = useState(!!on)
  return (
    <button
      type="button"
      aria-label={v ? `Stop ${label}` : `Play ${label}`}
      disabled={off}
      onClick={() => s(!v)}
      style={{
        flex: 'none',
        width: 44,
        height: 44,
        borderRadius: '50%',
        display: 'grid',
        placeItems: 'center',
        background: v ? 'var(--lime)' : 'var(--raise)',
        color: v ? INK : 'var(--on)',
        opacity: off ? 0.45 : 1,
      }}
    >
      {v ? (
        <Pause size={19} strokeWidth={2.6} fill="currentColor" />
      ) : (
        <Play size={19} strokeWidth={2.4} fill="currentColor" style={{ marginLeft: 2 }} />
      )}
    </button>
  )
}
function Sound({ is = 'on' }: { is?: 'on' | 'off' | 'failed' | 'none' | 'loading' }) {
  const t = useT(),
    [on, set] = useState(is !== 'off'),
    { p } = useApp()
  return (
    <Set
      on="account/sound"
      h={t('Sound')}
      p={t('Off until you say so. Alerts have their own sound, in Alerts.')}
    >
      <Rows>
        <SwitchRow
          icon={on ? Volume2 : VolumeX}
          title={t('Sounds in the app')}
          note={t('Short ones, for draws, scores and saves')}
          on={on}
          set={set}
        />
        {on && (
          <Row
            lead={<PlayBtn label={t('a test sound')} />}
            title={t('Try it')}
            note={
              p === 'ios'
                ? t('Nothing? Check the silent switch and the volume.')
                : t('Nothing? Turn the volume up.')
            }
          />
        )}
      </Rows>
      <Group
        title={t('The Thursday Club’s own sounds')}
        note={is === 'none' ? undefined : t('Playing one here only plays it to you.')}
      >
        {is === 'none' ? (
          <p className="q" style={{ padding: '0 4px' }}>
            {t('Nobody’s recorded any yet. Maya can add them in Squad style.')}
          </p>
        ) : (
          <Rows>
            <SwitchRow
              icon={Music}
              title={t('Use them on this device')}
              note={on ? t('“Thursday noises”, four clips') : t('Turn on sounds in the app first')}
              on={on}
              off={!on}
            />
            {is === 'failed' ? (
              <Row
                icon={CloudOff}
                title={t('The clips didn’t load')}
                note={t('The normal sounds will play instead')}
                end={
                  <Btn soft size="sm">
                    {t('Try again')}
                  </Btn>
                }
              />
            ) : is === 'loading' ? (
              <Row
                lead={<i className="spin" style={{ margin: 10 }} />}
                title={t('Fetching four clips')}
              />
            ) : (
              CLIPS.map(([name, , sec, ev]) => (
                <Row
                  key={name}
                  lead={<PlayBtn label={name} off={!on} />}
                  title={name}
                  note={ev.map((e) => t(e)).join(', ')}
                  end={<span className="small q tab">{sec} s</span>}
                />
              ))
            )}
          </Rows>
        )}
      </Group>
    </Set>
  )
}
function Web({ is = 'ready' }: { is?: 'ready' | 'busy' | 'failed' }) {
  const t = useT()
  return (
    <Set
      on="account/web"
      h={t('Carry on in a browser')}
      p={t('A few jobs only work on the web for now. You’ll be signed in as Maya when you get there.')}
      dock={
        <Btn size="lg" icon={ArrowUpRight} busy={is === 'busy'}>
          {is === 'failed' ? t('Try again') : is === 'busy' ? t('Opening') : t('Open the browser')}
        </Btn>
      }
    >
      {is === 'failed' && (
        <Note tone="err" icon={WifiOff}>
          {t('The link couldn’t be made, so nothing opened. Check your signal and try again.')}
        </Note>
      )}
      <Group title={t('What’s waiting there')}>
        <Rows>
          <Row
            icon={FileUp}
            title={t('Bring in old results')}
            note={t('From a spreadsheet, or one at a time')}
          />
          <Row icon={Users} title={t('Hand over the squad or remove someone')} />
          <Row icon={ListOrdered} title={t('Change who rests first')} />
        </Rows>
      </Group>
      <Note icon={ShieldCheck}>
        {t(
          'The browser gets a private link that works once and lasts ten minutes. It counts as one of your eight devices.',
        )}
      </Note>
    </Set>
  )
}
function Demo({ is = 'lab' }: { is?: 'lab' | 'confirm' }) {
  const t = useT(),
    [k, set] = useState(is === 'confirm' ? 12 : 8)
  const over =
      is === 'confirm' ? (
        <Alert
          title={t('Start again with twelve?')}
          acts={
            <>
              <Btn to="squad">{t('Start again')}</Btn>
              <Btn soft to="account/demo">
                {t('Keep this one')}
              </Btn>
            </>
          }
        >
          {t('Everything you’ve tried in the demo goes. Real squads aren’t touched.')}
        </Alert>
      ) : undefined,
    who = [...LINE10, ...LINE].slice(0, k)
  return (
    <Set
      on="account/demo"
      as="demo"
      h={t('Demo lab')}
      p={t('A made-up squad on this device. Break it if you like.')}
      over={over}
      dock={
        <Btn size="lg" notReady={k === 8} to="account/demo#confirm">
          {t('Start again with {0}', k)}
        </Btn>
      }
    >
      <Panel gap={16}>
        <div className="row between">
          <h2 className="h">{t('How many of you?')}</h2>
          <span className="row g8">
            <button
              type="button"
              className="ib"
              aria-label={t('One fewer')}
              onClick={() => set(Math.max(4, k - 1))}
            >
              <Minus size={20} strokeWidth={2.6} />
            </button>
            <span className="num md tab c" style={{ width: 54 }} aria-live="polite">
              {k}
            </span>
            <button
              type="button"
              className="ib"
              aria-label={t('One more')}
              onClick={() => set(Math.min(16, k + 1))}
            >
              <Plus size={20} strokeWidth={2.6} />
            </button>
          </span>
        </div>
        <div className="row wrap" style={{ gap: 9 }} aria-hidden="true">
          {who.map((w, i) =>
            i < 10 ? (
              <Coin key={i} who={w} size={36} />
            ) : (
              <span key={i} className="coin ghost" style={{ '--c': '38px' } as any} />
            ),
          )}
        </div>
        <p className="q">{t('Four to sixteen. Changing it starts the demo again.')}</p>
      </Panel>
      <Rows>
        <Row
          icon={UserPlus}
          title={t('Start a real squad')}
          note={t('The demo stays here if you want it back')}
          to="welcome"
        />
      </Rows>
    </Set>
  )
}
function Decade({ is = 'offer' }: { is?: 'offer' | 'adding' | 'done' }) {
  const t = useT(),
    [y, set] = useState('2018')
  return (
    <Set
      on="account/decade"
      as="demo"
      h={is === 'done' ? t('Ten years on court.') : t('What would ten years look like?')}
      p={
        is === 'done'
          ? t('1,040 made-up matches. Pick the year you remember being good.')
          : t('Adds 944 older matches to the demo, so the stats have something to argue about.')
      }
      dock={
        is === 'done' ? (
          <Btn size="lg" to="stats">
            {t('See {0}', y)}
          </Btn>
        ) : (
          <Btn size="lg" busy={is === 'adding'} to="account/decade#done">
            {is === 'adding' ? t('Playing 944 matches') : t('Add ten years')}
          </Btn>
        )
      }
    >
      {is === 'done' ? (
        <div className="chips wrap">
          {Array.from({ length: 11 }, (_, i) => String(2016 + i)).map((x) => (
            <Chip key={x} on={x === y} onClick={() => set(x)}>
              {x}
            </Chip>
          ))}
        </div>
      ) : (
        <p className="q">{t('Only the demo changes. Start it again and they’re gone.')}</p>
      )}
    </Set>
  )
}
function About({ as }: { as?: Who }) {
  const t = useT(),
    { p } = useApp()
  return (
    <Set on="account/about" as={as} h={t('About Padel Riot')}>
      <Rows>
        <Row icon={Info} title={t('Version')} end={<span className="small q">0.3.0</span>} />
        <Row
          icon={Globe}
          title={as === 'selfhost' ? t('Connected to') : t('Hosted by')}
          note={as === 'selfhost' ? 'padel.example.org' : 'Padel Riot Cloud'}
          to={p === 'web' ? undefined : 'welcome'}
        />
        <Row
          icon={Server}
          title={t('Source code')}
          note={t('Free to run on your own server')}
          onClick={() => {}}
          end={<ArrowUpRight size={19} className="chev" />}
        />
        <Row
          icon={ShieldCheck}
          title={t('What we keep, and for how long')}
          onClick={() => {}}
          end={<ArrowUpRight size={19} className="chev" />}
        />
      </Rows>
    </Set>
  )
}

/* ---------- safety. Plain words, neutral colours, no jokes. */
type SafeIs = 'player' | 'organiser' | 'boss' | 'blocked' | 'block' | 'photo' | 'pause' | 'paused'
function Safety({ who = 'nico', is = 'player', over }: { who?: Name; is?: SafeIs; over?: ReactNode }) {
  const t = useT(),
    { s } = useApp(),
    w = n(who),
    boss = is === 'boss',
    blocked = is === 'blocked',
    mod = is === 'organiser' || is === 'photo' || is === 'pause' || is === 'paused'
  const ask =
    is === 'block' ? (
      <Alert
        title={t('Block {0}?', w)}
        acts={
          <>
            <Btn danger to="squad/safety#blocked">
              {t('Block {0}', w)}
            </Btn>
            <Btn soft to="squad/safety">
              {t('Cancel')}
            </Btn>
          </>
        }
      >
        {t(
          'You won’t see each other’s messages, reactions, phrases or photo. {0} isn’t told. You can still be in the same match, and scores still count.',
          w,
        )}
      </Alert>
    ) : is === 'photo' ? (
      <Alert
        title={t('Remove {0}’s photo?', w)}
        acts={
          <>
            <Btn danger to="squad/safety#organiser">
              {t('Remove the photo')}
            </Btn>
            <Btn soft to="squad/safety#organiser">
              {t('Cancel')}
            </Btn>
          </>
        }
      >
        {t('It goes for everyone and can’t be brought back. {0} can add another one.', w)}
      </Alert>
    ) : is === 'pause' ? (
      <Alert
        title={t('Pause {0}’s posting?', w)}
        acts={
          <>
            <Btn danger to="squad/safety#paused">
              {t('Pause posting')}
            </Btn>
            <Btn soft to="squad/safety#organiser">
              {t('Cancel')}
            </Btn>
          </>
        }
      >
        {t(
          '{0} won’t be able to post, react, or change name, photo or phrases. The photo and phrases are cleared now and don’t come back when you turn posting on again. {0} can still reply to matches, play and score.',
          w,
        )}
      </Alert>
    ) : undefined
  const inside = (
    <>
      <div className="row g16">
        {blocked || is === 'paused' ? (
          <Initial who={who} size={60} grey={blocked} />
        ) : (
          <Coin who={who} size={60} />
        )}
        <div className="grow">
          <p className="h">{w}</p>
          <p className="small q">
            {boss
              ? t('Runs {0}', CLUB)
              : blocked
                ? t('Blocked by you')
                : is === 'paused'
                  ? t('Posting is paused')
                  : CLUB}
          </p>
        </div>
      </div>
      <Rows>
        {blocked ? (
          <Row
            icon={Undo2}
            title={t('Unblock {0}', w)}
            note={t('You’ll see each other’s messages and photos again, old ones too')}
            to="squad/safety"
            chev={false}
          />
        ) : (
          <Row
            icon={Ban}
            title={t('Block {0}', w)}
            note={t('Hides messages, reactions and photos both ways. {0} isn’t told.', w)}
            to="squad/safety#block"
          />
        )}
        {boss ? (
          <Row
            icon={ShieldCheck}
            title={t('Report Maya to Padel Riot')}
            note={t('Maya runs the squad, so this goes to our support team and not to Maya')}
            to="squad/report-organiser"
          />
        ) : (
          !mod && (
            <>
              <Row
                icon={Flag}
                title={t('Report {0}', w)}
                note={t('Goes to Maya, who runs the squad')}
                to="squad/report"
              />
              <Row
                icon={ImageIcon}
                title={t('Report {0}’s photo', w)}
                note={t('Goes to Maya, who runs the squad')}
                to="squad/report#photo"
              />
            </>
          )
        )}
      </Rows>
      {mod && (
        <Group title={t('As the organiser')} note={t('{0}’s results stay as they are either way.', w)}>
          <Rows>
            {is === 'paused' ? (
              <SwitchRow
                icon={MessageCircle}
                title={t('Let {0} post', w)}
                note={t('The cleared photo and phrases won’t come back')}
              />
            ) : (
              <Row
                icon={Pause}
                title={t('Pause posting')}
                note={t('Clears the photo and phrases. {0} can still play and score.', w)}
                to="squad/safety#pause"
              />
            )}
            <Row
              icon={ImageIcon}
              title={t('Remove the photo')}
              note={is === 'paused' ? t('Already cleared') : t('{0} can add another', w)}
              to={is === 'paused' ? undefined : 'squad/safety#photo'}
            />
            <Row
              icon={ShieldCheck}
              title={t('Ask Padel Riot for help')}
              note={t('Private, for anything you shouldn’t handle alone')}
              to="support"
            />
          </Rows>
        </Group>
      )}
      <p className="small q" style={{ padding: '0 4px' }}>
        {t('If somebody’s in danger, call your local emergency number first.')}
      </p>
    </>
  )
  const veil = ask ?? over
  if (s === 'phone')
    return (
      <Page sky="page" nav={false} back title={t('Safety')} over={veil}>
        {inside}
      </Page>
    )
  return (
    <Page
      sky="page"
      tab="squad"
      back
      title={t('Safety')}
      over={veil}
      aside={
        <div style={{ padding: '20px 20px 0 4px' }}>
          <Panel gap={16}>
            <h2 className="h">{t('Who finds out')}</h2>
            <Facts
              of={[
                t('If you block {0}, nobody. {0} isn’t told.', w),
                boss
                  ? t('If you report Maya, only our support team.')
                  : mod
                    ? t('Reports come to you. You see who sent them, and {0} doesn’t.', w)
                    : t('If you report {0}, only Maya. Maya sees your name, and {0} doesn’t.', w),
                ...(mod ? [t('If you pause posting, {0} sees that you did.', w)] : []),
                t('Nothing ever shows on {0}’s profile.', w),
              ]}
            />
          </Panel>
        </div>
      }
    >
      <div className="col g16" style={{ maxWidth: 640 }}>
        <h1 className="scene" style={{ fontSize: 'calc(46px * var(--hs,1))' }}>
          {t('Block or report')}
        </h1>
        {inside}
      </div>
    </Page>
  )
}
function Report({
  is = 'person',
}: {
  is?: 'person' | 'photo' | 'sending' | 'sent' | 'failed' | 'full'
}) {
  const t = useT(),
    photo = is === 'photo'
  if (is === 'sent')
    return (
      <Safety
        over={
          <Sheet
            title={t('Report sent')}
            foot={
              <>
                <Btn to="squad">{t('Back to the squad')}</Btn>
                <Btn soft to="squad/safety#block">
                  {t('Block Nico too')}
                </Btn>
              </>
            }
          >
            <p>
              {t(
                'Maya will see that you reported Nico. Nobody else does, and nothing shows on Nico’s profile. Maya decides what happens next.',
              )}
            </p>
          </Sheet>
        }
      />
    )
  if (is === 'full')
    return (
      <Safety
        over={
          <Sheet
            title={t('You have eight reports open')}
            foot={<Btn to="support">{t('Contact support privately')}</Btn>}
          >
            <p>
              {t(
                'Maya needs to look at those before you can send another. If it can’t wait, tell us instead.',
              )}
            </p>
          </Sheet>
        }
      />
    )
  return (
    <Safety
      over={
        <Sheet
          title={photo ? t('Report Nico’s photo') : t('Report Nico')}
          foot={
            <>
              <Btn busy={is === 'sending'} to="squad/report#sent">
                {is === 'failed' ? t('Try again') : t('Send the report')}
              </Btn>
              <Btn soft to="squad/safety">
                {t('Cancel')}
              </Btn>
            </>
          }
        >
          {is === 'failed' && (
            <Note tone="err" icon={WifiOff}>
              {t('Not sent. You might be offline. Maya hasn’t seen anything yet.')}
            </Note>
          )}
          <Rows>
            <Row
              lead={<Coin who="nico" size={photo ? 56 : 44} />}
              title={photo ? t('Nico’s profile photo') : 'Nico'}
              note={
                photo
                  ? t('The photo itself is sent with the report')
                  : t('The whole profile, not one message')
              }
            />
            <Row
              lead={<Coin who="maya" size={44} />}
              title={t('Goes to Maya')}
              note={t('Maya sees your name on it. Nico doesn’t.')}
            />
          </Rows>
          <p className="small q">
            {t(
              'About one message? Press and hold it in the chat and report it there, so Maya can see it. Reports are kept for 30 days.',
            )}
          </p>
        </Sheet>
      }
    />
  )
}
const ReportBoss = ({ host }: { host?: boolean }) => {
  const t = useT()
  return (
    <Safety
      who="maya"
      is="boss"
      over={
        <Sheet
          title={host ? t('Contact whoever hosts this') : t('Tell Padel Riot')}
          foot={
            host ? (
              <Btn icon={Copy}>{t('Copy the server address')}</Btn>
            ) : (
              <>
                <Btn to="support">{t('Write to support')}</Btn>
                <Btn soft to="squad/safety#boss">
                  {t('Cancel')}
                </Btn>
              </>
            )
          }
        >
          <p>
            {host
              ? t(
                  'This squad runs on somebody’s own server, padel.example.org. Padel Riot can’t see it or change it. Speak to the person who runs the server.',
                )
              : t(
                  'Maya runs the squad, so Maya isn’t told and can’t see what you write. We’ll know which squad and who it’s about. Say what happened in your own words.',
                )}
          </p>
          <Note icon={ShieldCheck}>
            {host
              ? t(
                  'If the host is the person you’re worried about, you can block them, or delete your profile here.',
                )
              : t('Please don’t put it in the squad chat. Everyone can read that.')}
          </Note>
        </Sheet>
      }
    />
  )
}
function Restricted() {
  const t = useT(),
    yes = [
      t('Say if you’re in or out'),
      t('Play, and be in the draws'),
      t('Add a score and agree one'),
      t('Guess the score'),
      t('See the table and your numbers'),
    ],
    no = [t('Post in chat or react'), t('Change your name, photo or phrases')]
  return (
    <Set
      on="account/profile"
      as="member"
      h={t('Posting is paused')}
      p={t('Maya turned this off for you in The Thursday Club.')}
      dock={
        <Btn soft to="support">
          {t('I think this is a mistake')}
        </Btn>
      }
    >
      <div className="cols">
        <Panel gap={8}>
          <h2 className="h">{t('Still works')}</h2>
          {yes.map((x) => (
            <div className="row top g8" key={x}>
              <Check
                size={19}
                strokeWidth={2.8}
                className="good"
                style={{ flex: 'none', marginTop: 2 }}
              />
              {x}
            </div>
          ))}
        </Panel>
        <Panel gap={8}>
          <h2 className="h">{t('Off for now')}</h2>
          {no.map((x) => (
            <div className="row top g8" key={x}>
              <X size={19} strokeWidth={2.8} style={{ flex: 'none', marginTop: 2 }} />
              {x}
            </div>
          ))}
        </Panel>
      </div>
      <p className="q">
        {t(
          'Talk to Maya to get it turned back on. Your old photo and phrases were cleared, so you’d add new ones.',
        )}
      </p>
    </Set>
  )
}
function Reports({ is = 'two' }: { is?: 'two' | 'none' | 'done' }) {
  const t = useT(),
    { s } = useApp()
  const one = (who: Name, by: Name, kind: string, when: string, quote?: string) => (
    <Panel gap={12}>
      <div className="row">
        <Coin who={who} size={44} />
        <div className="grow">
          <h2 className="h">{kind}</h2>
          <p className="small q">{t('From {0}, {1}', n(by), when)}</p>
        </div>
      </div>
      {quote && (
        <blockquote
          style={{ margin: 0, padding: '10px 14px', borderRadius: 16, background: 'var(--raise)' }}
        >
          <b className="small">{n(who)}</b>
          <br />
          {quote}
        </blockquote>
      )}
      {quote ? (
        <Rows bare>
          <Row icon={MessageCircle} title={t('See it in the chat')} to="match/chat" />
          <Row
            icon={SlidersHorizontal}
            title={t('Pause posting or remove the photo')}
            to="squad/safety#organiser"
          />
        </Rows>
      ) : (
        <>
          <div className="row g16">
            <Coin who={who} size={96} />
            <p className="small q grow">{t('This is the photo that was reported.')}</p>
          </div>
          <Rows bare>
            <Row
              icon={ImageIcon}
              title={t('Remove the photo')}
              to="squad/safety"
              params={{ who: 'jay', is: 'photo' }}
            />
            <Row
              icon={SlidersHorizontal}
              title={t('Pause posting')}
              to="squad/safety"
              params={{ who: 'jay', is: 'pause' }}
            />
          </Rows>
        </>
      )}
      <div>
        <Btn soft to="organiser/reports#done">
          {t('Mark as looked at')}
        </Btn>
      </div>
    </Panel>
  )
  return (
    <Set
      on="organiser/reports"
      kind="org"
      max={920}
      h={t('Reports')}
      p={
        is === 'none'
          ? undefined
          : t('Only you can see these. Marking one as looked at doesn’t delete anything.')
      }
      over={is === 'done' ? <Toast>{t('Marked as looked at')}</Toast> : undefined}
    >
      {is === 'none' ? (
        <div className="col g8">
          <p className="lead">
            {t(
              'Nothing to look at. If somebody reports a person, a photo or a message, it comes here and only you see it.',
            )}
          </p>
          <p className="small q">{t('Reports are kept for 30 days.')}</p>
        </div>
      ) : (
        <div className={s === 'wide' ? 'cols' : 'col'}>
          {is === 'two' &&
            one(
              'nico',
              'zoe',
              t('A message from Nico'),
              t('today, 17:20'),
              t('Nobody asked you, Zoe. Nobody ever does.'),
            )}
          {one('jay', 'ruby', t('Jay’s photo'), t('yesterday'))}
        </div>
      )}
    </Set>
  )
}

/* ---------- running the squad */
const Needs = () => {
  const t = useT()
  return (
    <Rows>
      <Row
        lead={<Coin who="indi" size={42} />}
        title={t('Indi’s waiting to be let in')}
        note={t('Asked two hours ago. Open until tomorrow, 16:40.')}
        to="invite"
      />
      <Row
        icon={Flag}
        title={t('Two reports to look at')}
        note={t('Only you can see them')}
        to="organiser/reports"
      />
    </Rows>
  )
}
function Organiser({ is = 'organiser' }: { is?: 'organiser' | 'selfhost' | 'fresh' | 'notyou' }) {
  const t = useT(),
    { s, go } = useApp(),
    as: Who = is === 'selfhost' ? 'selfhost' : is === 'fresh' ? 'fresh' : 'organiser'
  if (is === 'notyou')
    return (
      <Page sky="page" tab="squad" back="squad" title={t('Run the squad')} nav={s !== 'phone'}>
        <div className="col g16" style={{ maxWidth: 560 }}>
          <Coin who="maya" size={84} />
          <h1 className="scene">{t('This bit’s Maya’s.')}</h1>
          <p className="lead q">
            {t('Only the organiser can open these settings. If something needs changing, ask Maya.')}
          </p>
          <div>
            <Btn to="squad">{t('Back to the squad')}</Btn>
          </div>
        </div>
      </Page>
    )
  const h = is === 'fresh' ? t('Three jobs, then play.') : t('Your squad, your rules.')
  const setup = (
    <Rows>
      {(
        [
          [true, t('Name it'), CLUB, 'organiser/setup'],
          [false, t('Say where you play'), t('Saves typing it for every match'), 'organiser/setup'],
          [false, t('Invite three more'), t('One link for the group chat'), 'invite'],
        ] as [boolean, string, string, string][]
      ).map(([ok, a, b, to]) => (
        <Row key={a} lead={<Tick round on={ok} />} title={a} note={b} to={to} />
      ))}
    </Rows>
  )
  if (s === 'phone')
    return (
      <Page sky="page" nav={false} back="squad" title={t('Run the squad')}>
        <h1 className="scene" style={{ fontSize: 'calc(38px * var(--hs,1))' }}>
          {h}
        </h1>
        {is === 'fresh' ? setup : <Needs />}
        <Index kind="org" as={as} />
      </Page>
    )
  const nums = (
    <div className={is === 'selfhost' ? 'grid3' : 'grid2'}>
      <Panel>
        <Stat
          label={t('People')}
          value={is === 'fresh' ? 1 : 8}
          note={
            is === 'fresh'
              ? t('Just you')
              : is === 'selfhost'
                ? t('of 8 places')
                : t('No limit on Cloud')
          }
        />
      </Panel>
      <Panel>
        <Stat
          label={t('Matches')}
          value={is === 'fresh' ? 0 : 96}
          note={is === 'fresh' ? t('Not yet') : t('Since March')}
        />
      </Panel>
      {is === 'selfhost' && (
        <Panel>
          <Stat label={t('Storage')} value="43" unit="%" note={t('of 16 MB')} />
        </Panel>
      )}
    </div>
  )
  return (
    <Set on="organiser" kind="org" as={as} h={h} max={860}>
      {is === 'fresh' ? setup : <Needs />}
      {nums}
      <button
        type="button"
        onClick={() => go('squad/style')}
        style={{
          ...paint('#0c1240', true),
          borderRadius: 28,
          overflow: 'hidden',
          padding: '20px 22px 0',
          display: 'grid',
          gridTemplateColumns: '1fr 1.25fr',
          gap: 12,
          alignItems: 'end',
        }}
      >
        <span style={{ paddingBottom: 22, alignSelf: 'center' }}>
          <span className="title" style={{ display: 'block' }}>
            {t('Make it look like yours')}
          </span>
          <span className="small" style={{ display: 'block', paddingTop: 6, color: '#dfe3ff' }}>
            {t('Court colour, badge, greetings and the noises you make.')}
          </span>
        </span>
        <Pitch
          view="low"
          turf="blue"
          night={false}
          style={{ marginBottom: -8 }}
          people={[
            { who: 'maya', x: -1, z: 5 },
            { who: 'finn', x: 2, z: 1.5 },
            { who: 'zoe', x: -1, z: -3 },
            { who: 'jay', x: 2, z: -6.5 },
          ]}
          coin={2.4}
        />
      </button>
    </Set>
  )
}
function Setup({ is = 'cloud' }: { is?: 'cloud' | 'selfhost' | 'small' | 'changed' | 'saved' }) {
  const t = useT(),
    host = is === 'selfhost' || is === 'small',
    [k, set] = useState(is === 'small' ? 6 : 8),
    low = k < 8
  return (
    <Set
      on="organiser/setup"
      kind="org"
      as="selfhost"
      h={t('Name, court and time')}
      p={t('What every new match starts with.')}
      over={is === 'saved' ? <Toast>{t('Saved for everyone')}</Toast> : undefined}
      dock={
        <>
          <Btn size="lg" notReady={host && low} to="organiser/setup#saved">
            {is === 'changed' ? t('Save mine') : t('Save for everyone')}
          </Btn>
          {is === 'changed' && (
            <Btn soft to="organiser">
              {t('Keep the newer one')}
            </Btn>
          )}
        </>
      }
    >
      {is === 'changed' && (
        <Note icon={RefreshCw} tone="orange">
          {t(
            'These were changed on another device a minute ago. What you’ve typed here is still here. Which one do you want?',
          )}
        </Note>
      )}
      <Field label={t('Squad name')} value={CLUB} help={t('{0} of 42 characters', CLUB.length)} />
      <Field
        label={t('Where you usually play')}
        value={NIGHT.venue}
        icon={MapPin}
        help={t('Filled in for you each time. You can still change it for one match.')}
      />
      <Select
        label={t('Time where you play')}
        value={t('London, UK time')}
        icon={Globe}
        to="organiser/zone"
        help={t('It’s 18:42 there now. Matches already booked keep the time they were booked in.')}
      />
      {host ? (
        <Panel>
          <div className="row between">
            <div className="grow">
              <h2 className="h">{t('Places in the squad')}</h2>
              <p className="small q">{t('Eight taken. Four to sixteen.')}</p>
            </div>
            <span className="row g8">
              <button
                type="button"
                className="ib"
                aria-label={t('One fewer')}
                onClick={() => set(Math.max(4, k - 1))}
              >
                <Minus size={20} strokeWidth={2.6} />
              </button>
              <span className="num md tab c" style={{ width: 50 }} aria-live="polite">
                {k}
              </span>
              <button
                type="button"
                className="ib"
                aria-label={t('One more')}
                onClick={() => set(Math.min(16, k + 1))}
              >
                <Plus size={20} strokeWidth={2.6} />
              </button>
            </span>
          </div>
          {low ? (
            <p className="bad b" role="alert">
              {t('There are eight of you already, so it can’t go below eight.')}
            </p>
          ) : (
            k === 8 && <p className="small q">{t('It’s full. Add a place before you let Indi in.')}</p>
          )}
        </Panel>
      ) : (
        <Rows>
          <Row
            icon={Users}
            title={t('As many people as you like')}
            note={t('No limit on Cloud. Eight so far.')}
          />
        </Rows>
      )}
    </Set>
  )
}
const ZONES: [string, string, string, string][] = [
  ['Madrid', 'Spain', '19:42', 'One hour ahead of London'],
  ['Las Palmas', 'Canary Islands, Spain', '18:42', 'Same as London'],
  ['Lisbon', 'Portugal', '18:42', 'Same as London'],
  ['Dublin', 'Ireland', '18:42', 'Same as London'],
  ['Stockholm', 'Sweden', '19:42', 'One hour ahead'],
  ['Buenos Aires', 'Argentina', '15:42', 'Three hours behind'],
]
function Zone({ is = 'start' }: { is?: 'start' | 'search' | 'none' | 'check' }) {
  const t = useT(),
    found: [string, string, string, string][] = [
      ['Málaga', 'Spain', '19:42', 'Uses Madrid time'],
      ['Malmö', 'Sweden', '19:42', 'Uses Stockholm time'],
      ['Malta', 'Valletta', '19:42', 'One hour ahead'],
    ]
  const row = ([c, land, clock, diff]: [string, string, string, string]) => (
    <Row
      key={c}
      title={c}
      note={`${t(land)}. ${t(diff)}`}
      end={<span className="num sm tab">{clock}</span>}
      to="organiser/zone#check"
      chev={false}
    />
  )
  const over =
    is === 'check' ? (
      <Alert
        title={t('Use Madrid time?')}
        acts={
          <>
            <Btn to="organiser/setup#saved">{t('Use Madrid time')}</Btn>
            <Btn soft to="organiser/zone">
              {t('Cancel')}
            </Btn>
          </>
        }
      >
        {t(
          'New matches will be in Madrid time, one hour ahead of London. Thursday’s stays at 19:00 in London, and old results don’t move.',
        )}
      </Alert>
    ) : undefined
  return (
    <Set
      on="organiser/setup"
      kind="org"
      h={t('What time is it on court?')}
      p={t('Type the town you play in. You don’t need to know its time zone.')}
      over={over}
    >
      <Field
        ph={t('Town or country')}
        value={is === 'search' ? 'mal' : is === 'none' ? 'padelville' : undefined}
        focus={is === 'search' || is === 'none'}
        icon={Search}
      />
      {is === 'search' ? (
        <Rows>{found.map(row)}</Rows>
      ) : is === 'none' ? (
        <div className="col g8">
          <p className="lead">{t('No town called padelville.')}</p>
          <p className="q">
            {t('Try the nearest big one, or the country. The time’s usually the same.')}
          </p>
        </div>
      ) : (
        <>
          <Group title={t('Now')}>
            <div className="rows">
              <div className="r me">
                <MapPin size={22} style={{ flex: 'none' }} />
                <span className="t">
                  <b>{t('London')}</b>
                  <small>{t('United Kingdom. Also what this device says.')}</small>
                </span>
                <span className="num sm tab">18:42</span>
                <Check size={22} strokeWidth={3} />
              </div>
            </div>
          </Group>
          <Group title={t('Where people play padel')}>
            <Rows>{ZONES.map(row)}</Rows>
          </Group>
        </>
      )}
    </Set>
  )
}
function Rules({ is = 'on' }: { is?: 'on' | 'chat' | 'photos' | 'stale' }) {
  const t = useT(),
    { go } = useApp()
  const over =
    is === 'chat' ? (
      <Alert
        title={t('Turn chat off and delete it?')}
        acts={
          <>
            <Btn danger to="organiser/rules">
              {t('Delete all chat')}
            </Btn>
            <Btn soft to="organiser/rules">
              {t('Keep chat on')}
            </Btn>
          </>
        }
      >
        {t(
          'Every message in every match goes, for everyone, and can’t be brought back. Results and draws stay. Turning chat on again starts it empty.',
        )}
      </Alert>
    ) : is === 'photos' ? (
      <Alert
        title={t('Turn photos off and delete them?')}
        acts={
          <>
            <Btn danger to="organiser/rules">
              {t('Delete all photos')}
            </Btn>
            <Btn soft to="organiser/rules">
              {t('Keep photos on')}
            </Btn>
          </>
        }
      >
        {t(
          'Seven profile photos and two starter photos go for everyone, and can’t be brought back. People show as their initial in their colour.',
        )}
      </Alert>
    ) : undefined
  return (
    <Set
      on="organiser/rules"
      kind="org"
      h={t('Chat, photos and old results')}
      p={t('For the whole squad.')}
      over={over}
    >
      {is === 'stale' && (
        <Note icon={RefreshCw} tone="orange">
          {t(
            'These changed on another device while you were looking. This is how they are now. Nothing’s been deleted.',
          )}
        </Note>
      )}
      <Rows>
        <SwitchRow
          icon={MessageCircle}
          title={t('Match chat')}
          note={t('Everyone can read the latest 60 messages in each match')}
          on
          set={(v) => !v && go('organiser/rules#chat')}
        />
        <SwitchRow
          icon={Camera}
          title={t('Profile photos')}
          note={t('Anyone holding a live invite can see them')}
          on
          set={(v) => !v && go('organiser/rules#photos')}
        />
        <SwitchRow
          icon={History}
          title={t('Anyone can add old results')}
          note={t('Off, only you can. New scores still need all four to agree.')}
        />
      </Rows>
      <p className="small q" style={{ padding: '0 4px' }}>
        {t('Turning off chat or photos deletes what’s there. You’ll be asked first.')}
      </p>
      <Rows>
        <Row
          icon={Clock}
          title={t('Just want less old chat?')}
          note={t('Choose how long it’s kept instead')}
          to="organiser/storage#retention"
        />
      </Rows>
    </Set>
  )
}
function Order({ is = 'list' }: { is?: 'list' | 'moved' }) {
  const t = useT(),
    first: Name[] = ['maya', 'finn', 'jay', 'ruby', 'liv', 'nico', 'zoe', 'max'],
    [l, set] = useState<Name[]>(
      is === 'moved' ? ['maya', 'jay', 'finn', 'ruby', 'liv', 'nico', 'zoe', 'max'] : first,
    ),
    dirty = l.join() !== first.join()
  const move = (i: number, d: number) => {
    const m = [...l],
      [x] = m.splice(i, 1)
    m.splice(i + d, 0, x)
    set(m)
  }
  return (
    <Set
      on="organiser/order"
      kind="org"
      h={t('Who rests first?')}
      p={t(
        'Only for ties. Once people have played, real turns decide it and this list stays out of the way.',
      )}
      dock={
        <>
          <Btn size="lg" notReady={!dirty} to="organiser">
            {t('Save the order')}
          </Btn>
          {dirty && (
            <Btn soft onClick={() => set(first)}>
              {t('Put it back')}
            </Btn>
          )}
        </>
      }
    >
      <ol className="rows">
        {l.map((w, i) => (
          <li key={w} className="r">
            <span className="num sm q" style={{ width: 22 }}>
              {i + 1}
            </span>
            <Coin who={w} size={38} />
            <span className="t">
              <b>{n(w)}</b>
              {i === 0 && <small>{t('Rests first if it’s level')}</small>}
            </span>
            <button
              type="button"
              className="ib"
              style={{ background: 'var(--raise)', opacity: i ? 1 : 0.35 }}
              disabled={!i}
              aria-label={t('Move {0} up', n(w))}
              onClick={() => move(i, -1)}
            >
              <ArrowUp size={20} strokeWidth={2.5} />
            </button>
            <button
              type="button"
              className="ib"
              style={{ background: 'var(--raise)', opacity: i < 7 ? 1 : 0.35 }}
              disabled={i === 7}
              aria-label={t('Move {0} down', n(w))}
              onClick={() => move(i, 1)}
            >
              <ArrowDown size={20} strokeWidth={2.5} />
            </button>
          </li>
        ))}
      </ol>
      <p className="small q" style={{ padding: '0 4px' }}>
        {t('Changing this never changes a draw that’s been made, or a result.')}
      </p>
    </Set>
  )
}
function Past({ is = 'some' }: { is?: 'some' | 'none' }) {
  const t = useT(),
    { p } = useApp(),
    some = is === 'some',
    months = [10, 10, 10, 10, 11, 10, 10, 10, 10, 5]
  return (
    <Set
      on="organiser/history"
      kind="org"
      h={some ? t('96 matches and counting.') : t('Nothing on the board yet.')}
      p={
        some
          ? t('Every agreed result since March 2026.')
          : t('Played before you found us? Bring the old results in and the table starts full.')
      }
      dock={
        some ? (
          <Btn size="lg" to="matches/results">
            {t('See every result')}
          </Btn>
        ) : (
          <Btn size="lg" icon={Plus} to={p === 'web' ? 'nights/past' : 'account/web'}>
            {t('Add old results')}
          </Btn>
        )
      }
    >
      {some && (
        <Panel>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(10,1fr)',
              gap: 6,
              alignItems: 'end',
              height: 128,
            }}
            role="img"
            aria-label={t('Matches each month, March to December')}
          >
            {months.map((v, i) => (
              <span key={i} className="col g4" style={{ alignItems: 'center' }}>
                <b className="small tab">{v}</b>
                <i
                  style={{
                    width: '100%',
                    height: v * 7,
                    borderRadius: 7,
                    background: i === 4 ? 'var(--violet)' : 'var(--edge)',
                  }}
                />
              </span>
            ))}
          </div>
          <div
            style={{ display: 'grid', gridTemplateColumns: 'repeat(10,1fr)', gap: 6 }}
            aria-hidden="true"
          >
            {'MAMJJASOND'.split('').map((m, i) => (
              <span className="tiny q c" key={i}>
                {m}
              </span>
            ))}
          </div>
        </Panel>
      )}
      <Rows>
        {some && (
          <Row
            icon={Plus}
            title={t('Add old results')}
            note={t('One at a time, or a whole spreadsheet')}
            to={p === 'web' ? 'nights/past' : 'account/web'}
          />
        )}
        <Row
          icon={Download}
          title={t('Save them as a spreadsheet')}
          note={
            some
              ? t('Results only. It isn’t a backup and doesn’t free up any space.')
              : t('There’s nothing to save yet')
          }
          onClick={some ? () => {} : undefined}
          chev={false}
        />
      </Rows>
    </Set>
  )
}

/* ---------- members */
function Members({ is = 'list', who = 'nico' }: { is?: 'list' | 'one' | 'alone'; who?: Name }) {
  const t = useT(),
    { s, go } = useApp(),
    wide = s !== 'phone',
    [pick, set] = useState<Name>(who),
    w = n(pick)
  const acts = (
    <>
      <div className="row g16">
        <Coin who={pick} size={64} />
        <div>
          <h2 className="title">{w}</h2>
          <p className="small q">{t('Joined in March')}</p>
        </div>
      </div>
      <Rows bare={wide}>
        <Row
          icon={KeyRound}
          title={t('Get {0} back in', w)}
          note={t('New phone, lost phone, locked out')}
          to="organiser/reconnect"
        />
        <Row
          icon={Crown}
          title={t('Make {0} the organiser', w)}
          note={t('You stay a player')}
          to="organiser/handover"
        />
        <Row
          icon={ShieldCheck}
          title={t('Safety')}
          note={t('Pause posting or remove the photo')}
          to="squad/safety#organiser"
        />
        <Row
          icon={LogOut}
          danger
          title={t('Remove {0} from the squad', w)}
          note={t('Old results stay')}
          to="organiser/remove"
        />
      </Rows>
    </>
  )
  if (is === 'alone')
    return (
      <Set
        on="organiser/members"
        kind="org"
        h={t('Just you, so far.')}
        p={t('Once somebody joins, you can help them back in, hand over or remove them here.')}
        dock={
          <Btn size="lg" icon={UserPlus} to="invite">
            {t('Invite someone')}
          </Btn>
        }
      />
    )
  const list = (
    <Rows>
      {SQUAD.map((m) =>
        m === ME ? (
          <Row
            key={m}
            lead={<Coin who={m} size={40} />}
            title={t('Maya, you')}
            note={t('{0}. Runs the squad', FULL.maya)}
          />
        ) : (
          <button
            type="button"
            key={m}
            className="r"
            aria-pressed={wide ? pick === m : undefined}
            onClick={() => (wide ? set(m) : go('organiser/members', { is: 'one', who: m }))}
            style={wide && pick === m ? { background: 'var(--raise)' } : undefined}
          >
            <Coin who={m} size={40} />
            <span className="t">
              <b>{n(m)}</b>
              <small>{FULL[m]}</small>
            </span>
            <ChevronRight className="chev" size={20} strokeWidth={2.4} />
          </button>
        ),
      )}
    </Rows>
  )
  return (
    <Set
      on="organiser/members"
      kind="org"
      max={920}
      h={t('Members')}
      p={t('Eight of you. Choose someone to help them back in, hand over or remove them.')}
      over={is === 'one' && !wide ? <Sheet title="">{acts}</Sheet> : undefined}
      dock={
        wide ? undefined : (
          <Btn icon={UserPlus} size="lg" to="invite">
            {t('Invite someone')}
          </Btn>
        )
      }
    >
      {s === 'wide' ? (
        <div className="cols">
          <div className="col">{list}</div>
          <Panel gap={16}>{acts}</Panel>
        </div>
      ) : wide ? (
        <>
          <Panel gap={16}>{acts}</Panel>
          {list}
        </>
      ) : (
        list
      )}
    </Set>
  )
}
function Reconnect({ is = 'make' }: { is?: 'make' | 'ready' | 'copied' | 'failed' }) {
  const t = useT(),
    ready = is === 'ready' || is === 'copied'
  return (
    <Set
      on="organiser/members"
      kind="org"
      h={ready ? t('Send this to Nico only.') : t('Get Nico back in.')}
      p={
        ready
          ? t('Whoever opens it becomes Nico in The Thursday Club.')
          : t('For when Nico’s phone is gone and there’s no saved way back.')
      }
      over={
        is === 'copied' ? (
          <High>
            <Toast>{t('Copied. Send it to Nico, not the group.')}</Toast>
          </High>
        ) : undefined
      }
      dock={
        ready ? (
          <>
            <Btn size="lg" icon={Copy} to="organiser/reconnect#copied">
              {t('Copy Nico’s link')}
            </Btn>
            <Btn soft to="organiser/reconnect">
              {t('Cancel this link')}
            </Btn>
          </>
        ) : (
          <Btn size="lg" icon={KeyRound} to="organiser/reconnect#ready">
            {is === 'failed' ? t('Try again') : t('Make a private link')}
          </Btn>
        )
      }
    >
      {is === 'failed' && (
        <Note tone="err" icon={WifiOff}>
          {t('No link was made. Nico’s devices are still signed in. Check your signal and try again.')}
        </Note>
      )}
      <Rows>
        <Row lead={<Coin who="nico" size={48} />} title="Nico" note={CLUB} />
        {ready && (
          <Row
            icon={Clock}
            title={t('Works once, until 18:42 tomorrow')}
            note={t('Make a new one and this one stops')}
          />
        )}
      </Rows>
      <Group title={t('When Nico opens it')}>
        <Panel>
          <Facts
            of={[
              t('Nico’s other devices are all signed out.'),
              t('Nico keeps every match, score, photo and badge.'),
              t('Nico’s old saved link stops working and there’s a new one to save.'),
            ]}
          />
        </Panel>
      </Group>
      <Note icon={ShieldCheck}>
        {t(
          'Check it’s really Nico asking. Ring, or ask in person. Don’t put the link in the group chat.',
        )}
      </Note>
    </Set>
  )
}
function Handover({
  is = 'choose',
}: {
  is?: 'choose' | 'confirm' | 'waiting' | 'offer' | 'gone' | 'took'
}) {
  const t = useT(),
    { s } = useApp(),
    [v, set] = useState<Name>('finn'),
    w = n(v)
  if (is === 'offer' || is === 'gone' || is === 'took')
    return (
      <Page
        sky="page"
        tab="squad"
        back="home"
        nav={s !== 'phone'}
        title={is === 'took' ? '' : t('An offer from Maya')}
        dock={
          is === 'offer' ? (
            <>
              <Btn size="lg" icon={Crown} to="organiser/handover#took">
                {t('Take over the squad')}
              </Btn>
              <Btn soft to="home">
                {t('Not now')}
              </Btn>
            </>
          ) : is === 'took' ? (
            <>
              <Btn size="lg" icon={KeyRound} to="account/recovery">
                {t('Save your way back in')}
              </Btn>
              <Btn soft to="organiser">
                {t('Run the squad')}
              </Btn>
            </>
          ) : (
            <Btn size="lg" to="home">
              {t('Back to Home')}
            </Btn>
          )
        }
      >
        <div className="col g16" style={{ maxWidth: 720 }}>
          <div className="row g16">
            <Coin who="maya" size={72} style={{ opacity: is === 'took' ? 0.45 : 1 }} />
            <ChevronRight size={28} strokeWidth={2.6} aria-hidden="true" />
            <Coin who="finn" size={is === 'took' ? 96 : 72} />
          </div>
          <h1 className="scene" style={{ fontSize: `calc(${s === 'phone' ? 42 : 56}px * var(--hs,1))` }}>
            {is === 'gone'
              ? t('That offer’s gone.')
              : is === 'took'
                ? t('It’s your squad now.')
                : t('Run The Thursday Club?')}
          </h1>
          <p className="lead q">
            {is === 'gone'
              ? t(
                  'Maya took it back, or the 24 hours ran out. Nothing’s changed, and Maya still runs the squad.',
                )
              : is === 'took'
                ? t(
                    'Maya’s still a player. Any open invites and join requests were cancelled, so send a new link if you need one.',
                  )
                : t(
                    'Maya wants you to take over. Open until 18:42 tomorrow. If you leave it, nothing changes.',
                  )}
          </p>
          {is === 'offer' && (
            <GoesStays
              goes={[
                t('Maya can’t change the squad any more'),
                t('Open invites and join requests are cancelled'),
              ]}
              stays={[
                t('Everyone’s results, chat and photos'),
                t('Maya, as a player'),
                t('Your own profile and numbers'),
              ]}
            />
          )}
          {is === 'took' && (
            <Note icon={KeyRound}>
              {t(
                'You’re the only one who can let people back in now. Save your own way back before you do anything else.',
              )}
            </Note>
          )}
        </div>
      </Page>
    )
  if (is === 'waiting')
    return (
      <Set
        on="organiser/handover"
        kind="org"
        h={t('Waiting for Finn.')}
        p={t('You still run the squad until Finn says yes. The offer ends at 18:42 tomorrow.')}
        dock={
          <Btn soft to="organiser/handover">
            {t('Take back the offer')}
          </Btn>
        }
      >
        <Rows>
          <Row
            lead={<Coin who="finn" size={48} mark="wait" />}
            title={t('Offered to Finn')}
            note={t('Finn sees it on Home')}
          />
        </Rows>
      </Set>
    )
  return (
    <Set
      on="organiser/handover"
      kind="org"
      h={t('Hand over the squad')}
      p={t('Pick who runs it next. You stay a player and keep all your results.')}
      over={
        is === 'confirm' ? (
          <Alert
            title={t('Offer the squad to Finn?')}
            acts={
              <>
                <Btn to="organiser/handover#waiting">{t('Send the offer')}</Btn>
                <Btn soft to="organiser/handover">
                  {t('Cancel')}
                </Btn>
              </>
            }
          >
            {t(
              'Finn has 24 hours to say yes. Then Finn can invite, remove and delete, and you can’t. Open invites and requests are cancelled.',
            )}
          </Alert>
        ) : undefined
      }
      dock={
        <Btn size="lg" to="organiser/handover#confirm">
          {t('Offer it to {0}', w)}
        </Btn>
      }
    >
      <div className="rows" role="radiogroup" aria-label={t('Who runs it next')}>
        {SQUAD.filter((m) => m !== ME).map((m) => (
          <button
            type="button"
            role="radio"
            aria-checked={v === m}
            className="r"
            key={m}
            onClick={() => set(m)}
          >
            <Coin who={m} size={40} />
            <span className="t">
              <b>{n(m)}</b>
            </span>
            <Tick round on={v === m} />
          </button>
        ))}
      </div>
    </Set>
  )
}
function Remove({ is = 'ask' }: { is?: 'ask' | 'sure' | 'cup' | 'score' | 'done' }) {
  const t = useT(),
    no = is === 'cup' || is === 'score'
  return (
    <Set
      on="organiser/members"
      kind="org"
      max={820}
      h={
        no
          ? t('Nico can’t be removed yet.')
          : is === 'done'
            ? t('Nico’s been removed.')
            : t('Remove Nico?')
      }
      p={
        is === 'cup'
          ? t('Nico’s in the Winter Cup, and everyone in it plays the same number of matches.')
          : is === 'score'
            ? t('There’s a score with Nico in it that hasn’t been agreed.')
            : is === 'done'
              ? t('There’s a free place in the squad.')
              : t('Nico is signed out straight away and can’t come back without a new invite.')
      }
      over={
        is === 'sure' ? (
          <Alert
            title={t('Remove Nico from The Thursday Club?')}
            acts={
              <>
                <Btn danger to="organiser/remove#done">
                  {t('Remove Nico')}
                </Btn>
                <Btn soft to="organiser/members">
                  {t('Keep Nico')}
                </Btn>
              </>
            }
          >
            {t('Nico’s signed out on every device now. Old results stay.')}
          </Alert>
        ) : undefined
      }
      dock={
        no ? (
          <Btn size="lg" to={is === 'cup' ? 'cup' : 'match'}>
            {is === 'cup' ? t('See the Winter Cup') : t('Sort out the score')}
          </Btn>
        ) : is === 'done' ? (
          <Btn size="lg" to="organiser/members">
            {t('Back to members')}
          </Btn>
        ) : (
          <>
            <Btn size="lg" danger to="organiser/remove#sure">
              {t('Remove Nico')}
            </Btn>
            <Btn soft to="organiser/members">
              {t('Keep Nico')}
            </Btn>
          </>
        )
      }
    >
      <Rows>
        <Row
          lead={<Coin who="nico" size={52} out={is === 'done'} />}
          title="Nico"
          note={t('42 matches since March')}
        />
      </Rows>
      {no ? (
        <Note icon={Info}>
          {is === 'cup'
            ? t('Finish the Cup, or end it early with no champion. Then you can remove Nico.')
            : t('Get it agreed, or settle it yourself. Then you can remove Nico.')}
        </Note>
      ) : is === 'done' ? (
        <p className="q">{t('Old results still say Nico.')}</p>
      ) : (
        <>
          <GoesStays
            goes={[
              t('Nico’s way in, on every device'),
              t('Nico’s place in any match that hasn’t been played'),
            ]}
            stays={[
              t('All 42 of Nico’s results'),
              t('Everyone else’s numbers'),
              t('Nico’s name in old matches'),
            ]}
          />
          <Rows>
            <Row
              icon={Pause}
              title={t('Only want to stop the messages?')}
              note={t('Pause Nico’s posting instead')}
              to="squad/safety#pause"
            />
          </Rows>
        </>
      )}
    </Set>
  )
}

/* ---------- storage: what it is, what it means, one thing to do */
const SPACE: Record<string, [string, string, number][]> = {
  fine: [
    ['Results', '#2148f5', 3.1],
    ['Draws', '#af94ff', 1],
    ['Chat', '#1fa870', 1.3],
    ['Photos', '#ff7a45', 0.9],
    ['Squad style', '#ff9ccb', 0.6],
  ],
  warn: [
    ['Results', '#2148f5', 3.1],
    ['Draws', '#af94ff', 1],
    ['Chat', '#1fa870', 5.2],
    ['Photos', '#ff7a45', 2.9],
    ['Squad style', '#ff9ccb', 1.2],
  ],
  full: [
    ['Results', '#2148f5', 3.1],
    ['Draws', '#af94ff', 1],
    ['Chat', '#1fa870', 6.2],
    ['Photos', '#ff7a45', 3.2],
    ['Squad style', '#ff9ccb', 1.4],
  ],
}
const KEEP: [string, string, string][] = [
  ['all', 'Keep it all', 'Nothing’s deleted'],
  ['year', 'One year', 'Chat goes a year after its match goes quiet'],
  ['90', '90 days', 'Chat goes 90 days after its match goes quiet'],
]
type StoreIs =
  | 'retention'
  | 'preview'
  | 'updated'
  | 'fine'
  | 'warn'
  | 'full'
  | 'choose'
  | 'review'
  | 'year'
  | 'stale'
  | 'done'
  | 'host'
function Storage({ is = 'fine' }: { is?: StoreIs }) {
  const t = useT(),
    lvl = is === 'warn' || is === 'full' ? is : 'fine',
    l =
      is === 'done'
        ? SPACE.warn.map((x) => (x[0] === 'Chat' ? [x[0], x[1], 1.1] : x) as [string, string, number])
        : SPACE[lvl],
    used = l.reduce((a, x) => a + x[2], 0),
    pct = Math.round((used / 16) * 100),
    [keep, set] = useState(
      is === 'year'
        ? 'year'
        : is === 'retention' || is === 'preview' || is === 'choose' || is === 'review' || is === 'stale'
          ? '90'
          : 'all',
    )
  const privacy = is === 'retention' || is === 'preview' || is === 'updated'
  const picking = privacy || ['choose', 'review', 'year', 'stale'].includes(is)
  if (picking)
    return (
      <Set
        on="organiser/storage"
        kind="org"
        as={privacy ? 'organiser' : 'selfhost'}
        h={t('How long do you keep chat?')}
        p={t('Only finished matches. Scores and draws are always kept.')}
        dock={
          <Btn
            size="lg"
            notReady={keep === 'all'}
            to={
              keep === 'year'
                ? 'organiser/storage#year'
                : privacy
                  ? 'organiser/storage#preview'
                  : 'organiser/storage#review'
            }
          >
            {t('See what would go')}
          </Btn>
        }
        over={
          is === 'updated' ? (
            <Toast>{t('72 old chats deleted')}</Toast>
          ) : is === 'review' || is === 'preview' ? (
            <Sheet
              title={t('72 chats would go')}
              foot={
                <>
                  <Btn
                    danger
                    style={{ background: 'var(--bad)' }}
                    to={privacy ? 'organiser/storage#updated' : 'organiser/storage#done'}
                  >
                    {t('Delete 72 chats')}
                  </Btn>
                  <Btn soft to={privacy ? 'organiser/storage#retention' : 'organiser/storage#choose'}>
                    {t('Keep them')}
                  </Btn>
                </>
              }
            >
              <p>
                {t(
                  'These are the chats from matches before 6 October. They go for everyone, now, and can’t be brought back. From then on, chat goes 90 days after its match goes quiet.',
                )}
              </p>
              <Panel>
                <Stat label={t('Chats left')} value={24} note={t('October to now')} />
              </Panel>
              <Rows bare>
                <Row icon={Check} title={t('All 96 results stay')} />
                <Row icon={Check} title={t('Every draw stays')} />
              </Rows>
            </Sheet>
          ) : is === 'year' ? (
            <Sheet
              title={t('Nothing goes today')}
              foot={
                <>
                  <Btn to="organiser/rules">{t('Keep chat for a year')}</Btn>
                  <Btn soft to={privacy ? 'organiser/storage#retention' : 'organiser/storage#choose'}>
                    {t('Cancel')}
                  </Btn>
                </>
              }
            >
              <p>
                {t(
                  'Your oldest chat is from March 2026. With one year, it would be the first to go, in March.',
                )}
              </p>
            </Sheet>
          ) : is === 'stale' ? (
            <Sheet
              title={t('That count’s out of date')}
              foot={
                <>
                  <Btn to="organiser/storage#review">{t('Count again')}</Btn>
                  <Btn soft to="organiser/storage">
                    {t('Cancel')}
                  </Btn>
                </>
              }
            >
              <p>
                {t(
                  'Somebody posted while you were looking, so the number may have changed. Nothing’s been deleted. Have another look before you decide.',
                )}
              </p>
            </Sheet>
          ) : undefined
        }
      >
        <Pick items={KEEP.map(([k, a, b]) => [k, t(a), t(b)])} value={keep} set={set} />
        <p className="small q" style={{ padding: '0 4px' }}>
          {t('Choosing one doesn’t delete anything. You’ll see exactly what goes first.')}
        </p>
      </Set>
    )
  const host = is === 'host'
  return (
    <Set
      on="organiser/storage"
      kind="org"
      as="selfhost"
      h={
        is === 'full'
          ? t('Nearly out of room.')
          : is === 'warn'
            ? t('Getting full.')
            : t('Plenty of room.')
      }
      p={
        is === 'full'
          ? t('New photos, chat and old results are on hold. Matches and scores still save.')
          : is === 'warn'
            ? t('At 90% new photos and chat stop. Matches and scores keep going.')
            : t('Nothing to do here.')
      }
      over={is === 'done' ? <Toast>{t('72 old chats deleted')}</Toast> : undefined}
      dock={
        is === 'warn' || is === 'full' ? (
          <>
            <Btn size="lg" to="organiser/storage#choose">
              {t('Clear out old chat')}
            </Btn>
          </>
        ) : undefined
      }
    >
      <Panel gap={14}>
        <div className="row between" style={{ alignItems: 'flex-end' }}>
          <span className="row g8" style={{ alignItems: 'baseline' }}>
            <span className="num lg">{host ? used.toFixed(1) : pct}</span>
            <b className="h">{host ? 'MB' : '%'}</b>
          </span>
          <span className="q">
            {host ? t('No limit set by your host') : t('{0} of 16 MB', used.toFixed(1))}
          </span>
        </div>
        <div
          role="img"
          aria-label={l.map((x) => `${t(x[0])} ${x[2]} MB`).join(', ')}
          style={{ position: 'relative' }}
        >
          <div
            style={{
              display: 'flex',
              gap: 3,
              height: 30,
              borderRadius: 10,
              overflow: 'hidden',
              background: 'var(--raise)',
            }}
          >
            {l.map(([k, c, v]) => (
              <i key={k} style={{ width: `${(v / (host ? used : 16)) * 100}%`, background: c }} />
            ))}
          </div>
          {!host && (
            <>
              <i
                style={{
                  position: 'absolute',
                  left: '90%',
                  top: -5,
                  height: 40,
                  width: 3,
                  borderRadius: 2,
                  background: 'var(--on)',
                }}
              />
              <p className="small q" style={{ textAlign: 'right', paddingTop: 10 }}>
                {t('The last 10% is kept for matches and scores')}
              </p>
            </>
          )}
        </div>
        <div>
          {l.map(([k, c, v]) => (
            <div className="row" key={k} style={{ minHeight: 36 }}>
              <i style={{ width: 14, height: 14, borderRadius: 5, background: c }} />
              <span className="grow">{t(k)}</span>
              <b className="tab">{v.toFixed(1)} MB</b>
            </div>
          ))}
        </div>
      </Panel>
      <Rows>
        <Row
          icon={Clock}
          title={t('How long you keep chat')}
          end={<span className="small q">{is === 'done' ? t('90 days') : t('All of it')}</span>}
          to="organiser/storage#choose"
        />
      </Rows>
      <p className="small q" style={{ padding: '0 4px' }}>
        {t('Saving a spreadsheet or removing somebody doesn’t free up space.')}
      </p>
    </Set>
  )
}
type HostIs = 'now' | 'newer' | 'match' | 'unavailable' | 'none' | 'checking'
function Hosting({ is = 'now' }: { is?: HostIs }) {
  const t = useT(),
    says: Record<HostIs, [LucideIcon, string, string]> = {
      now: [Check, t('You’re up to date'), t('Checked just now.')],
      newer: [
        Download,
        t('0.4.0 is out'),
        t('Back up first, then whoever runs the server installs it. This app can’t do it for you.'),
      ],
      match: [
        AlertTriangle,
        t('0.5.0 needs newer apps'),
        t('Update everyone’s app before the server, or some people won’t be able to open the squad.'),
      ],
      unavailable: [
        WifiOff,
        t('Couldn’t check'),
        t('Your server couldn’t reach GitHub. It’s still running fine.'),
      ],
      none: [
        Info,
        t('Nothing’s been released yet'),
        t('You’re running a version from before the first release.'),
      ],
      checking: [RefreshCw, t('Checking'), t('Your server is asking GitHub.')],
    },
    [I, a, b] = says[is]
  return (
    <Set
      on="organiser/hosting"
      kind="org"
      as="selfhost"
      h={t('Your server')}
      p={t('Your squad lives here, so backups and updates are down to whoever runs it.')}
      dock={
        <Btn
          soft={is === 'newer' || is === 'match'}
          size="lg"
          icon={RefreshCw}
          busy={is === 'checking'}
          to="organiser/hosting#newer"
        >
          {is === 'unavailable' ? t('Try again') : t('Check for an update')}
        </Btn>
      }
    >
      <Rows>
        <Row
          icon={Server}
          title="padel.example.org"
          note={t('Server 0.3.0. This app 0.3.0. They get on.')}
        />
        <Row icon={I} title={a} note={b} />
        {(is === 'newer' || is === 'match') && (
          <Row icon={ArrowUpRight} title={t('What’s in it')} onClick={() => {}} />
        )}
        <Row
          icon={Database}
          title={t('How to back up and update')}
          onClick={() => {}}
          end={<ArrowUpRight size={19} className="chev" />}
        />
      </Rows>
      <p className="small q" style={{ padding: '0 4px' }}>
        {t('Only this check talks to GitHub. It sends nothing about your squad.')}
      </p>
      <Group title={t('Helping us out')}>
        <Rows>
          <SwitchRow
            title={t('Share counts with Padel Riot')}
            note={t(
              'How many players, devices and matches, which features, your language and platform, under a random number. No names, messages or scores.',
            )}
          />
        </Rows>
      </Group>
    </Set>
  )
}

/* ---------- squad style. The palette paints the club's court, badge and greeting. It never touches buttons, warnings, the Cup or the Padel Riot mark. */
type Pal = 'riot' | 'electric' | 'clay' | 'mint' | 'violet'
const PALS: Record<Pal, { name: string; night: [string, string, Turf]; day: [string, string, Turf] }> = {
  riot: { name: 'Riot', night: ['#0c1240', '#d8ff3e', 'blue'], day: ['#d8ff3e', INK, 'blue'] },
  electric: { name: 'Electric', night: ['#132fb7', '#caff42', 'blue'], day: ['#a1b8ff', INK, 'blue'] },
  clay: { name: 'Clay', night: ['#78230e', '#ffb881', 'clay'], day: ['#ffb881', INK, 'brick'] },
  mint: { name: 'Mint', night: ['#03483e', '#77f5cf', 'mint'], day: ['#77f5cf', INK, 'mint'] },
  violet: { name: 'Violet', night: ['#48148a', '#d6bcff', 'violet'], day: ['#d6bcff', INK, 'violet'] },
}
const HELLO: [string, string][] = [
  ['Ready, {name}?', 'That was going out. Probably.'],
  ['Oh good. {name}’s here.', 'Finn says you owe him a ball.'],
  ['{name}. Bring balls.', 'Third set’s where the excuses start.'],
]
const Badge = ({ size = 46, bg = '#d8ff3e' }: { size?: number; bg?: string }) => (
  <span
    aria-hidden="true"
    style={{
      flex: 'none',
      width: size,
      height: size,
      borderRadius: size * 0.3,
      background: bg,
      color: INK,
      display: 'grid',
      placeItems: 'center',
      font: `400 ${size * 0.56}px/1 Anton`,
    }}
  >
    T
  </span>
)
function Poster({ pal, tall }: { pal: Pal; tall?: boolean }) {
  const t = useT(),
    { t: theme, s } = useApp(),
    [night, set] = useState(theme === 'night'),
    [k, next] = useState(0),
    [bg, head, turf] = PALS[pal][night ? 'night' : 'day'],
    [hi, line] = HELLO[k % HELLO.length],
    ib: CSSProperties = {
      background: night ? 'rgba(255,255,255,.17)' : 'rgba(12,18,64,.13)',
      color: night ? '#f5f6ff' : INK,
    }
  return (
    <section
      aria-label={t('How it looks')}
      style={{
        ...paint(bg, night),
        borderRadius: 30,
        overflow: 'hidden',
        padding: '16px 18px 0',
        transition: 'background .3s',
      }}
    >
      <div className="row">
        <Badge bg={night ? head : INK === head ? '#f5f6ff' : head} />
        <span className="grow">
          <b className="cut" style={{ display: 'block' }}>
            {CLUB}
          </b>
          <img
            src={A + `brand/wordmark-line-on-${night ? 'dark' : 'light'}.svg`}
            alt="Padel Riot"
            style={{ height: 19, marginTop: 2 }}
          />
        </span>
        <button
          type="button"
          className="ib"
          style={ib}
          aria-label={night ? t('See it in light') : t('See it in dark')}
          onClick={() => set(!night)}
        >
          {night ? <Sun size={20} strokeWidth={2.3} /> : <Moon size={20} strokeWidth={2.3} />}
        </button>
        <button
          type="button"
          className="ib"
          style={ib}
          aria-label={t('Another greeting')}
          onClick={() => next(k + 1)}
        >
          <Shuffle size={20} strokeWidth={2.3} />
        </button>
      </div>
      <h2
        className="scene"
        style={{
          color: head,
          fontSize: `calc(${tall ? 58 : 42}px * var(--hs,1))`,
          paddingTop: tall ? 22 : 12,
        }}
      >
        {t(hi).replace('{name}', 'Maya')}
      </h2>
      <p className="lead" style={{ paddingTop: 4 }}>
        {t(line)}
      </p>
      <Pitch
        view={tall ? 'corner' : 'side'}
        turf={turf}
        night={night}
        people={[
          { who: 'maya', x: -3, z: 7.4, say: 'Mine.' },
          { who: 'finn', x: 2.9, z: 4.2, under: true },
          { who: 'jay', x: -3, z: -7 },
          { who: 'zoe', x: 2.9, z: -4.2, under: true },
        ]}
        coin={2}
        style={{
          margin: `${tall ? 40 : 6}px auto ${night ? 6 : 12}px`,
          width: s === 'phone' ? '92%' : '100%',
        }}
      />
    </section>
  )
}
const EVENTS = [
  'Booking',
  'I’m in',
  'Can’t play',
  'Countdown',
  'Team reveal',
  'Sit-out reveal',
  'Score sent',
  'Score approved',
  'Match chat',
  'Match reactions',
  'Comeback win',
]
type StyleIs =
  | 'look'
  | 'banter'
  | 'long'
  | 'sounds'
  | 'nosound'
  | 'pack'
  | 'conflict'
  | 'reset'
  | 'saved'
  | 'demo'
  | 'badfile'
  | 'imported'
  | 'misfit'
function Style({ is = 'look', pal: start = 'riot' }: { is?: StyleIs; pal?: Pal }) {
  const t = useT(),
    { s, p } = useApp(),
    wide = s !== 'phone',
    imp = is === 'imported' || is === 'misfit'
  const tab0 =
      is === 'banter' || is === 'long'
        ? 'banter'
        : is === 'sounds' || is === 'nosound'
          ? 'sounds'
          : is === 'pack' || is === 'reset' || is === 'badfile'
            ? 'pack'
            : 'look',
    [tab, go] = useState(tab0),
    [pal, set] = useState<Pal>(imp ? 'clay' : start)
  useEffect(() => go(tab0), [tab0])
  const over =
    is === 'reset' ? (
      <Alert
        title={t('Go back to plain Padel Riot?')}
        acts={
          <>
            <Btn danger to="squad/style#saved">
              {t('Reset the style')}
            </Btn>
            <Btn soft to="squad/style#pack">
              {t('Keep ours')}
            </Btn>
          </>
        }
      >
        {t(
          'The badge, colours, greetings, reactions and sounds go for everyone. The squad’s name, people, photos and results stay.',
        )}
      </Alert>
    ) : is === 'saved' ? (
      <Toast>{t('Saved for all eight of you')}</Toast>
    ) : undefined
  const area = (label: string, lines: string[], used: string, h: number, err?: string) => (
    <div className="field">
      <span className="lb row between">
        <span>{label}</span>
        <span className="small q">{used}</span>
      </span>
      <div
        className={cx('inp', err && 'err')}
        role="textbox"
        aria-multiline="true"
        aria-label={label}
        tabIndex={0}
        style={{
          alignItems: 'flex-start',
          minHeight: h,
          padding: '14px 16px',
          fontSize: 'calc(16px * var(--ts))',
          fontWeight: 500,
        }}
      >
        <div className="col g8 grow">
          {lines.map((l) => (
            <span key={l} style={err && l.length > 50 ? { color: 'var(--bad)' } : undefined}>
              {l}
            </span>
          ))}
        </div>
      </div>
      {err && (
        <span className="help bad" role="alert">
          {err}
        </span>
      )}
    </div>
  )
  const body = {
    look: (
      <>
        <Group title={t('Colours')}>
          <div
            role="radiogroup"
            aria-label={t('Colours')}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 8 }}
          >
            {(Object.keys(PALS) as Pal[]).map((k) => {
              const on = pal === k,
                {
                  name,
                  night: [bg, hd],
                  day: [dy],
                } = PALS[k]
              return (
                <button
                  type="button"
                  role="radio"
                  aria-checked={on}
                  key={k}
                  onClick={() => set(k)}
                  className="col"
                  data-wide-ok=""
                  style={{ gap: 6, alignItems: 'center', textAlign: 'center' }}
                >
                  <span
                    style={{
                      position: 'relative',
                      width: '100%',
                      aspectRatio: '1/1.15',
                      borderRadius: 18,
                      overflow: 'hidden',
                      background: bg,
                      boxShadow: on ? '0 0 0 3px var(--sky), 0 0 0 6px var(--ink)' : undefined,
                      display: 'grid',
                      placeItems: 'center',
                      color: hd,
                    }}
                  >
                    <i
                      style={{
                        position: 'absolute',
                        left: '-20%',
                        right: '-20%',
                        bottom: '-34%',
                        height: '70%',
                        transform: 'rotate(-14deg)',
                        background: k === 'riot' ? '#2148f5' : k === 'electric' ? '#caff42' : dy,
                      }}
                    />
                    {on && (
                      <Check
                        size={26}
                        strokeWidth={3.6}
                        style={{ position: 'relative', marginTop: '-34%' }}
                      />
                    )}
                  </span>
                  <b className="small">{t(name)}</b>
                </button>
              )
            })}
          </div>
        </Group>
        <Rows>
          <Row
            lead={<Badge size={48} />}
            title={t('Badge')}
            note={t('A square picture. Without one, it’s your first letter.')}
            end={
              <Btn soft size="sm">
                {t('Choose')}
              </Btn>
            }
          />
          <Row
            icon={ImageIcon}
            title={t('Starter photos')}
            note={
              is === 'misfit' ? t('Two need photos turned on') : t('For people who haven’t joined yet')
            }
            end={<span className="small q">{is === 'misfit' ? '' : '2'}</span>}
            to="squad/style/starters"
          />
        </Rows>
        <p className="small q" style={{ padding: '0 4px' }}>
          {t('Only the squad sees this. The app icon, buttons and warnings stay the same for everyone.')}
        </p>
      </>
    ),
    banter: (
      <>
        {area(
          t('Greetings'),
          [
            'Ready, {name}?',
            'Oh good. {name}’s here.',
            '{name}. Bring balls.',
            ...(is === 'long'
              ? ['{name}, the group chat has been waiting since eleven this morning']
              : []),
          ],
          t('{0} of 48', is === 'long' ? 4 : 3),
          128,
          is === 'long' ? t('Line 4 is over 50 characters. Lose a few words.') : undefined,
        )}
        <p className="small q" style={{ padding: '0 4px', marginTop: -6 }}>
          {t('One per line. {name} becomes whoever’s looking.')}
        </p>
        {area(
          t('One-liners'),
          [
            'That was going out. Probably.',
            'Finn says you owe him a ball.',
            'Third set’s where the excuses start.',
            'Nobody remembers the first set.',
          ],
          t('{0} of 100', 4),
          150,
        )}
        <div className="field">
          <span className="lb row between">
            <span>{t('Squad reactions')}</span>
            <span className="small q">{t('{0} of 8', 3)}</span>
          </span>
          <div className="chips wrap">
            {['Not again', 'Sit down', 'Que?'].map((x) => (
              <button type="button" className="chip" key={x} aria-label={t('Remove {0}', x)}>
                {x}
                <X size={16} strokeWidth={2.6} />
              </button>
            ))}
            <Chip icon={Plus}>{t('Add')}</Chip>
          </div>
          <span className="help">{t('Two words, ten characters. Everyone can react with these.')}</span>
        </div>
      </>
    ),
    sounds:
      is === 'nosound' ? (
        <>
          <p className="lead">
            {t(
              'No sounds yet. You’ve all got a recording of somebody saying “that was in”. Start there.',
            )}
          </p>
          <div>
            <Btn icon={FileUp} to="squad/style/clip">
              {t('Choose a recording')}
            </Btn>
          </div>
          <p className="small q">
            {t('Three seconds a clip, 24 in total. The original never leaves this device.')}
          </p>
        </>
      ) : (
        <>
          <Field
            label={t('What you call them')}
            value="Thursday noises"
            help={t('Everyone turns them on for themselves, in Sound.')}
          />
          <div>
            <div className="row between b" style={{ padding: '0 4px 8px' }}>
              <span>{t('{0} clips', 4)}</span>
              <span className="q">{t('{0} of 24 seconds', '5.3')}</span>
            </div>
            <Meter value={22} h={12} />
          </div>
          <Rows>
            {CLIPS.map(([name, , sec, ev]) => (
              <Row
                key={name}
                lead={<PlayBtn label={name} />}
                title={name}
                note={t('Plays at: {0}', ev.map((e) => t(e)).join(', '))}
                end={
                  <>
                    <span className="small q tab">{sec} s</span>
                    <IconBtn
                      icon={Scissors}
                      label={t('Edit “{0}”', name)}
                      to="squad/style/clip#events"
                    />
                  </>
                }
              />
            ))}
          </Rows>
          <div className="row wrap">
            <Btn soft icon={FileUp} to="squad/style/clip">
              {t('Add a recording')}
            </Btn>
          </div>
        </>
      ),
    pack: (
      <>
        {is === 'badfile' && (
          <Note tone="err" icon={AlertTriangle}>
            {t('That isn’t a squad pack, or it’s damaged. Nothing’s changed.')}
          </Note>
        )}
        <Rows>
          <Row
            icon={Download}
            title={p === 'web' ? t('Save your pack') : t('Share your pack')}
            note={t('Badge, colours, banter, sounds and starter photos in one file. 0.9 MB.')}
            onClick={() => {}}
          />
          <Row
            icon={FileUp}
            title={t('Load a pack')}
            note={t('You see it first. Nothing changes until you save.')}
            to="squad/style#imported"
          />
        </Rows>
        <Note icon={ShieldCheck}>
          {t(
            'A pack can have people’s faces and voices in it, so only send it to somebody you trust. It isn’t a backup of your matches.',
          )}
        </Note>
        <Rows>
          <Row
            icon={Undo2}
            danger
            title={t('Reset to plain Padel Riot')}
            note={t('Results and people aren’t touched')}
            to="squad/style#reset"
          />
        </Rows>
      </>
    ),
  }[tab as 'look']
  return (
    <Set
      on="squad/style"
      kind="org"
      h={wide ? t('Squad style') : undefined}
      bar={t('Squad style')}
      look={<Poster pal={pal} tall={s === 'wide'} />}
      over={over}
      dock={
        is === 'demo' ? (
          <Btn size="lg" to="welcome">
            {t('Start a real squad to keep it')}
          </Btn>
        ) : (
          <>
            <Btn size="lg" notReady={is === 'long' || is === 'misfit'} to="squad/style#saved">
              {t('Save for everyone')}
            </Btn>
            {(imp || is === 'conflict') && (
              <Btn soft to="squad/style#pack">
                {imp ? t('Forget the pack') : t('Keep theirs')}
              </Btn>
            )}
          </>
        )
      }
    >
      {imp && (
        <Note icon={is === 'misfit' ? AlertTriangle : Palette} tone={is === 'misfit' ? 'orange' : 'sky'}>
          {is === 'misfit' ? (
            <>
              {t(
                'This pack has two starter photos, and photos are off for your squad. Take them out, or turn photos on first.',
              )}
              <span style={{ display: 'block', paddingTop: 8 }}>
                <button
                  type="button"
                  className="btn soft sm"
                  style={{ background: 'rgba(12,18,64,.14)', color: INK }}
                >
                  {t('Take out the two photos')}
                </button>
              </span>
            </>
          ) : (
            t(
              'You’re looking at “Sunday Smash”. Check all four tabs. Nobody else sees it until you save.',
            )
          )}
        </Note>
      )}
      {is === 'conflict' && (
        <Note icon={RefreshCw} tone="orange">
          {t(
            'The style was changed on another device while you were here. Saving now would replace that with yours.',
          )}
        </Note>
      )}
      {is === 'demo' && (
        <Note icon={FlaskConical}>
          {t('You’re in the demo. Change what you like, nothing’s saved.')}
        </Note>
      )}
      <Seg
        key={tab0}
        value={tab}
        set={go}
        items={[
          ['look', t('Look')],
          ['banter', t('Banter')],
          ['sounds', t('Sounds')],
          ['pack', t('Pack')],
        ]}
      />
      {body}
    </Set>
  )
}
function Starters({ is = 'some' }: { is?: 'some' | 'off' }) {
  const t = useT()
  return (
    <Set
      on="squad/style"
      kind="org"
      h={t('Starter photos')}
      p={t(
        'Pick a face for somebody before they join. If their name matches, they’re offered it, and they can say no.',
      )}
      dock={
        is === 'off' ? (
          <Btn size="lg" to="organiser/rules">
            {t('Turn photos on')}
          </Btn>
        ) : (
          <Btn size="lg" to="squad/style">
            {t('Done')}
          </Btn>
        )
      }
    >
      {is === 'off' ? (
        <Note icon={ImageIcon}>
          {t('Profile photos are off for this squad, so starter photos are too.')}
        </Note>
      ) : (
        <>
          <Rows>
            <Row
              lead={<Coin who="alba" size={52} />}
              title="Alba"
              note={t('Not used yet')}
              end={
                <button
                  type="button"
                  className="ib"
                  style={{ background: 'var(--raise)' }}
                  aria-label={t('Remove Alba’s starter photo')}
                >
                  <X size={19} strokeWidth={2.5} />
                </button>
              }
            />
            <Row
              lead={<Coin who="indi" size={52} />}
              title="Indi"
              note={t('Asked to join today. No photo picked.')}
              end={
                <Btn soft size="sm">
                  {t('Choose')}
                </Btn>
              }
            />
          </Rows>
          <Field
            label={t('Somebody else')}
            ph={t('Their name, as they’ll type it')}
            help={t('{0} of 16', 2)}
          />
          <Note icon={ShieldCheck}>
            {t(
              'Use a photo they’d be happy with. Anyone holding a live invite can see it. It doesn’t let anybody in.',
            )}
          </Note>
        </>
      )}
    </Set>
  )
}
const WAVE = Array.from({ length: 64 }, (_, i) =>
  Math.max(0.1, Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)) * (i > 14 && i < 41 ? 1 : 0.38)),
)
function Clip({ is = 'trim' }: { is?: 'trim' | 'events' | 'full' | 'failed' }) {
  const t = useT(),
    LEN = 8,
    edit = is === 'events',
    [a, setA] = useState(1.9),
    [d, setD] = useState(2.2),
    [ev, pick] = useState<string[]>(edit ? ['Team reveal', 'Comeback win'] : ['Team reveal']),
    left = is === 'full' ? 1.4 : 18.7,
    over = d > left,
    box = useRef<HTMLDivElement>(null),
    r = (v: number) => Math.round(v * 10) / 10
  const drag = (e: React.PointerEvent) => {
    const el = box.current!,
      move = (x: number) => {
        const b = el.getBoundingClientRect(),
          sec = Math.max(0, Math.min(LEN, ((x - b.left) / b.width) * LEN))
        if (Math.abs(sec - a) < Math.abs(sec - a - d)) {
          const end = a + d,
            na = Math.max(end - 3, Math.min(sec, end - 0.1))
          setA(r(na))
          setD(r(end - na))
        } else setD(r(Math.max(0.1, Math.min(3, sec - a))))
      }
    move(e.clientX)
    const m = (q: PointerEvent) => move(q.clientX),
      up = () => {
        removeEventListener('pointermove', m)
        removeEventListener('pointerup', up)
      }
    addEventListener('pointermove', m)
    addEventListener('pointerup', up)
  }
  const step = (label: string, v: number, set: (v: number) => void, lo: number, hi: number) => (
    <div className="row between">
      <b>{label}</b>
      <span className="row g8">
        <button
          type="button"
          className="ib"
          aria-label={t('{0}, a bit less', label)}
          onClick={() => set(r(Math.max(lo, v - 0.1)))}
        >
          <Minus size={19} strokeWidth={2.6} />
        </button>
        <span className="num sm tab c" style={{ width: 62 }}>
          {v.toFixed(1)} s
        </span>
        <button
          type="button"
          className="ib"
          aria-label={t('{0}, a bit more', label)}
          onClick={() => set(r(Math.min(hi, v + 0.1)))}
        >
          <Plus size={19} strokeWidth={2.6} />
        </button>
      </span>
    </div>
  )
  if (is === 'failed')
    return (
      <Set
        on="squad/style"
        kind="org"
        h={t('That one won’t play.')}
        p={t('“voice-note.amr” isn’t a sound this app can open. Try an MP3, M4A or WAV.')}
        dock={
          <>
            <Btn size="lg" icon={FileUp} to="squad/style/clip">
              {t('Choose another')}
            </Btn>
            <Btn soft to="squad/style#sounds">
              {t('Back to sounds')}
            </Btn>
          </>
        }
      />
    )
  return (
    <Set
      on="squad/style"
      kind="org"
      h={edit ? t('The Zoe laugh') : t('Find the good bit')}
      p={edit ? undefined : t('Up to three seconds. Drag the ends.')}
      dock={
        <>
          <Btn size="lg" notReady={over || !ev.length} to="squad/style#sounds">
            {edit ? t('Keep the changes') : t('Add this clip')}
          </Btn>
          {edit ? (
            <Btn soft icon={Trash2} to="squad/style#sounds">
              {t('Remove the clip')}
            </Btn>
          ) : (
            <Btn soft to="squad/style#sounds">
              {t('Cancel')}
            </Btn>
          )}
        </>
      }
    >
      <Panel gap={14}>
        <div
          ref={box}
          onPointerDown={edit ? undefined : drag}
          style={{
            position: 'relative',
            height: 116,
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            touchAction: 'none',
            cursor: edit ? undefined : 'ew-resize',
          }}
          aria-hidden="true"
        >
          {WAVE.map((h, i) => {
            const sec = (i / WAVE.length) * LEN,
              on = sec >= a && sec <= a + d
            return (
              <i
                key={i}
                style={{
                  flex: 1,
                  height: `${h * 88}%`,
                  borderRadius: 3,
                  background: on ? 'var(--link)' : 'var(--line)',
                }}
              />
            )
          })}
          {!edit && (
            <span
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: `${(a / LEN) * 100}%`,
                width: `${(d / LEN) * 100}%`,
                borderRadius: 14,
                boxShadow: 'inset 0 0 0 3px var(--on)',
              }}
            >
              {(['left', 'right'] as const).map((e) => (
                <i
                  key={e}
                  style={{
                    position: 'absolute',
                    [e]: 0,
                    top: 0,
                    bottom: 0,
                    width: 14,
                    background: 'var(--on)',
                    borderRadius: e === 'left' ? '14px 0 0 14px' : '0 14px 14px 0',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <i style={{ width: 2.5, height: 22, borderRadius: 2, background: 'var(--panel)' }} />
                </i>
              ))}
            </span>
          )}
        </div>
        <div className="row">
          <PlayBtn label={t('the clip')} />
          <div className="grow row between wrap" style={{ gap: '0 12px' }}>
            <span className="b" style={{ whiteSpace: 'nowrap' }}>
              {t('{0} seconds', d.toFixed(1))}
            </span>
            <span className={over ? 'small bad b' : 'small q'}>
              {over
                ? t('Only {0} seconds left', left)
                : t('{0} seconds left for more', (left - (edit ? 0 : d)).toFixed(1))}
            </span>
          </div>
        </div>
        {!edit && (
          <>
            {step(t('Starts at'), a, setA, 0, LEN - d)}
            {step(t('Lasts'), d, setD, 0.1, 3)}
          </>
        )}
      </Panel>
      {over && (
        <Note tone="err" icon={AlertTriangle}>
          {t('Make it shorter, or remove another clip first.')}
        </Note>
      )}
      <Field
        label={t('Call it')}
        value={edit ? 'The Zoe laugh' : t('The Zoe laugh')}
        help={t('Up to 26 characters')}
      />
      <Group
        title={t('When does it play?')}
        note={t('Some phones only play the ones for draws and scores.')}
      >
        <div className="chips wrap">
          {EVENTS.map((e) => {
            const on = ev.includes(e)
            return (
              <Chip
                key={e}
                on={on}
                icon={on ? Check : undefined}
                onClick={() => pick(on ? ev.filter((x) => x !== e) : [...ev, e])}
              >
                {t(e)}
              </Chip>
            )
          })}
        </div>
      </Group>
    </Set>
  )
}

/* ---------- devices, the way back in, leaving */
const useDevices = () => {
  const { p, s } = useApp(),
    t = useT(),
    here: [LucideIcon, string, string] =
      p === 'web'
        ? [
            s === 'phone' ? Smartphone : s === 'tablet' ? Tablet : Monitor,
            s === 'wide'
              ? t('Chrome on a Mac')
              : s === 'tablet'
                ? t('Safari on an iPad')
                : t('Safari on an iPhone'),
            t('Since 2 November'),
          ]
        : p === 'ios'
          ? [s === 'phone' ? Smartphone : Tablet, s === 'phone' ? 'iPhone' : 'iPad', t('Since March')]
          : [
              s === 'phone' ? Smartphone : Tablet,
              s === 'phone' ? t('Android phone') : t('Android tablet'),
              t('Since March'),
            ]
  return {
    here,
    rest: [
      [
        p === 'web' ? Smartphone : Monitor,
        p === 'web' ? 'iPhone' : t('Chrome on a Mac'),
        t('Used yesterday. Alerts on.'),
      ],
      [
        Tablet,
        p === 'ios' && s !== 'phone' ? t('Android tablet') : t('Old iPad'),
        t('Last used in October. Alerts off.'),
      ],
    ] as [LucideIcon, string, string][],
  }
}
function Devices({ is = 'three' }: { is?: 'three' | 'revoke' | 'gone' | 'one' | 'demo' | 'failed' }) {
  const t = useT(),
    { here, rest } = useDevices(),
    old = rest[1][1],
    list = is === 'one' ? [] : is === 'gone' ? rest.slice(0, 1) : rest,
    [I, name, since] = here
  return (
    <Set
      on="account/devices"
      as={is === 'demo' ? 'demo' : 'organiser'}
      h={t('Where you’re signed in')}
      p={
        is === 'demo'
          ? t('The demo only lives here, so there’s nothing to list.')
          : t('Everywhere that can open The Thursday Club as you. Up to eight.')
      }
      over={
        is === 'revoke' ? (
          <Alert
            title={t('Sign out {0}?', old)}
            acts={
              <>
                <Btn danger to="account/devices#gone">
                  {t('Sign it out')}
                </Btn>
                <Btn soft to="account/devices">
                  {t('Cancel')}
                </Btn>
              </>
            }
          >
            {t(
              'It’s signed out of The Thursday Club straight away. You stay signed in here, and nothing’s deleted.',
            )}
          </Alert>
        ) : is === 'gone' ? (
          <Toast>{t('{0} is signed out', old)}</Toast>
        ) : undefined
      }
      dock={
        <Btn size="lg" icon={Plus} to={is === 'demo' ? 'welcome' : 'account/device-add'}>
          {is === 'demo' ? t('Start a real squad') : t('Add another device')}
        </Btn>
      }
    >
      {is === 'failed' && (
        <Note tone="err" icon={WifiOff}>
          {t('{0} is still signed in. That didn’t go through. Check your signal and try again.', old)}
        </Note>
      )}
      <Group title={t('This one')}>
        <Rows>
          <Row
            icon={I}
            title={name}
            note={is === 'demo' ? t('Playing the demo') : `${since}. ${t('Alerts on.')}`}
            end={<Tag tone="lime">{t('Here')}</Tag>}
          />
        </Rows>
      </Group>
      {is !== 'demo' &&
        (list.length ? (
          <Group
            title={t('Your others')}
            note={t('Don’t recognise one? Sign it out, then save a new way back in.')}
          >
            <Rows>
              {list.map(([J, a, b]) => (
                <Row
                  key={a}
                  icon={J}
                  title={a}
                  note={b}
                  end={
                    <Btn soft size="sm" to="account/devices#revoke">
                      {t('Sign out')}
                    </Btn>
                  }
                />
              ))}
            </Rows>
          </Group>
        ) : (
          <Note icon={KeyRound}>
            {t(
              'If you lose this one, you’ll need a way back in. Add a second device, or save a private link.',
            )}
            <span style={{ display: 'block' }}>
              <Text to="account/recovery">{t('Save a way back in')}</Text>
            </span>
          </Note>
        ))}
    </Set>
  )
}
function DeviceAdd({ is = 'how' }: { is?: 'how' | 'ready' | 'full' | 'expired' }) {
  const t = useT(),
    { p } = useApp()
  if (is === 'full')
    return (
      <Set
        on="account/devices"
        h={t('That’s all eight.')}
        p={t(
          'You’re signed in on eight devices already. Sign out one you don’t use, then add this one.',
        )}
        dock={
          <Btn size="lg" to="account/devices">
            {t('See all eight')}
          </Btn>
        }
      >
        <Group title={t('The ones you use least')}>
          <Rows>
            {[
              [Tablet, t('Old iPad'), t('Last used in October')],
              [Monitor, t('Firefox on Windows'), t('Last used in November')],
              [Smartphone, t('Android phone'), t('Last used three weeks ago')],
            ].map(([I, a, b]: any) => (
              <Row
                key={a}
                icon={I}
                title={a}
                note={b}
                end={
                  <Btn soft size="sm" to="account/devices#revoke">
                    {t('Sign out')}
                  </Btn>
                }
              />
            ))}
          </Rows>
        </Group>
      </Set>
    )
  const ready = is === 'ready'
  return (
    <Set
      on="account/devices"
      h={
        ready
          ? t('Now open it over there.')
          : is === 'expired'
            ? t('That link’s run out.')
            : t('Add another device')
      }
      p={
        ready
          ? t('Send it to yourself, open it on the other device, and say yes when it asks.')
          : is === 'expired'
            ? t('They last ten minutes. Make another when you’ve got the other device in your hand.')
            : t('Same you, same numbers, another screen.')
      }
      dock={
        ready ? (
          <>
            <Btn size="lg" icon={p === 'web' ? Copy : Share2}>
              {p === 'web' ? t('Copy the private link') : t('Send it to myself')}
            </Btn>
            <Btn soft to="account/devices">
              {t('Cancel this link')}
            </Btn>
          </>
        ) : (
          <Btn size="lg" to="account/device-add#ready">
            {is === 'expired' ? t('Make another link') : t('Make a private link')}
          </Btn>
        )
      }
    >
      {ready ? (
        <Panel>
          <div className="row g16">
            <span className="num lg tab">9:41</span>
            <div>
              <b>{t('left to use it')}</b>
              <p className="small q">{t('Works once. A new one replaces it.')}</p>
            </div>
          </div>
        </Panel>
      ) : (
        <Rows>
          {[
            t('Make a private link here'),
            t('Open it on the other device within ten minutes'),
            t('Say yes when it asks if it’s you'),
          ].map((x, i) => (
            <Row
              key={x}
              lead={
                <span className="num md" style={{ width: 30 }}>
                  {i + 1}
                </span>
              }
              title={x}
            />
          ))}
        </Rows>
      )}
      <Note icon={ShieldCheck}>
        {t('Whoever opens this link becomes you. It isn’t an invite, so don’t send it to anybody else.')}{' '}
        <span style={{ display: 'block' }}>
          <Text to="invite">{t('Invite somebody instead')}</Text>
        </span>
      </Note>
    </Set>
  )
}
function Recovery({ is = 'none' }: { is?: 'none' | 'made' | 'saved' | 'replace' | 'failed' }) {
  const t = useT(),
    { p } = useApp(),
    made = is === 'made'
  return (
    <Set
      on="account/recovery"
      h={
        made
          ? t('Keep this one safe.')
          : is === 'none' || is === 'failed'
            ? t('Save a way back in')
            : t('Your way back in')
      }
      p={
        made
          ? t('Put it in your password manager now. You won’t be shown it again.')
          : is === 'none' || is === 'failed'
            ? t(
                'There’s no password and no email. If you lose every device, this private link is how you become Maya again.',
              )
            : t('You saved one on 12 September.')
      }
      over={
        is === 'replace' ? (
          <Alert
            title={t('Replace your saved link?')}
            acts={
              <>
                <Btn danger to="account/recovery#made">
                  {t('Replace it')}
                </Btn>
                <Btn soft to="account/recovery#saved">
                  {t('Keep the old one')}
                </Btn>
              </>
            }
          >
            {t(
              'The link you saved on 12 September stops working now and can’t be brought back. You’ll need to save the new one.',
            )}
          </Alert>
        ) : undefined
      }
      dock={
        made ? (
          <>
            <Btn size="lg" icon={p === 'web' ? Copy : Share2}>
              {p === 'ios'
                ? t('Save it to Passwords')
                : p === 'android'
                  ? t('Save it to a password manager')
                  : t('Copy it')}
            </Btn>
            <Btn soft to="account/recovery#saved">
              {t('I’ve saved it')}
            </Btn>
          </>
        ) : is === 'saved' || is === 'replace' ? (
          <Btn soft size="lg" to="account/recovery#replace">
            {t('Replace it')}
          </Btn>
        ) : (
          <Btn size="lg" icon={KeyRound} to="account/recovery#made">
            {is === 'failed' ? t('Try again') : t('Make my private link')}
          </Btn>
        )
      }
    >
      {is === 'failed' && (
        <Note tone="err" icon={WifiOff}>
          {t('No link was made. Check your signal and try again.')}
        </Note>
      )}
      {is === 'saved' || is === 'replace' ? (
        <Rows>
          <Row
            icon={Check}
            title={t('Saved')}
            note={t('We can’t show it to you. We only know it exists.')}
          />
          <Row
            icon={CircleHelp}
            title={t('Can’t find it?')}
            note={t('Replace it, and save the new one')}
            to="account/recovery#replace"
          />
        </Rows>
      ) : null}
      <Group title={t('Before you use it')}>
        <Panel>
          <Facts
            of={[
              t('It signs you out everywhere else.'),
              t('It works once, then gives you a new one to save.'),
              t('Your matches, photo and numbers come back with you.'),
              t('You run the squad, so it also cancels open invites and requests.'),
            ]}
          />
        </Panel>
      </Group>
      <Note icon={ShieldCheck}>
        {t('Never send it to anybody, not even your mates. Nobody from Padel Riot will ask for it.')}
      </Note>
    </Set>
  )
}
function SignOut({ is = 'safe' }: { is?: 'safe' | 'only' | 'demo' }) {
  const t = useT(),
    { here } = useDevices(),
    only = is === 'only'
  return (
    <Set
      on="account/sign-out"
      as={is === 'demo' ? 'demo' : 'organiser'}
      h={is === 'demo' ? t('End the demo?') : t('Sign out here?')}
      p={
        is === 'demo'
          ? t('The made-up squad goes from this device. You can start it again any time.')
          : only
            ? t('This is the only place you’re signed in, and you haven’t saved a way back.')
            : t('You’ll be signed out of The Thursday Club on this device only.')
      }
      dock={
        is === 'demo' ? (
          <>
            <Btn size="lg" to="welcome">
              {t('End the demo')}
            </Btn>
            <Btn soft to="account">
              {t('Keep playing')}
            </Btn>
          </>
        ) : only ? (
          <>
            <Btn size="lg" icon={KeyRound} to="account/recovery">
              {t('Save a way back first')}
            </Btn>
            <Btn danger to="welcome">
              {t('Sign out anyway')}
            </Btn>
          </>
        ) : (
          <>
            <Btn size="lg" to="welcome">
              {t('Sign out')}
            </Btn>
            <Btn soft to="account">
              {t('Stay signed in')}
            </Btn>
          </>
        )
      }
    >
      {is !== 'demo' && (
        <Rows>
          <Row icon={here[0]} title={here[1]} note={t('Signed in as Maya')} />
          {only ? (
            <Row
              icon={AlertTriangle}
              title={t('You could be locked out')}
              note={t('You run this squad, so there’s nobody who can let you back in.')}
            />
          ) : (
            <Row
              icon={Check}
              title={t('Still signed in on two others')}
              note={t('Use one of them to come back')}
            />
          )}
          <Row icon={Users} title={t('Lunch Smashers stays signed in')} />
        </Rows>
      )}
      {is !== 'demo' && (
        <p className="small q" style={{ padding: '0 4px' }}>
          {t('Nothing’s deleted. Your matches, photo and numbers stay in the squad.')}
        </p>
      )}
    </Set>
  )
}
type GoneIs = 'read' | 'typed' | 'sure' | 'busy' | 'failed' | 'boss'
function DeleteMe({ is = 'read' }: { is?: GoneIs }) {
  const t = useT(),
    ok = is === 'typed' || is === 'sure' || is === 'busy' || is === 'failed'
  if (is === 'boss')
    return (
      <Set
        on="organiser/delete"
        h={t('Hand over the squad first')}
        p={t(
          'You run The Thursday Club, so it can’t be left without you. Once somebody else has taken over, you can delete your profile.',
        )}
        dock={
          <>
            <Btn size="lg" icon={Crown} to="organiser/handover">
              {t('Choose who takes over')}
            </Btn>
            <Btn soft to="organiser/delete">
              {t('Delete the whole squad instead')}
            </Btn>
          </>
        }
      />
    )
  return (
    <Set
      on="account/delete"
      as="member"
      max={820}
      h={t('Delete your profile')}
      p={t('From The Thursday Club, for good. It can’t be brought back.')}
      over={
        is === 'sure' ? (
          <Alert
            title={t('Delete Finn from The Thursday Club?')}
            acts={
              <>
                <Btn danger to="account/ended#deleted">
                  {t('Delete my profile')}
                </Btn>
                <Btn soft to="account">
                  {t('Keep my profile')}
                </Btn>
              </>
            }
          >
            {t('This happens now, on every device, and can’t be undone.')}
          </Alert>
        ) : undefined
      }
      dock={
        <>
          <Btn size="lg" danger={ok} notReady={!ok} busy={is === 'busy'} to="account/delete#sure">
            {t('Delete my profile')}
          </Btn>
          <Btn soft to="account">
            {t('Keep my profile')}
          </Btn>
        </>
      }
    >
      {is === 'failed' && (
        <Note tone="err" icon={WifiOff}>
          {t('Your profile hasn’t been deleted. Check your signal and try again.')}
        </Note>
      )}
      <GoesStays
        goes={[
          t('Your name, photo and phrases'),
          t('Every message you’ve written here'),
          t('Your predictions and points'),
          t('Your way in, on every device'),
        ]}
        stays={[
          t('The 50 results you played in. You show as “Former player”.'),
          t('The draws you were in'),
          t('Your profile in any other squad'),
        ]}
      />
      <Field
        label={t('Type your name to confirm: {0}', FULL.finn)}
        value={ok ? FULL.finn : undefined}
        ph={FULL.finn}
        focus={is === 'typed'}
      />
      <p className="small q" style={{ padding: '0 4px' }}>
        {t('This doesn’t cancel a pass. Do that where you bought it.')}{' '}
        <Text to="pass">{t('Your pass')}</Text>
      </p>
    </Set>
  )
}
function DeleteSquad({ is = 'read' }: { is?: GoneIs }) {
  const t = useT(),
    ok = is === 'typed' || is === 'sure' || is === 'busy' || is === 'failed'
  return (
    <Set
      on="organiser/delete"
      kind="org"
      max={820}
      h={t('Delete The Thursday Club')}
      p={t('For all eight of you, for good. It can’t be brought back.')}
      over={
        is === 'sure' ? (
          <Alert
            title={t('Delete The Thursday Club for everyone?')}
            acts={
              <>
                <Btn danger to="account/ended#squad">
                  {t('Delete the squad')}
                </Btn>
                <Btn soft to="organiser">
                  {t('Keep the squad')}
                </Btn>
              </>
            }
          >
            {t('96 matches and eight profiles go now and can’t be brought back.')}
          </Alert>
        ) : undefined
      }
      dock={
        <>
          <Btn size="lg" danger={ok} notReady={!ok} busy={is === 'busy'} to="organiser/delete#sure">
            {is === 'busy' ? t('Deleting') : t('Delete the squad')}
          </Btn>
          <Btn soft to="organiser">
            {t('Keep the squad')}
          </Btn>
        </>
      }
    >
      {is === 'failed' && (
        <Note tone="err" icon={WifiOff}>
          {t('The squad hasn’t been deleted. Check your signal and try again.')}
        </Note>
      )}
      <Rows>
        <Row
          icon={Crown}
          title={t('Just want to stop running it?')}
          note={t('Hand it over and everyone keeps playing')}
          to="organiser/handover"
        />
      </Rows>
      <GoesStays
        goes={[
          t('All 96 matches, results and draws'),
          t('Every chat, photo and phrase'),
          t('The table, badges and past Cups. The Winter Cup ends here.'),
          t('All eight people’s way in'),
        ]}
        stays={[t('Everyone’s profile in other squads'), t('Any spreadsheet you’ve already saved')]}
      />
      <Row
        icon={Download}
        title={t('Save the results first')}
        note={t('A spreadsheet. It can’t bring the squad back.')}
        to="organiser/history"
      />
      <Field
        label={t('Type the squad’s name to confirm: The Thursday Club')}
        value={ok ? CLUB : undefined}
        ph={CLUB}
        focus={is === 'typed'}
      />
      <p className="small q" style={{ padding: '0 4px' }}>
        {t('This doesn’t cancel anybody’s pass. Each person does that where they bought it.')}
      </p>
    </Set>
  )
}
function Ended({ is = 'removed' }: { is?: 'removed' | 'signedout' | 'squad' | 'deleted' }) {
  const t = useT(),
    { s } = useApp(),
    txt = {
      removed: [
        t('You’re not in this squad any more.'),
        t('The Thursday Club can’t be opened here now. If that’s a surprise, ask Maya.'),
      ],
      signedout: [
        t('You’ve been signed out here.'),
        t(
          'Somebody signed this device out of The Thursday Club, or your saved link was used somewhere else. Your matches are safe.',
        ),
      ],
      squad: [
        t('The Thursday Club’s been deleted.'),
        t('Its matches, chat and photos are gone for everyone.'),
      ],
      deleted: [
        t('Your profile’s been deleted.'),
        t('You’ve left The Thursday Club. Results you played in now say “Former player”.'),
      ],
    }[is]
  return (
    <Page
      sky="page"
      nav={false}
      title=""
      dock={
        is === 'signedout' ? (
          <>
            <Btn size="lg" icon={KeyRound} to="recover">
              {t('Get back in')}
            </Btn>
            <Btn soft to="home">
              {t('Open Lunch Smashers')}
            </Btn>
          </>
        ) : (
          <>
            <Btn size="lg" to="home">
              {t('Open Lunch Smashers')}
            </Btn>
            <Btn soft to="welcome">
              {t('Join or start another squad')}
            </Btn>
          </>
        )
      }
    >
      <div
        className="col g16"
        style={{ maxWidth: 680, margin: s === 'phone' ? '10vh 0 0' : '8vh auto 0', width: '100%' }}
      >
        <Pitch view="low" turf="blue" people={[]} style={{ maxWidth: 520 }} />
        <h1 className="scene">{txt[0]}</h1>
        <p className="lead q">{txt[1]}</p>
        <p className="q">
          {is === 'removed'
            ? t('We’ve cleared what was saved on this device.')
            : is === 'signedout'
              ? t(
                  'Open your saved private link, use another device you’re signed in on, or ask Maya for a new way in.',
                )
              : t('Your other squad isn’t affected.')}
        </p>
      </div>
    </Page>
  )
}

/* ---------- everything above, listed */
const S = 'Squad',
  Y = 'Your account',
  F = 'Safety',
  O = 'Running the squad',
  L = 'Squad style',
  V = 'Devices and leaving'
const b = (id: string, device = 'iphone', theme: 'dark' | 'light' = 'dark') => ({ device, theme, id })
const st = (...l: [string, string, any?, string[]?][]) =>
  l.map(([id, name, params, reg]) => ({ id, name, params: params ?? { is: id }, reg }))
const TWO =
  'Tablet and desktop: the settings list stays on the left (272 to 312 wide) and this page opens on its right. Phone: a pushed page with its button docked at the bottom.'
const go = (screen: string, state: string, does: string, reg?: string[]) => ({
  screen,
  state,
  does,
  reg,
})
const ed = (when: string, screen: string, state: string, then: string) => ({ when, screen, state, then })
const JOURNEYS: Section['journeys'] = [
  {
    id: 'people-meet',
    title: 'See what everyone’s like',
    who: 'Finn',
    goal: 'Find out why Jay’s so smug',
    steps: [
      go('squad', 'member', 'Opens Squad and sees all eight on court'),
      go(
        'squad/person',
        'jay',
        'Presses Jay and gets the phrase, the form and who Jay would rather not play',
      ),
      go('squad/person', 'liv', 'Presses Liv and finds out they’re due a rest'),
    ],
    edges: [
      ed(
        'Ten in the squad',
        'squad',
        'ten',
        'All ten fit. More than that and the rest go in a row underneath',
      ),
      ed(
        'Nobody else has joined',
        'first/squad',
        'alone',
        'The missing ones in chalk and one button, to invite',
      ),
      ed('They haven’t played', 'squad/person', 'new', 'No numbers yet, and it says when they start'),
      ed('Finn’s blocked them', 'squad/person', 'blocked', 'No photo or phrase, and a way to unblock'),
    ],
  },
  {
    id: 'people-card',
    title: 'Change your card',
    who: 'Maya',
    goal: 'A new photo and a better phrase',
    steps: [
      go('account', 'organiser', 'Presses their card'),
      go('account/profile', 'edit', 'Sees themself on court'),
      go('account/photo', 'choose', 'Presses Photo'),
      go('account/photo', 'crop', 'Lines it up and checks it small'),
      go('account/colour', 'colour', 'Looks at which colours are left'),
      go('account/phrases', 'four', 'Adds “Again?”'),
      go('account/profile', 'saving', 'Saves, and it changes everywhere'),
    ],
    edges: [
      ed(
        'Court name’s taken',
        'account/profile',
        'taken',
        'What they typed stays, with ones that fit under it',
      ),
      ed('Photo won’t open', 'account/photo', 'failed', 'The old one’s still there'),
      ed(
        'Somebody picked one for you',
        'account/photo',
        'starter',
        'Keep it, change it or go by your initial',
      ),
      ed('A phrase is too long', 'account/phrases', 'long', 'Says by how much and offers a shorter one'),
      ed(
        'Changed on another device',
        'account/profile',
        'changed',
        'Shows the newer one before anything’s saved',
      ),
      ed(
        'The organiser turned photos off',
        'account/profile',
        'nophotos',
        'Shows your initial and says why',
      ),
      ed(
        'Posting’s paused',
        'account/profile',
        'restricted',
        'Everything’s locked, with what still works',
      ),
    ],
  },
  {
    id: 'people-court-name',
    title: 'Get a court name',
    who: 'Max, who’s been in since March',
    goal: 'A name that fits over a coin',
    steps: [
      go(
        'account/court-name',
        'long',
        'Opens the app after the update and sees their coin, already called Maxim',
      ),
      go('account/court-name', 'easy', 'Changes it, or just presses the button'),
      go('home', 'open', 'Back to Thursday. It never asks again'),
    ],
    edges: [
      ed(
        'Somebody’s got it',
        'account/court-name',
        'taken',
        'Two or three that are free, one press each',
      ),
      ed('Changes their mind', 'account/profile', 'edit', 'It’s on their card, any time'),
    ],
  },
  {
    id: 'people-device',
    title: 'Set up this device',
    who: 'Finn',
    goal: 'Dark, in Spanish, with sound',
    steps: [
      go('account', 'member', 'Goes to This device'),
      go('account/look', 'system', 'Picks Dark from the three pictures'),
      go('account/language', 'list', 'Picks Español'),
      go('account/sound', 'on', 'Turns on sounds and plays the Zoe laugh'),
    ],
    edges: [
      ed('Language doesn’t download', 'account/language', 'failed', 'Stays in English with Try again'),
      ed(
        'The phone already asks for less movement',
        'account/look',
        'forced',
        'The switch is on and says where to change it',
      ),
      ed('Clips don’t load', 'account/sound', 'failed', 'Normal sounds play instead'),
      ed('Nobody’s recorded anything', 'account/sound', 'none', 'Says who can'),
    ],
  },
  {
    id: 'people-web',
    title: 'Carry on in a browser',
    who: 'Maya',
    goal: 'Bring in old results',
    steps: [
      go('account', 'organiser', 'Presses Carry on in a browser'),
      go('account/web', 'ready', 'Sees what’s waiting there'),
      go('account/web', 'busy', 'The browser opens, already signed in'),
    ],
    edges: [ed('No signal', 'account/web', 'failed', 'Nothing opened, and nothing was used up')],
  },
  {
    id: 'people-setup',
    title: 'Finish setting up',
    who: 'Maya',
    goal: 'Matches that start in the right place at the right time',
    steps: [
      go('organiser', 'fresh', 'Three jobs, one already ticked'),
      go('organiser/setup', 'cloud', 'Types the court'),
      go('organiser/zone', 'start', 'Opens the time'),
      go('organiser/zone', 'search', 'Types “mal” and sees Málaga with its clock'),
      go('organiser/zone', 'check', 'Reads that booked matches won’t move, and says yes'),
      go('organiser/setup', 'saved', 'Saved for everyone'),
    ],
    edges: [
      ed('Town isn’t listed', 'organiser/zone', 'none', 'Suggests the nearest big one'),
      ed('Fewer places than people', 'organiser/setup', 'small', 'Says why, and Save waits'),
      ed('Not the organiser', 'organiser', 'notyou', 'Says whose it is'),
    ],
  },
  {
    id: 'people-rules',
    title: 'Turn chat off',
    who: 'Maya',
    goal: 'No more chat in the app',
    steps: [
      go('organiser', 'organiser', 'Opens Chat, photos and old results'),
      go('organiser/rules', 'on', 'Presses the chat switch'),
      go('organiser/rules', 'chat', 'Reads that every message goes, and decides'),
    ],
    edges: [
      ed(
        'Changed on another device',
        'organiser/rules',
        'stale',
        'Shows how things are now. Nothing’s deleted',
      ),
      ed('It’s photos instead', 'organiser/rules', 'photos', 'Same question, with how many photos'),
    ],
  },
  {
    id: 'people-storage',
    title: 'Make some room on your own server',
    who: 'Maya',
    goal: 'Get under 80% without losing a result',
    steps: [
      go('organiser/storage', 'warn', 'Sees 84% and one button'),
      go('organiser/storage', 'choose', 'Picks 90 days'),
      go('organiser/storage', 'review', 'Sees that 72 chats go and 24 stay'),
      go('organiser/storage', 'done', 'Down to 58%'),
    ],
    edges: [
      ed('A year frees nothing', 'organiser/storage', 'year', 'Says so before you choose it'),
      ed(
        'Someone posts meanwhile',
        'organiser/storage',
        'stale',
        'Counts again before deleting anything',
      ),
      ed('Already over 90%', 'organiser/storage', 'full', 'Chat and photos stop. Scores don’t'),
      ed('On your own server', 'organiser/storage', 'host', 'Shows the size and no limit'),
    ],
  },
  {
    id: 'people-order',
    title: 'Decide who rests first',
    who: 'Maya',
    goal: 'Settle it before the first draw',
    steps: [
      go('organiser/order', 'list', 'Reads that it’s only for ties'),
      go('organiser/order', 'moved', 'Moves Jay up and saves'),
    ],
    edges: [ed('Changes their mind', 'organiser/order', 'moved', 'Put it back returns the saved order')],
  },
  {
    id: 'people-history',
    title: 'Save the results',
    who: 'Maya',
    goal: 'A spreadsheet for the argument',
    steps: [
      go('organiser', 'organiser', 'Opens Match history'),
      go('organiser/history', 'some', 'Saves 96 matches as a spreadsheet'),
    ],
    edges: [ed('Nothing played', 'organiser/history', 'none', 'Offers to add old results')],
  },
  {
    id: 'people-reconnect',
    title: 'Get Nico back in',
    who: 'Maya',
    goal: 'Nico has a new phone and no saved link',
    steps: [
      go('organiser/members', 'list', 'Finds Nico'),
      go('organiser/members', 'one', 'Picks Get Nico back in'),
      go('organiser/reconnect', 'make', 'Reads what happens to Nico’s other devices'),
      go('organiser/reconnect', 'ready', 'Sends it to Nico only'),
      go('organiser/reconnect', 'copied', 'Or copies it'),
    ],
    edges: [
      ed(
        'No signal',
        'organiser/reconnect',
        'failed',
        'No link made, and Nico’s devices stay signed in',
      ),
    ],
  },
  {
    id: 'people-handover',
    title: 'Hand over the squad',
    who: 'Maya, then Finn',
    goal: 'Finn runs it from now on',
    steps: [
      go('organiser/handover', 'choose', 'Maya picks Finn'),
      go('organiser/handover', 'confirm', 'Reads what Finn will be able to do'),
      go('organiser/handover', 'waiting', 'Still in charge until Finn answers'),
      go('organiser/handover', 'offer', 'Finn reads what they’d take on'),
      go('organiser/handover', 'took', 'Finn runs it'),
      go('account/recovery', 'none', 'Finn saves a way back in first'),
    ],
    edges: [ed('24 hours pass, or Maya takes it back', 'organiser/handover', 'gone', 'Nothing changed')],
  },
  {
    id: 'people-remove',
    title: 'Remove someone',
    who: 'Maya',
    goal: 'Nico’s moved away',
    steps: [
      go('organiser/members', 'one', 'Chooses Nico, then Remove'),
      go('organiser/remove', 'ask', 'Reads what goes and what stays'),
      go('organiser/remove', 'sure', 'Confirms with Nico’s name'),
      go('organiser/remove', 'done', 'Old results still say Nico'),
    ],
    edges: [
      ed('Nico’s in the Cup', 'organiser/remove', 'cup', 'Can’t be done yet, with a way to the Cup'),
      ed('A score isn’t agreed', 'organiser/remove', 'score', 'Settle it first'),
      ed('It’s only the messages', 'squad/safety', 'pause', 'Pause posting instead'),
    ],
  },
  {
    id: 'people-block',
    title: 'Block or report someone',
    who: 'Zoe',
    goal: 'Stop seeing Nico’s messages, and tell Maya',
    steps: [
      go('squad/safety', 'player', 'Opens Block or report from Nico’s card'),
      go('squad/safety', 'block', 'Reads what blocking does'),
      go('squad/safety', 'blocked', 'It’s done and Nico isn’t told'),
      go('squad/report', 'person', 'Checks what Maya will see'),
      go('squad/report', 'sent', 'Sent'),
    ],
    edges: [
      ed('No signal', 'squad/report', 'failed', 'Says Maya hasn’t seen it'),
      ed('Eight reports open', 'squad/report', 'full', 'A private way to reach support'),
      ed('It’s about Maya', 'squad/report-organiser', 'cloud', 'Goes to Padel Riot, never to Maya'),
      ed(
        'It’s about whoever runs the server',
        'squad/report-organiser',
        'host',
        'Says honestly that we can’t step in',
      ),
    ],
  },
  {
    id: 'people-moderate',
    title: 'Deal with a report',
    who: 'Maya',
    goal: 'Sort it out calmly',
    steps: [
      go('organiser', 'organiser', 'Two reports to look at'),
      go('organiser/reports', 'two', 'Reads what was said and who sent it'),
      go('squad/safety', 'pause', 'Pauses posting'),
      go('squad/safety', 'paused', 'They can still play'),
      go('organiser/reports', 'done', 'Marks it as looked at'),
      go('squad/restricted', 'restricted', 'The other person sees what still works'),
    ],
    edges: [
      ed('It’s just the photo', 'squad/safety', 'photo', 'Removes it, and they can add another'),
      ed('No reports', 'organiser/reports', 'none', 'Says so'),
    ],
  },
  {
    id: 'people-style',
    title: 'Make it look like yours',
    who: 'Maya',
    goal: 'A clay court and better insults',
    steps: [
      go('squad/style', 'look', 'Sees the squad’s own court'),
      go('squad/style', 'clay', 'Presses Clay and the turf changes'),
      go('squad/style', 'banter', 'Adds a greeting'),
      go('squad/style/starters', 'some', 'Picks a face for Alba'),
      go('squad/style', 'saved', 'Saves for all eight'),
    ],
    edges: [
      ed('A line’s too long', 'squad/style', 'long', 'Marks the line, and Save waits'),
      ed('Someone else saved first', 'squad/style', 'conflict', 'Choose yours or theirs'),
      ed('Photos are off', 'squad/style/starters', 'off', 'A button to turn them on'),
      ed('It was better before', 'squad/style', 'reset', 'Names what goes and what stays'),
      ed('It’s the demo', 'squad/style', 'demo', 'Play with it, nothing’s saved'),
    ],
  },
  {
    id: 'people-pack',
    title: 'Load a friend’s pack',
    who: 'Maya',
    goal: 'Try Sunday Smash’s look',
    steps: [
      go('squad/style', 'pack', 'Chooses Load a pack'),
      go('squad/style', 'imported', 'Looks through all four tabs'),
      go('squad/style', 'saved', 'Saves it for everyone'),
    ],
    edges: [
      ed('Not a pack', 'squad/style', 'badfile', 'Nothing’s changed'),
      ed('It has photos and yours are off', 'squad/style', 'misfit', 'Take them out in one press'),
    ],
  },
  {
    id: 'people-clip',
    title: 'Add the Zoe laugh',
    who: 'Maya',
    goal: 'Two seconds of it, on the team draw',
    steps: [
      go('squad/style', 'nosound', 'Chooses a recording'),
      go('squad/style/clip', 'trim', 'Drags the ends round the laugh'),
      go('squad/style/clip', 'events', 'Picks when it plays'),
      go('squad/style', 'sounds', 'It’s in the list'),
    ],
    edges: [
      ed('Won’t open', 'squad/style/clip', 'failed', 'Says which files work'),
      ed('No seconds left', 'squad/style/clip', 'full', 'Says how much is left'),
    ],
  },
  {
    id: 'people-add-device',
    title: 'Use it on another device',
    who: 'Finn',
    goal: 'The same Finn on an iPad',
    steps: [
      go('account/devices', 'three', 'Sees where they’re signed in'),
      go('account/device-add', 'how', 'Reads the three steps'),
      go('account/device-add', 'ready', 'Has under ten minutes to open it'),
    ],
    edges: [
      ed('Ten minutes pass', 'account/device-add', 'expired', 'Make another'),
      ed('Eight already', 'account/device-add', 'full', 'Shows the ones used least'),
      ed('An old one to get rid of', 'account/devices', 'revoke', 'Asks first, by name'),
      ed('That fails', 'account/devices', 'failed', 'Says it’s still signed in'),
    ],
  },
  {
    id: 'people-recovery',
    title: 'Save a way back in',
    who: 'Maya',
    goal: 'Never lose the squad',
    steps: [
      go('account/recovery', 'none', 'Reads why it matters'),
      go('account/recovery', 'made', 'Saves it to a password manager'),
      go('account/recovery', 'saved', 'The reminder on Home goes'),
    ],
    edges: [
      ed('Can’t find it', 'account/recovery', 'replace', 'The old one stops working'),
      ed('No signal', 'account/recovery', 'failed', 'No link was made'),
    ],
  },
  {
    id: 'people-signout',
    title: 'Sign out here',
    who: 'Finn',
    goal: 'Leave a borrowed iPad',
    steps: [go('account/sign-out', 'safe', 'Sees they’re signed in elsewhere')],
    edges: [
      ed(
        'It’s the only device and nothing’s saved',
        'account/sign-out',
        'only',
        'Saving a way back comes first',
      ),
      ed('It’s the demo', 'account/sign-out', 'demo', 'Ends the demo'),
    ],
  },
  {
    id: 'people-delete-me',
    title: 'Delete your profile',
    who: 'Finn',
    goal: 'Leave for good',
    steps: [
      go('account/delete', 'read', 'Reads what goes and what stays'),
      go('account/delete', 'typed', 'Types Finn'),
      go('account/delete', 'sure', 'Confirms'),
      go('account/delete', 'busy', 'Waits'),
      go('account/ended', 'deleted', 'It’s gone, and Lunch Smashers isn’t'),
    ],
    edges: [
      ed('You run the squad', 'account/delete', 'boss', 'Hand it over first'),
      ed('No signal', 'account/delete', 'failed', 'Nothing was deleted'),
    ],
  },
  {
    id: 'people-delete-squad',
    title: 'Delete the squad',
    who: 'Maya',
    goal: 'It’s over',
    steps: [
      go('organiser/delete', 'read', 'Offered a hand over first'),
      go('organiser/delete', 'typed', 'Types the name'),
      go('organiser/delete', 'sure', 'Confirms'),
      go('organiser/delete', 'busy', 'Waits'),
      go('account/ended', 'squad', 'Everyone sees this'),
    ],
    edges: [ed('No signal', 'organiser/delete', 'failed', 'The squad’s still there')],
  },
  {
    id: 'people-ended',
    title: 'Find out you’re not in it any more',
    who: 'Nico',
    goal: 'Understand what happened',
    steps: [
      go('account/ended', 'removed', 'Opens the app and is told, by squad name'),
      go('squad', 'member', 'Carries on in their other squad'),
    ],
    edges: [
      ed(
        'Signed out from another device',
        'account/ended',
        'signedout',
        'Get back in with a saved link',
      ),
    ],
  },
  {
    id: 'people-host',
    title: 'Check the server',
    who: 'Maya',
    goal: 'Is there a new version?',
    steps: [
      go('organiser', 'selfhost', 'Opens Your server'),
      go('organiser/hosting', 'now', 'Presses Check'),
      go('organiser/hosting', 'checking', 'The server asks GitHub'),
      go('organiser/hosting', 'newer', 'Reads what to do first'),
    ],
    edges: [
      ed('Apps are too old for it', 'organiser/hosting', 'match', 'Update the apps first'),
      ed('Can’t reach GitHub', 'organiser/hosting', 'unavailable', 'It’s still running fine'),
      ed('No release yet', 'organiser/hosting', 'none', 'Says so'),
    ],
  },
  {
    id: 'people-demo',
    title: 'Play with the demo',
    who: 'Alba',
    goal: 'See it with twelve',
    steps: [
      go('account', 'demo', 'Opens the demo lab'),
      go('account/demo', 'lab', 'Goes up to twelve'),
      go('account/demo', 'confirm', 'It starts again'),
      go('squad', 'organiser', 'Meets the squad'),
    ],
    edges: [
      ed('Wants ten years of it, on the web', 'account/decade', 'done', 'Pick a year and look back'),
    ],
  },
]
export default {
  screens: [
    {
      id: 'squad',
      title: 'Squad',
      section: S,
      kind: 'page',
      status: 'changed',
      states: st(
        ['organiser', 'You run it'],
        ['member', 'You’re a player'],
        ['ten', 'Ten people'],
        ['crowd', 'Twenty-four people'],
      ),
      render: (p) => <Squad {...p} />,
      why: 'The squad is a team photo now, not a member list. Everyone stands on the court with their name and last five results, and pressing someone tells you what they’re like. Running the club is one row, so it stops pushing the people down the page.',
      build: {
        all: 'Place coins from the court’s anchor table, up to ten on court. With more than ten, show the ten who played most recently, then everyone else under the photo, latest to play first, eight at a time on a phone. The five bars are the last five results: tall is a win, short is a loss, so it never depends on colour. The line about each person comes from a fixed list picked by what’s true (leads the table, longest run, best pair, hasn’t replied, due a rest, no matches yet). It’s worked out on the client. Never let anyone type one about somebody else. Hide the bars and the “next to sit out” row before there’s a match. A squad of one says “Just you”.',
        web: 'Replace Squad in Controls.tsx. Arrow keys move between people, Enter opens.',
      },
      motion: ['Drop in'],
    },
    {
      id: 'squad/person',
      title: 'What someone’s like',
      section: S,
      kind: 'sheet',
      status: 'changed',
      states: st(
        ['jay', 'Jay', { who: 'jay' }],
        ['liv', 'Liv', { who: 'liv' }],
        ['maya', 'You', { who: 'maya' }],
        ['new', 'Hasn’t played yet', { who: 'alba', is: 'ten' }],
        ['blocked', 'Somebody you blocked', { who: 'max', is: 'blocked' }],
      ),
      render: (p) => <Squad {...p} open />,
      why: 'One person, in their own colour, with their phrase, their form and the three people who matter: best with, likes playing, would rather not play. It’s the bit you’d show somebody.',
      build: {
        all: 'Phone: bottom sheet filled with the person’s colour. Tablet and desktop: the second pane, and choosing someone else swaps it in place. Best with needs three matches together. The other two need five against. Leave a line out when there isn’t enough. Under five matches in total, mark the numbers as early.',
        web: 'Keep it in the address as /squad/:player so Back works.',
      },
    },
    {
      id: 'account',
      title: 'Your account',
      section: Y,
      kind: 'page',
      status: 'changed',
      states: st(
        ['organiser', 'You run the squad', { as: 'organiser' }],
        ['member', 'You’re a player', { as: 'member' }],
        ['selfhost', 'On your own server', { as: 'selfhost' }],
        ['demo', 'In the demo', { as: 'demo' }],
      ),
      render: (p) => <Account {...p} />,
      why: 'Today it’s one long scroll where storage sits between sound and support, and “Delete squad” is a line of red text. Now it’s five short groups, each row says its current value, and leaving is last.',
      build: {
        all:
          'Groups in this order: You, This squad, This device, Help, Leaving. Show the value on the row so most visits end here. Hide what a person can’t use; never grey it out. Your pass is Cloud only. “Ask your host” replaces Support on a self-hosted squad. ' +
          TWO +
          ' On a big screen the first page shown is your card.',
        web: 'Split the account route in Controls.tsx into /account and /account/:page.',
      },
    },
    {
      id: 'account/court-name',
      title: 'What do they shout?',
      section: Y,
      kind: 'full',
      status: 'new',
      states: st(
        ['easy', 'A short name', { who: 'maya' }],
        ['long', 'A long name', { who: 'max' }],
        ['taken', 'Somebody’s got it', { who: 'maya', clash: true }],
      ),
      render: (p) => <CourtName key={JSON.stringify(p)} {...p} />,
      why: 'Everybody already in a squad has a name but no court name. We work one out so nothing looks broken, then ask once. It’s filled in already, so most people press one button.',
      build: {
        all: 'Show it once per squad, the first time they open the app after the update, and never over a match in progress or a link they’ve just opened. Until they answer, use the suggested name everywhere: the first name if it’s six letters or fewer, otherwise the first suggestion that’s free, otherwise add a number. The server works that out, so everybody sees the same one. Closing the app counts as “not yet”, so ask next time, three times at most, then keep the suggestion.',
        web: 'Its own address. Focus the court name box, with what’s in it selected.',
      },
    },
    {
      id: 'account/profile',
      title: 'Your card',
      section: Y,
      kind: 'page',
      status: 'changed',
      states: st(
        ['edit', 'Editing'],
        ['taken', 'Court name’s taken'],
        ['saving', 'Saving'],
        ['changed', 'Changed on another device'],
        ['nophotos', 'Photos are off'],
        ['restricted', 'Posting is paused', undefined],
      ),
      render: (p) => <Profile {...p} />,
      why: 'You edit yourself while looking at yourself: your coin on court, saying your phrase, in your colour. The form is three things under it.',
      build: {
        all: 'The picture updates as you type, before saving. Name and court name save together. Keep what they typed when it’s taken, put the error under the field and move focus there. If the server has a newer card, keep what they typed and let them pick: save theirs, or keep the newer one. Picking never means typing it again.',
        web: 'Profile form in Controls.tsx, with Photo.tsx and Catchphrases.tsx.',
      },
    },
    {
      id: 'account/photo',
      title: 'Your photo',
      section: Y,
      kind: 'sheet',
      status: 'changed',
      states: st(
        ['choose', 'Choose'],
        ['crop', 'Line it up'],
        ['starter', 'Someone picked one for you'],
        ['failed', 'File won’t open'],
      ),
      render: (p) => <Photo {...p} />,
      why: 'You see the round crop at all three sizes before anyone else does, and going by your initial is a real choice and not a failure.',
      build: {
        all: 'System photo picker only, no camera needed. Cancelling the picker changes nothing. Say who can see it before the choice. The crop is new on every platform: square source, circle guide, saved at today’s 180 px.',
        web: 'Photo.tsx and thumbnail.ts. Arrow keys move the crop, + and − change its size.',
      },
    },
    {
      id: 'account/colour',
      title: 'Your colour',
      section: Y,
      kind: 'sheet',
      status: 'proposed',
      states: st(['colour', 'Choose one', {}]),
      render: () => <Colour />,
      why: 'Colour is how people find themselves in every chart, so let them pick it. Taken ones show whose they are.',
      build: {
        all: 'PROPOSED. Colours are given out by the server today and can’t be chosen. It needs one new field on the profile save, one per person, checked by the server, from the sixteen already in shared/avatars.ts. Until then hide the row.',
      },
    },
    {
      id: 'account/phrases',
      title: 'Things you say',
      section: Y,
      kind: 'page',
      status: 'existing',
      states: st(
        ['four', 'Four of them'],
        ['long', 'Too long'],
        ['same', 'Said it already'],
        ['full', 'All eight'],
      ),
      render: (p) => <Phrases {...p} />,
      why: 'Each phrase counts itself, says what’s wrong in the line it’s wrong in, and suggests a shorter one where it can.',
      build: {
        all: 'First one is the card. Up to seven more. Two words, ten characters, no repeats. Focus goes to a new line when it’s added, and to the one above when a line is removed. The shorter suggestion is optional.',
        web: 'Catchphrases.tsx.',
      },
    },
    {
      id: 'account/look',
      title: 'Light, dark and movement',
      section: Y,
      kind: 'page',
      status: 'changed',
      states: st(
        ['system', 'Same as the phone'],
        ['still', 'Less movement'],
        ['forced', 'The device asks for less'],
      ),
      render: (p) => <Look {...p} />,
      why: 'Three pictures of the same court: yours, day and night. Today the switch is called “Light mode” on phones and “Dark mode” on the web, and there’s no way back to following the phone.',
      build: {
        all: 'Three values: system, light, dark. Store on the device only. Changing it must not lose a half-written score or message. When the system asks for less movement, show the switch on, locked, with the reason.',
        web: 'Theme.tsx.',
      },
    },
    {
      id: 'account/language',
      title: 'Language',
      section: Y,
      kind: 'page',
      status: 'changed',
      states: st(['list', 'Ten languages'], ['loading', 'Fetching one'], ['failed', 'Didn’t download']),
      render: (p) => <Language {...p} />,
      why: 'Every language is written in its own language first. If one doesn’t download, you’re told which and can try again.',
      build: {
        all: 'Keep the return place and any draft when it changes.',
        web: 'language.tsx. After a failed download, choosing the same language again does nothing until reload today: clear the failed request so the retry works.',
      },
    },
    {
      id: 'account/sound',
      title: 'Sound',
      section: Y,
      kind: 'page',
      status: 'changed',
      states: st(
        ['on', 'On'],
        ['off', 'Off'],
        ['loading', 'Fetching the clips'],
        ['failed', 'Clips didn’t load'],
        ['none', 'No squad sounds'],
      ),
      render: (p) => <Sound {...p} />,
      why: 'One switch for the app’s sounds, one for the squad’s, and you can hear each clip first. It says where alerts are, because people look for them here.',
      build: {
        all: 'Squad sounds need the first switch on. When clips fail, play the normal sounds and offer a retry. Playing one here is local.',
        web: 'sound.ts and useVoices.ts. Start audio from the press.',
      },
    },
    {
      id: 'account/web',
      title: 'Carry on in a browser',
      section: Y,
      kind: 'page',
      status: 'changed',
      only: ['ios', 'android'],
      states: st(['ready', 'Ready'], ['busy', 'Opening'], ['failed', 'Couldn’t open']),
      render: (p) => <Web {...p} />,
      why: 'It names the jobs that need a browser before it sends you there. Today it’s a grey button under a sentence that also lists Cup seasons, which phones can already start.',
      build: {
        all: 'List only what this version really can’t do. Drop Cup seasons from the text. Take a job off the list as each one ships on phones. Keep the private address out of screenshots and the app switcher.',
      },
    },
    {
      id: 'account/demo',
      title: 'Demo lab',
      section: Y,
      kind: 'page',
      status: 'changed',
      states: st(['lab', 'How many of you'], ['confirm', 'Start again']),
      render: (p) => <Demo {...p} />,
      why: 'All the demo’s tricks in one place, away from the real settings. On phones the size control sits at the top of Squad today, above the people.',
      build: {
        all: 'Four to sixteen. Say that it starts again before it does. Real squads are never touched.',
        web: 'Demo.tsx.',
      },
    },
    {
      id: 'account/decade',
      title: 'Ten years of results',
      section: Y,
      kind: 'page',
      status: 'changed',
      only: ['web'],
      states: st(['offer', 'Before'], ['adding', 'Adding them'], ['done', 'Added']),
      render: (p) => <Decade {...p} />,
      why: 'It’s a demo toy, so it lives with the demo and not in a big blue box on the organiser’s page.',
      build: {
        web: 'The ten-year sample from Hosting.tsx. The years open Stats with that year chosen.',
      },
    },
    {
      id: 'account/about',
      title: 'About Padel Riot',
      section: Y,
      kind: 'page',
      status: 'changed',
      states: st(
        ['cloud', 'On Cloud', { as: 'organiser' }],
        ['selfhost', 'On your own server', { as: 'selfhost' }],
      ),
      render: (p) => <About {...p} />,
      why: 'Version, host, source and privacy, out of the main list.',
      build: {
        all: 'Links open outside the app and say so with the arrow. Changing server stays on phones only.',
      },
    },

    {
      id: 'squad/safety',
      title: 'Block or report',
      section: F,
      kind: 'page',
      status: 'changed',
      states: st(
        ['player', 'You’re a player'],
        ['block', 'Block?'],
        ['blocked', 'Blocked'],
        ['boss', 'It’s the organiser', { who: 'maya', is: 'boss' }],
        ['organiser', 'You run the squad'],
        ['photo', 'Remove the photo?'],
        ['pause', 'Pause posting?'],
        ['paused', 'Posting is paused'],
      ),
      render: (p) => <Safety {...p} />,
      why: 'Its own calm page, with who gets told on every row. Today it’s a folded list with no icons where “Block this player” and “Pause posting” look like the same kind of thing.',
      build: {
        all: 'Neutral colours here whatever the squad’s style. Never tell the other person. Pausing clears the photo and phrases: say it before, and say they don’t come back. Players see block and report. Organisers see block, pause and remove. For the organiser’s own profile, reports go to support or the host.',
        web: 'Safety.tsx.',
      },
    },
    {
      id: 'squad/report',
      title: 'Report someone',
      section: F,
      kind: 'sheet',
      status: 'changed',
      states: st(
        ['person', 'A person'],
        ['photo', 'Their photo'],
        ['sending', 'Sending'],
        ['failed', 'Not sent'],
        ['sent', 'Sent'],
        ['full', 'Eight already open'],
      ),
      render: (p) => <Report {...p} />,
      why: 'You see what’s being sent, who gets it and whether they’ll know it was you, before you send it.',
      build: {
        all: 'The organiser sees who reported today, so say so plainly. Photo reports need a photo. The limit is eight open reports each. No mark ever shows on the other person’s profile. An open report counts as something for the organiser to do, on the bell and in Run the squad, until it’s dealt with.',
        web: 'Safety.tsx.',
      },
    },
    {
      id: 'squad/report-organiser',
      title: 'Report the organiser',
      section: F,
      kind: 'sheet',
      status: 'changed',
      states: st(['cloud', 'On Cloud', {}], ['host', 'On somebody’s server', { host: true }]),
      render: (p) => <ReportBoss {...p} />,
      why: 'It never goes to the person it’s about, and on a private server it says honestly that we can’t help.',
      build: {
        all: 'Cloud: opens support with the squad and person filled in. Self-hosted: contact advice only.',
      },
    },
    {
      id: 'organiser/reports',
      title: 'Reports',
      section: F,
      kind: 'page',
      status: 'changed',
      states: st(['two', 'Two waiting'], ['done', 'One looked at'], ['none', 'None']),
      render: (p) => <Reports {...p} />,
      why: 'Each report shows the thing that was reported, who sent it and what you can do. Looking at it and acting on it are separate buttons.',
      build: {
        all: 'Show the photo or the quoted message in the card. “Mark as looked at” removes the report only. Reports go after 30 days.',
        web: 'Reports in Safety.tsx, moved out of the organiser scroll.',
      },
    },
    {
      id: 'squad/restricted',
      title: 'Posting is paused',
      section: F,
      kind: 'page',
      status: 'proposed',
      states: st(['restricted', 'Paused', {}]),
      render: () => <Restricted />,
      why: 'Someone who’s been paused is told what still works. Today the chat box and phrase fields just aren’t there.',
      build: {
        all: 'The restricted flag already arrives with the player. New page only, no new data. Reached from your card and from chat. Never show it to anyone else.',
      },
    },

    {
      id: 'organiser',
      title: 'Run the squad',
      section: O,
      kind: 'page',
      status: 'changed',
      states: st(
        ['organiser', 'Two things to do'],
        ['selfhost', 'On your own server'],
        ['fresh', 'Just started', undefined],
        ['notyou', 'You’re not the organiser'],
      ),
      render: (p) => <Organiser {...p} />,
      why: 'People waiting come first, then a list with everything in it. Today it’s one page nearly 4,000 pixels long on a phone, and phones only get half of it.',
      build: {
        all:
          'What needs you, then People, The club, Behind the scenes, Stepping back. Every page works on every platform: anything a phone can’t do yet shows “Opens in a browser” on the row. If a player opens the address directly, show “This bit’s Maya’s” and nothing else. ' +
          TWO,
        web: 'Split Organiser.tsx into /organiser and /organiser/:page.',
      },
    },
    {
      id: 'organiser/setup',
      title: 'Name, court and time',
      section: O,
      kind: 'page',
      status: 'changed',
      states: st(
        ['cloud', 'On Cloud'],
        ['selfhost', 'On your own server'],
        ['small', 'Too few places'],
        ['changed', 'Changed on another device'],
        ['saved', 'Saved'],
      ),
      render: (p) => <Setup {...p} />,
      why: 'The three things every new match starts with, together. The squad’s name moves here from Squad style on phones, where nobody looks for it.',
      build: {
        all: 'Name 42 characters, court 80. Cloud has no limit on people, so say so and show no number. Self-hosted: four to sixteen, never below the people already in. If it changed somewhere else while they were typing, keep what they typed and let them pick, the same as your card.',
        web: 'SettingsFields.tsx and useSaveSettings.ts.',
      },
    },
    {
      id: 'organiser/zone',
      title: 'What time is it on court?',
      section: O,
      kind: 'page',
      status: 'changed',
      states: st(
        ['start', 'Near you first'],
        ['search', 'Typing a town'],
        ['none', 'No such town'],
        ['check', 'Use it?'],
      ),
      render: (p) => <Zone {...p} />,
      why: 'You type the town you play in and see the time there. Today the phones show about 400 codes in a menu, in alphabetical order, starting a long way from yours.',
      build: {
        all: 'Rows are town, country, difference from now and the clock there. Search towns and countries in the person’s language, ignoring accents, and match towns that aren’t zone names (Málaga uses Madrid) from a small list shipped with the app. Current zone and the device’s zone first. The question says that booked matches don’t move.',
        web: 'ZoneField in TimeZone.tsx has search already: add countries, clocks and the town list.',
      },
    },
    {
      id: 'organiser/rules',
      title: 'Chat, photos and old results',
      section: O,
      kind: 'page',
      status: 'changed',
      states: st(
        ['on', 'As they are'],
        ['chat', 'Turn chat off?'],
        ['photos', 'Turn photos off?'],
        ['stale', 'Changed somewhere else'],
      ),
      render: (p) => <Rules {...p} />,
      why: 'Turning chat off deletes every message, so it asks at the switch, by itself, with the count. Today three switches share one Save and the warning comes at the end.',
      build: {
        all: 'Each switch saves by itself. Off for chat or photos asks first, and the switch goes back if you cancel. If the settings changed meanwhile, reload them and ask again. Never delete on an old answer. Counts come from the server.',
        web: 'SettingsFields.tsx. Red for the deleting button, not lime.',
      },
    },
    {
      id: 'organiser/order',
      title: 'Who rests first?',
      section: O,
      kind: 'page',
      status: 'changed',
      states: st(['list', 'As it is'], ['moved', 'Moved, not saved']),
      render: (p) => <Order {...p} />,
      why: 'It says what the list is for, and when it stops mattering, before you spend five minutes on it.',
      build: {
        all: 'Arrows always work. Dragging is an extra. Announce “Jay is second of eight”. Never changes a saved draw.',
        web: 'Organiser.tsx.',
      },
    },
    {
      id: 'organiser/history',
      title: 'Match history',
      section: O,
      kind: 'page',
      status: 'changed',
      states: st(['some', '96 matches'], ['none', 'Nothing yet']),
      render: (p) => <Past {...p} />,
      why: 'A year at a glance, and the spreadsheet says what it isn’t.',
      build: {
        all: 'Counts per month come from the season data already sent. Saving a spreadsheet isn’t a backup and frees no space.',
        web: 'history.ts and csv export.',
      },
    },
    {
      id: 'organiser/members',
      title: 'Members',
      section: O,
      kind: 'page',
      status: 'changed',
      states: st(['list', 'Everyone'], ['one', 'Nico chosen'], ['alone', 'Just you']),
      render: (p) => <Members {...p} />,
      why: 'You pick a face, then what to do. Today it’s a dropdown already set to Finn, with “Remove Finn” under it.',
      build: {
        all: 'Nobody is chosen for you on a phone. The name and face stay beside every action and on every question after it.',
        web: 'MemberControls.tsx. On a wide screen the actions sit beside the list.',
      },
    },
    {
      id: 'organiser/reconnect',
      title: 'Get someone back in',
      section: O,
      kind: 'page',
      status: 'changed',
      states: st(
        ['make', 'Before'],
        ['ready', 'Link ready'],
        ['copied', 'Copied'],
        ['failed', 'Not made'],
      ),
      render: (p) => <Reconnect {...p} />,
      why: 'It says what happens to the other person’s devices before the link exists, and who to send it to after.',
      build: {
        all: 'Works once, 24 hours. Never show the link itself. Name the person and the squad on every step, and say “This is my profile” on the other end, not “I own this squad”.',
        web: 'MemberControls.tsx.',
      },
    },
    {
      id: 'organiser/handover',
      title: 'Hand over the squad',
      section: O,
      kind: 'page',
      status: 'changed',
      states: st(
        ['choose', 'Choose someone'],
        ['confirm', 'Offer it?'],
        ['waiting', 'Waiting for Finn'],
        ['offer', 'Finn’s offer', undefined],
        ['gone', 'Offer’s gone', undefined],
        ['took', 'Finn runs it now', undefined],
      ),
      render: (p) => <Handover {...p} />,
      why: 'Finn gets a page that says what running a squad means, instead of a strip on Home with a button so narrow that “Accept” breaks in two.',
      build: {
        all: 'The offer lasts 24 hours and the sender stays in charge until it’s accepted. After accepting, the next thing is saving a way back in. An offer that’s gone says nothing changed.',
        web: 'MemberControls.tsx, and the offer from Home.tsx.',
      },
    },
    {
      id: 'organiser/remove',
      title: 'Remove someone',
      section: O,
      kind: 'page',
      status: 'changed',
      states: st(
        ['ask', 'Before (no Cup running)'],
        ['sure', 'Sure?'],
        ['done', 'Removed'],
        ['cup', 'In the Cup'],
        ['score', 'Score not agreed'],
      ),
      render: (p) => <Remove {...p} />,
      why: 'What goes, what stays, and a smaller step if that’s what you meant. When it can’t be done yet, it says why and takes you there.',
      build: {
        all: 'Blocked while they’re in the current Cup or in a score that isn’t agreed: check before showing the button. Winter Cup is on, so the real app would show “In the Cup” today. Results keep the person’s name.',
        web: 'MemberControls.tsx.',
      },
    },
    {
      id: 'organiser/storage',
      title: 'Storage',
      section: O,
      kind: 'page',
      status: 'changed',
      states: st(
        ['fine', 'Plenty of room · self-hosted'],
        ['retention', 'Keep chat · Cloud'],
        ['preview', 'Confirm chat retention · Cloud'],
        ['updated', 'Chat retention saved · Cloud'],
        ['warn', 'Over 80%'],
        ['full', 'Over 90%'],
        ['choose', 'How long to keep chat', undefined],
        ['review', '72 chats would go', undefined],
        ['year', 'Nothing would go', undefined],
        ['stale', 'Count’s out of date', undefined],
        ['done', 'Deleted'],
        ['host', 'No limit'],
      ),
      render: (p) => <Storage {...p} />,
      why: 'It opens with whether you need to do anything. When you do, there’s one thing to press, and it shows exactly which chats go before any do.',
      build: {
        all: 'Only self-hosted squads with a limit see a meter. Show the configured amount. Cloud organisers choose chat retention from chat rules, with counts and confirmations only. Never show a storage target on Cloud. On a server with a limit, warn at 80%. Past 90%, photos, chat, old results and style stop, and matches and scores don’t. Draw the 90% line on the bar. Choosing a time only asks the server for a count. Delete against the version that was counted: if it moved, show “out of date” and count again. Say when nothing would go. A spreadsheet or removing someone frees nothing.',
        web: 'Hosting.tsx.',
      },
    },
    {
      id: 'organiser/hosting',
      title: 'Your server',
      section: O,
      kind: 'page',
      status: 'changed',
      states: st(
        ['now', 'Up to date'],
        ['checking', 'Checking'],
        ['newer', 'A newer one'],
        ['match', 'Needs newer apps'],
        ['unavailable', 'Couldn’t check'],
        ['none', 'Nothing released'],
      ),
      render: (p) => <Hosting {...p} />,
      why: 'One line says whether to do anything. It never looks as if this app can install an update, because it can’t.',
      build: {
        all: 'Self-hosted only. Checks when pressed, never by itself. List exactly what the usage counts send, beside the switch, off unless turned on.',
        web: 'HostUpdate.tsx and Hosting.tsx.',
      },
    },
    {
      id: 'organiser/delete',
      title: 'Delete the squad',
      section: V,
      kind: 'page',
      status: 'changed',
      states: st(
        ['read', 'Before'],
        ['typed', 'Name typed'],
        ['sure', 'Sure?'],
        ['busy', 'Deleting'],
        ['failed', 'Didn’t work'],
      ),
      render: (p) => <DeleteSquad {...p} />,
      why: 'The way out that keeps everyone’s results comes first. Then exactly what goes, with the numbers.',
      build: {
        all: 'The button works only when the name matches exactly. Say that passes aren’t cancelled. If it fails, say nothing was deleted.',
        web: 'Hosting.tsx.',
      },
    },

    {
      id: 'squad/style',
      title: 'Squad style',
      section: L,
      kind: 'page',
      status: 'changed',
      states: st(
        ['look', 'Riot'],
        ['electric', 'Electric', { pal: 'electric' }],
        ['clay', 'Clay', { pal: 'clay' }],
        ['mint', 'Mint', { pal: 'mint' }],
        ['violet', 'Violet', { pal: 'violet' }],
        ['banter', 'Banter', undefined],
        ['long', 'A line’s too long', undefined],
        ['sounds', 'Sounds', undefined],
        ['nosound', 'No sounds yet', undefined],
        ['pack', 'Pack', undefined],
        ['badfile', 'Not a pack', undefined],
        ['imported', 'Looking at a pack', undefined],
        ['misfit', 'Pack doesn’t fit', undefined],
        ['conflict', 'Changed somewhere else'],
        ['reset', 'Reset?', undefined],
        ['saved', 'Saved'],
        ['demo', 'In the demo'],
      ),
      render: (p) => <Style {...p} />,
      why: 'You style the squad’s own court and watch it change: turf, badge, greeting and four of you on it, by day and by night. Today the preview is a stock ball on a blue card.',
      build: {
        all: 'The palette paints four things: the squad’s turf, its badge, its greeting and its share cards. It never paints buttons, the colour that says where a night is up to, the Cup, warnings, the app icon or the Padel Riot mark. Turf: Riot and Electric blue (Riot’s goes pink at night on the Squad tab, like every court in the app), Clay clay by night and brick by day, Mint mint, Violet violet. Use the palette values already in design.ts. Shuffling greetings saves nothing. Save against the version that was loaded, and show the clash instead of overwriting.',
        web: 'SquadStyle.tsx and squad-style.css. Preview stays in view beside the tabs.',
      },
    },
    {
      id: 'squad/style/starters',
      title: 'Starter photos',
      section: L,
      kind: 'page',
      status: 'changed',
      states: st(['some', 'Two of them'], ['off', 'Photos are off']),
      render: (p) => <Starters {...p} />,
      why: 'It says what a starter photo is for, that the person can refuse it, and that it doesn’t let them in.',
      build: {
        all: 'Up to 16. Match by name, ignoring case. If photos are off, the button turns them on.',
        web: 'SquadStyle.tsx.',
      },
    },
    {
      id: 'squad/style/clip',
      title: 'Find the good bit',
      section: L,
      kind: 'page',
      status: 'changed',
      states: st(
        ['trim', 'Trimming'],
        ['full', 'No room for it'],
        ['failed', 'Won’t open'],
        ['events', 'When it plays', undefined],
      ),
      render: (p) => <Clip {...p} />,
      why: 'You drag the ends round the bit you want and hear it. Today you get a length slider and no way to see where the laugh is.',
      build: {
        all: 'Three seconds a clip, 24 in total, 16 clips. Dragging and the plus and minus buttons do the same thing. The original stays on the device. Ask for a moment before it can be added. Mark any moment this version of the app doesn’t play.',
        web: 'VoiceEditor.tsx and recording.ts. Arrow keys move the focused end.',
      },
    },

    {
      id: 'account/devices',
      title: 'Where you’re signed in',
      section: V,
      kind: 'page',
      status: 'changed',
      states: st(
        ['three', 'Three devices'],
        ['revoke', 'Sign that one out?'],
        ['gone', 'Signed out'],
        ['failed', 'Didn’t work'],
        ['one', 'Only this one'],
        ['demo', 'In the demo'],
      ),
      render: (p) => <Devices {...p} />,
      why: 'This device is on its own at the top, so you can’t sign out the wrong one. The others say when they were last used.',
      build: {
        all: 'Ask before signing out another device on every platform: phones do it on the first press today. Use “Sign it out” for another device and “Sign out here” for this one. Last used comes from the session record; leave it out if the server doesn’t send it.',
        web: 'Devices.tsx.',
      },
    },
    {
      id: 'account/device-add',
      title: 'Add another device',
      section: V,
      kind: 'page',
      status: 'changed',
      states: st(
        ['how', 'Before'],
        ['ready', 'Link ready'],
        ['expired', 'Ran out'],
        ['full', 'Eight already'],
      ),
      render: (p) => <DeviceAdd {...p} />,
      why: 'Three steps, then a clock. It says twice that this isn’t an invite, because that’s the mistake that lets somebody be you.',
      build: {
        all: 'Ten minutes, once, and a new one replaces it. Never show the link. At eight devices, go to the list.',
        web: 'Devices.tsx.',
      },
    },
    {
      id: 'account/recovery',
      title: 'A way back in',
      section: V,
      kind: 'page',
      status: 'changed',
      states: st(
        ['none', 'Not saved'],
        ['made', 'Save it now'],
        ['saved', 'Saved'],
        ['replace', 'Replace it?', undefined],
        ['failed', 'Not made'],
      ),
      render: (p) => <Recovery {...p} />,
      why: 'It explains why this matters in one line: there’s no password and no email. Replacing it says the old one dies.',
      build: {
        all: 'Never show or log the value. “I’ve saved it” clears the reminder on Home. Only the organiser sees the line about invites. The date comes from when it was made; leave it out if the server doesn’t send it.',
        web: 'Devices.tsx and Hosting.tsx become one page.',
      },
    },
    {
      id: 'account/sign-out',
      title: 'Sign out here',
      section: V,
      kind: 'page',
      status: 'changed',
      states: st(['safe', 'Signed in elsewhere'], ['only', 'The only way in'], ['demo', 'End the demo']),
      render: (p) => <SignOut {...p} />,
      why: 'It checks whether you can get back in, and changes the big button if you can’t.',
      build: {
        all: 'Look at other sessions and saved recovery first. With neither, lead with saving a way back. Offline: say the device is still signed in on the server. Only say that if a sign-out was really tried and didn’t get through, never as a warning before.',
        web: 'Devices.tsx.',
      },
    },
    {
      id: 'account/delete',
      title: 'Delete your profile',
      section: V,
      kind: 'page',
      status: 'changed',
      states: st(
        ['read', 'Before'],
        ['typed', 'Name typed'],
        ['sure', 'Sure?'],
        ['busy', 'Deleting'],
        ['failed', 'Didn’t work'],
        ['boss', 'You run the squad'],
      ),
      render: (p) => <DeleteMe {...p} />,
      why: 'What goes and what stays, side by side, before you type anything.',
      build: {
        all: 'Type the exact name, then confirm. Organisers are sent to hand over. Results stay as “Former player”. A pass isn’t cancelled by this.',
        web: 'Controls.tsx.',
      },
    },
    {
      id: 'account/ended',
      title: 'You can’t open this squad',
      section: V,
      kind: 'full',
      status: 'changed',
      states: st(
        ['removed', 'Not in it any more'],
        ['signedout', 'Signed out from elsewhere'],
        ['squad', 'Squad deleted'],
        ['deleted', 'You deleted your profile'],
      ),
      render: (p) => <Ended {...p} />,
      why: 'It names the squad, says what happened as far as we know, and opens your other squad.',
      build: {
        all: 'Clear that squad’s saved data first, then show this. The server only says access ended, so “removed” is the default; use the others only when the app knows. Lead to another squad when there is one, or to the start.',
        web: 'Routes.tsx.',
      },
    },
  ],
  journeys: JOURNEYS,
} satisfies Section
