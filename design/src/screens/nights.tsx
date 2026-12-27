/* Nights: Home, the shell, Matches, finding a night, booking it, and everything that ever happened. */
import {
  Bell,
  Share2,
  MapPin,
  Shuffle,
  MessageCircle,
  WifiOff,
  RefreshCw,
  Plus,
  CalendarSearch,
  ClipboardPaste,
  Image as Picture,
  FileText,
  PencilLine,
  Sunrise,
  Sun,
  Moon,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Minus,
  Search,
  SlidersHorizontal,
  Link2,
  Trash2,
  CalendarClock,
  Globe,
  Lock,
  Trophy,
  Copy,
  CalendarPlus,
  Upload,
  Download,
  Pencil,
  Camera,
  KeyRound,
  UserPlus,
  Send,
  Smartphone,
  CircleAlert,
  History,
  Ellipsis,
  House,
  CalendarDays,
} from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import {
  A,
  Alert,
  AppContext,
  Btn,
  Chip,
  Coin,
  Coins,
  Court as KitCourt,
  Empty,
  Field,
  Form,
  Group,
  IconBtn,
  Medal,
  Menu,
  Meter,
  Note,
  Page,
  Pair,
  Panel,
  Rain,
  Row,
  Rows,
  Seg,
  seats,
  Select,
  Sets,
  Sheet,
  SideTabs,
  Stat,
  Switch,
  Tag,
  Text,
  Tick,
  Toast,
  useApp,
  usePress,
  useT,
  type PageProps,
  type Seat,
  SkyContext,
  Both,
  letters,
} from '../kit'
import { D, ME, n, NIGHT, rate, SQUAD, type Name } from '../data'
import type { Section } from '../registry'
import { ChatPane } from '../chat'

type Kids = { children?: ReactNode }
const useGo = (id: string) => {
  const { go } = useApp()
  return () => go(id)
}
const list = (w: Name[]) => {
  const q = [...w].sort((a, b) => +(b === ME) - +(a === ME)).map((x) => (x === ME ? 'You' : n(x)))
  return q.length < 2 ? q.join('') : q.slice(0, -1).join(', ') + ' and ' + q[q.length - 1]
}
const WORD = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight']
const anton = (px: number): CSSProperties => ({ font: `400 ${px}px/1 Anton`, letterSpacing: '-.005em' })
export const Actions = ({ count = 2 }: { count?: number }) => (
  <>
    <IconBtn icon={Bell} label="Notifications" count={count} to="inbox" />
    <button
      type="button"
      aria-label="Your account"
      onClick={useGo('account')}
      style={{ minWidth: 44, minHeight: 44, display: 'grid', placeItems: 'center' }}
    >
      <Coin who={ME} size={36} />
    </button>
  </>
)

/** People stand above the net, but never above a sheet. */
const Court = ({ style, ...q }: Parameters<typeof KitCourt>[0]) => (
  <KitCourt {...q} style={{ isolation: 'isolate', ...style }} />
)
/** A small second-choice button that stays readable inside rows on a coloured sky. */
const Mini = ({ style, ...q }: Parameters<typeof Btn>[0]) => (
  <Btn
    size="sm"
    soft
    {...q}
    style={{ background: 'var(--raise)', color: 'var(--on)', flex: 'none', ...style }}
  />
)

/* ---------- in or out. There is no maybe: the draw needs a yes or a no. */
export function YesNo({
  value,
  set,
  yes = 'I’m in',
  no = 'Can’t',
  said = 'You’re in',
  saidNo = 'You’re out',
  off,
}: {
  value?: 'yes' | 'no'
  set?: (v: 'yes' | 'no') => void
  yes?: string
  no?: string
  said?: string
  saidNo?: string
  off?: boolean
}) {
  const t = useT(),
    [v, s] = useState(value)
  useEffect(() => s(value), [value])
  const on = (k: 'yes' | 'no') => {
    if (off) return
    s(k)
    set?.(k)
  }
  return (
    <div
      className="reply"
      data-set={v}
      role="group"
      aria-label={t('Can you play?')}
      style={{ gridTemplateColumns: v === 'no' ? '1fr 1.5fr' : '1.5fr 1fr', opacity: off ? 0.55 : 1 }}
    >
      <button
        type="button"
        className="yes"
        aria-pressed={v === 'yes'}
        aria-disabled={off || undefined}
        onClick={() => on('yes')}
      >
        {v === 'yes' && <Check size={20} strokeWidth={3.2} />}
        {v === 'yes' ? t(said) : t(yes)}
      </button>
      <button
        type="button"
        className="no"
        aria-pressed={v === 'no'}
        aria-disabled={off || undefined}
        onClick={() => on('no')}
      >
        {v === 'no' && <X size={20} strokeWidth={3.2} />}
        {v === 'no' ? t(saidNo) : t(no)}
      </button>
    </div>
  )
}

/* ---------- Your turn. One pattern for anything anybody is waiting for you to do. */
type Turn = {
  id: string
  who?: Name
  icon?: any
  title: string
  note: string
  act?: string
  to: string
  yn?: boolean
}
const TURN: Record<string, Turn> = {
  poll: {
    id: 'poll',
    who: 'finn',
    title: 'Finn wants a game',
    note: 'Next week. When are you free?',
    act: 'Pick times',
    to: 'poll',
  },
  ask: {
    id: 'ask',
    who: 'zoe',
    title: 'Sunday at ten?',
    note: 'Zoe’s asking. Two can so far',
    to: 'ask',
    yn: true,
  },
  join: {
    id: 'join',
    who: 'indi',
    title: 'Indi wants to join',
    note: 'Asked at 17:05. Open until tomorrow',
    act: 'Have a look',
    to: 'organiser',
  },
  score: {
    id: 'score',
    who: 'jay',
    title: 'Jay says 6–4, 3–6, 7–5',
    note: 'Counts at 09:12 unless someone objects',
    act: 'Check it',
    to: 'match',
  },
  link: {
    id: 'link',
    icon: KeyRound,
    title: 'Save your way back in',
    note: 'Lose this device and it’s how you get back',
    act: 'Save it',
    to: 'account',
  },
  photo: {
    id: 'photo',
    icon: Camera,
    title: 'You’re still an initial',
    note: 'Add a photo so the draw has a face',
    act: 'Add one',
    to: 'account',
  },
}
export function Turns({ of, first }: { of: (keyof typeof TURN)[]; first?: boolean }) {
  const t = useT(),
    { go } = useApp(),
    [said, say] = useState<string | null>(null)
  if (!of.length) return null
  return (
    <Group
      title={
        first
          ? t('Your turn')
          : of.length === 1
            ? t('One more waiting on you')
            : t('{0} more waiting on you', WORD[of.length] ?? of.length)
      }
    >
      <Rows>
        {of.map((k) => {
          const q = TURN[k]
          return (
            <div key={k} className="r" style={{ paddingRight: 10 }}>
              <button
                type="button"
                onClick={() => go(q.to)}
                className="row grow"
                style={{ minHeight: 48, textAlign: 'left' }}
              >
                {q.who ? (
                  <Coin who={q.who} size={40} />
                ) : (
                  <i className="ico" style={{ width: 40, height: 40, borderRadius: 13 }}>
                    <q.icon size={21} strokeWidth={2.2} />
                  </i>
                )}
                <span className="t">
                  <b>
                    {said && q.yn
                      ? t(said === 'yes' ? 'You’re free on Sunday' : 'Not Sunday, then')
                      : t(q.title)}
                  </b>
                  <small>{said && q.yn ? t('Zoe’s been told') : t(q.note)}</small>
                </span>
              </button>
              {q.yn ? (
                said ? (
                  <Mini onClick={() => say(null)}>{t('Undo')}</Mini>
                ) : (
                  <span className="row g4">
                    {(
                      [
                        ['yes', Check, 'I can'],
                        ['no', X, 'I can’t'],
                      ] as const
                    ).map(([v, I, l]) => (
                      <button
                        type="button"
                        key={v}
                        aria-label={t(l)}
                        onClick={() => say(v)}
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 15,
                          display: 'grid',
                          placeItems: 'center',
                          background: 'var(--raise)',
                        }}
                      >
                        <I size={22} strokeWidth={3} />
                      </button>
                    ))}
                  </span>
                )
              ) : (
                <Mini to={q.to}>{t(q.act!)}</Mini>
              )}
            </div>
          )
        })}
      </Rows>
    </Group>
  )
}

/* ---------- Home's smaller pieces */
const Lot = ({ who }: { who: Name[] }) => {
  const t = useT(),
    { go } = useApp()
  return (
    <Panel gap={4}>
      <b className="small q" style={{ paddingBottom: 4 }}>
        {t('You against this lot')}
      </b>
      {who.map((w) => {
        const [a, b] = D.versus.maya[w]
        return (
          <button
            type="button"
            className="row"
            key={w}
            onClick={() => go('player', { who: w })}
            style={{ minHeight: 44 }}
          >
            <Coin who={w} size={32} />
            <b
              style={{
                width: Math.max(54, ...who.map((x) => letters(n(x)).length * 9.5)),
                flex: 'none',
              }}
            >
              {n(w)}
            </b>
            <span className="grow">
              <Meter value={rate([a, a + b])} colour={a < b ? 'var(--loss)' : undefined} />
            </span>
            <span className="num sm" style={{ width: 58, textAlign: 'right' }}>
              {a}–{b}
            </span>
          </button>
        )
      })}
    </Panel>
  )
}
const Numbers = ({ is }: { is?: string }) => {
  const t = useT(),
    won = is === 'won',
    lost = is === 'lost'
  return (
    <div className="grid2">
      <Panel tone={['won', 'check', 'works', 'champion'].includes(is ?? '') ? undefined : 'lime'}>
        <Stat
          label={t('Your streak')}
          value={won ? 8 : lost ? 0 : 7}
          unit={t('wins')}
          note={lost ? t('It was seven') : t('Your best yet')}
        />
      </Panel>
      <Panel tone="violet">
        <Stat
          label={t('In the league')}
          value={won ? '1st' : '2nd'}
          unit={t('of 8')}
          note={
            won
              ? t('1.4 points clear of Jay')
              : lost
                ? t('2 points behind Jay')
                : t('0.3 points behind Jay')
          }
        />
      </Panel>
    </div>
  )
}
/** What Thursday is worth. Only from confirmed results, only once the teams are known. */
const Stakes = () => {
  const t = useT()
  return (
    <Panel gap={12}>
      <b className="small q">{t('What Thursday’s worth')}</b>
      <div className="grid2" style={{ gap: 0 }}>
        <div className="col g8" style={{ paddingRight: 12 }}>
          <span className="num md" style={{ color: 'var(--lime)' }}>
            1st
          </span>
          <span className="small">{t('Win and you’re top of the league, eight in a row')}</span>
        </div>
        <div className="col g8" style={{ paddingLeft: 14, borderLeft: '2px solid var(--line)' }}>
          <span className="num md" style={{ color: '#ff8f61' }}>
            2nd
          </span>
          <span className="small">{t('Lose and Jay’s two points clear')}</span>
        </div>
      </div>
    </Panel>
  )
}
/** The queue for a rest: most matches since the last one goes first. A “can’t” never counts as a rest. */
export const RUN: [Name, number][] = [
  ['liv', 6],
  ['jay', 4],
  ['maya', 3],
  ['finn', 2],
  ['nico', 2],
  ['zoe', 1],
  ['max', 1],
  ['ruby', 0],
]
export function Queue({ four }: { four?: boolean }) {
  const t = useT(),
    { go } = useApp(),
    run = four ? RUN.slice(0, 5) : RUN
  return (
    <button type="button" onClick={() => go('nights/rotation')} style={{ width: '100%' }}>
      <Panel tone="pink" gap={6}>
        <span className="row between">
          <b className="h">{t('Liv’s next for a rest')}</b>
          <ChevronRight size={20} strokeWidth={2.4} />
        </span>
        <span className="small q">{t('Matches since each of you last sat out')}</span>
        <span
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${run.length},1fr)`,
            gap: 6,
            alignItems: 'end',
            paddingTop: 8,
          }}
        >
          {run.map(([w, k], i) => (
            <span key={w} className="col" style={{ alignItems: 'center', gap: 5 }}>
              <Coin who={w} size={run.length > 6 ? 30 : 36} />
              <span
                style={{
                  width: '100%',
                  height: 26 + k * 9,
                  borderRadius: 10,
                  display: 'grid',
                  placeItems: 'end center',
                  paddingBottom: 5,
                  background: i ? 'rgba(12,18,64,.16)' : 'var(--night)',
                  color: i ? 'inherit' : 'var(--pink)',
                  ...anton(18),
                }}
              >
                {k}
              </span>
            </span>
          ))}
        </span>
      </Panel>
    </button>
  )
}
/** Three rows round you on a phone, everybody when there's room. */
const Table = ({ all, top }: { all?: boolean; top?: boolean }) => {
  const t = useT(),
    { go, p, s } = useApp(),
    now: Name[] = top ? ['maya', 'jay', ...D.order.slice(2)] : D.order,
    was = top ? D.order : (D.ranks.at(-4) as Name[]),
    rec = (w: Name): [number, number] =>
      top && w === 'maya' ? [36, 56] : top && w === 'jay' ? [39, 62] : D.record[w]
  return (
    <Group title={t('The league')} more={t('All of it')} to="stats">
      <Rows>
        {(all ? now : now.slice(0, 4)).map((w, i) => {
          const move = was.indexOf(w) - i,
            r = rec(w)
          return (
            <button
              type="button"
              key={w}
              className={'r' + (w === ME ? ' me' : '')}
              onClick={() => go('player', { who: w })}
              style={{ minHeight: 52 }}
            >
              <span style={{ width: 20, textAlign: 'center', ...anton(22) }}>{i + 1}</span>
              <span
                aria-label={move ? t(move > 0 ? 'Up {0}' : 'Down {0}', Math.abs(move)) : t('No change')}
                style={{
                  width: 16,
                  display: 'grid',
                  placeItems: 'center',
                  color:
                    w === ME
                      ? 'inherit'
                      : move > 0
                        ? 'var(--good)'
                        : move < 0
                          ? 'var(--bad)'
                          : 'var(--on-2)',
                }}
              >
                {move > 0 ? (
                  <ArrowUp size={16} strokeWidth={3.4} />
                ) : move < 0 ? (
                  <ArrowDown size={16} strokeWidth={3.4} />
                ) : (
                  <Minus size={14} strokeWidth={3} />
                )}
              </span>
              <Coin who={w} size={34} />
              <span className="t">
                <b className="cut">{n(w)}</b>
              </span>
              {/* Two columns beside a rail are tight, and a name is never cut. */}
              {!(p === 'android' && s === 'tablet') && (
                <span className="tab small q" style={{ width: 66, textAlign: 'right' }}>
                  {t('{0} of {1}', r[0], r[1])}
                </span>
              )}
              <span className="num sm" style={{ width: 62, textAlign: 'right' }}>
                {rate(r).toFixed(1)}
              </span>
            </button>
          )
        })}
      </Rows>
      <p className="gn">
        {top
          ? t('Arrows show what tonight did.')
          : t('Arrows are the last 18 matches. The figure is win rate.')}
      </p>
    </Group>
  )
}
const NextBadge = () => {
  const t = useT()
  return (
    <Row
      lead={<Medal shape="burst" colour="#cabaff" text="15" size={58} />}
      title={t('Beat Liv once more')}
      note={t('That’s 15, and the Rent free badge')}
      to="badges"
    >
      <span className="num sm" style={{ whiteSpace: 'nowrap' }}>
        14<span className="q">/15</span>
      </span>
    </Row>
  )
}
const Last = () => {
  const t = useT()
  return (
    <Group title={t('Last time out')} more={t('All results')} to="matches/results">
      <Panel>
        <div className="row between">
          <b className="small q">Mon 14 Dec</b>
          <Tag tone="lime">{t('You won')}</Tag>
        </div>
        <Sets
          teams={[
            ['maya', 'ruby'],
            ['zoe', 'liv'],
          ]}
          sets={[
            [6, 3],
            [4, 6],
            [7, 5],
          ]}
          sm
          size={28}
        />
      </Panel>
    </Group>
  )
}
const Wrap = () => {
  const t = useT(),
    f = usePress({ to: 'wrapped' })
  return (
    <button type="button" onClick={f} style={{ width: '100%' }}>
      <Panel tone="pink">
        <span className="row between">
          <span className="col" style={{ gap: 4 }}>
            <span className="title">{t('Your December is ready')}</span>
            <span className="small q">{t('Five played, five won. It takes a minute to watch')}</span>
          </span>
          <ChevronRight size={22} strokeWidth={2.6} style={{ flex: 'none' }} />
        </span>
      </Panel>
    </button>
  )
}
/** Two people, one number: the between-games opener. A different true pair each day. */
const Level = () => {
  const { s } = useApp(),
    wide = s === 'tablet',
    c = wide ? 150 : 104
  return (
    <div
      className="row"
      style={{
        justifyContent: wide ? 'flex-start' : 'space-between',
        gap: wide ? 34 : 8,
        padding: wide ? '26px 0' : '18px 4px',
      }}
      role="img"
      aria-label="Maya 6, Zoe 6"
    >
      <Coin who="maya" size={c} />
      <span style={{ ...anton(wide ? 150 : 100), color: 'var(--tone)', whiteSpace: 'nowrap' }}>6–6</span>
      <Coin who="zoe" size={c} />
    </div>
  )
}

/* ---------- Home */
type HomeIs =
  | 'open'
  | 'in'
  | 'five'
  | 'teams'
  | 'tonight'
  | 'score'
  | 'check'
  | 'won'
  | 'lost'
  | 'quiet'
  | 'busy'
  | 'asking'
  | 'works'
  | 'champion'
  | 'between'
  | 'fresh'
  | 'arrived'
  | 'offline'
  | 'lag'
  | 'demo'
const H: Record<HomeIs, { sky: any; turf?: any; h: string; p: string; turns?: (keyof typeof TURN)[] }> =
  {
    open: {
      sky: 'lilac',
      h: 'Three in. One more.',
      p: 'Thursday 7 January, 19:00. Riverside Padel, Court 2.',
      turns: ['ask', 'poll'],
    },
    in: {
      sky: 'lilac',
      h: 'That’s four.',
      p: 'Last one in brings the balls. That’s you.',
      turns: ['poll'],
    },
    five: {
      sky: 'pink',
      h: 'Five of you. Four places.',
      p: 'Six since a rest, so Liv’s due one.',
      turns: ['poll'],
    },
    teams: { sky: 'green', h: 'You’re with Finn.', p: 'You two win 5 in 9. Jay and Zoe win 6 in 13.' },
    tonight: {
      sky: 'night',
      h: 'Tonight. Seven\u00a0o’clock.',
      p: 'Riverside Padel, Court 2. You and Finn against Jay and Zoe.',
    },
    score: {
      sky: 'night',
      h: 'So, who won?',
      p: 'Any of the four can add it. It’s fresh in Finn’s memory too.',
    },
    check: {
      sky: 'lime',
      turf: 'pink',
      h: '6–4, 3–6, 7–5. Is that right?',
      p: 'Jay added the score. It counts once all four agree, or at 09:12 tomorrow.',
    },
    won: { sky: 'lime', h: 'Top of the league.', p: 'Eight in a row, and Jay can see it from second.' },
    lost: {
      sky: 'orange',
      turf: 'green',
      h: 'Seven was a good run.',
      p: 'You’re still second. Same time next week?',
    },
    quiet: {
      sky: 'orange',
      h: 'Nobody’s booked a court.',
      p: 'Ask everyone which nights work. It takes two presses.',
    },
    busy: {
      sky: 'lime',
      turf: 'pink',
      h: '6–4, 3–6, 7–5. Is that right?',
      p: 'Jay added the score. It counts once all four agree, or at 09:12 tomorrow.',
      turns: ['ask', 'join', 'poll'],
    },
    asking: {
      sky: 'orange',
      h: 'Which nights can you do?',
      p: 'Finn’s asking about the week of 11 January. Three have said.',
    },
    works: {
      sky: 'lime',
      h: 'Thursday works.',
      p: 'Four of you can do 14 January. Now it needs a court.',
    },
    champion: {
      sky: 'lime',
      turf: 'violet',
      h: 'Maya. By one set.',
      p: 'The Winter Cup’s finished, and Max was the one set behind.',
    },
    between: {
      sky: 'lilac',
      h: 'Six each. Settle it Thursday.',
      p: 'You and Zoe have met twelve times and nobody’s ahead.',
    },
    fresh: {
      sky: 'orange',
      h: 'Just you, then.',
      p: 'Padel takes four. Send the link and they’ll land on this court.',
    },
    arrived: {
      sky: 'lilac',
      h: 'You’re in the squad. Now play.',
      p: 'Thursday 7 January, 19:00. Three are in already.',
      turns: ['photo'],
    },
    offline: {
      sky: 'page',
      h: 'No signal. Still Thursday.',
      p: 'This is how it looked at 18:20. You can read it, but not reply.',
    },
    lag: {
      sky: 'lilac',
      h: 'Three in. One more.',
      p: 'Thursday 7 January, 19:00. Riverside Padel, Court 2.',
    },
    demo: {
      sky: 'pink',
      h: 'Five of you. Four places.',
      p: 'Six since a rest, so Liv’s due one.',
    },
  }
export function Home({ is = 'open' }: { is?: HomeIs }) {
  const { s, p, go } = useApp(),
    t = useT(),
    S = H[is],
    [reply, set] = useState<'yes' | 'no' | undefined>(),
    room = s !== 'phone',
    wide = s === 'wide',
    open = is === 'open' || is === 'lag' || is === 'arrived' || is === 'offline'
  const four: (Name | null)[] =
      is === 'quiet'
        ? [null, null, null, null]
        : is === 'fresh'
          ? ['maya', null, null, null]
          : (open && reply !== 'yes') || is === 'asking'
            ? [null, 'finn', 'jay', 'zoe']
            : ['maya', 'finn', 'jay', 'zoe'],
    paint = is === 'check' || is === 'won' || is === 'busy' || is === 'lost'
  const head = is === 'open' && reply ? (reply === 'yes' ? 'That’s four.' : 'Still three.') : S.h,
    line =
      is === 'open' && reply
        ? reply === 'yes'
          ? 'Last one in brings the balls. That’s you.'
          : 'Everyone’s been told you can’t make it.'
        : S.p
  const people: Seat[] = [
    ...seats(four, 'side', {}, paint).filter((q) => is !== 'champion' || q.who === 'maya'),
    ...(is === 'five' || is === 'demo'
      ? [{ who: 'liv' as Name, x: 6.4, z: 0, name: true, under: true }]
      : []),
  ]
  const act: ReactNode = open ? (
    is === 'offline' ? (
      <>
        <YesNo off />
        <Btn soft icon={RefreshCw} to="home">
          {t('Try again')}
        </Btn>
      </>
    ) : (
      <YesNo value={reply} set={set} />
    )
  ) : is === 'five' || is === 'demo' ? (
    <Btn size="lg" icon={Shuffle} to="draw/rest">
      {t('Pick who sits out')}
    </Btn>
  ) : is === 'in' ? (
    <Btn size="lg" icon={Shuffle} to="draw/teams">
      {t('Draw the teams')}
    </Btn>
  ) : is === 'teams' ? (
    <Btn size="lg" icon={MessageCircle} to="match/chat">
      {t('Say something to Jay')}
    </Btn>
  ) : is === 'score' ? (
    <Btn size="lg" to="score/add">
      {t('Add the score')}
    </Btn>
  ) : is === 'check' || is === 'busy' ? (
    <div className="grid2">
      <Btn size="lg" to="score/sent">
        {t('That’s right')}
      </Btn>
      <Btn size="lg" soft to="score/dispute">
        {t('No, it wasn’t')}
      </Btn>
    </div>
  ) : is === 'quiet' ? (
    <>
      <Btn size="lg" icon={CalendarSearch} to="poll/new">
        {t('Find a night')}
      </Btn>
      <Btn soft icon={Plus} to="match/new">
        {t('I’ve got a court')}
      </Btn>
    </>
  ) : is === 'asking' ? (
    <Btn size="lg" icon={CalendarSearch} to="poll">
      {t('Pick your nights')}
    </Btn>
  ) : is === 'works' ? (
    <Btn size="lg" icon={Plus} to="match/new">
      {t('I’ve got a court')}
    </Btn>
  ) : is === 'champion' ? (
    <>
      <Btn size="lg" icon={Trophy} to="cup/champions">
        {t('Watch it')}
      </Btn>
      <Btn soft to="cup/table#tied">
        {t('See the table')}
      </Btn>
    </>
  ) : is === 'won' ? (
    <Btn size="lg" icon={Share2} to="share/result">
      {t('Send the proof')}
    </Btn>
  ) : is === 'lost' ? (
    <Btn size="lg" icon={CalendarPlus} to="nights/again">
      {t('Same time next week')}
    </Btn>
  ) : is === 'between' ? (
    <Btn size="lg" to="stats/rivals">
      {t('See you and Zoe')}
    </Btn>
  ) : is === 'fresh' ? (
    <>
      <Btn size="lg" icon={UserPlus} to="invite">
        {t('Invite three more')}
      </Btn>
      <Btn soft icon={Plus} to="match/new">
        {t('I’ve already got a court')}
      </Btn>
    </>
  ) : (
    <Btn size="lg" soft icon={MapPin} to="match/details">
      {t('Directions and booking')}
    </Btn>
  )
  const court =
    is === 'between' ? (
      <Level />
    ) : (
      <button
        type="button"
        aria-label={t(
          is === 'asking' || is === 'works'
            ? 'Open the poll'
            : is === 'champion'
              ? 'Open the Cup'
              : 'Open the match',
        )}
        onClick={() =>
          go(
            is === 'quiet'
              ? 'poll/new'
              : is === 'asking' || is === 'works'
                ? 'poll'
                : is === 'champion'
                  ? 'cup'
                  : is === 'fresh'
                    ? 'invite'
                    : 'match',
          )
        }
        style={{ display: 'block', width: '100%', margin: room ? '2px 0' : '2px 0 4px' }}
      >
        <Court
          view={room ? 'corner' : 'side'}
          turf={S.turf ?? 'blue'}
          flood={S.sky === 'night' ? true : undefined}
          people={people}
          motion={open ? 'drop' : undefined}
          coin={room ? 1.9 : 2.1}
          ball={is === 'tonight' ? [0.5, 1.4, 1.2] : null}
          paint={paint ? (is === 'lost' ? { near: '1', far: '2' } : { near: '2', far: '1' }) : undefined}
        />
      </button>
    )
  const words = (
    <>
      <h1
        className={room ? 'shout' : 'scene'}
        style={room ? (wide ? { fontSize: 84 } : undefined) : { fontSize: 'calc(52px * var(--hs,1))' }}
      >
        {t(head)}
      </h1>
      <p className="lead" style={{ maxWidth: 560 }}>
        {t(line)}
      </p>
    </>
  )
  const who = is === 'open' && !reply && (
    <p className="small q" style={{ padding: '2px 4px 0' }}>
      {t('Ruby can’t. Liv, Nico and Max haven’t said.')}
    </p>
  )
  const turns = <Turns of={S.turns ?? []} first={is === 'between'} />,
    demo = is === 'demo' && (
      <Group
        title={t('Practise on this lot')}
        note={t(
          'Nothing here is real, so run the draw as often as you like. In a real squad you get one.',
        )}
      >
        <Rows>
          <Row icon={Shuffle} title={t('Watch a sit-out draw')} to="draw/rest" />
          <Row icon={Shuffle} title={t('Watch a team draw')} to="draw/teams" />
          <Row icon={PencilLine} title={t('Practise adding a score')} to="score/add" />
        </Rows>
      </Group>
    )
  const lag = is === 'lag' && (
    <div className="row g8" role="status" style={{ minHeight: 28 }}>
      <i className="spin" style={{ width: 16, height: 16 }} />
      <b className="small">{t('Catching up. Last heard from the squad at 18:20.')}</b>
    </div>
  )
  const saved = is === 'offline' && (
    <Group
      title={t('Saved on this device')}
      note={t('Up to four nights are kept here for when the club has no signal.')}
    >
      <Rows>
        <Row
          lead={<Date d="7" w="Thu" />}
          title={t('19:00, Riverside Padel')}
          note={t('Court 2. Finn, Jay and Zoe are in')}
          to="match/details"
        />
        <Row
          lead={<Date d="21" w="Thu" />}
          title={t('19:00, Riverside Padel')}
          note={t('Court 1. Winter Cup')}
          to="match/details"
        />
      </Rows>
    </Group>
  )
  const steps = is === 'fresh' && (
    <Group title={t('While you wait')}>
      <Rows>
        <Row
          icon={CalendarSearch}
          title={t('Ask which nights work')}
          note={t('They can answer as soon as they join')}
          to="poll/new"
        />
        <Row icon={Camera} title={t('Add your photo')} note={t('So the draw has a face')} to="account" />
        <Row
          icon={KeyRound}
          title={t('Save your way back in')}
          note={t('Lose this device and it’s how you get back')}
          to="account"
        />
        <Row
          icon={Trophy}
          title={t('See a squad with a season behind it')}
          note={t('A made-up one, eight people, 96 matches')}
          to="stats"
        />
      </Rows>
    </Group>
  )
  const bare = is === 'fresh' || is === 'offline',
    worth = is === 'between' && <Wrap />
  const stakes = is === 'teams' || is === 'tonight',
    lot =
      !stakes &&
      !['quiet', 'asking', 'works', 'champion', 'between', 'won', 'lost', 'arrived'].includes(is) ? (
        <Lot who={['finn', 'jay', 'zoe']} />
      ) : stakes ? (
        <Stakes />
      ) : null
  const top = <Actions count={is === 'busy' ? 5 : is === 'fresh' || is === 'offline' ? 0 : 2} />,
    counts = { matches: is === 'busy' ? 3 : bare ? 0 : 1 }
  if (!room)
    return (
      <Page
        tab="home"
        squad
        sky={S.sky}
        actions={
          is === 'demo' ? (
            <>
              <Text to="welcome">{t('End demo')}</Text>
              <Coin who={ME} size={36} />
            </>
          ) : (
            top
          )
        }
        counts={counts}
      >
        {is === 'won' && <Rain />}
        {lag}
        <div className="stage">
          {words}
          {court}
          <div className="col g8">
            {act}
            {who}
          </div>
        </div>
        {turns}
        {demo}
        {steps}
        {saved}
        {!bare && (
          <>
            {worth}
            {lot}
            <Numbers is={is} />
            {is === 'teams' && (
              <Rows>
                <Row
                  lead={<Coin who="liv" size={40} />}
                  title={t('Liv’s made a prediction')}
                  note={t('Sealed until kick-off')}
                  to="predict"
                />
              </Rows>
            )}
            <Rows>
              <NextBadge />
            </Rows>
            <Table top={is === 'won'} />
            {(is === 'open' || is === 'five' || is === 'quiet' || is === 'in') && <Queue />}
            <Last />
          </>
        )}
      </Page>
    )
  return (
    <Page
      tab="home"
      squad
      sky={S.sky}
      actions={
        is === 'demo' ? (
          <>
            <Text to="welcome">{t('End demo')}</Text>
            <Coin who={ME} size={36} />
          </>
        ) : (
          top
        )
      }
      counts={counts}
      aside={wide && !bare && is !== 'quiet' ? <ChatPane /> : undefined}
    >
      {is === 'won' && <Rain />}
      {lag}
      <div className="stage">{words}</div>
      {wide ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              bare || is === 'quiet' ? 'minmax(0,1.5fr) minmax(0,1fr)' : 'minmax(0,1.2fr) minmax(0,1fr)',
            gap: 22,
            alignItems: 'start',
          }}
        >
          <div className="col g16">
            {court}
            <div className="col g8" style={{ maxWidth: 520 }}>
              {act}
              {who}
            </div>
            {!bare && <Table all top={is === 'won'} />}
          </div>
          <div className="col g16">
            {turns}
            {demo}
            {steps}
            {saved}
            {!bare && (
              <>
                {worth}
                {lot}
                <Numbers is={is} />
                <Rows>
                  <NextBadge />
                </Rows>
                {is !== 'won' && is !== 'lost' && is !== 'between' && <Queue />}
                <Last />
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          {court}
          <div className="col g8" style={{ maxWidth: 520 }}>
            {act}
            {who}
          </div>
          {turns}
          {demo}
          {steps}
          {saved}
          {!bare && (
            <div className="cols" style={{ marginTop: 6 }}>
              <div className="col g16">
                {worth}
                {lot}
                <Numbers is={is} />
                <Table top={is === 'won'} />
              </div>
              <div className="col g16">
                <Rows>
                  <NextBadge />
                </Rows>
                {is !== 'won' && is !== 'lost' && <Queue />}
                <Last />
              </div>
            </div>
          )}
        </>
      )}
    </Page>
  )
}
const Date = ({ d, w, me }: { d: string; w: string; me?: boolean }) => (
  <span
    style={{
      flex: 'none',
      width: 48,
      height: 52,
      borderRadius: 14,
      display: 'grid',
      placeContent: 'center',
      justifyItems: 'center',
      gap: 2,
      background: me ? 'var(--lime)' : 'var(--raise)',
      color: me ? 'var(--night)' : 'inherit',
    }}
  >
    <span style={anton(24)}>{d}</span>
    <span style={{ fontSize: 12, fontWeight: 700, lineHeight: 1 }}>{w}</span>
  </span>
)

/** Text at 150%. The court gives way before the words do. */
const Large = () => {
  const app = useApp()
  return (
    <AppContext.Provider value={{ ...app, ts: 1.5 }}>
      <Home is="open" />
    </AppContext.Provider>
  )
}
/** A phone on its side: tabs go down the edge, the court gets a half to itself. Anything under 480 tall uses this. */
function Sideways() {
  const { s, p, t: theme, still, lang, ts, go } = useApp(),
    t = useT(),
    [reply, set] = useState<'yes' | 'no' | undefined>()
  if (s !== 'phone') return <Home is="open" />
  return (
    <SkyContext value={{ sky: 'lilac' }}>
      <div style={{ position: 'absolute', inset: 0, containerType: 'size', overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            left: '100%',
            top: 0,
            width: '100cqh',
            height: '100cqw',
            transform: 'rotate(90deg)',
            transformOrigin: '0 0',
          }}
        >
          <div
            className="app"
            lang={lang}
            data-p={p}
            data-s="phone"
            data-t={theme}
            data-sky="lilac"
            data-still={still ? '' : undefined}
            style={{ '--ts': ts, '--hs': 1, flexDirection: 'row' } as any}
          >
            <SideTabs tab="home" />
            <div
              className="grow"
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.12fr)',
                gap: 14,
                padding: '12px 22px 18px 20px',
              }}
            >
              <div className="col" style={{ gap: 8, justifyContent: 'center' }}>
                <b className="small">The Thursday Club</b>
                <h1 className="scene" style={{ fontSize: 50 }}>
                  {t(reply === 'yes' ? 'That’s four.' : 'Three in. One more.')}
                </h1>
                <p>{t('Thursday 7 January, 19:00. Riverside Padel, Court 2.')}</p>
                <YesNo value={reply} set={set} />
              </div>
              <div className="col" style={{ gap: 0 }}>
                <div className="row end g8">
                  <Actions />
                </div>
                <span className="grow" />
                <Court
                  view="side"
                  turf={theme === 'night' ? 'violet' : 'blue'}
                  people={seats([reply === 'yes' ? 'maya' : null, 'finn', 'jay', 'zoe'])}
                  coin={2}
                />
                <span className="grow" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </SkyContext>
  )
}
/** How the queue works, in the order the draw will use. */
function Rotation() {
  const t = useT(),
    { s } = useApp()
  return (
    <Page
      tab="home"
      squad
      sky="pink"
      actions={<Actions />}
      over={
        <Sheet title={t('Who’s next for a rest')} side={s !== 'phone'}>
          <p className="q">
            {t(
              'Whoever’s played longest without a break sits out first. Saying you can’t play doesn’t count as a rest.',
            )}
          </p>
          <div style={{ flex: 'none' }}>
            <Rows>
              {RUN.map(([w, k], i) => (
                <Row
                  key={w}
                  me={w === ME}
                  lead={
                    <>
                      <span style={{ width: 20, textAlign: 'center', ...anton(22) }}>{i + 1}</span>
                      <Coin who={w} size={38} />
                    </>
                  }
                  title={n(w)}
                  note={k ? t('{0} since a rest', k) : t('Sat out last time')}
                  end={
                    w === 'ruby' ? (
                      <Tag>{t('Can’t Thursday')}</Tag>
                    ) : ['maya', 'finn', 'jay', 'zoe', 'liv'].includes(w) ? (
                      <Tag tone="lime">{t('In')}</Tag>
                    ) : (
                      <Tag>{t('No reply')}</Tag>
                    )
                  }
                  to="player"
                />
              ))}
            </Rows>
          </div>
          <Note icon={Shuffle}>
            {t(
              'Level? Whoever rested longest ago goes first, then whoever’s played most. The draw happens once and everyone can replay it.',
            )}
          </Note>
        </Sheet>
      }
    >
      <h1 className="scene">{t('Five of you. Four places.')}</h1>
      <Court
        view={s === 'phone' ? 'side' : 'corner'}
        people={seats(['maya', 'finn', 'jay', 'zoe'])}
        coin={2}
        style={{ maxWidth: 780 }}
      />
    </Page>
  )
}

/* ---------- finding a night. Every slot is a small court with four places. */
type Part = 'm' | 'a' | 'e'
const PARTS: [Part, string, string, any][] = [
  ['m', 'Morning', 'to 12:00', Sunrise],
  ['a', 'Afternoon', '12 to 17', Sun],
  ['e', 'Evening', 'from 17', Moon],
]
const DAYS: [string, number, string][] = [
  ['Mon', 11, 'Monday'],
  ['Tue', 12, 'Tuesday'],
  ['Wed', 13, 'Wednesday'],
  ['Thu', 14, 'Thursday'],
  ['Fri', 15, 'Friday'],
  ['Sat', 16, 'Saturday'],
  ['Sun', 17, 'Sunday'],
]
const KEYS = DAYS.flatMap((_, d) => PARTS.map(([p]) => d + p)),
  EVES = KEYS.filter((k) => k.endsWith('e') && +k[0] < 5),
  WEEKEND = KEYS.filter((k) => +k[0] > 4)
type Votes = Partial<Record<Name, string[]>>
const VOTES: Votes = {
  finn: ['1e', '3e', '5m', '6m'],
  jay: ['1e', '2e', '3e', '5a'],
  zoe: ['0e', '1e', '5m'],
  liv: ['3e', '5m', '6a'],
  nico: [],
}
const LATER: Votes = { ...VOTES, ruby: ['1e', '3e', '6a'] }
const SHORT: Votes = { ...VOTES, jay: ['2e', '3e', '5a'] }
const slot = (k: string) => {
  const d = DAYS[+k[0]],
    p = PARTS.find((x) => x[0] === k[1])!
  return { day: d[2], short: d[0], date: d[1], part: p[1].toLowerCase(), Icon: p[3] }
}
const free = (v: Votes, k: string) =>
  SQUAD.filter((w) => w !== ME && v[w]?.includes(k)).concat(v[ME]?.includes(k) ? [ME] : [])
const ranked = (v: Votes) =>
  KEYS.map((k) => [k, free(v, k)] as const)
    .filter(([, w]) => w.length)
    .sort(
      (a, b) =>
        b[1].length - a[1].length ||
        (a[1].includes(ME) ? 0 : 1) - (b[1].includes(ME) ? 0 : 1) ||
        KEYS.indexOf(a[0]) - KEYS.indexOf(b[0]),
    )
/** Press one, or hold and sweep across as many as you like. The first one you touch decides whether you're adding or rubbing out. */
function usePaint(mine: string[], set: (v: string[]) => void) {
  const mode = useRef<boolean | null>(null),
    live = useRef(mine)
  live.current = mine
  const put = (k: string | null | undefined, on: boolean) => {
    if (k && live.current.includes(k) !== on) {
      live.current = on ? [...live.current, k] : live.current.filter((x) => x !== k)
      set(live.current)
    }
  }
  const hit = (e: PointerEvent) =>
    (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]') as HTMLElement | null)
      ?.dataset.slot
  useEffect(() => {
    const up = () => (mode.current = null)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    return () => {
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
    }
  }, [])
  return {
    grid: {
      onPointerDown: (e: PointerEvent) => {
        const k = hit(e)
        if (!k) return
        ;(e.target as Element).releasePointerCapture?.(e.pointerId)
        mode.current = !live.current.includes(k)
        put(k, mode.current)
      },
      onPointerMove: (e: PointerEvent) => {
        if (mode.current !== null) put(hit(e), mode.current)
      },
    },
    flip: (k: string) => put(k, !live.current.includes(k)),
    many: (ks: string[]) => {
      const all = ks.every((k) => live.current.includes(k))
      set(all ? live.current.filter((k) => !ks.includes(k)) : [...new Set([...live.current, ...ks])])
    },
  }
}
const Four = ({
  who,
  size = 21,
  w = 86,
  on,
}: {
  who: Name[]
  size?: number
  w?: number
  on?: boolean
}) => {
  const k = Math.max(4, who.length),
    step = Math.min(size + 1.5, (w - size) / (k - 1))
  return (
    <span
      aria-hidden="true"
      style={{ position: 'relative', display: 'block', width: size + step * (k - 1), height: size }}
    >
      {Array.from({ length: k }, (_, i) => {
        const q = who[i]
        return (
          <span
            key={q ?? i}
            className={q === ME ? 'a-hop' : undefined}
            style={{ position: 'absolute', left: i * step, top: 0 }}
          >
            <span className="stand" style={{ display: 'block' }}>
              {q ? (
                <Coin
                  who={q}
                  size={size}
                  style={{ boxShadow: `0 0 0 1.5px ${on ? 'var(--lime)' : 'var(--panel)'}` }}
                />
              ) : (
                <i
                  style={{
                    display: 'block',
                    width: size - 4,
                    height: size - 4,
                    margin: 2,
                    borderRadius: '50%',
                    border: '2px dashed currentColor',
                    opacity: 0.38,
                  }}
                />
              )}
            </span>
          </span>
        )
      })}
    </span>
  )
}
function PaintGrid({
  votes,
  mine,
  set,
  gone = [],
  days = DAYS,
  h = 48,
}: {
  votes: Votes
  mine: string[]
  set: (v: string[]) => void
  gone?: string[]
  days?: typeof DAYS
  h?: number
}) {
  const t = useT(),
    { ts } = useApp(),
    P = usePaint(mine, set),
    v = { ...votes, [ME]: mine },
    big = ts > 1.3
  return (
    <div
      {...P.grid}
      role="group"
      aria-label={t('When are you free?')}
      style={{
        display: 'grid',
        gridTemplateColumns: `${big ? 62 : 48}px repeat(3,minmax(0,1fr))`,
        gap: 5,
        touchAction: 'none',
      }}
    >
      <span />
      {PARTS.map(([p, l, note, I]) => (
        <button
          type="button"
          key={p}
          onClick={() => P.many(days.map((_, d) => d + p).filter((k) => !gone.includes(k)))}
          aria-label={t('Every {0}', t(l).toLowerCase())}
          style={{ minHeight: 44, textAlign: 'center', lineHeight: 1.15 }}
        >
          <b
            className="small"
            style={{ display: 'flex', gap: 5, alignItems: 'center', justifyContent: 'center' }}
          >
            {!big && <I size={15} strokeWidth={2.6} />}
            {t(l)}
          </b>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-2)' }}>{t(note)}</span>
        </button>
      ))}
      {days.map(([w, d, full], i) => [
        <button
          type="button"
          key={w}
          onClick={() => P.many(PARTS.map(([p]) => i + p).filter((k) => !gone.includes(k)))}
          aria-label={t('All of {0}', full)}
          style={{ minHeight: h, display: 'grid', alignContent: 'center', gap: 1 }}
        >
          <span style={anton(21)}>{d}</span>
          <span style={{ fontSize: 13, fontWeight: 700, lineHeight: 1 }}>{t(w)}</span>
        </button>,
        ...PARTS.map(([p, l]) => {
          const k = i + p,
            on = mine.includes(k),
            who = free(v, k),
            four = who.length > 3
          return gone.includes(k) ? (
            <span
              key={k}
              style={{
                minHeight: h,
                borderRadius: 15,
                display: 'grid',
                placeItems: 'center',
                fontSize: 13,
                fontWeight: 700,
                color: 'var(--ink-2)',
                background: 'color-mix(in srgb, var(--ink) 9%, transparent)',
              }}
            >
              {t('Gone')}
            </span>
          ) : (
            <button
              type="button"
              key={k}
              data-slot={k}
              aria-pressed={on}
              aria-label={`${full} ${t(l)}. ${who.length ? list(who) : t('Nobody yet')}`}
              onClick={(e) => e.detail === 0 && P.flip(k)}
              style={{
                position: 'relative',
                minHeight: h,
                borderRadius: 15,
                display: 'grid',
                placeItems: 'center',
                background: on ? 'var(--lime)' : 'var(--panel)',
                color: on ? 'var(--night)' : 'var(--on)',
                boxShadow: on ? 'inset 0 0 0 2.5px var(--night)' : undefined,
                transition: 'background .12s',
              }}
            >
              <Four who={who} on={on} {...(h > 85 ? { size: 27, w: 116 } : {})} />
              {four && (
                <img
                  className="a-landed"
                  src={A + 'ball.webp'}
                  alt=""
                  style={{ position: 'absolute', right: -5, top: -7, width: 22 }}
                />
              )}
            </button>
          )
        }),
      ])}
    </div>
  )
}
/** Desktop and landscape tablets: everyone at once. Coins pile up, and four is the net. */
function SquadGrid({ votes, mine, set }: { votes: Votes; mine: string[]; set: (v: string[]) => void }) {
  const t = useT(),
    { p, go } = useApp(),
    P = usePaint(mine, set),
    v: Votes = { ...votes, [ME]: mine },
    best = ranked(v)[0],
    C = 27,
    others = SQUAD.filter((w) => w !== ME),
    box = useRef<HTMLDivElement>(null),
    cols = '118px repeat(21,minmax(0,1fr))'
  const key = (e: KeyboardEvent, k: string) => {
    const i = KEYS.indexOf(k),
      to =
        e.key === 'ArrowRight'
          ? i + 1
          : e.key === 'ArrowLeft'
            ? i - 1
            : e.key === 'ArrowDown'
              ? i + 3
              : e.key === 'ArrowUp'
                ? i - 3
                : -1
    if (to >= 0 && to < 21) {
      e.preventDefault()
      if (e.shiftKey && mine.includes(KEYS[i]) !== mine.includes(KEYS[to])) P.flip(KEYS[to])
      box.current?.querySelector<HTMLElement>(`[data-slot="${KEYS[to]}"]`)?.focus()
    } else if (e.key === 'e') P.many(EVES)
    else if (e.key === 'w') P.many(WEEKEND)
  }
  const line = (d: number, i: number): CSSProperties => ({ marginLeft: i % 3 === 0 && d ? 7 : 0 }),
    hot = (k: string) => best && best[1].length > 3 && k === best[0]
  return (
    <Panel style={{ gap: 0, padding: '16px 18px 14px' }}>
      <div
        ref={box}
        {...P.grid}
        role="grid"
        aria-label={t('Everybody’s times')}
        style={{
          display: 'grid',
          gridTemplateColumns: cols,
          columnGap: 3,
          touchAction: 'none',
          position: 'relative',
        }}
      >
        <div style={{ position: 'relative', height: C * 5 + 16 }}>
          <b style={{ position: 'absolute', bottom: C * 3 + 3, left: 0, lineHeight: 1.15 }}>
            {t('Over the net, it’s a game')}
          </b>
        </div>
        {KEYS.map((k, i) => {
          const who = free(v, k),
            h = hot(k)
          return (
            <div
              key={k}
              style={{
                ...line(+k[0], i),
                position: 'relative',
                height: C * 5 + 16,
                borderRadius: '14px 14px 0 0',
                background: h ? 'color-mix(in srgb, var(--lime) 24%, transparent)' : undefined,
              }}
            >
              <i
                style={{
                  position: 'absolute',
                  left: i % 3 ? -4 : -11,
                  right: -4,
                  bottom: C * 3 - 2,
                  height: 3,
                  background: 'var(--on)',
                }}
              />
              {who.map((w, j) => (
                <span
                  key={w}
                  className={h ? 'a-hop' : w === ME ? 'a-drop' : undefined}
                  style={
                    {
                      position: 'absolute',
                      left: '50%',
                      bottom:
                        j < 3 ? j * C : C * 3 + 6 + ((j - 3) * C) / Math.max(1, (who.length - 3) / 2),
                      marginLeft: -13,
                      zIndex: 2,
                      '--delay': j * 0.07 + 's',
                    } as any
                  }
                >
                  <span className="stand" style={{ display: 'block' }}>
                    <Coin who={w} size={25} style={{ boxShadow: '0 0 0 1.5px var(--panel)' }} />
                  </span>
                </span>
              ))}
            </div>
          )
        })}
        <span />
        {DAYS.map(([w, d, full], i) => (
          <button
            type="button"
            key={w}
            onClick={() => P.many(PARTS.map(([p]) => i + p))}
            aria-label={t('All of {0}', full)}
            style={{
              gridColumn: 'span 3',
              minHeight: 40,
              marginLeft: i ? 7 : 0,
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'center',
              gap: 6,
              borderTop: '2px solid var(--line)',
              paddingTop: 7,
            }}
          >
            <b>{t(w)}</b>
            <span style={anton(20)}>{d}</span>
          </button>
        ))}
        <span className="small q" style={{ alignSelf: 'center' }} />
        {KEYS.map((k, i) => {
          const q = PARTS[i % 3],
            I = q[3]
          return (
            <span
              key={k}
              title={t(q[1])}
              style={{
                ...line(+k[0], i),
                display: 'grid',
                placeItems: 'center',
                height: 26,
                color: 'var(--on-2)',
                background: hot(k) ? 'color-mix(in srgb, var(--lime) 24%, transparent)' : undefined,
              }}
            >
              <I size={17} strokeWidth={2.4} aria-label={t(q[1])} />
            </span>
          )
        })}
        <span className="row g8">
          <Coin who={ME} size={34} />
          <b>{t('You')}</b>
        </span>
        {KEYS.map((k, i) => {
          const on = mine.includes(k),
            s = slot(k)
          return (
            <span
              key={k}
              style={{
                ...line(+k[0], i),
                background: hot(k) ? 'color-mix(in srgb, var(--lime) 24%, transparent)' : undefined,
                padding: '2px 0',
              }}
            >
              <button
                type="button"
                role="gridcell"
                data-slot={k}
                aria-pressed={on}
                tabIndex={i === 0 ? 0 : -1}
                aria-label={`${s.day} ${s.part}`}
                onKeyDown={(e) => key(e, k)}
                onClick={(e) => e.detail === 0 && P.flip(k)}
                style={{
                  width: '100%',
                  height: 50,
                  borderRadius: 11,
                  display: 'grid',
                  placeItems: 'center',
                  background: on ? 'var(--lime)' : 'var(--raise)',
                  color: on ? 'var(--night)' : 'var(--on-2)',
                  boxShadow: on ? undefined : 'inset 0 0 0 1.5px var(--edge)',
                }}
              >
                {on ? <Check size={20} strokeWidth={3.4} /> : <Plus size={15} strokeWidth={2.6} />}
              </button>
            </span>
          )
        })}
        {others.map((w) => {
          const his = votes[w]
          return [
            <span key={w} className="row g8" style={{ height: 36 }}>
              <Coin who={w} size={26} />
              <b className="small cut">{n(w)}</b>
            </span>,
            ...(his?.length
              ? KEYS.map((k, i) => (
                  <span
                    key={k}
                    style={{
                      ...line(+k[0], i),
                      padding: '4px 0',
                      background: hot(k)
                        ? 'color-mix(in srgb, var(--lime) 24%, transparent)'
                        : undefined,
                    }}
                  >
                    <i
                      style={{
                        display: 'block',
                        height: 28,
                        borderRadius: 8,
                        background: his.includes(k)
                          ? `var(--pc-${w}, ${COLOUR[w]})`
                          : 'color-mix(in srgb, var(--raise) 55%, transparent)',
                      }}
                    />
                  </span>
                ))
              : [
                  <span
                    key="x"
                    className="row between small"
                    style={{
                      gridColumn: 'span 21',
                      margin: '3px 0',
                      padding: '0 6px 0 14px',
                      borderRadius: 9,
                      background: 'color-mix(in srgb, var(--raise) 55%, transparent)',
                      color: 'var(--on-2)',
                    }}
                  >
                    {his ? t('None of these work') : t('Hasn’t said')}
                  </span>,
                ]),
          ]
        })}
      </div>
    </Panel>
  )
}
const COLOUR: Record<Name, string> = {
  maya: '#d8ff3e',
  finn: '#72d6ff',
  jay: '#ff6798',
  ruby: '#af94ff',
  liv: '#ffb13d',
  nico: '#53e3ac',
  zoe: '#ff6333',
  max: '#5388ff',
  alba: '#fbe1b9',
  indi: '#41afad',
}
const Kbd = ({ children }: Kids) => (
  <kbd
    style={{
      display: 'inline-grid',
      placeItems: 'center',
      minWidth: 26,
      height: 26,
      padding: '0 7px',
      borderRadius: 7,
      background: 'color-mix(in srgb, var(--ink) 14%, transparent)',
      font: '700 13px DM Sans',
    }}
  >
    {children}
  </kbd>
)
const need = (k: number) =>
  k > 3
    ? 'Enough for a game'
    : k === 3
      ? 'One more needed'
      : k === 2
        ? 'Two more needed'
        : 'Three more needed'
/** Ranked, best at the top. The count is the point, so the count is the big thing. */
const Ranking = ({
  v,
  max = 5,
  skip = 0,
  book,
  names,
}: {
  v: Votes
  max?: number
  skip?: number
  book?: boolean
  names?: boolean
}) => {
  const t = useT(),
    { still } = useApp(),
    all = ranked(v)
  return (
    <Rows>
      {all.slice(skip, skip + max).map(([k, who]) => {
        const s = slot(k),
          four = who.length > 3
        return (
          <Row
            key={k}
            lead={
              <span
                style={{
                  width: 40,
                  height: 46,
                  borderRadius: 13,
                  display: 'grid',
                  placeItems: 'center',
                  background: four ? 'var(--lime)' : 'var(--raise)',
                  color: four ? 'var(--night)' : 'inherit',
                  ...anton(26),
                }}
              >
                {who.length}
              </span>
            }
            title={t('{0} {1}, {2}', t(s.short), s.date, t(s.part))}
            note={names ? list([...who]) : t(need(who.length))}
            end={names ? undefined : <Coins who={who} size={27} />}
            {...(four && book ? { to: 'poll/book', chev: false } : null)}
          />
        )
      })}
    </Rows>
  )
}
const chipSets: [string, string[]][] = [
  ['Any evening', EVES],
  ['Weekend', WEEKEND],
  ['Any time', KEYS],
]
const Quick = ({ mine, set }: { mine: string[]; set: (v: string[]) => void }) => {
  const t = useT()
  return (
    <div className="chips">
      {chipSets.map(([l, ks]) => {
        const on = ks.every((k) => mine.includes(k))
        return (
          <Chip
            key={l}
            on={on}
            onClick={() =>
              set(on ? mine.filter((k) => !ks.includes(k)) : [...new Set([...mine, ...ks])])
            }
          >
            {t(l)}
          </Chip>
        )
      })}
      {mine.length > 0 && (
        <Chip icon={X} onClick={() => set([])}>
          {t('Clear')}
        </Chip>
      )}
    </div>
  )
}

type PollIs = {
  is?: 'paint' | 'painted' | 'none' | 'saved' | 'best' | 'short' | 'stale' | 'closed' | 'mine'
  over?: ReactNode
}
function Poll({ is = 'paint', over }: PollIs) {
  const { s, p, go } = useApp(),
    t = useT(),
    done = is === 'best' || is === 'short',
    votes = is === 'best' ? LATER : is === 'short' ? SHORT : VOTES,
    [mine, set] = useState<string[]>(
      is === 'paint' ? [] : is === 'none' ? [] : is === 'short' ? ['2e', '6m'] : ['1e', '2e', '6m'],
    ),
    [tab, setTab] = useState(done ? 'best' : 'mine'),
    wide = s === 'wide',
    v: Votes = { ...votes, [ME]: mine },
    all = ranked(v),
    [k, who] = all[0],
    S = slot(k),
    four = who.length > 3,
    made = four && who.includes(ME),
    said = is === 'saved' || done
  const [sent, keep] = useState(mine.join()),
    fresh = is === 'saved' && mine.join() === sent
  useEffect(() => {
    setTab(done ? 'best' : 'mine')
    keep(mine.join())
  }, [is])
  if (is === 'closed')
    return (
      <Page back="matches" sky="page" nav={s !== 'phone'} tab="matches" title={t('Next week')}>
        <Empty
          art={
            <Court
              view={s === 'phone' ? 'side' : 'corner'}
              people={seats([null, null, null, null])}
              coin={2}
              style={{ maxWidth: 620 }}
            />
          }
          title={t('This one’s closed.')}
          act={
            <div className="col g8" style={{ maxWidth: 420 }}>
              <Btn size="lg" to="match">
                {t('See the match')}
              </Btn>
              <Btn soft to="poll/new">
                {t('Ask about other nights')}
              </Btn>
            </div>
          }
        >
          {t(
            'Finn booked Tuesday 12 January at 19:00, so there’s nothing left to vote on. Your times weren’t lost, they just aren’t needed.',
          )}
        </Empty>
      </Page>
    )
  const few = 'Tuesday needs one more.'
  const h = done
    ? four
      ? t('{0} {1}. {2} free.', t(S.day), t(S.part), WORD[who.length])
      : t('Nobody’s at four yet.')
    : is === 'none'
      ? t('Not next week, then.')
      : !mine.length
        ? t('When are you free?')
        : made
          ? t('{0} makes four.', t(S.day))
          : t('Nearly. Keep going.')
  const line = done
    ? four
      ? t('{0} can all make it. Book a court, then come back and say so.', list(who))
      : t('{0} {1} is closest. Max and Ruby haven’t said.', t(S.day), t(S.part))
    : is === 'none'
      ? t('Finn’s been told none of these work for you. Changed your mind? Paint away.')
      : !mine.length
        ? t('Finn’s after a game next week. Slide your thumb over every time you could make.')
        : fresh
          ? t('Finn’s got your times. Change them whenever you like until it closes.')
          : made
            ? t('{0} evening works for you, Finn, Jay and Zoe. Send it and Finn can book.', t(S.day))
            : t('Four on the same time makes a game. {0} {1} is closest.', t(S.day), t(S.part))
  const send = fresh ? (
    <Btn size="lg" soft={s !== 'phone'} to={s !== 'phone' ? 'matches' : 'poll#best'}>
      {s !== 'phone' ? t('Back to Matches') : t('See the best times')}
    </Btn>
  ) : (
    <Btn
      size="lg"
      icon={mine.length ? Send : undefined}
      soft={!mine.length || done}
      to={mine.length ? 'poll#saved' : 'poll#none'}
    >
      {mine.length
        ? t(
            said ? 'Send the changes' : mine.length === 1 ? 'Send my one time' : 'Send my {0} times',
            mine.length,
          )
        : t('None of these work')}
    </Btn>
  )
  const wait = (
    <Group title={t('Who hasn’t said')}>
      <Rows>
        {is !== 'best' && (
          <Row lead={<Coin who="ruby" size={36} mark="wait" />} title="Ruby" note={t('No reply yet')} />
        )}
        <Row
          lead={<Coin who="max" size={36} mark="wait" />}
          title="Max"
          note={t('No reply yet')}
          end={<Mini to="match/nudge">{t('Nudge')}</Mini>}
        />
        <Row
          lead={<Coin who="nico" size={36} mark="no" />}
          title="Nico"
          note={t('None of these work')}
        />
      </Rows>
    </Group>
  )
  const close = (
    <div className="row g16" style={{ justifyContent: 'center' }}>
      <Text to="poll/close">{t('Close this poll')}</Text>
    </div>
  )
  const toast = fresh && s === 'phone' ? <Toast>{t('Sent')}</Toast> : undefined
  const stale = is === 'stale' && (
    <Note icon={RefreshCw} tone="lime">
      <b>{t('You changed these on your other phone')}</b>
      <br />
      {t('This is the latest. Nothing you sent there was lost.')}
    </Note>
  )
  const page: PageProps = { back: 'matches', sky: 'orange', tab: 'matches', over: over ?? toast }
  if (wide)
    return (
      <Page
        {...page}
        title={t('Finn’s poll, 11 to 17 January')}
        actions={<IconBtn icon={Share2} label={t('Send the poll to the group')} to="match/nudge" />}
        dock={
          done ? (
            <>
              <Btn size="lg" to="poll/book" notReady={!four}>
                {t('We’ve booked it')}
              </Btn>
              {send && mine.length ? (
                <Btn soft to="poll/close">
                  {t('Close this poll')}
                </Btn>
              ) : null}
            </>
          ) : (
            <>
              {send}
              {mine.length > 0 && (
                <Btn soft onClick={() => set([])}>
                  {t('Clear')}
                </Btn>
              )}
              <span className="grow" />
              {p === 'web' && (
                <span className="row g8 small wrap" style={{ alignSelf: 'center' }}>
                  <Kbd>←</Kbd>
                  <Kbd>→</Kbd>
                  {t('move')}
                  <Kbd>Space</Kbd>
                  {t('paint')}
                  <Kbd>Shift</Kbd>
                  {t('with an arrow sweeps')}
                  <Kbd>E</Kbd>
                  {t('evenings')}
                  <Kbd>W</Kbd>
                  {t('weekend')}
                </span>
              )}
            </>
          )
        }
      >
        {stale}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0,1fr) 330px',
            gap: 24,
            alignItems: 'end',
          }}
        >
          <div className="stage">
            <h1 className="scene" style={{ fontSize: 68 }}>
              {h}
            </h1>
            <p className="lead">{line}</p>
          </div>
          <Panel tone={four ? 'lime' : undefined} gap={8} key={k}>
            <span className="row between">
              <span className="col" style={{ gap: 2 }}>
                <b className="small q">{four ? t('Best so far') : t('Closest so far')}</b>
                <span className="title">{t('{0} {1}, {2}', t(S.short), S.date, t(S.part))}</span>
              </span>
              <span className="num md">{who.length}</span>
            </span>
            <span className="row between">
              <Coins who={who} size={32} on={four ? 'var(--lime)' : undefined} />
              <b className="small">{t(need(who.length))}</b>
            </span>
          </Panel>
        </div>
        <SquadGrid votes={votes} mine={mine} set={set} />
      </Page>
    )
  const seg = (
    <Seg
      label={t('View')}
      value={tab}
      set={setTab}
      items={[
        ['mine', t('My times')],
        ['best', t('Best times')],
      ]}
    />
  )
  if (tab === 'best' && s === 'phone')
    return (
      <Page
        {...page}
        nav={false}
        title={seg}
        dock={
          <Btn size="lg" to="poll/book" notReady={!four}>
            {t('We’ve booked it')}
          </Btn>
        }
      >
        <div className="stage">
          <h1 className="scene">{h}</h1>
          <p className="lead">{line}</p>
          <Court
            view="side"
            turf="blue"
            people={[
              ...seats(
                [...who]
                  .reverse()
                  .slice(0, 4)
                  .concat([null, null, null] as any)
                  .slice(0, 4) as Name[],
              ),
              ...(who.length > 4
                ? [{ who: who[0], x: 6.4, z: 0, name: true, under: true, k: 0.9 }]
                : []),
            ]}
            coin={2}
            motion="drop"
          />
        </div>
        <Group title={four ? t('Next best') : t('Closest first')}>
          <Ranking v={v} skip={1} max={4} book />
        </Group>
        {wait}
        {close}
      </Page>
    )
  return (
    <Page
      {...page}
      nav={s !== 'phone'}
      title={s === 'phone' ? seg : t('Finn’s poll')}
      aside={
        <>
          <div style={{ padding: '18px 18px 10px' }}>
            <h2 className="title">{t('Best times')}</h2>
            <p className="small q">
              {t(
                is === 'best'
                  ? 'Seven of eight have replied'
                  : said
                    ? 'Six of eight have replied'
                    : 'Five of eight have replied',
              )}
            </p>
          </div>
          <div className="scroll">
            <div className="col g16" style={{ padding: '0 14px 16px' }}>
              <Ranking v={v} max={5} book names />
              {wait}
              <Btn to="poll/book" soft={!done || !four} notReady={!four}>
                {t('We’ve booked it')}
              </Btn>
              {close}
            </div>
          </div>
        </>
      }
      dock={send}
    >
      {stale}
      <div className="stage">
        <h1 className="scene">{h}</h1>
        <p className="lead" style={{ minHeight: '2.8em' }}>
          {line}
        </p>
      </div>
      <Quick mine={mine} set={set} />
      <PaintGrid votes={votes} mine={mine} set={set} h={s === 'phone' ? 48 : 86} />
      <p className="small q">
        {t(
          'Each dot is a place on court. A ball means there’s four. Press a day or a heading for the lot. UK time.',
        )}
      </p>
    </Page>
  )
}

/* ---------- a month to choose from. Press the first night and slide to the last. */
function Month({
  from,
  to,
  set,
  m = 'January 2027',
  first = 4,
  len = 31,
  today = 4,
}: {
  from: number
  to: number
  set?: (a: number, b: number) => void
  m?: string
  first?: number
  len?: number
  today?: number
}) {
  const t = useT(),
    a = useRef<number | null>(null),
    hit = (e: PointerEvent) =>
      +(
        (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-d]') as HTMLElement | null)
          ?.dataset.d ?? 0
      )
  useEffect(() => {
    const up = () => (a.current = null)
    addEventListener('pointerup', up)
    return () => removeEventListener('pointerup', up)
  }, [])
  return (
    <div>
      <div className="row between" style={{ minHeight: 44 }}>
        <b className="h">{m}</b>
        <span className="row g4">
          <IconBtn icon={ChevronLeft} label={t('Earlier')} />
          <IconBtn icon={ChevronRight} label={t('Later')} />
        </span>
      </div>
      <div
        role="group"
        aria-label={m}
        style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', rowGap: 4, touchAction: 'none' }}
        onPointerDown={(e) => {
          const d = hit(e)
          if (d) {
            ;(e.target as Element).releasePointerCapture?.(e.pointerId)
            a.current = d
            set?.(d, d)
          }
        }}
        onPointerMove={(e) => {
          const d = a.current && hit(e)
          if (d) set?.(Math.min(a.current!, d), Math.max(a.current!, d))
        }}
      >
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => (
          <span
            key={w}
            style={{
              textAlign: 'center',
              fontSize: 13,
              fontWeight: 700,
              color: 'var(--on-2)',
              paddingBottom: 4,
            }}
          >
            {t(w)}
          </span>
        ))}
        {Array.from({ length: first }, (_, i) => (
          <span key={'g' + i} />
        ))}
        {Array.from({ length: len }, (_, i) => {
          const d = i + 1,
            on = d >= from && d <= to,
            end = d === from || d === to,
            past = d < today,
            col = (i + first) % 7,
            L = d === from || (on && !col) || !on ? 15 : 0,
            R = d === to || (on && col === 6) || !on ? 15 : 0
          return (
            <button
              type="button"
              key={d}
              data-d={past ? undefined : d}
              disabled={past}
              aria-pressed={on}
              onClick={(e) => e.detail === 0 && set?.(d, d)}
              style={{
                height: 44,
                display: 'grid',
                placeItems: 'center',
                background: on ? 'var(--lime)' : undefined,
                color: on ? 'var(--night)' : past ? 'var(--on-2)' : 'inherit',
                opacity: past ? 0.55 : 1,
                borderRadius: `${L}px ${R}px ${R}px ${L}px`,
                boxShadow: d === today && !on ? 'inset 0 0 0 2px var(--edge)' : undefined,
                ...(end ? anton(23) : { fontWeight: 700 }),
              }}
            >
              {d}
            </button>
          )
        })}
      </div>
    </div>
  )
}
type NewIs = 'week' | 'mine' | 'today' | 'same' | 'full' | 'sent'
function NewPoll({ is = 'week' }: { is?: NewIs }) {
  const { s } = useApp(),
    t = useT(),
    init: [number, number] = is === 'today' ? [4, 4] : is === 'same' ? [11, 17] : [5, 11],
    [[a, b], set] = useState(init),
    [mine, paint] = useState<string[]>(is === 'mine' ? EVES : []),
    len = b - a + 1,
    wide = s !== 'phone'
  const all: typeof DAYS = Array.from({ length: Math.min(7, len) }, (_, i) => {
      const d = a + i,
        q = DAYS[(d + 3) % 7]
      return [q[0], d, q[2]]
    }),
    picks: [string, number, number][] = [
      ['Next seven days', 5, 11],
      ['Next week', 11, 17],
      ['This weekend', 9, 10],
      ['Today', 4, 4],
    ]
  const go = (
    <Btn
      size="lg"
      icon={is === 'full' || is === 'same' ? undefined : Send}
      notReady={is === 'full'}
      to={is === 'same' ? 'poll' : 'poll/new#sent'}
    >
      {is === 'same' ? t('Open Finn’s') : t('Ask everyone')}
    </Btn>
  )
  if (is === 'sent')
    return (
      <Page
        close
        sky="orange"
        nav={false}
        dock={
          <>
            <Btn size="lg" icon={Share2} to="match/nudge">
              {t('Drop it in the group chat')}
            </Btn>
            <Btn soft to="poll">
              {t('See the poll')}
            </Btn>
          </>
        }
      >
        <div className="stage">
          <h1 className="scene">{t('Asked. Now\u00a0we\u00a0wait.')}</h1>
          <p className="lead">
            {t('The other seven have it. You’ll hear once, when four of you can do the same time.')}
          </p>
          <Court
            view={wide ? 'corner' : 'side'}
            people={[...seats(['maya', null, null, null])]}
            coin={2}
            motion="drop"
            style={{ maxWidth: 820 }}
          />
        </div>
      </Page>
    )
  const cal = (
    <Panel gap={8}>
      <Month from={a} to={b} set={(x, y) => set([x, y])} />
    </Panel>
  )
  const mineBox = (
    <Group
      title={t('Your times, while you’re here')}
      note={t('Leave it blank and answer later. UK time.')}
    >
      <Quick mine={mine} set={paint} />
      <PaintGrid
        votes={{}}
        days={all}
        mine={mine}
        set={paint}
        gone={is === 'today' ? ['0m', '0a'] : []}
        h={s === 'tablet' ? 80 : wide ? 54 : 46}
      />
    </Group>
  )
  const warn =
    is === 'same' ? (
      <Note icon={CalendarSearch} tone="lime">
        <b>{t('Finn’s already asking about those dates')}</b>
        <br />
        {t('Five have replied. Add your times to that one instead of splitting the vote.')}
      </Note>
    ) : is === 'full' ? (
      <Note icon={CircleAlert} tone="lime">
        <b>{t('Eight polls are open. That’s the limit')}</b>
        <br />
        {t('Close one that’s run its course, or ask whoever started it to.')}
      </Note>
    ) : null
  return (
    <Page back="matches" sky="orange" tab="matches" nav={wide} title={t('Find a night')} dock={go}>
      <div className="stage">
        <h1 className="scene">{t('Which nights?')}</h1>
        <p className="lead">
          {len === 1
            ? t('Just the one day. Everyone says which part of it they could do.')
            : t('{0} to {1} January. Nothing’s booked and nobody’s in yet.', a, b)}
        </p>
      </div>
      {warn}
      <div className="chips">
        {picks.map(([l, x, y]) => (
          <Chip key={l} on={a === x && b === y} onClick={() => set([x, y])}>
            {t(l)}
          </Chip>
        ))}
      </div>
      {is === 'full' && (
        <Group title={t('Open now')}>
          <Rows>
            {[
              ['Finn’s poll, 11 to 17 January', 'Five replied', 'finn'],
              ['Sunday 10 January, 10:00', 'Zoe’s asking', 'zoe'],
              ['Your poll, 20 to 24 January', 'One replied. Yours to close', 'maya'],
              ['Jay’s poll, 30 and 31 January', 'Nobody’s replied', 'jay'],
            ].map(([x, y, w]) => (
              <Row
                key={x}
                lead={<Coin who={w as Name} size={36} />}
                title={t(x)}
                note={t(y)}
                to={w === 'maya' ? 'poll/close' : w === 'zoe' ? 'ask' : 'poll'}
              />
            ))}
            <Row title={t('Four more')} to="matches" />
          </Rows>
        </Group>
      )}
      {wide ? (
        <div className="cols">
          {cal}
          {mineBox}
        </div>
      ) : (
        <>
          {cal}
          {mineBox}
        </>
      )}
    </Page>
  )
}

/* ---------- when and where. The same four answers everywhere a night gets a time. */
type W = { d: number; time: string; mins: number; venue: string; court: string }
const add = (time: string, k: number) => {
  const [h, m] = time.split(':').map(Number),
    x = (h * 60 + m + k + 1440) % 1440
  return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0')
}
const dayOf = (d: number) => DAYS[(d + 3) % 7]
const Pick = ({ on, children, f, col }: Kids & { on: boolean; f: () => void; col?: boolean }) => (
  <button
    type="button"
    className="chip"
    aria-pressed={on}
    onClick={f}
    style={
      col
        ? {
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 3,
            minWidth: 54,
            minHeight: 62,
            padding: '6px 4px',
            lineHeight: 1,
          }
        : undefined
    }
  >
    {children}
  </button>
)
export function When({
  w,
  set,
  court = true,
  locked = false,
  from = 5,
  fixed,
  err,
}: {
  w: W
  set: (w: W) => void
  court?: boolean
  locked?: boolean
  from?: number
  fixed?: boolean
  err?: ReactNode
}) {
  const t = useT(),
    { s, go } = useApp(),
    [a0] = useState(Math.max(from, w.d - 2))
  const month = s !== 'phone' && !fixed
  const when = (
    <Panel gap={14}>
      {!fixed && !month && (
        <div className="chips" style={{ margin: '0 -16px', padding: '0 16px' }}>
          {Array.from({ length: 10 }, (_, i) => a0 + i).map((d) => (
            <Pick col key={d} on={w.d === d} f={() => set({ ...w, d })}>
              <span style={{ fontSize: 13 }}>{t(dayOf(d)[0])}</span>
              <span style={anton(23)}>{d}</span>
            </Pick>
          ))}
          <Pick col on={false} f={() => go('match/when')}>
            <CalendarDays size={20} strokeWidth={2.2} />
            <span style={{ fontSize: 13 }}>{t('More')}</span>
          </Pick>
        </div>
      )}
      <div className="row between">
        <IconBtn
          icon={Minus}
          label={t('Half an hour earlier')}
          onClick={() => set({ ...w, time: add(w.time, -30) })}
        />
        <button
          type="button"
          onClick={() => go('match/when')}
          aria-label={t('Starts at {0}', w.time)}
          style={{ textAlign: 'center' }}
        >
          <span className="num" style={{ fontSize: 60 }}>
            {w.time}
          </span>
        </button>
        <IconBtn
          icon={Plus}
          label={t('Half an hour later')}
          onClick={() => set({ ...w, time: add(w.time, 30) })}
        />
      </div>
      {err}
      <div className="col g8">
        <Seg
          label={t('How long')}
          value={String(w.mins)}
          set={(m) => set({ ...w, mins: +m })}
          items={[
            ['60', t('1 hour')],
            ['90', t('90 min')],
            ['120', t('2 hours')],
          ]}
        />
        <span className="small q c">{t('Finishes at {0}, UK time', add(w.time, w.mins))}</span>
      </div>
    </Panel>
  )
  const where = (
    <Panel gap={14}>
      <div className="col g8">
        <b>{t('Where')}</b>
        <div className="chips wrap">
          {['Riverside Padel', 'Harbour Padel'].map((v) => (
            <Pick key={v} on={w.venue === v} f={() => set({ ...w, venue: v })}>
              {v}
            </Pick>
          ))}
          <Pick on={false} f={() => {}}>
            {t('Somewhere else')}
          </Pick>
        </div>
      </div>
      {court && (
        <div className="col g8">
          <b>
            {t('Which court')}{' '}
            <span className="q" style={{ fontWeight: 500 }}>
              {t('if you know')}
            </span>
          </b>
          <div className="chips wrap">
            {['1', '2', '3', '4'].map((c) => (
              <Pick key={c} on={w.court === c} f={() => set({ ...w, court: w.court === c ? '' : c })}>
                <span style={{ ...anton(20), minWidth: 16, textAlign: 'center' }}>{c}</span>
              </Pick>
            ))}
            <Pick on={false} f={() => {}}>
              {t('Other')}
            </Pick>
          </div>
        </div>
      )}
    </Panel>
  )
  if (locked) return where
  if (month)
    return (
      <div className="cols">
        <Panel gap={8}>
          <Month
            from={w.d}
            to={w.d}
            set={(d) => set({ ...w, d })}
            today={Math.min(from, 5) === 5 ? 4 : from}
          />
        </Panel>
        <div className="col g16">
          {when}
          {where}
        </div>
      </div>
    )
  return s === 'phone' ? (
    <>
      {when}
      {where}
    </>
  ) : (
    <div className="cols">
      {when}
      {where}
    </div>
  )
}
/** A page with that preview: beside the form on a wide screen, under it on a tablet held upright. */
const Pg = ({ pre, children, ...q }: PageProps & { pre?: ReactNode }) => {
  const { s } = useApp()
  return (
    <Page {...q} aside={s === 'wide' ? pre : undefined}>
      {children}
      {s === 'tablet' && pre}
    </Page>
  )
}
/** Big screens only: what lands on everybody else's phone, changing as you type. */
function Preview({ w, ask, court, say }: { w: W; ask?: boolean; court?: string; say?: string }) {
  const t = useT(),
    at = t('{0} {1} January, {2}', t(dayOf(w.d)[2]), w.d, w.time)
  const head =
      say ??
      (ask ? t('{0} at {1}?', t(dayOf(w.d)[2]), w.time) : t('{0}’s on. You in?', t(dayOf(w.d)[2]))),
    where = ask
      ? t('Nothing booked yet')
      : (court ?? (w.court ? t('Court {0}', w.court) : t('Court to follow')))
  if (useApp().s === 'tablet')
    return (
      <Panel
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.5fr)',
          alignItems: 'center',
          gap: 18,
          padding: 22,
        }}
      >
        <div className="col g12">
          <b className="q">{t('What everyone gets')}</b>
          <h2 className="title" style={{ fontSize: 38 }}>
            {head}
          </h2>
          <span>
            <b>{at}</b>
            <br />
            <span className="q">
              {w.venue}, {where}
            </span>
          </span>
        </div>
        <Court view="corner" people={seats(['maya', null, null, null])} coin={2} />
      </Panel>
    )
  return (
    <div className="scroll">
      <div className="col g16" style={{ padding: 18 }}>
        <b className="q">{t('What everyone gets')}</b>
        <h2 className="title" style={{ fontSize: 34 }}>
          {head}
        </h2>
        <Court
          view="tall"
          people={seats(['maya', null, null, null], 'tall')}
          coin={2}
          style={{ width: '88%', margin: '0 auto' }}
        />
        <Rows bare>
          <Row icon={CalendarDays} title={at} note={t('Finishes at {0}', add(w.time, w.mins))} />
          <Row icon={MapPin} title={w.venue} note={where} />
        </Rows>
      </div>
    </div>
  )
}
const WIN: W = { d: 12, time: '19:00', mins: 90, venue: 'Riverside Padel', court: '3' }

/* ---------- the winning slot becomes a booking */
function PollBook({ is = 'ready' }: { is?: 'ready' | 'wrong' | 'clash' | 'sending' }) {
  const { s } = useApp(),
    t = useT(),
    [w, set] = useState<W>({ ...WIN, time: is === 'wrong' ? '16:00' : '19:00' }),
    [ok, tick] = useState(is === 'sending' || is === 'ready'),
    wrong = +w.time.slice(0, 2) < 17
  const err = wrong && (
    <Note icon={CircleAlert} tone="err">
      <b>{t('{0} isn’t the evening', w.time)}</b>
      <br />
      {t('Nobody said Tuesday afternoon. Pick 17:00 or later, or ask about the afternoon separately.')}
    </Note>
  )
  return (
    <Pg
      back="poll#best"
      sky="orange"
      nav={s !== 'phone'}
      tab="matches"
      pre={<Preview w={w} />}
      title={t('Tuesday evening')}
      dock={
        is === 'clash' ? (
          <Btn size="lg" to="match">
            {t('Open Finn’s')}
          </Btn>
        ) : (
          <Btn
            size="lg"
            icon={Send}
            busy={is === 'sending'}
            notReady={!ok || wrong}
            to="match/new#saved"
          >
            {is === 'sending' ? t('Telling everyone') : t('Tell everyone')}
          </Btn>
        )
      }
    >
      <div className="stage">
        <h1 className="scene">{t('What time did you get?')}</h1>
        <div className="row g8" style={{ minHeight: 44 }}>
          <Coins who={['maya', 'finn', 'jay', 'zoe', 'ruby']} size={34} on="var(--sky)" />
          <b>{t('Five said Tuesday evening')}</b>
        </div>
      </div>
      {is === 'clash' && (
        <Note icon={CalendarDays} tone="lime">
          <b>{t('Finn beat you to it')}</b>
          <br />
          {t('Court 3 at 19:00 on Tuesday is already on the list.')}
        </Note>
      )}
      <When w={w} set={set} fixed err={err} />
      <Rows>
        <Row
          lead={<Tick on={ok} />}
          title={t('The court’s booked with the club')}
          note={t('Padel Riot doesn’t book or pay for courts')}
          onClick={() => tick(!ok)}
        />
      </Rows>
      <p className="small q">
        {t(
          'This closes the poll. Everyone gets asked again for the exact time, so nobody’s in until they say so.',
        )}
      </p>
    </Pg>
  )
}
const ClosePoll = () => {
  const t = useT()
  return (
    <Poll
      is="short"
      over={
        <Alert
          title={t('Close Finn’s poll?')}
          acts={
            <>
              <Btn danger to="matches">
                {t('Close it')}
              </Btn>
              <Btn soft to="poll">
                {t('Keep it open')}
              </Btn>
            </>
          }
        >
          {t('Six people have replied. Their times go with it, and nothing gets booked.')}
        </Alert>
      }
    />
  )
}

/* ---------- one time, yes or no */
function AskNew() {
  const { s } = useApp(),
    t = useT(),
    [can, vote] = useState(false),
    [w, set] = useState<W>({ d: 10, time: '10:00', mins: 90, venue: 'Riverside Padel', court: '' })
  return (
    <Pg
      back="matches"
      sky="orange"
      nav={s !== 'phone'}
      tab="matches"
      pre={<Preview w={w} ask />}
      title={t('Ask about one time')}
      dock={
        <Btn size="lg" icon={Send} to={can ? 'ask#yours' : 'ask#sent'}>
          {t('Ask everyone')}
        </Btn>
      }
    >
      <div className="stage">
        <h1 className="scene">{t('{0} at {1}, anyone?', t(dayOf(w.d)[2]), w.time)}</h1>
        <p className="lead">{t('A quick yes or no. No court needed until four of you can.')}</p>
      </div>
      <When w={w} set={set} court={false} />
      <Rows>
        <Row title={t('I can')} end={<Switch label={t('I can')} set={vote} />} />
        <Row
          icon={CalendarSearch}
          title={t('Not sure of the day?')}
          note={t('Ask about a whole week at once')}
          to="poll/new"
        />
      </Rows>
    </Pg>
  )
}
function Ask({
  is = 'open',
  over,
}: {
  is?: 'open' | 'four' | 'yours' | 'sent' | 'gone'
  over?: ReactNode
}) {
  const { s } = useApp(),
    t = useT(),
    [v, set] = useState<'yes' | 'no' | undefined>(is === 'four' || is === 'yours' ? 'yes' : undefined),
    mine = is === 'yours' || is === 'sent',
    room = s !== 'phone',
    yes: Name[] = mine
      ? v === 'yes'
        ? ['maya']
        : []
      : [
          ...(v === 'yes' ? ['maya' as Name] : []),
          'zoe',
          'max',
          ...(is === 'four' ? ['nico' as Name] : []),
        ],
    four = yes.length > 3,
    gap = 4 - yes.length
  const people = [...yes, null, null, null].slice(0, 4) as (Name | null)[],
    own = is === 'four' || mine,
    declined: Name[] = [...(mine ? [] : ['liv' as Name]), ...(v === 'no' ? [ME] : [])],
    waiting = SQUAD.filter((w) => !yes.includes(w) && !declined.includes(w))
  if (is === 'gone')
    return (
      <Page back="matches" sky="page" nav={room} tab="matches" title={t('Sunday 10 January')}>
        <Empty
          art={
            <Court
              view={room ? 'corner' : 'side'}
              people={seats(['zoe', 'max', null, null])}
              coin={2}
              style={{ maxWidth: 620 }}
            />
          }
          title={t('Sunday came and went.')}
          act={
            <div className="col g8" style={{ maxWidth: 420 }}>
              <Btn size="lg" to="poll/new">
                {t('Find another night')}
              </Btn>
              <Btn soft to="matches">
                {t('Back to Matches')}
              </Btn>
            </div>
          }
        >
          {t(
            'Zoe’s question closed at 10:00 with two saying yes. Nothing was booked and nobody’s turn to rest has changed.',
          )}
        </Empty>
      </Page>
    )
  const rows = (
    <Group title={t('Who’s said what')} more={t('Nudge')} to="match/nudge">
      <Rows>
        {[...yes, ...declined].map((w) => (
          <Row
            key={w}
            lead={<Coin who={w} size={36} mark={declined.includes(w) ? 'no' : 'yes'} />}
            title={w === ME ? t('You') : n(w)}
            note={declined.includes(w) ? t('Can’t do Sunday') : t('Free')}
          />
        ))}
        <Row
          lead={<Coins who={waiting.slice(0, 3)} size={30} />}
          title={t('Everyone else')}
          note={t('Haven’t said')}
        />
      </Rows>
    </Group>
  )
  return (
    <Page
      back="matches"
      sky={four ? 'lime' : 'orange'}
      nav={room}
      tab="matches"
      over={over}
      title={t('Sunday 10 January, 10:00')}
      dock={
        four ? (
          <>
            <Btn size="lg" to="ask/book">
              {t('We’ve booked it')}
            </Btn>
            <Btn soft to="ask/close">
              {t('Close it')}
            </Btn>
          </>
        ) : own ? (
          <>
            <Btn size="lg" icon={Share2} to="match/nudge">
              {t('Drop it in the group chat')}
            </Btn>
            <Btn soft to="ask/book">
              {t('We’ve booked it')}
            </Btn>
            <Btn soft to="ask/close">
              {t('Close it')}
            </Btn>
          </>
        ) : undefined
      }
    >
      <div className="stage">
        <h1 className="scene">
          {four
            ? t('Four for Sunday. Get a court.')
            : mine
              ? v === 'yes'
                ? t('Asked. You make one.')
                : t('Who’s free?')
              : t(gap === 2 ? 'Two can. Two to go.' : 'Three can. One to go.')}
        </h1>
        <p className="lead">
          {t('Sunday 10 January, 10:00 to 11:30, probably Riverside Padel. No court yet.')}
        </p>
      </div>
      <div className={s === 'wide' ? 'cols wide-left' : 'col g16'}>
        <div className="col g16">
          <Court view={room ? 'corner' : 'side'} people={seats(people)} coin={2} motion="drop" />
          <div style={{ maxWidth: 520 }}>
            <YesNo value={v} set={set} yes="I can" no="I can’t" said="You can" saidNo="You can’t" />
          </div>
        </div>
        {rows}
      </div>
    </Page>
  )
}
const AskBook = () => {
  const { s } = useApp(),
    t = useT(),
    [w, set] = useState<W>({ d: 10, time: '10:00', mins: 90, venue: 'Riverside Padel', court: '' }),
    [ok, tick] = useState(false)
  return (
    <Pg
      back="ask#four"
      sky="lime"
      nav={s !== 'phone'}
      tab="matches"
      pre={<Preview w={w} />}
      title={t('Sunday 10 January')}
      dock={
        <Btn size="lg" icon={Send} notReady={!ok} to="match/new#saved">
          {t('Tell everyone')}
        </Btn>
      }
    >
      <div className="stage">
        <h1 className="scene">{t('Sunday’s got four. Which court?')}</h1>
        <p className="lead">
          {t('Everyone gets asked again now it’s real, because “could” isn’t “will”.')}
        </p>
      </div>
      <When w={w} set={set} fixed />
      <Rows>
        <Row
          lead={<Tick on={ok} />}
          title={t('The court’s booked with the club')}
          note={t('Padel Riot doesn’t book or pay for courts')}
          onClick={() => tick(!ok)}
        />
      </Rows>
    </Pg>
  )
}
const AskClose = () => {
  const t = useT()
  return (
    <Ask
      is="four"
      over={
        <Alert
          title={t('Close Zoe’s question?')}
          acts={
            <>
              <Btn danger to="matches">
                {t('Close it')}
              </Btn>
              <Btn soft to="ask#four">
                {t('Keep it open')}
              </Btn>
            </>
          }
        >
          {t('Four people said they could. Nothing gets booked, and Zoe can ask again.')}
        </Alert>
      }
    />
  )
}

/* ---------- a court you've already got. Paste the message and watch it turn into a ticket. */
const MARK = { day: '#d8ff3e', time: '#cabaff', place: '#ff9ccb', court: '#8fe0ff' }
const Hi = ({ c, children }: Kids & { c: keyof typeof MARK }) => (
  <mark
    style={{
      background: MARK[c],
      color: '#0c1240',
      padding: '2px 5px',
      borderRadius: 7,
      fontWeight: 800,
      boxDecorationBreak: 'clone',
      WebkitBoxDecorationBreak: 'clone',
    }}
  >
    {children}
  </mark>
)
const Dot = ({ c }: { c: keyof typeof MARK }) => (
  <i style={{ flex: 'none', width: 14, height: 14, borderRadius: 5, background: MARK[c] }} />
)
const Message = ({ wrong, guess }: { wrong?: boolean; guess?: boolean }) => (
  <div
    style={{
      padding: '14px 16px',
      borderRadius: '22px 22px 22px 7px',
      background: '#f5f6ff',
      color: '#0c1240',
      lineHeight: 1.65,
      overflowWrap: 'anywhere',
    }}
  >
    Your booking is confirmed. Padel,{' '}
    <Hi c="day">{wrong ? 'Wednesday 12 January' : 'Tuesday 12 January'}</Hi> at <Hi c="time">19:00</Hi>{' '}
    for <Hi c="time">90 min</Hi>.{' '}
    {!guess && (
      <>
        <Hi c="place">Riverside Padel</Hi>,{' '}
      </>
    )}
    <Hi c="court">Court 3</Hi>.{' '}
    <span style={{ opacity: 0.62, textDecoration: 'line-through' }}>Players: Maya, Finn, +2</span>
  </div>
)
/** The booking as a ticket, torn along the net. */
function Stub({
  blank,
  guess,
  day = 'Tue 12 Jan',
  time = '19:00',
  end = '20:30',
  place = 'Riverside Padel',
  court = 'Court 3',
}: {
  blank?: boolean
  guess?: boolean
  day?: ReactNode
  time?: string
  end?: string
  place?: string
  court?: string
}) {
  const t = useT(),
    { still, go } = useApp(),
    gap = (w: number, h: number) => (
      <i
        style={{
          display: 'block',
          width: w,
          height: h,
          borderRadius: 9,
          border: '2.5px dashed var(--on-2)',
          opacity: 0.55,
        }}
      />
    ),
    bit = (c: keyof typeof MARK, l: string, x: ReactNode) => (
      <button
        type="button"
        aria-label={t('Change the {0}', l)}
        onClick={() => go('match/new#typed')}
        className="col"
        style={{ gap: 5, minHeight: 52 }}
      >
        <span className="row small q" style={{ gap: 7 }}>
          {!blank && !(guess && c === 'place') && <Dot c={c} />}
          {guess && c === 'place' ? t('Our guess') : t(l)}
        </span>
        {x}
      </button>
    )
  const big = (x: ReactNode) => (
      <span style={{ ...anton(30), textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{x}</span>
    ),
    hole = (side: 'left' | 'right') => (
      <i
        style={{
          position: 'absolute',
          [side]: -11,
          top: -12,
          width: 22,
          height: 22,
          borderRadius: '50%',
          background: 'var(--sky)',
        }}
      />
    )
  return (
    <div className={!blank && !still ? 'a-landed' : undefined}>
      <Panel style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
        <div className="grid2" style={{ padding: '18px 20px 16px', gridTemplateColumns: '1.15fr 1fr' }}>
          {bit('day', 'Day', blank ? gap(118, 32) : big(day))}
          {bit(
            'time',
            'Time',
            blank ? (
              gap(96, 32)
            ) : (
              <span className="row g8" style={{ alignItems: 'baseline' }}>
                {big(time)}
                <b className="small">{t('to {0}', end)}</b>
              </span>
            ),
          )}
        </div>
        <div
          style={{
            position: 'relative',
            height: 0,
            borderTop: '3px dashed var(--sky)',
            margin: '0 16px',
          }}
        >
          <span style={{ position: 'absolute', left: -16, top: 0 }}>{hole('left')}</span>
          <span style={{ position: 'absolute', right: -16, top: 0 }}>{hole('right')}</span>
        </div>
        <div className="grid2" style={{ padding: '16px 20px 18px', gridTemplateColumns: '1.15fr 1fr' }}>
          {bit('place', 'Place', blank ? gap(130, 24) : <b className="h">{place}</b>)}
          {bit('court', 'Court', blank ? gap(70, 24) : <b className="h">{court}</b>)}
        </div>
      </Panel>
    </div>
  )
}
type AddIs =
  | 'start'
  | 'read'
  | 'guess'
  | 'odd'
  | 'link'
  | 'typed'
  | 'two'
  | 'clash'
  | 'past'
  | 'leaving'
  | 'saved'
const ADD: Record<AddIs, [string, string]> = {
  start: ['Got a court?', 'Paste the club’s message to fill it in.'],
  read: [
    'Read it. Check it.',
    'Press anything that’s wrong. Names in the message don’t count as a yes.',
  ],
  guess: ['Is it Riverside?', 'The message doesn’t name the club, so this is where you usually play.'],
  odd: ['Tuesday or Wednesday?', 'The message says Wednesday 12 January. The 12th is a Tuesday.'],
  link: ['That’s only a link.', 'It doesn’t say when. Pick the time and the link stays attached.'],
  typed: ['When and where?', 'For a court you’ve already booked with the club.'],
  two: [
    'Eight of you. Two courts.',
    'One reply, one waiting list, a score for each court. Friendlies only.',
  ],
  clash: ['Finn beat you to it.', 'This exact court is already on the list, with three in.'],
  past: ['That’s been and gone.', 'Monday 14 December has already happened. Add the score instead.'],
  leaving: ['When and where?', 'For a court you’ve already booked with the club.'],
  saved: ['', ''],
}
function AddMatch({ is = 'start' }: { is?: AddIs }) {
  const { s, p, go } = useApp(),
    t = useT(),
    [w, set] = useState<W>({ ...WIN, court: is === 'typed' ? '' : is === 'two' ? '2' : '3' }),
    [other, swap] = useState('3'),
    room = s !== 'phone',
    two = is === 'two',
    read = is === 'read' || is === 'guess' || is === 'odd' || is === 'clash' || is === 'past',
    [head, line] = ADD[is]
  if (is === 'saved')
    return (
      <Page
        close
        sky="lilac"
        nav={false}
        dock={
          <>
            <Btn size="lg" to="match">
              {t('See the match')}
            </Btn>
            <Btn soft icon={Share2} to="match/nudge">
              {t('Drop it in the group chat')}
            </Btn>
          </>
        }
      >
        <div className="stage">
          <h1 className="scene">{t('Tuesday’s on. Who’s in?')}</h1>
          <p className="lead">
            {t('Tuesday 12 January, 19:00. Riverside Padel, Court 3. The other seven have been asked.')}
          </p>
          <Court
            view={room ? 'corner' : 'side'}
            people={seats(['maya', null, null, null])}
            coin={2}
            motion="drop"
            style={{ maxWidth: 820 }}
          />
        </div>
      </Page>
    )
  const typed = is === 'typed' || two || is === 'link' || is === 'leaving'
  const dock =
    is === 'start' ? (
      <Btn size="lg" icon={ClipboardPaste} to="match/new#read">
        {t('Paste the message')}
      </Btn>
    ) : is === 'guess' ? (
      <>
        <Btn size="lg" to="match/new#read">
          {t('Yes, Riverside')}
        </Btn>
        <Btn size="lg" soft to="match/new#typed">
          {t('Somewhere else')}
        </Btn>
      </>
    ) : is === 'odd' ? (
      <>
        <Btn size="lg" to="match/new#read">
          {t('Tuesday 12th')}
        </Btn>
        <Btn size="lg" soft to="match/new#typed">
          {t('Wednesday 13th')}
        </Btn>
      </>
    ) : is === 'clash' ? (
      <>
        <Btn size="lg" to="match">
          {t('Open Finn’s')}
        </Btn>
        <Btn soft to="match/new#typed">
          {t('Mine’s a different court')}
        </Btn>
      </>
    ) : is === 'past' ? (
      <>
        <Btn size="lg" to={p === 'web' ? 'nights/past' : 'matches/results'}>
          {t(p === 'web' ? 'Add a past result' : 'See if it’s there')}
        </Btn>
        <Btn soft to="match/new#typed">
          {t('Change the date')}
        </Btn>
      </>
    ) : (
      <Btn size="lg" icon={Send} to="match/new#saved">
        {t('Tell everyone')}
      </Btn>
    )
  const ways = (
    <Rows>
      {(
        [
          ...(p !== 'web'
            ? [[Picture, 'Read a screenshot', 'The picture stays on this device', 'match/shot']]
            : [[FileText, 'Open a calendar file', 'One booking at a time, .ics', 'match/file']]),
          [PencilLine, 'Type it in', 'Four quick answers', 'match/new#typed'],
          [CalendarSearch, 'No court yet?', 'Ask which nights work first', 'poll/new'],
        ] as [any, string, string, string][]
      ).map(([I, a, b, to]) => (
        <Row key={a} icon={I} title={t(a)} note={t(b)} to={to} />
      ))}
    </Rows>
  )
  const link = (
    <Row
      icon={Link2}
      title="playtomic.io/match/3f9c…"
      note={t('Attached, so everyone can open it')}
      end={<IconBtn icon={X} label={t('Remove the link')} to="match/new#typed" />}
    />
  )
  const form = (
    <>
      {is === 'link' && <Rows>{link}</Rows>}
      <When w={w} set={set} />
      <Rows>
        <Row
          title={t('Two courts')}
          note={t('You’ll need eight yeses to pick teams')}
          end={
            <Switch
              on={two}
              label={t('Two courts')}
              set={(v) => go(v ? 'match/new#two' : 'match/new#typed')}
            />
          }
        />
        {two && (
          <Row
            title={t('The other court')}
            note={t('Not Court 2 as well')}
            end={
              <span className="row g4">
                {['1', '3', '4'].map((c) => (
                  <button
                    type="button"
                    key={c}
                    aria-pressed={c === other}
                    onClick={() => swap(c)}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 14,
                      display: 'grid',
                      placeItems: 'center',
                      background: c === other ? 'var(--lime)' : 'var(--raise)',
                      color: c === other ? 'var(--night)' : 'inherit',
                      ...anton(20),
                    }}
                  >
                    {c}
                  </button>
                ))}
              </span>
            }
          />
        )}
      </Rows>
    </>
  )
  const duo = two && (
    <div className="grid2" style={{ gap: room ? 24 : 4, maxWidth: 900 }}>
      {['Court 2', 'Court ' + other].map((c, i) => (
        <div key={c} className="col g4" style={{ alignItems: 'center' }}>
          <Court
            view={room ? 'corner' : 'side'}
            turf={i ? 'violet' : 'blue'}
            people={seats([null, null, null, null])}
            coin={2.4}
          />
          <b className="small">{c}</b>
        </div>
      ))}
    </div>
  )
  const paste = (
      <div className="col g8">
        <b className="small">{t('What you pasted')}</b>
        <Message wrong={is === 'odd'} guess={is === 'guess'} />
      </div>
    ),
    stub =
      is === 'past' ? (
        <Stub day="Mon 14 Dec" court="Court 2" />
      ) : (
        <Stub guess={is === 'guess'} day={is === 'odd' ? '12 or 13?' : 'Tue 12 Jan'} />
      )
  return (
    <Pg
      back={is === 'start' ? 'matches' : 'match/new'}
      sky="orange"
      nav={room}
      tab="matches"
      pre={
        typed || is === 'read' ? (
          <Preview w={w} court={two ? t('Courts 2 and {0}', other) : undefined} />
        ) : undefined
      }
      title={t('Add a booking')}
      dock={dock}
      over={
        is === 'leaving' ? (
          <Alert
            title={t('Leave without adding it?')}
            acts={
              <>
                <Btn danger to="matches">
                  {t('Leave')}
                </Btn>
                <Btn soft to="match/new#typed">
                  {t('Stay here')}
                </Btn>
              </>
            }
          >
            {t('What you’ve filled in goes. The court itself stays booked with the club.')}
          </Alert>
        ) : undefined
      }
    >
      <div className="stage">
        <h1 className="scene">{t(head)}</h1>
        <p className="lead">{t(line)}</p>
      </div>
      {s === 'tablet' && is === 'start' && (
        <Court view="corner" people={seats([null, null, null, null])} coin={2} />
      )}
      {is === 'start' &&
        (s === 'wide' ? (
          <div className="cols wide-left">
            <div className="col g16">
              <Panel
                tint
                style={{
                  minHeight: 210,
                  justifyContent: 'center',
                  alignItems: 'center',
                  border: '2.5px dashed var(--edge)',
                  textAlign: 'center',
                }}
              >
                <ClipboardPaste size={32} strokeWidth={2.2} />
                <b className="h">{t('Paste anywhere on this page')}</b>
                <span>{t('or drop a calendar file here')}</span>
              </Panel>
              <Stub blank />
            </div>
            {ways}
          </div>
        ) : (
          <div className={room ? 'cols' : 'col g16'}>
            <Stub blank />
            {ways}
          </div>
        ))}
      {read && (
        <div className={room ? 'cols' : 'col g16'}>
          {is === 'past' ? (
            stub
          ) : (
            <>
              {paste}
              {stub}
            </>
          )}
        </div>
      )}
      {is === 'read' && (
        <Rows>
          {link}
          <Row
            title={t('Two courts')}
            note={t('You’ll need eight yeses to pick teams')}
            end={<Switch label={t('Two courts')} set={() => go('match/new#two')} />}
          />
        </Rows>
      )}
      {room && is === 'clash' && (
        <Court
          view="corner"
          people={seats(['finn', 'max', 'nico', null])}
          coin={2}
          style={{ maxWidth: s === 'wide' ? 620 : undefined }}
        />
      )}
      {duo}
      {typed && form}
    </Pg>
  )
}

/** What the phone sees, then what it made of it. */
const Shot = ({ scan, lost }: { scan?: boolean; lost?: boolean }) => (
  <div
    style={{
      position: 'relative',
      width: 214,
      flex: 'none',
      borderRadius: 24,
      background: '#fff',
      color: '#28304f',
      padding: '18px 16px 20px',
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      overflow: 'hidden',
      transform: 'rotate(-3deg)',
    }}
    aria-hidden="true"
  >
    <b style={{ fontSize: 17 }}>My bookings</b>
    <i style={{ height: 74, borderRadius: 14, background: '#c8d3ea' }} />
    <span style={{ fontSize: 15, lineHeight: 1.75 }}>
      {scan ? (
        <>
          <Hi c="day">Tue 12 January</Hi>
          <br />
          <Hi c="time">19:00 – 20:30</Hi>
        </>
      ) : (
        <>
          Tue 12 January
          <br />
          19:00 – 20:30
        </>
      )}
      <br />
      Padel, Court 3
      {lost && (
        <>
          <br />
          Thu 14 January
          <br />
          20:00 – 21:30
        </>
      )}
    </span>
    <i style={{ height: 38, borderRadius: 12, background: '#dfe5f2' }} />
    {!scan && !lost && (
      <i
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: '46%',
          height: 4,
          background: '#2148f5',
          boxShadow: '0 0 0 14px rgba(33,72,245,.16)',
        }}
      />
    )}
  </div>
)
function ShotRead({ is = 'reading' }: { is?: 'reading' | 'read' | 'lost' }) {
  const { s } = useApp(),
    t = useT(),
    room = s !== 'phone',
    row: CSSProperties = room
      ? {
          display: 'grid',
          gridTemplateColumns: '260px minmax(0,1fr)',
          gap: 28,
          alignItems: 'start',
          paddingTop: 14,
        }
      : { display: 'grid', justifyItems: 'center', gap: 20, paddingTop: 8 }
  return (
    <Pg
      pre={is === 'read' ? <Preview w={WIN} /> : undefined}
      back="match/new"
      sky="orange"
      nav={room}
      tab="matches"
      title={t('Read a screenshot')}
      dock={
        is === 'reading' ? (
          <Btn soft to="match/new">
            {t('Stop')}
          </Btn>
        ) : is === 'read' ? (
          <Btn size="lg" icon={Send} to="match/new#saved">
            {t('Tell everyone')}
          </Btn>
        ) : (
          <>
            <Btn size="lg" icon={Picture} to="match/shot">
              {t('Choose another picture')}
            </Btn>
            <Btn soft to="match/new#typed">
              {t('Type it in')}
            </Btn>
          </>
        )
      }
    >
      <div className="stage">
        <h1 className="scene">
          {is === 'reading'
            ? t('Squinting at it.')
            : is === 'read'
              ? t('Got the time. Check the place.')
              : t('Couldn’t read that one.')}
        </h1>
        <p className="lead">
          {is === 'reading'
            ? t('The picture stays on this device and isn’t kept.')
            : is === 'read'
              ? t('Pictures rarely say which year or which club, so check both.')
              : t('There are two bookings in it. Crop it to your booking, or type it in.')}
        </p>
      </div>
      <div style={row}>
        <Shot scan={is === 'read'} lost={is === 'lost'} />
        <div className="col g16 full">
          {is === 'reading' ? (
            <Stub blank />
          ) : is === 'read' ? (
            <>
              <Stub />
              <Note icon={CircleAlert} tone="lime">
                {t('No club in the picture, so this is where you usually play. Press it to change it.')}
              </Note>
            </>
          ) : null}
        </div>
      </div>
    </Pg>
  )
}
function FileRead({ is = 'read' }: { is?: 'read' | 'many' | 'big' }) {
  const { s } = useApp(),
    t = useT(),
    room = s !== 'phone',
    bad = is !== 'read'
  return (
    <Page
      back="match/new"
      sky="orange"
      nav={room}
      tab="matches"
      title={t('Calendar file')}
      dock={
        bad ? (
          <>
            <Btn size="lg" icon={FileText} to="match/file">
              {t('Choose another file')}
            </Btn>
            <Btn soft to="match/new#typed">
              {t('Type it in')}
            </Btn>
          </>
        ) : (
          <Btn size="lg" icon={Send} to="match/new#saved">
            {t('Tell everyone')}
          </Btn>
        )
      }
    >
      <div className="stage">
        <h1 className="scene">
          {is === 'read'
            ? t('One booking. Look right?')
            : is === 'many'
              ? t('That’s a whole calendar.')
              : t('That file’s too big.')}
        </h1>
        <p className="lead">
          {is === 'read'
            ? t(
                'Press anything that’s wrong. This copies the booking once. It won’t follow your calendar.',
              )
            : is === 'many'
              ? t(
                  'There are 34 events in it. Open the booking in your calendar and export just that one.',
                )
              : t('Calendar files can be up to 250 KB. One booking is usually about 2 KB.')}
        </p>
      </div>
      <div className={room ? 'cols' : 'col g16'}>
        <Rows>
          <Row
            icon={FileText}
            title={
              is === 'read'
                ? 'court-3-booking.ics'
                : is === 'many'
                  ? 'maya-calendar.ics'
                  : 'everything-2026.ics'
            }
            note={
              is === 'read' ? t('One event, 2 KB') : is === 'many' ? t('34 events, 96 KB') : t('412 KB')
            }
            end={bad ? <Tag tone="orange">{t('Can’t use it')}</Tag> : <Tag tone="lime">{t('Read')}</Tag>}
          />
        </Rows>
        {bad ? <Stub blank /> : <Stub />}
      </div>
    </Page>
  )
}
/** Any date, any time, and the two nights a year when clocks lie. */
function Picker({ is = 'pick' }: { is?: 'pick' | 'gap' | 'twice' }) {
  const { s } = useApp(),
    t = useT(),
    [a, set] = useState(is === 'gap' ? 28 : is === 'twice' ? 31 : 12),
    [z, zone] = useState(0),
    m = is === 'gap' ? 'March 2027' : is === 'twice' ? 'October 2027' : 'January 2027'
  return (
    <Page
      back
      sky="orange"
      nav={s !== 'phone'}
      tab="matches"
      title={t('Add a booking')}
      over={
        <Sheet
          title={t('Day and time')}
          foot={
            <Btn to="match/new#typed">
              {t(
                'Use {0} at {1}',
                is === 'gap' ? 'Sun 28 Mar' : is === 'twice' ? 'Sun 31 Oct' : 'Tue 12 Jan',
                is === 'gap' ? ['02:00', '00:30'][z] : is === 'pick' ? '19:00' : '01:30',
              )}
            </Btn>
          }
        >
          <Month
            m={m}
            from={a}
            to={a}
            set={(x) => set(x)}
            first={is === 'gap' ? 0 : 4}
            today={is === 'pick' ? 4 : 0}
          />
          <hr className="hr" />
          <div className="row between">
            <b>{t('Starts at')}</b>
            <span className="num md">{is === 'pick' ? '19:00' : '01:30'}</span>
          </div>
          {is === 'gap' && (
            <>
              <Note icon={CircleAlert} tone="err">
                <b>{t('There is no 01:30 that night')}</b>
                <br />
                {t('The clocks go straight from 01:00 to 02:00.')}
              </Note>
              <Rows bare>
                {[
                  ['02:00', 'Just after the clocks change'],
                  ['00:30', 'Before they change'],
                ].map(([x, y], i) => (
                  <Row
                    key={x}
                    lead={<Tick round on={z === i} />}
                    title={x}
                    note={t(y)}
                    onClick={() => zone(i)}
                  />
                ))}
              </Rows>
            </>
          )}
          {is === 'twice' && (
            <div className="col g8">
              <b>{t('01:30 happens twice that night. Which one?')}</b>
              <Rows bare>
                {[
                  ['The first one', 'Before the clocks go back, UTC+1'],
                  ['The second one', 'After they go back, UTC+0'],
                ].map(([x, y], i) => (
                  <Row
                    key={x}
                    lead={<Tick round on={z === i} />}
                    title={t(x)}
                    note={t(y)}
                    onClick={() => zone(i)}
                  />
                ))}
              </Rows>
            </div>
          )}
          <Rows bare>
            <Row icon={Globe} title={t('UK time')} note={t('Set by the organiser')} />
          </Rows>
        </Sheet>
      }
    >
      <h1 className="scene">{t('When and where?')}</h1>
    </Page>
  )
}

/* ---------- changing your mind */
function Edit({ is = 'edit', over }: { is?: 'edit' | 'moved' | 'locked' | 'clash'; over?: ReactNode }) {
  const { s } = useApp(),
    t = useT(),
    [w, set] = useState<W>({
      d: is === 'moved' || is === 'clash' ? 8 : 7,
      time: is === 'moved' ? '20:00' : '19:00',
      mins: 90,
      venue: 'Riverside Padel',
      court: '2',
    }),
    moved = w.d !== 7 || w.time !== '19:00',
    room = s !== 'phone'
  const locked = is === 'locked'
  return (
    <Pg
      back="match"
      sky="page"
      nav={room}
      tab="matches"
      pre={<Preview w={w} say={moved ? t('It’s moved. Still in?') : undefined} />}
      title={t('Change the booking')}
      over={over}
      dock={
        <Btn size="lg" notReady={is === 'clash'} to="match">
          {moved ? t('Move it and ask again') : t('Save')}
        </Btn>
      }
    >
      <div className="stage">
        <h1 className="scene">
          {locked
            ? t('The four’s picked. The time’s fixed.')
            : moved
              ? t('Move it to {0}?', t(dayOf(w.d)[2]))
              : t('What’s changed?')}
        </h1>
        <p className="lead">{t('Now: Thursday 7 January, 19:00, Court 2.')}</p>
      </div>
      {is === 'clash' ? (
        <Note icon={CircleAlert} tone="err">
          <b>{t('Court 2 is taken then')}</b>
          <br />
          {t('Jay’s already added Court 2 for Friday at 19:00. Pick another time or court.')}
        </Note>
      ) : (
        moved && (
          <Panel tone="orange" gap={12}>
            <div className="row between">
              <Coins who={['maya', 'finn', 'jay', 'zoe', 'liv']} size={34} on="var(--orange)" />
              <b className="num sm">5 → 0</b>
            </div>
            <span>
              <b>{t('Five people said yes to Thursday at 19:00.')}</b>{' '}
              {t('Moving it clears their replies and asks everyone again.')}
            </span>
          </Panel>
        )
      )}
      {locked && (
        <Note icon={Link2}>{t('Change the place, court or link. Everyone’s replies stay.')}</Note>
      )}
      <When w={w} set={set} from={5} locked={locked} />
      <Panel>
        <Field icon={Link2} label={t('Playtomic link')} ph="https://…" />
      </Panel>
      <div>
        <Text bad to="match/cancel">
          {t('Cancel this match')}
        </Text>
      </div>
    </Pg>
  )
}
const Cancel = () => {
  const t = useT()
  return (
    <Edit
      is="edit"
      over={
        <Alert
          title={t('Cancel Thursday’s match?')}
          acts={
            <>
              <Btn danger to="matches">
                {t('Cancel the match')}
              </Btn>
              <Btn soft to="match">
                {t('Keep it')}
              </Btn>
            </>
          }
        >
          {t(
            'Five people have said yes and everyone gets an alert. The chat goes too. This doesn’t cancel the court. Do that with Riverside Padel.',
          )}
        </Alert>
      }
    />
  )
}
function CupNight({ is = 'new' }: { is?: 'new' | 'move' | 'friendly' }) {
  const { s } = useApp(),
    t = useT(),
    room = s !== 'phone',
    [w, set] = useState<W>({
      d: 14,
      time: is === 'move' ? '20:00' : '19:00',
      mins: 90,
      venue: 'Riverside Padel',
      court: '1',
    }),
    left: [Name, number][] = [
      ['maya', 1],
      ['ruby', 2],
      ['finn', 2],
      ['zoe', 2],
      ['jay', 3],
      ['liv', 3],
      ['nico', 3],
      ['max', 4],
    ]
  return (
    <Pg
      back="cup"
      sky="violet"
      nav={room}
      tab="cup"
      pre={
        <Preview
          w={w}
          say={
            is === 'move'
              ? t('Cup night’s moved.')
              : is === 'friendly'
                ? t('A friendly. You in?')
                : t('The court’s booked. You in?')
          }
        />
      }
      title={t('Winter Cup')}
      dock={
        <Btn
          size="lg"
          icon={is === 'friendly' ? undefined : Trophy}
          to={is === 'move' ? 'cup' : 'match/new#saved'}
        >
          {is === 'move'
            ? t('Move it, keep the teams')
            : is === 'friendly'
              ? t('Play it as a friendly')
              : t('Add a Cup night')}
        </Btn>
      }
    >
      <div className="stage">
        <h1 className="scene">
          {is === 'move'
            ? t('New time. Same teams.')
            : is === 'friendly'
              ? t('That four can’t count.')
              : t('Five Cup nights left.')}
        </h1>
        <p className="lead">
          {is === 'move'
            ? t('A Cup night keeps its draw when it moves. Everyone gets told.')
            : is === 'friendly'
              ? t(
                  'Everyone gets {0} Cup matches. With these replies, you can’t all play the same number.',
                  4,
                )
              : t('It counts towards the Cup when the four are picked.')}
        </p>
      </div>
      <Panel gap={10}>
        <b className="small q">
          {t('Cup matches out of {0}. Solid dots are played, rings are booked.', 4)}
        </b>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${room ? 8 : 4},1fr)`,
            gap: '14px 6px',
          }}
        >
          {left.map(([q, k]) => (
            <span key={q} className="col" style={{ alignItems: 'center', gap: 6 }}>
              <Coin who={q} size={40} />
              <b className="small">{n(q)}</b>
              <span
                className="row"
                style={{ gap: 3 }}
                role="img"
                aria-label={t('{0} played, {1} booked, {2} left', 4 - k, 0, k)}
              >
                {[0, 1, 2, 3].map((i) => (
                  <i
                    key={i}
                    style={{
                      width: 11,
                      height: 11,
                      borderRadius: '50%',
                      background: i < 4 - k ? 'var(--lime)' : 'none',
                      boxShadow: i < 4 - k ? undefined : 'inset 0 0 0 6px var(--edge)',
                    }}
                  />
                ))}
              </span>
            </span>
          ))}
        </div>
      </Panel>
      {is === 'friendly' ? (
        <Rows>
          <Row
            icon={Shuffle}
            title={t('Check who’s in')}
            note={t('Only players can change their own replies.')}
            to="match"
          />
        </Rows>
      ) : (
        <When w={w} set={set} from={is === 'move' ? 11 : 8} />
      )}
    </Pg>
  )
}
function Again() {
  const { s } = useApp(),
    t = useT(),
    [w, set] = useState<W>({ d: 14, time: '19:00', mins: 90, venue: 'Riverside Padel', court: '' }),
    [ed, edit] = useState(false),
    room = s !== 'phone'
  return (
    <Pg
      close
      sky="lilac"
      nav={room}
      tab="matches"
      pre={<Preview w={w} />}
      dock={
        <>
          <Btn size="lg" icon={Send} to="match/new#saved">
            {t('It’s booked. Tell everyone')}
          </Btn>
          <Btn soft to="ask/new">
            {t('Ask who’s free first')}
          </Btn>
        </>
      }
    >
      <div className="stage">
        <h1 className="scene">{t('Same again next Thursday?')}</h1>
        <p className="lead">
          {t('Same time, same place. Teams, replies and the court number start from scratch.')}
        </p>
      </div>
      {ed ? (
        <When w={w} set={set} from={11} />
      ) : (
        <div className={room ? 'cols' : 'col g16'}>
          <Stub day="Thu 14 Jan" court="Not yet" />
          <Rows>
            <Row
              icon={Pencil}
              title={t('Change something')}
              note={t('A different night, time or club')}
              onClick={() => edit(true)}
              chev
            />
            <Row
              icon={MapPin}
              title={t('Book the court with the club first')}
              note={t('Padel Riot doesn’t book or pay for courts')}
            />
          </Rows>
        </div>
      )}
    </Pg>
  )
}

/* ---------- what's on */
type Tk = {
  c: any
  d: string
  w: string
  h: string
  note: string
  who: Name[]
  act?: ReactNode
  to: string
}
function Night({ q }: { q: Tk }) {
  const f = usePress({ to: q.to }),
    long = q.d.length > 2
  return (
    <article className="ticket" data-c={q.c} style={{ gap: 12 }}>
      <button
        type="button"
        onClick={f}
        style={{
          display: 'grid',
          gridTemplateColumns: 'auto minmax(0,1fr) auto',
          gap: 14,
          alignItems: 'center',
          width: '100%',
        }}
      >
        <span style={{ minWidth: 54, display: 'grid', gap: 3, justifyItems: 'start' }}>
          <span style={{ ...anton(long ? 34 : 50), whiteSpace: 'nowrap' }}>{q.d}</span>
          <b className="small">{q.w}</b>
        </span>
        <span className="col" style={{ gap: 3 }}>
          <span className="title" style={{ fontSize: 24 }}>
            {q.h}
          </span>
          <span className="small q">{q.note}</span>
        </span>
        <ChevronRight size={20} strokeWidth={2.6} />
      </button>
      {(q.who.length > 0 || q.act) && (
        <div className="row between" style={{ minHeight: 44 }}>
          <Coins who={q.who} size={34} on="var(--tk)" />
          {q.act}
        </div>
      )}
    </article>
  )
}
const SmallYes = () => {
  const t = useT(),
    [v, s] = useState<string>()
  return v ? (
    <Mini onClick={() => s(undefined)} icon={v === 'yes' ? Check : X}>
      {t(v === 'yes' ? 'You can' : 'You can’t')}
    </Mini>
  ) : (
    <span className="row g8">
      <Mini onClick={() => s('yes')}>{t('I can')}</Mini>
      <Mini onClick={() => s('no')}>{t('I can’t')}</Mini>
    </span>
  )
}
function Matches({ is = 'open' }: { is?: 'open' | 'empty' | 'busy' }) {
  const { s, go } = useApp(),
    t = useT(),
    room = s !== 'phone',
    wide = s === 'wide'
  const seg = (
    <Seg
      fit={room}
      label={t('Matches')}
      value="open"
      set={(v) => v === 'done' && go('matches/results')}
      items={[
        ['open', t('Coming up')],
        ['done', t('Results')],
      ]}
    />
  )
  const q: Tk[] = [
    is === 'busy'
      ? {
          c: 'lime',
          d: '7',
          w: t('Thu'),
          h: t('6–4, 3–6, 7–5?'),
          note: t('Jay added the score. Counts at 09:12 unless someone objects'),
          who: ['maya', 'finn', 'jay', 'zoe'],
          act: <Mini to="match">{t('Check it')}</Mini>,
          to: 'match',
        }
      : {
          c: 'pink',
          d: '7',
          w: t('Thu'),
          h: t('Five for four places'),
          note: t('19:00, Riverside Padel, Court 2. Winter Cup'),
          who: NIGHT.yes,
          act: (
            <b className="small row g4">
              <Check size={18} strokeWidth={3.2} />
              {t('You’re in')}
            </b>
          ),
          to: 'match',
        },
    {
      c: 'lilac',
      d: '10',
      w: t('Sun'),
      h: t('Zoe’s asking'),
      note: t('10:00, no court yet. Two can'),
      who: ['zoe', 'max'],
      act: <SmallYes />,
      to: 'ask',
    },
    {
      c: 'orange',
      d: '11–17',
      w: t('Mon to Sun'),
      h: t('Which nights?'),
      note: t('Finn’s poll. Tuesday evening needs one more'),
      who: ['finn', 'jay', 'zoe', 'liv', 'nico'],
      act: <Mini to="poll">{t('Pick times')}</Mini>,
      to: 'poll',
    },
    {
      c: 'violet',
      d: '21',
      w: t('Thu'),
      h: t('Winter Cup'),
      note: t('19:00, Riverside Padel, Court 1. Two in so far'),
      who: ['ruby', 'max'],
      act: <SmallYes />,
      to: 'match',
    },
  ]
  const two = (
    <div className="g8" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
      <Btn icon={CalendarSearch} soft={is === 'busy'} to="poll/new">
        {t('Find a night')}
      </Btn>
      <Btn soft icon={Plus} to="match/new">
        {t('Got a court')}
      </Btn>
    </div>
  )
  const settle = (
    <>
      <div className="scroll">
        <div className="col g16" style={{ padding: 18 }}>
          <h2 className="title" style={{ fontSize: 30 }}>
            {t('Maya and Finn took it?')}
          </h2>
          <Court
            view="tall"
            turf="mint"
            people={seats(['maya', 'finn', 'jay', 'zoe'], 'tall')}
            coin={2}
            paint={{ near: 2, far: 1 }}
            style={{ width: '88%', margin: '0 auto' }}
          />
          <Sets teams={NIGHT.teams} sets={NIGHT.sets} size={30} sm />
        </div>
      </div>
      <div style={{ padding: 16 }}>
        <Btn to="match" style={{ width: '100%' }}>
          {t('Check it')}
        </Btn>
      </div>
    </>
  )
  const peek = (
    <>
      <div className="scroll">
        <div className="col g16" style={{ padding: 18 }}>
          <h2 className="title" style={{ fontSize: 30 }}>
            {t('Thursday. Five for four.')}
          </h2>
          <Court
            view="side"
            people={[
              ...seats(['maya', 'finn', 'jay', 'zoe']),
              { who: 'liv', x: 6.4, z: 0, name: true, under: true },
            ]}
            coin={2}
          />
          <Rows bare>
            <Row
              icon={MapPin}
              title="Riverside Padel, Court 2"
              note={t('Thursday 7 January, 19:00 to 20:30')}
              to="match/booking"
            />
            <Row
              lead={<Coins who={['nico', 'max']} size={30} />}
              title={t('Nico and Max haven’t said')}
              end={<Mini to="match/nudge">{t('Nudge')}</Mini>}
            />
            <Row lead={<Coin who="ruby" size={34} mark="no" />} title={t('Ruby can’t')} />
            <Row
              lead={<Coin who="liv" size={34} />}
              title={t('Liv’s due a rest')}
              note={t('Six since a rest')}
              to="nights/rotation"
            />
          </Rows>
        </div>
      </div>
      <div style={{ padding: 16 }}>
        <Btn to="match" soft style={{ width: '100%' }}>
          {t('Open the match')}
        </Btn>
      </div>
    </>
  )
  if (is === 'empty')
    return (
      <Page tab="matches" squad sky="chalk" actions={<Actions count={0} />} counts={{}}>
        {seg}
        <Empty
          art={
            <Court
              view={room ? 'corner' : 'side'}
              people={seats([null, null, null, null])}
              coin={2}
              style={{ maxWidth: 760 }}
            />
          }
          title={t('Nothing in the diary.')}
          act={<div style={{ maxWidth: 520 }}>{two}</div>}
        >
          {t('Ask everyone which nights work, or add a court you’ve already booked.')}
        </Empty>
      </Page>
    )
  return (
    <Page
      tab="matches"
      squad
      sky="chalk"
      actions={<Actions />}
      counts={{ matches: is === 'busy' ? 3 : 2 }}
      aside={wide ? (is === 'open' ? peek : settle) : undefined}
    >
      <div className="row between wrap" style={{ gap: 14 }}>
        <h1 className="scene" style={room ? undefined : { width: '100%' }}>
          {is === 'busy' ? t('One to settle. Three to come.') : t('Four nights on the go.')}
        </h1>
        {room && two}
      </div>
      {seg}
      {!room && two}
      <div className={s === 'tablet' ? 'cols' : 'col'} style={{ gap: 12 }}>
        {q.map((x) => (
          <Night key={x.d + x.c} q={x} />
        ))}
      </div>
      {s === 'tablet' && (
        <Panel gap={12}>
          <h2 className="title" style={{ fontSize: 34 }}>
            {is === 'busy' ? t('Maya and Finn took it?') : t('Thursday. Five for four.')}
          </h2>
          <Court
            view="corner"
            people={
              is === 'busy'
                ? seats(['maya', 'finn', 'jay', 'zoe'], 'corner', {}, true)
                : [
                    ...seats(['maya', 'finn', 'jay', 'zoe']),
                    { who: 'liv', x: 6.4, z: 0, name: true, under: true },
                  ]
            }
            paint={is === 'busy' ? { near: 2, far: 1 } : undefined}
            coin={2}
          />
          <Btn soft to="match">
            {t('Open the match')}
          </Btn>
        </Panel>
      )}
    </Page>
  )
}

/* ---------- everything that's happened */
const PAST = [...D.last].reverse().map((m, i) => ({
  ...m,
  i,
  d: +m.day.slice(8),
  mo: m.day.slice(5, 7) === '12' ? 'December' : 'November',
  w: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][
    new globalThis.Date(m.day + 'T12:00Z').getUTCDay()
  ],
  me: m.teams.flat().includes(ME) ? (m.teams[m.winner].includes(ME) ? 'W' : 'L') : '',
}))
type Fl = 'all' | 'mine' | 'won' | 'lost' | 'jay'
const TALLY: Record<Fl, [number, string]> = {
  all: [96, 'Ninety-six played.'],
  mine: [55, 'You’ve played 55.'],
  won: [35, 'You’ve won 35.'],
  lost: [20, 'You’ve lost 20.'],
  jay: [14, 'You and Jay: 14.'],
}
function Results({
  is = 'all',
  over,
}: {
  is?: 'all' | 'won' | 'review' | 'nothing' | 'older'
  over?: ReactNode
}) {
  const { s, go, p } = useApp(),
    t = useT(),
    room = s !== 'phone',
    wide = s === 'wide',
    [f, set] = useState<Fl>(is === 'won' ? 'won' : 'all'),
    [at, pick] = useState(0),
    none = is === 'nothing',
    seg = (
      <Seg
        fit={room}
        label={t('Matches')}
        value="done"
        set={(v) => v === 'open' && go('matches')}
        items={[
          ['open', t('Coming up')],
          ['done', t('Results')],
        ]}
      />
    )
  const hit = none
      ? []
      : PAST.filter(
          (m) =>
            f === 'all' ||
            (f === 'mine' && m.me) ||
            (f === 'won' && m.me === 'W') ||
            (f === 'lost' && m.me === 'L') ||
            (f === 'jay' && m.teams.some((x) => x.includes('jay') && x.includes(ME))),
        ),
    months = ['December', 'November']
      .map((m) => [m, hit.filter((x) => x.mo === m)] as const)
      .filter(([, x]) => x.length),
    sel = PAST[at]
  const line = (m: (typeof PAST)[0]) => (
    <button
      type="button"
      key={m.i}
      className="r"
      onClick={() => (wide ? pick(m.i) : go('result/' + (m.me === 'L' ? 'lost' : 'won')))}
      aria-pressed={wide ? at === m.i : undefined}
      style={{
        padding: '10px 14px',
        gap: 12,
        background: wide && at === m.i ? 'var(--raise)' : undefined,
      }}
    >
      <span style={{ width: 34, display: 'grid', gap: 2, justifyItems: 'center', flex: 'none' }}>
        <span style={anton(25)}>{m.d}</span>
        <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--on-2)' }}>{t(m.w)}</span>
      </span>
      <span className="t col" style={{ gap: 4 }}>
        {m.teams.map((tm, i) => (
          <span key={i} className="row" style={{ gap: 8 }}>
            {(!room ? letters(tm.map(n).join('')).length < 15 : true) && <Coins who={tm} size={21} />}
            <Both
              line
              who={tm}
              style={{
                fontSize: !room && letters(tm.map(n).join('')).length > 17 ? '.87em' : undefined,
                fontWeight: m.winner === i ? 800 : 500,
                color: m.winner === i ? undefined : 'var(--on-2)',
              }}
            />
          </span>
        ))}
      </span>
      <span
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${m.sets.length},15px)`,
          gap: '8px 5px',
          flex: 'none',
        }}
      >
        {[0, 1].map((i) =>
          m.sets.map((x, j) => (
            <span
              key={i + '-' + j}
              style={{
                ...anton(21),
                textAlign: 'center',
                color: x[i] > x[1 - i] ? 'inherit' : 'var(--on-2)',
              }}
            >
              {x[i]}
            </span>
          )),
        )}
      </span>
      <span className="form" style={{ width: 24, flex: 'none' }}>
        {m.me ? (
          <i
            className={m.me === 'L' ? 'l' : undefined}
            aria-label={t(m.me === 'W' ? 'You won' : 'You lost')}
          >
            {m.me}
          </i>
        ) : null}
      </span>
    </button>
  )
  const open = (
    <>
      <div className="scroll">
        <div className="col g16" style={{ padding: 18 }}>
          <h2 className="title" style={{ fontSize: 30 }}>
            {t('{0} took it.', sel.teams[sel.winner].map(n).join(' and '))}
          </h2>
          <p className="q">
            {sel.w} {sel.d} {sel.mo}, 19:00. Riverside Padel
          </p>
          <Court
            view="side"
            people={seats(sel.teams.flat() as Name[], 'side', {}, true)}
            coin={2}
            paint={{
              near: sel.sets.filter((x) => x[0] > x[1]).length,
              far: sel.sets.filter((x) => x[1] > x[0]).length,
            }}
          />
          <Sets teams={sel.teams} sets={sel.sets} size={30} sm />
          <Rows bare>
            {sel.teams.map((tm, i) => {
              const [a, b] = tm,
                [x, y] = D.together[a][b]
              return (
                <Row
                  key={i}
                  lead={<Coins who={tm} size={30} />}
                  title={t('{0} and {1}', n(a), n(b))}
                  note={t('Won {0} of {1} together', x, y)}
                  to="stats/pairs"
                />
              )
            })}
          </Rows>
        </div>
      </div>
      <div style={{ padding: 16 }}>
        <Btn soft to={sel.me === 'L' ? 'result/lost' : 'result/won'} style={{ width: '100%' }}>
          {t('Open the result')}
        </Btn>
      </div>
    </>
  )
  const chips: [Fl, string][] = [
    ['all', 'Everything'],
    ['mine', 'I played'],
    ['won', 'I won'],
    ['lost', 'I lost'],
    ['jay', 'With Jay'],
  ]
  return (
    <Page
      tab="matches"
      squad
      sky="chalk"
      actions={<Actions />}
      over={over}
      aside={wide && !none ? open : undefined}
    >
      <div className="row between wrap" style={{ gap: 12 }}>
        <h1 className="scene">
          {none ? t('Never happened.') : is === 'review' ? t('One still to agree.') : t(TALLY[f][1])}
        </h1>
        {room && p === 'web' && (
          <Btn soft size="sm" icon={Upload} to="nights/import">
            {t('Bring in old results')}
          </Btn>
        )}
      </div>
      {seg}
      <div className="row g8">
        <div className="grow">
          <Field
            icon={Search}
            ph={t('A name, a club, a score')}
            value={none ? 'Ruby and Finn 6–0' : undefined}
            focus={none}
            end={wide && p === 'web' ? <Kbd>/</Kbd> : undefined}
          />
        </div>
        <IconBtn icon={SlidersHorizontal} label={t('More filters')} to="nights/filter" />
      </div>
      {!none && (
        <div className="chips">
          {chips.map(([k, l]) => (
            <Chip key={k} on={f === k} onClick={() => set(k)}>
              {t(l)}
            </Chip>
          ))}
        </div>
      )}
      {none && (
        <Empty
          title={t('No match for that.')}
          act={
            <Btn soft to="matches/results" style={{ maxWidth: 320 }}>
              {t('Clear the search')}
            </Btn>
          }
        >
          {t('Ruby and Finn have played together twice, and neither was 6–0.')}
        </Empty>
      )}
      {is === 'review' && (
        <Panel tone="lime" gap={12}>
          <div className="row between">
            <b>{t('Thursday 7 January')}</b>
            <b className="small">{t('Two of four agree')}</b>
          </div>
          <Sets teams={NIGHT.teams} sets={NIGHT.sets} sm size={28} />
          <Btn to="match">{t('Check it')}</Btn>
        </Panel>
      )}
      {months.map(([m, x]) => {
        const w = x.filter((y) => y.me === 'W').length,
          l = x.filter((y) => y.me === 'L').length
        return (
          <section key={m} className="group">
            <div className="row between" style={{ padding: '6px 4px 0', alignItems: 'baseline' }}>
              <h2 className="title">{t(m)}</h2>
              <span className="small q">
                {l === 0 && w === x.length
                  ? t('{0} matches, all yours', x.length)
                  : t('You won {0}, lost {1}', w, l)}
              </span>
            </div>
            <Rows>{x.map(line)}</Rows>
          </section>
        )
      })}
      {!none && (
        <>
          <span
            ref={(e) => {
              if (is === 'older') e?.scrollIntoView({ block: 'center' })
            }}
          />
          <Btn
            soft
            busy={is === 'older'}
            icon={History}
            to="matches/results#older"
            style={{ maxWidth: 420 }}
          >
            {is === 'older' ? t('Fetching October') : t('Show October')}
          </Btn>
          <p className="small q">{t('Showing {0} of {1}', hit.length, TALLY[f][0])}</p>
        </>
      )}
    </Page>
  )
}
const Choose = ({ l, of, on = 0 }: { l: string; of: string[]; on?: number }) => {
  const t = useT(),
    [v, set] = useState(on)
  return (
    <div className="col g8">
      <b>{t(l)}</b>
      <div className="chips wrap">
        {of.map((x, i) => (
          <Chip key={x} on={v === i} onClick={() => set(i)}>
            {t(x)}
          </Chip>
        ))}
      </div>
    </div>
  )
}
const Filter = () => {
  const t = useT(),
    { s } = useApp(),
    [who, pick] = useState<Name[]>(['jay'])
  return (
    <Results
      over={
        <Sheet
          side={s !== 'phone'}
          full
          title={t('Find a match')}
          foot={
            <>
              <Btn to="matches/results">
                {who.length === 1 && who[0] === 'jay' ? t('Show 61 matches') : t('Show them')}
              </Btn>
              <Btn soft to="matches/results">
                {t('Clear them all')}
              </Btn>
            </>
          }
        >
          <div className="col g8">
            <b>{t('Who played')}</b>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8 }}>
              {SQUAD.map((w) => {
                const on = who.includes(w)
                return (
                  <button
                    type="button"
                    key={w}
                    aria-pressed={on}
                    onClick={() => pick(on ? who.filter((x) => x !== w) : [...who, w])}
                    className="col"
                    style={{
                      alignItems: 'center',
                      gap: 6,
                      padding: '10px 4px',
                      borderRadius: 18,
                      background: on ? 'var(--lime)' : 'var(--raise)',
                      color: on ? 'var(--night)' : 'inherit',
                    }}
                  >
                    <Coin who={w} size={40} />
                    <b
                      className="small cut"
                      style={{
                        maxWidth: '100%',
                        fontSize: letters(n(w)).length > 8 ? 'calc(12px * var(--ts))' : undefined,
                      }}
                    >
                      {w === ME ? t('You') : n(w)}
                    </b>
                  </button>
                )
              })}
            </div>
          </div>
          <Choose l="When" of={['Any time', '2026', '2027', 'Last 30 days']} />
          <Choose l="Where" of={['Anywhere', 'Riverside Padel', 'Harbour Padel']} />
          <Choose l="Score" of={['Agreed', 'Still to agree', 'Brought in from before']} />
          <Choose l="Order" of={['Newest first', 'Oldest first']} />
        </Sheet>
      }
    />
  )
}

/* ---------- matches from before the app (web) */
function PastResult({ is = 'who' }: { is?: 'who' | 'score' }) {
  const { s } = useApp(),
    t = useT(),
    room = s !== 'phone',
    [four, put] = useState<(Name | null)[]>(['maya', 'jay', 'finn', is === 'who' ? null : 'zoe']),
    [sets, edit] = useState<(number | null)[][]>(
      is === 'who'
        ? [
            [null, null],
            [null, null],
            [null, null],
          ]
        : [
            [6, 4],
            [3, 6],
            [null, null],
          ],
    ),
    [at, go] = useState<[number, number]>([is === 'who' ? 0 : 2, 0]),
    full =
      four.every(Boolean) &&
      sets[1].every((x) => x !== null) &&
      sets[2][0] !== null &&
      sets[2][1] !== null
  const key = (k: number) => {
    edit(sets.map((x, i) => (i === at[0] ? x.map((y, j) => (j === at[1] ? k : y)) : x)))
    go(at[1] ? [Math.min(2, at[0] + 1), 0] : [at[0], 1])
  }
  return (
    <Page
      back="matches/results"
      sky="page"
      nav={room}
      tab="matches"
      title={t('Add a past result')}
      dock={
        <Btn size="lg" notReady={!full} to="matches/results">
          {t('Add it to the league')}
        </Btn>
      }
    >
      <div className="stage">
        <h1 className="scene">{four.every(Boolean) ? t('And the score?') : t('Who played?')}</h1>
        <p className="lead">{t('It counts straight away, so check it with somebody who was there.')}</p>
      </div>
      <div className={room ? 'cols' : 'col g16'}>
        <div className="col g16">
          <Court view="side" people={seats(four)} coin={2.1} />
          <div
            style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: '10px 4px' }}
          >
            {SQUAD.map((w) => {
              const on = four.includes(w),
                i = four.indexOf(null)
              return (
                <button
                  type="button"
                  key={w}
                  aria-pressed={on}
                  onClick={() =>
                    put(
                      on
                        ? four.map((x) => (x === w ? null : x))
                        : i < 0
                          ? four
                          : four.map((x, j) => (j === i ? w : x)),
                    )
                  }
                  className="col"
                  style={{ alignItems: 'center', gap: 5, minHeight: 58, opacity: on ? 0.4 : 1 }}
                >
                  <Coin who={w} size={34} />
                  <span className="cut" style={{ fontSize: 13, fontWeight: 700, maxWidth: '100%' }}>
                    {n(w)}
                  </span>
                </button>
              )
            })}
          </div>
          <Rows>
            <Row
              icon={CalendarClock}
              title={t('Saturday 21 February 2026, 11:00')}
              note={t('90 minutes, UK time')}
              to="match/when"
            />
            <Row icon={MapPin} title="Harbour Padel" note={t('Court not known')} to="match/when" />
          </Rows>
        </div>
        <div className="col g16" style={!room && four.every(Boolean) ? { order: -1 } : undefined}>
          <Panel gap={14}>
            {[0, 1].map((i) => (
              <div className="row between" key={i}>
                <Pair who={four.slice(i * 2, i * 2 + 2).filter(Boolean) as Name[]} />
                <span className="row" style={{ gap: 6 }}>
                  {sets.map((x, j) => (
                    <button
                      type="button"
                      key={j}
                      className={
                        'cell ' + (x[i] !== null && x[1 - i] !== null && x[i]! > x[1 - i]! ? 'w' : 'l')
                      }
                      onClick={() => go([j, i])}
                      aria-label={t('Set {0}', j + 1)}
                      style={{
                        textAlign: 'center',
                        boxShadow: at[0] === j && at[1] === i ? '0 0 0 2.5px var(--link)' : undefined,
                      }}
                    >
                      {x[i] ?? ''}
                    </button>
                  ))}
                </span>
              </div>
            ))}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8,1fr)', gap: 5 }}>
              {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => key(k)}
                  style={{
                    minHeight: 52,
                    borderRadius: 13,
                    display: 'grid',
                    placeItems: 'center',
                    background: 'var(--raise)',
                    ...anton(24),
                  }}
                >
                  {k}
                </button>
              ))}
            </div>
            <Rows bare>
              <Row
                title={t('Ran out of time')}
                note={t('The last set didn’t finish')}
                end={<Switch label={t('Ran out of time')} />}
              />
            </Rows>
          </Panel>
          <Rows>
            <Row
              icon={Upload}
              title={t('Got more than one?')}
              note={t('Bring in a whole spreadsheet')}
              to="nights/import"
            />
          </Rows>
        </div>
      </div>
    </Page>
  )
}
type Old = {
  r: number
  d: string
  a: string
  b: string
  s: string
  bad?: string
  fix?: string
  dup?: boolean
}
const OLD: Old[] = [
  { r: 2, d: '10 Jan 2026', a: 'Maya & Finn', b: 'Jay & Ruby', s: '6–4 6–2' },
  {
    r: 3,
    d: '17 Jan 2026',
    a: 'Jay & Zo',
    b: 'Liv & Max',
    s: '6–3 7–5',
    bad: 'Who’s “Zo”?',
    fix: 'Jay & Zoe',
  },
  { r: 4, d: '24 Jan 2026', a: 'Finn & Zoe', b: 'Maya & Nico', s: '4–6 6–3 10–8' },
  {
    r: 5,
    d: '31 Jan 2026',
    a: 'Maya & Jay',
    b: 'Finn & Liv',
    s: '6–0 9–8',
    bad: '9–8 isn’t a set score',
  },
  { r: 6, d: '7 Feb 2026', a: 'Ruby & Max', b: 'Zoe & Jay', s: '3–6 2–6' },
  { r: 7, d: '7 Feb 2026', a: 'Ruby & Max', b: 'Zoe & Jay', s: '3–6 2–6', dup: true },
  { r: 8, d: '14 Feb 2026', a: 'Maya & Liv', b: 'Finn & Jay', s: '7–6 6–4' },
]
function Import({
  is = 'start',
}: {
  is?: 'start' | 'check' | 'ready' | 'unreadable' | 'cover' | 'done'
}) {
  const { s } = useApp(),
    t = useT(),
    room = s !== 'phone',
    ready = is === 'ready' || is === 'cover',
    rows = ready ? OLD.filter((x) => !x.dup) : OLD
  if (is === 'done')
    return (
      <Page
        close
        sky="lime"
        nav={false}
        dock={
          <>
            <Btn size="lg" to="stats">
              {t('See what it did')}
            </Btn>
            <Btn soft to="matches/results">
              {t('Look through them')}
            </Btn>
          </>
        }
      >
        <div className="stage">
          <h1 className="scene">{t('Six more for the record.')}</h1>
          <p className="lead">
            {t('{0} matches now, back to {1}.', 102, '10 January 2026')}{' '}
            {t('Past Cups stay as they were. The rest order may change.')}
          </p>
        </div>
        <Panel style={{ maxWidth: 720 }}>
          <div className="grid3">
            <Stat label={t('Brought in')} value="6" />
            <Stat label={t('Skipped')} value="1" note={t('A repeat')} />
            <Stat label={t('In total')} value="102" />
          </div>
        </Panel>
      </Page>
    )
  if (is === 'start' || is === 'unreadable')
    return (
      <Page
        back="matches/results"
        sky="page"
        nav={room}
        tab="matches"
        title={t('Bring in old results')}
        dock={
          <>
            <Btn size="lg" icon={Upload} to="nights/import#check">
              {t('Choose a file')}
            </Btn>
            <Btn soft icon={Download}>
              {t('Get the template')}
            </Btn>
          </>
        }
      >
        <div className="stage">
          <h1 className="scene">
            {is === 'start' ? t('Got it all in a spreadsheet?') : t('That isn’t a spreadsheet.')}
          </h1>
          <p className="lead">
            {is === 'start'
              ? t('Bring it in. Nothing counts until you’ve looked it over.')
              : t('holiday.pdf can’t be read. Save the sheet as a CSV and try that.')}
          </p>
        </div>
        <div className={room ? 'cols' : 'col g16'}>
          <Panel
            tint
            style={{
              minHeight: 190,
              justifyContent: 'center',
              alignItems: 'center',
              border: '2.5px dashed var(--edge)',
              textAlign: 'center',
            }}
          >
            <Upload size={30} strokeWidth={2.2} />
            <b className="h">{room ? t('Drop it here') : t('Or paste the rows')}</b>
            <span className="small">
              {t('CSV from Excel, Numbers or Sheets. Up to 100 matches at a time')}
            </span>
          </Panel>
          <Group
            title={t('One row a match')}
            note={t('Day first, then month. Commas or semicolons, both work.')}
          >
            <div
              data-wide-ok
              style={{ overflowX: 'auto', borderRadius: 20, background: 'var(--panel)', padding: 14 }}
            >
              <table
                data-wide-ok
                style={{
                  borderSpacing: '14px 6px',
                  fontSize: 14,
                  whiteSpace: 'nowrap',
                  textAlign: 'left',
                }}
              >
                <tbody>
                  <tr>
                    {['Date', 'Time', 'Player A1', 'Player A2', 'Player B1', 'Player B2', 'Score'].map(
                      (x) => (
                        <th key={x}>{x}</th>
                      ),
                    )}
                  </tr>
                  <tr>
                    {['10/01/2026', '11:00', 'Maya', 'Finn', 'Jay', 'Ruby', '6-4 6-2'].map((x, i) => (
                      <td key={i}>{x}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </Group>
        </div>
        <Rows>
          <Row icon={Pencil} title={t('Only got one?')} note={t('Add it by hand')} to="nights/past" />
        </Rows>
      </Page>
    )
  return (
    <Page
      back="nights/import"
      sky="page"
      nav={room}
      tab="matches"
      title="old-results.csv"
      dock={
        is === 'cover' ? (
          <Btn size="lg" to="pass">
            {t('See your pass')}
          </Btn>
        ) : ready ? (
          <Btn size="lg" to="nights/import#done">
            {t('Bring in 6 matches')}
          </Btn>
        ) : (
          <Btn size="lg" notReady to="nights/import#ready">
            {t('Two to fix first')}
          </Btn>
        )
      }
    >
      <div className="stage">
        <h1 className="scene">
          {is === 'cover'
            ? t('Six ready. Not all covered.')
            : ready
              ? t('Six ready to go.')
              : t('Seven found. Two need a look.')}
        </h1>
        <p className="lead">
          {is === 'cover'
            ? t(
                'Everyone in these matches needs a pass before they can be saved. Six of the eight are covered.',
              )
            : ready
              ? t('They’ll count in the league straight away.')
              : t('Fix them here. Your file stays as it is.')}
        </p>
      </div>
      {is === 'cover' && (
        <Panel gap={12}>
          <div
            style={{ display: 'grid', gridTemplateColumns: 'repeat(8,1fr)', gap: 5 }}
            role="img"
            aria-label={t('Six of eight covered')}
          >
            {Array.from({ length: 8 }, (_, i) => (
              <i
                key={i}
                style={{
                  height: 16,
                  borderRadius: 6,
                  background: i < 6 ? 'var(--good)' : 'var(--raise)',
                }}
              />
            ))}
          </div>
          <span className="small q">{t('Your own pass is fine.')}</span>
        </Panel>
      )}
      <div className={room && !ready ? 'cols wide-left' : 'col'}>
        <Rows>
          {rows.map((x) => (
            <div key={x.r} className="r" style={{ flexWrap: 'wrap' }}>
              <span style={{ width: 22, color: 'var(--on-2)', fontWeight: 700 }} className="tab">
                {x.r}
              </span>
              <span className="t">
                <b>
                  {ready && x.fix ? x.fix : x.a} v {x.b}
                </b>
                <small>
                  {x.d}, {ready && x.r === 5 ? '6–0 7–6' : x.s}
                </small>
              </span>
              {x.dup ? (
                <Tag>{t('Repeat, skipped')}</Tag>
              ) : x.bad && !ready ? null : (
                <Check
                  size={20}
                  strokeWidth={3.2}
                  style={{ color: 'var(--good)' }}
                  aria-label={t('Fine')}
                />
              )}
              {x.bad && !ready && (
                <div
                  className="row wrap"
                  style={{
                    width: '100%',
                    gap: 8,
                    padding: '10px 12px',
                    borderRadius: 16,
                    background: 'var(--raise)',
                  }}
                >
                  <CircleAlert size={19} strokeWidth={2.4} style={{ color: 'var(--bad)' }} />
                  <b className="grow" style={{ minWidth: 130 }}>
                    {t(x.bad)}
                  </b>
                  {x.fix ? (
                    <>
                      <Mini style={{ background: 'var(--panel)' }} to="nights/import#ready">
                        {t('It’s Zoe')}
                      </Mini>
                      <Text>{t('Someone else')}</Text>
                    </>
                  ) : (
                    <>
                      <Mini style={{ background: 'var(--panel)' }}>{t('Fix the score')}</Mini>
                      <Text>{t('Leave it out')}</Text>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </Rows>
        {room && !ready && (
          <Group title={t('What it read')}>
            <Rows>
              <Row
                icon={FileText}
                title={t('Seven rows, semicolons')}
                note={t('Dates read day first: 10 January, not 1 October')}
              />
              <Row icon={Check} title={t('Four fine, one repeat')} note={t('The repeat gets skipped')} />
            </Rows>
          </Group>
        )}
      </div>
    </Page>
  )
}

/* ---------- after your very first yes (browser only) */
function Replied({ is = 'alerts' }: { is?: 'alerts' | 'phrase' | 'iphone' | 'android' }) {
  const { s } = useApp(),
    t = useT(),
    [v, pick] = useState('Vamos'),
    step = (k: number, x: string) => (
      <Row
        key={k}
        lead={
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 11,
              display: 'grid',
              placeItems: 'center',
              background: 'var(--raise)',
              ...anton(19),
            }}
          >
            {k}
          </span>
        }
        title={t(x)}
      />
    )
  return (
    <Page
      tab="home"
      squad
      sky="lilac"
      actions={<Actions count={0} />}
      over={
        <Sheet
          title={
            is === 'alerts'
              ? t('You’re in for Thursday')
              : is === 'phrase'
                ? t('What do you shout?')
                : t('Put it with your other apps')
          }
          foot={
            is === 'alerts' ? (
              <>
                <Btn icon={Bell} to="alerts">
                  {t('Tell me when things change')}
                </Btn>
                <Btn soft to="nights/replied#phrase">
                  {t('Not now')}
                </Btn>
              </>
            ) : is === 'phrase' ? (
              <>
                <Btn to="home#in">{t('That’s mine')}</Btn>
                <Btn soft to="home#in">
                  {t('Skip')}
                </Btn>
              </>
            ) : (
              <Btn to="home#in">{t('Done')}</Btn>
            )
          }
        >
          {is === 'alerts' && (
            <>
              <p className="lead">
                {t('Want to know if the time moves or the teams come out? Chat never sends alerts.')}
              </p>
              <Rows bare>
                <Row
                  icon={Smartphone}
                  title={t('Put it on your home screen')}
                  note={t('Opens like an app. Needed for alerts on iPhone')}
                  to="nights/replied#iphone"
                />
              </Rows>
            </>
          )}
          {is === 'phrase' && (
            <>
              <p className="lead">
                {t('It pops up next to you in the draw. Ten letters, two words at most.')}
              </p>
              <div className="chips wrap">
                {['Vamos', 'My point', 'Off glass', 'Mine'].map((x) => (
                  <Chip key={x} on={v === x} onClick={() => pick(x)}>
                    {x}
                  </Chip>
                ))}
              </div>
              <Court view="side" people={[{ who: 'maya', x: 0, z: 0, say: v }]} coin={2.6} />
            </>
          )}
          {is === 'iphone' && (
            <>
              <p className="lead">{t('Three presses in Safari, then it’s there for good.')}</p>
              <Rows bare>
                {['Press Share at the bottom of Safari', 'Choose Add to Home Screen', 'Press Add'].map(
                  (x, i) => step(i + 1, x),
                )}
              </Rows>
            </>
          )}
          {is === 'android' && (
            <>
              <p className="lead">{t('Two presses in Chrome, then it’s there for good.')}</p>
              <Rows bare>
                {['Open the menu at the top right', 'Choose Add to Home screen'].map((x, i) =>
                  step(i + 1, x),
                )}
              </Rows>
            </>
          )}
        </Sheet>
      }
    >
      <h1 className="scene">{t('That’s four.')}</h1>
      <Court
        view={s === 'phone' ? 'side' : 'corner'}
        people={seats(['maya', 'finn', 'jay', 'zoe'])}
        coin={2}
        style={{ maxWidth: 760 }}
      />
    </Page>
  )
}

const st = (o: Record<string, string>, reg: Record<string, string[]> = {}) =>
  Object.entries(o).map(([id, name]) => ({ id, name, params: { is: id }, reg: reg[id] }))
const ev = (id: string, device = 'iphone', theme: 'dark' | 'light' = 'dark') => ({ device, theme, id })
export default {
  screens: [
    {
      id: 'home',
      title: 'Home',
      section: 'Home',
      kind: 'page',
      status: 'changed',
      states: [
        ...st({
          open: 'You haven’t replied',
          in: 'Four are in',
          five: 'Five for four places',
          teams: 'Teams are out',
          tonight: 'Match day',
          score: 'It’s finished',
          check: 'Agree the score',
          won: 'You won',
          lost: 'You lost',
          quiet: 'Nothing booked',
          busy: 'Several things waiting',
          asking: 'Somebody’s asking which nights',
          works: 'A night works for four',
          champion: 'The Cup’s been won',
          between: 'Nothing to do today',
          offline: 'No signal',
          lag: 'Catching up',
          demo: 'Demo',
        }),
        { id: 'large', name: 'Large text', params: { is: 'large' } },
        { id: 'sideways', name: 'Phone on its side', params: { is: 'sideways' } },
      ],
      render: (p) =>
        p.is === 'large' ? <Large /> : p.is === 'sideways' ? <Sideways /> : <Home {...p} />,
      why: 'Home is the next game, and the one button under it does the next thing. Everything else anyone is waiting on you for sits below in one list that always looks the same, and most of it can be answered without leaving the page.',
      build: {
        all: 'Hero: pick one state from the match record, in this order: score to agree, score missing, match day, teams out, a Cup just won, more than four in, four in, no reply from you, a night four can do, a poll you haven’t answered, no match. A finished Cup leads for a week or until the next match is booked. While a draw’s still sealed for this person, say the teams are out and never who’s with who. Your turn list: one component on every platform. Sort by deadline first (score review, reserve offer), then things that block somebody else (join request), then replies and polls, newest first, then setup. Never show the hero’s own job twice. Replies are yes or no: the server has no maybe. League arrows compare two saved rankings, so say over how many matches. Between games, choose one true, level or lopsided pair from the head-to-head record and change it daily. No provisional rank (under 5 matches) and no zero counters in a new squad. Unread counts live on the bell; tab counts are only for things that need you.',
        web: 'Home.tsx: one YourTurn component replaces the approval card, score strip, join banner and reply buttons. Desktop: sidebar, content in two columns, chat as a third pane from 1,180 px. Keys 1 to 5 change tab. Keep scroll position per tab in history state.',
      },
      motion: ['Drop in', 'Say yes', 'Paint the score'],
    },
    {
      id: 'nights/rotation',
      title: 'Who’s next for a rest',
      section: 'Home',
      kind: 'sheet',
      status: 'changed',
      render: () => <Rotation />,
      why: 'The old list showed a count and left you to work it out. This one is in the order the draw will use, says who is next, and explains a tie in one sentence.',
      build: {
        all: 'Same order as shared/rotation.ts: most matches since a rest first, then who rested longest ago, then most played. Mark who is in for the next match. A “can’t” is never a rest, and a match somebody missed doesn’t count, so never write it as “in a row”. When a Cup’s on, its equal turns come first. If that changes who rests, say so in one line, like “Alba joined after the Cup started”. Never “due a rest” for somebody on 0.',
        web: 'Route-backed side sheet. Focus moves to the title and returns to the panel that opened it.',
      },
    },

    {
      id: 'matches',
      title: 'Matches: coming up',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      states: st({ open: 'Four nights on the go', busy: 'One to settle' }),
      render: (p) => <Matches {...p} />,
      why: 'Every night is a ticket, and the colour says where it’s up to: orange looking for a date, lilac taking replies, pink too many of you, violet Cup, lime a score to agree. You can answer from the ticket.',
      build: {
        all: 'Order: scores to settle, then by date. One ticket component for a poll, a single question, a booking and a Cup night. Colour comes from status and always travels with words. Yes and no work from the ticket.',
        web: 'Home.tsx CalendarPage: tickets on the left, the chosen night on the right from 1,180 px. Arrow keys move through tickets, Enter opens.',
      },
    },
    {
      id: 'matches/results',
      title: 'Matches: results',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      states: st({
        all: 'Everything',
        won: 'The ones you won',
        review: 'One still to agree',
        nothing: 'Nothing found',
        older: 'Fetching more',
      }),
      render: (p) => <Results {...p} />,
      why: 'Results start near the top instead of below four menus. Five fit on a phone screen, grouped by month, with the winners in bold and your own win or loss at the end of the line.',
      build: {
        all: 'Chips cover the common questions. Everything else is in the filter sheet, with a count on its button. Months are headings that stick. Load the next 24 on scroll, with the button as the visible fallback. Come back to the same row and filters. Mark brought-in results in the detail, not the list.',
        web: 'history.ts and Home.tsx. Filters go in the URL. / jumps to search, up and down move the selection, and the result opens beside the list.',
      },
    },
    {
      id: 'nights/filter',
      title: 'Find a match',
      section: 'Nights',
      kind: 'sheet',
      status: 'changed',
      render: () => <Filter />,
      why: 'Four dropdowns became one sheet, with faces for people and the number of matches on the button before you press it.',
      build: {
        all: 'The count updates as you choose. Two or more people means matches with all of them. Clear puts everything back.',
        web: 'Side sheet on wide screens. Same query parameters as the page.',
      },
    },

    {
      id: 'poll/new',
      title: 'Find a night',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      states: st({
        week: 'Next seven days',
        mine: 'With your times',
        today: 'Just today',
        same: 'Somebody’s already asking',
        full: 'Eight polls open',
        sent: 'Asked',
      }),
      render: (p) => <NewPoll {...p} />,
      why: 'Two presses from Home: Find a night, Ask everyone. Seven days are already chosen, and you can slide across the calendar for anything else.',
      build: {
        all: 'Default tomorrow to seven days on. Range 1 to 31 days, never in the past. More than a week shows one week at a time in the grid below. Check for a duplicate range and the limit of eight open polls (range polls and single questions together) as the dates change, before anything is sent. Your own times are optional and sent with the poll. Two choices never cover the same dates. If they would, keep the first and leave the other out.',
        web: 'NewPoll in FindGame.tsx. Arrow keys move, Shift with arrows extends the range.',
      },
      motion: ['Drop in'],
    },
    {
      id: 'poll',
      title: 'The poll',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      states: st({
        paint: 'When are you free?',
        painted: 'You make it four',
        saved: 'Sent',
        none: 'None of these work',
        best: 'Best times',
        short: 'Nobody at four yet',
        stale: 'Changed on another phone',
        closed: 'Closed',
      }),
      render: (p) => <Poll {...p} />,
      why: 'Every time is a small court with four places, and your friends are already standing in theirs, so you can see that Tuesday needs one more before you’ve pressed anything. Slide your thumb and your face drops in. On a big screen the whole squad is on one grid and the piles rise over the net.',
      build: {
        all: 'Three different answers, never merged: no reply, some times, none of these work. Painting changes nothing on the server until Send, and the headline updates from your unsent times plus everyone’s saved ones, so say “send it”. First cell touched sets add or rub out for the whole sweep. Press a day or a part of the day for all of it. Rank by count, then times that include you, then date. A stale save is refused: show the newest answer and keep the page. The author is told once, when a time first reaches four.',
        web: 'FindGame.tsx. Pointer events with touch-action none on the grid. From 1,100 px show the squad grid: role grid, one tab stop, arrows move, Space paints, Shift with an arrow sweeps, E evenings, W weekend. Below that, the phone grid with best times beside it from 760 px.',
      },
      motion: ['Drop in', 'Hop', 'Ball lands'],
    },
    {
      id: 'poll/book',
      title: 'The night that won',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      states: st({
        ready: 'Ready to send',
        wrong: 'Not the evening',
        clash: 'Already added',
        sending: 'Sending',
      }),
      render: (p) => <PollBook {...p} />,
      why: 'The day and the place are already filled in, so it’s one time and one press. If the time drifts out of the evening people voted for, it says so there and then.',
      build: {
        all: 'Only the author or organiser. Only a time with four or more, on that date and in that part of the day. Suggest 09:00, 14:00 or 19:00, then the time last used at that venue. The tick is required. Saving closes the poll and asks for fresh replies.',
        web: 'WindowBooking in Booking.tsx. Up and down change the time by 30 minutes.',
      },
    },
    {
      id: 'poll/close',
      title: 'Close a poll',
      section: 'Nights',
      kind: 'dialog',
      status: 'existing',
      render: () => <ClosePoll />,
      why: 'Says how many answers go with it, and that nothing gets booked.',
      build: { all: 'Author or organiser only.', web: 'Decision.tsx. Focus starts on Keep it open.' },
    },

    {
      id: 'ask/new',
      title: 'Ask about one time',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      render: () => <AskNew />,
      why: 'The question you’re about to send is the headline, and it changes as you pick.',
      build: {
        all: 'One future time, no court. I can is off to start. If chosen, send a separate yes after creating the question. If the reply fails, keep the question and offer to retry just the reply. It closes itself at the start time. Counts towards the eight open polls.',
        web: 'ask route in Booking.tsx.',
      },
    },
    {
      id: 'ask',
      title: 'Who’s free?',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      states: st({
        open: 'Zoe’s asking',
        four: 'Four can',
        yours: 'You asked and can play',
        sent: 'Asked without a reply',
        gone: 'It passed',
      }),
      render: (p) => <Ask {...p} />,
      why: 'The people who can are standing on the court, and the gaps are the point. Same picture as a real match, so it’s obvious what’s missing.',
      build: {
        all: 'Yes or no, changeable until the start. Show who hasn’t said separately from who can’t. Only explicit replies count, including the author’s. The author and organiser can add a real booking with any number of replies. At four, We’ve booked it becomes the main action. Reaching four does not lock or book anything.',
        web: 'Availability.tsx.',
      },
      motion: ['Drop in'],
    },
    {
      id: 'ask/book',
      title: 'Turn it into a booking',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      render: () => <AskBook />,
      why: 'It keeps the day and time you asked about and only wants the court.',
      build: {
        all: 'Author or organiser. The time can shift, but everyone is asked again whatever happens. Tick required.',
        web: 'Booking.tsx with the question’s id.',
      },
    },
    {
      id: 'ask/close',
      title: 'Close the question',
      section: 'Nights',
      kind: 'dialog',
      status: 'existing',
      render: () => <AskClose />,
      why: 'Same dialog as a poll: what goes, and what doesn’t happen.',
      build: { all: 'Author or organiser only. No booking and no change to rotation.' },
    },

    {
      id: 'match/new',
      title: 'Add a booking',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      states: st({
        start: 'Start',
        read: 'Read from a message',
        guess: 'The club isn’t named',
        odd: 'The day doesn’t match',
        link: 'Only a link',
        typed: 'Typed in',
        two: 'Two courts',
        clash: 'Already added',
        past: 'It’s in the past',
        leaving: 'Leaving halfway',
        saved: 'Everyone’s asked',
      }),
      render: (p) => <AddMatch {...p} />,
      why: 'Paste is the big button, not a folded panel. The words it understood light up, and each one lands on the ticket in the same colour, so checking takes a second. Two presses when the message is a good one.',
      build: {
        all: 'Use shared/import.ts and return the matched ranges with the values, so the highlight is exact. New: compare the weekday with the date and ask when they disagree. Names in the text are crossed out and never become replies. A bare link only fills the link. Year is assumed to be the next one that fits. Duplicate means the same reference, or same start, place and court. At the same time and club, explain how to give each court a different name. If the first booking has no court, name that one first. A squad with room for eight can add two differently named courts early. Eight yeses are needed to pick teams. Friendlies only. Only mark what’s really in the message. Anything filled in from your usual place says “Our guess” and needs a yes before it’s sent. Never offer the same place and court twice.',
        web: 'Booking.tsx. Cmd or Ctrl V anywhere on the page fills it. Firefox without clipboard access gets a focused text box.',
      },
      motion: ['Ticket lands'],
    },
    {
      id: 'match/shot',
      title: 'Read a screenshot',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      only: ['ios', 'android'],
      states: st({ reading: 'Reading', read: 'Read', lost: 'Couldn’t read it' }),
      render: (p) => <ShotRead {...p} />,
      why: 'It shows what it found in your own picture, then says plainly which part it guessed.',
      build: {
        all: 'On the device only, and the picture isn’t kept. One clear time range or nothing. Year and place always need a check. The system photo picker comes first and needs no permission.',
      },
    },
    {
      id: 'match/file',
      title: 'A calendar file',
      section: 'Nights',
      kind: 'page',
      status: 'existing',
      only: ['web'],
      states: st({ read: 'One booking', many: 'Too many events', big: 'Too big' }),
      render: (p) => <FileRead {...p} />,
      why: 'Each refusal says what was in the file and what to do instead.',
      build: {
        all: 'One event, up to 250 KB. A copy, never a subscription.',
        web: 'Booking.tsx. Accept a drop anywhere on the page as well as the file button.',
      },
    },
    {
      id: 'match/when',
      title: 'Day and time',
      section: 'Nights',
      kind: 'sheet',
      status: 'changed',
      states: st({ pick: 'Pick', gap: 'A time that doesn’t exist', twice: 'A time that happens twice' }),
      render: (p) => <Picker {...p} />,
      why: 'The clock changes are explained in words somebody would use, with the two real choices.',
      build: {
        all: 'Times are in the squad’s zone. Store the offset the person picked. Nothing earlier than now, except in a past result.',
        web: 'TimeZone.tsx. Native date and time inputs stay underneath for keyboards and screen readers.',
      },
    },
    {
      id: 'match/edit',
      title: 'Change a booking',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      states: st({
        edit: 'Open',
        moved: 'A new time',
        clash: 'Court’s taken',
        locked: 'Fixed time, editable details',
      }),
      render: (p) => <Edit {...p} />,
      why: 'Moving a match wipes everyone’s replies. That used to be a surprise. Now you see the faces and the number before you press.',
      build: {
        all: 'Organiser or booker before the start. Locking the four fixes the start, but place, court and link can still change on a single booking. Only moving the start clears replies. A Cup move stays with the organiser and keeps its draw.',
        web: 'Booking.tsx in edit mode.',
      },
    },
    {
      id: 'match/cancel',
      title: 'Cancel a match',
      section: 'Nights',
      kind: 'dialog',
      status: 'changed',
      render: () => <Cancel />,
      why: 'The dangerous button is red, not lime, and it says the court still needs cancelling with the club.',
      build: {
        all: 'Organiser, or whoever added it before the four are picked and with no score. Cup nights: organiser only.',
        web: 'Decision.tsx.',
      },
    },
    {
      id: 'nights/cup',
      title: 'Add a Cup night',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      states: st({ new: 'A new one', move: 'Moving one', friendly: 'It can’t count' }),
      render: (p) => <CupNight {...p} />,
      why: 'Shows how many of their four each person has played, so the organiser can see why a line-up counts or doesn’t.',
      build: {
        all: 'The organiser sees the shortcut. Book as usual on one court. It counts only when an eligible four is picked for the Cup. The organiser, booker or anyone who is in can do that. Only the organiser can move a Cup night. Moving it keeps its draw. Show confirmed appearances separately from places held by a draw. If a fair four is impossible, offer a friendly or a return to match replies. Only the player can change their own reply.',
        web: 'CupDecisions.tsx and Booking.tsx.',
      },
    },
    {
      id: 'nights/again',
      title: 'Same time next week',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      render: () => <Again />,
      why: 'One press from the result. The ticket shows what carries over and leaves the court blank, because it does.',
      build: {
        all: 'From a confirmed result. Copies weekday, time, length and venue. Never the court, link, replies or teams. Runs the duplicate check.',
        web: 'Booking.tsx from Match.tsx.',
      },
      motion: ['Ticket lands'],
    },
    {
      id: 'nights/past',
      title: 'Add a past result',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      only: ['web'],
      states: st({ who: 'Who played', score: 'The score' }),
      render: (p) => <PastResult {...p} />,
      why: 'Put four people on a court instead of filling in four dropdowns.',
      build: {
        all: 'Organiser, or anyone if the organiser allows it. Four different current players. It’s confirmed at once.',
        web: 'MatchLineup.tsx and Booking.tsx. Reuse the score editor’s checks.',
      },
    },
    {
      id: 'nights/import',
      title: 'Bring in old results',
      section: 'Nights',
      kind: 'page',
      status: 'changed',
      only: ['web'],
      states: st({
        start: 'Start',
        check: 'Two to fix',
        ready: 'Ready',
        unreadable: 'Wrong kind of file',
        cover: 'Passes missing',
        done: 'Done',
      }),
      render: (p) => <Import {...p} />,
      why: 'Problems are fixed on the row they’re on. Before, one bad score meant editing the text and starting again.',
      build: {
        all: 'Up to 100 rows. Nothing is saved until the last button. A repeat is skipped and shown. Imports can affect the rest order, never past Cups. Show a coverage count only where supplied, never expose individual passes.',
        web: 'HistoryPage in Booking.tsx, with shared/csv.ts. New: return every row error at once with its row number, and offer the closest nickname.',
      },
    },
    {
      id: 'nights/replied',
      title: 'After your first yes',
      section: 'Home',
      kind: 'sheet',
      status: 'changed',
      only: ['web'],
      states: st({
        alerts: 'Alerts',
        phrase: 'A catchphrase',
        iphone: 'Home screen on iPhone',
        android: 'Home screen on Android',
      }),
      render: (p) => <Replied {...p} />,
      why: 'One question at a time, once, straight after you’ve said yes. The browser only asks for permission if you press the button.',
      build: {
        all: 'Shown once per device after the first reply. Not now is remembered.',
        web: 'AfterReply.tsx. Detect the browser and show only its steps. Use the install prompt on Android when Chrome offers it.',
      },
    },
  ],
  journeys: [
    {
      id: 'say-yes',
      title: 'Say yes to Thursday',
      who: 'Maya',
      goal: 'Reply, and clear whatever else is waiting',
      steps: [
        {
          screen: 'home',
          state: 'open',
          does: 'Presses I’m in under the court. Maya drops into the gap',
        },
        { screen: 'home', state: 'in', does: 'Sees that’s four' },
        {
          screen: 'home',
          state: 'busy',
          does: 'On a busier day, answers Zoe with one tick and moves on',
        },
      ],
      edges: [
        {
          when: 'There’s no signal',
          screen: 'home',
          state: 'offline',
          then: 'Saved nights can be read. Replying waits until the squad’s reachable, and nothing is queued',
        },
        {
          when: 'The connection’s slow',
          screen: 'home',
          state: 'lag',
          then: 'The page stays up with the time it was last right',
        },
        {
          when: 'The time moves afterwards',
          screen: 'home',
          state: 'open',
          then: 'The reply is cleared and Home asks again',
        },
      ],
    },
    {
      id: 'find-night',
      title: 'Find a night that works',
      who: 'Finn',
      goal: 'Four people on the same evening next week',
      steps: [
        { screen: 'home', state: 'quiet', does: 'Presses Find a night' },
        { screen: 'poll/new', state: 'week', does: 'Leaves the dates alone and presses Ask everyone' },
        { screen: 'poll/new', state: 'sent', does: 'Drops the link in the group chat' },
        { screen: 'poll', state: 'best', does: 'Comes back to five free on Tuesday' },
        {
          screen: 'poll/book',
          state: 'ready',
          does: 'Books with the club, sets the time and tells everyone',
        },
        { screen: 'match/new', state: 'saved', does: 'Everyone’s asked for a real reply' },
      ],
      edges: [
        {
          when: 'Somebody’s already asking about those dates',
          screen: 'poll/new',
          state: 'same',
          then: 'Opens that poll instead',
        },
        {
          when: 'Eight polls are open',
          screen: 'poll/new',
          state: 'full',
          then: 'Shows them, with the ones Finn can close',
        },
        {
          when: 'No time gets to four',
          screen: 'poll',
          state: 'short',
          then: 'Shows the closest and who hasn’t said',
        },
        {
          when: 'The club only had 16:00',
          screen: 'poll/book',
          state: 'wrong',
          then: 'Refuses, because nobody voted for the afternoon',
        },
        {
          when: 'Somebody added the same court first',
          screen: 'poll/book',
          state: 'clash',
          then: 'Opens the one that’s there',
        },
      ],
    },
    {
      id: 'answer-poll',
      title: 'Answer a poll with one thumb',
      who: 'Maya',
      goal: 'Say when you’re free in under ten seconds',
      steps: [
        { screen: 'home', state: 'open', does: 'Presses Pick times next to Finn' },
        { screen: 'poll', state: 'paint', does: 'Sees Tuesday has three and sweeps down the evenings' },
        { screen: 'poll', state: 'painted', does: 'Watches a ball land on Tuesday, then presses Send' },
        { screen: 'poll', state: 'saved', does: 'Gets a quiet confirmation' },
      ],
      edges: [
        {
          when: 'Nothing works',
          screen: 'poll',
          state: 'none',
          then: 'Says so, which isn’t the same as not answering',
        },
        {
          when: 'You answered on another phone',
          screen: 'poll',
          state: 'stale',
          then: 'Shows the newest answer and asks you to send again',
        },
        {
          when: 'It closed while you were choosing',
          screen: 'poll',
          state: 'closed',
          then: 'Goes to the match it turned into',
        },
      ],
    },
    {
      id: 'one-time',
      title: 'Ask about Sunday morning',
      who: 'Zoe',
      goal: 'A quick yes or no for one time',
      steps: [
        { screen: 'ask/new', does: 'Picks Sunday at ten and asks' },
        { screen: 'ask', state: 'yours', does: 'Shares it' },
        { screen: 'ask', state: 'four', does: 'Four can' },
        { screen: 'ask/book', does: 'Adds the court and tells everyone' },
      ],
      edges: [
        { when: 'Zoe changes plans', screen: 'ask/close', then: 'Closes it. Nothing’s booked' },
        {
          when: 'Sunday arrives with two',
          screen: 'ask',
          state: 'gone',
          then: 'It closes itself and offers another night',
        },
      ],
    },
    {
      id: 'paste-booking',
      title: 'Add a court from a message',
      who: 'Maya',
      goal: 'Get a booking in without typing',
      steps: [
        { screen: 'matches', state: 'open', does: 'Presses Got a court' },
        { screen: 'match/new', state: 'start', does: 'Presses Paste the message' },
        { screen: 'match/new', state: 'read', does: 'Checks the ticket against the colours' },
        { screen: 'match/new', state: 'saved', does: 'Everyone’s asked' },
      ],
      edges: [
        {
          when: 'The weekday and the date disagree',
          screen: 'match/new',
          state: 'odd',
          then: 'Asks which one',
        },
        {
          when: 'It’s only a link',
          screen: 'match/new',
          state: 'link',
          then: 'Keeps the link and asks when',
        },
        {
          when: 'It’s a screenshot',
          screen: 'match/shot',
          state: 'read',
          then: 'Reads it on the phone and flags the guess',
        },
        {
          when: 'The picture has two times in it',
          screen: 'match/shot',
          state: 'lost',
          then: 'Asks for a crop, or type it in',
        },
        {
          when: 'It’s a whole calendar',
          screen: 'match/file',
          state: 'many',
          then: 'Asks for a single event',
        },
        { when: 'Finn already added it', screen: 'match/new', state: 'clash', then: 'Opens Finn’s' },
        {
          when: 'It’s already happened',
          screen: 'match/new',
          state: 'past',
          then: 'Offers to add the score',
        },
        { when: 'You leave halfway', screen: 'match/new', state: 'leaving', then: 'Asks first' },
      ],
    },
    {
      id: 'two-courts',
      title: 'All eight turn up',
      who: 'Maya',
      goal: 'Two courts, one evening',
      steps: [
        { screen: 'match/new', state: 'typed', does: 'Turns on Two courts' },
        { screen: 'match/new', state: 'two', does: 'Picks the second court and sends' },
        { screen: 'match/new', state: 'saved', does: 'One question goes to everybody' },
      ],
      edges: [
        {
          when: 'Both courts have the same number',
          screen: 'match/new',
          state: 'two',
          then: 'The first court isn’t offered as the second',
        },
      ],
    },
    {
      id: 'change-booking',
      title: 'The club moved your court',
      who: 'Maya',
      goal: 'Change the time without surprising anyone',
      steps: [
        { screen: 'match', does: 'Opens More, then Change the booking' },
        { screen: 'match/edit', state: 'edit', does: 'Picks Friday at eight' },
        {
          screen: 'match/edit',
          state: 'moved',
          does: 'Sees five replies will go, and presses Move it and ask again',
        },
      ],
      edges: [
        { when: 'That court’s taken', screen: 'match/edit', state: 'clash', then: 'Says who has it' },
        {
          when: 'The four’s already picked',
          screen: 'match/edit',
          state: 'locked',
          then: 'Locks the time and keeps all replies while the place, court or link changes',
        },
        {
          when: 'It’s off altogether',
          screen: 'match/cancel',
          then: 'Names what’s lost, and that the club still needs telling',
        },
      ],
    },
    {
      id: 'cup-night',
      title: 'Add a Cup night',
      who: 'Maya',
      goal: 'A court for the Winter Cup',
      steps: [
        {
          screen: 'nights/cup',
          state: 'new',
          does: 'Checks who has places left and adds the court. It counts when the four are picked.',
        },
        { screen: 'match/new', state: 'saved', does: 'Everyone’s asked' },
      ],
      edges: [
        {
          when: 'The club moves it',
          screen: 'nights/cup',
          state: 'move',
          then: 'The teams stay as drawn',
        },
        {
          when: 'The four would play too many',
          screen: 'nights/cup',
          state: 'friendly',
          then: 'Play a friendly or check who’s in. Players change their own replies',
        },
      ],
    },
    {
      id: 'again',
      title: 'Same time next week',
      who: 'Finn',
      goal: 'Next week sorted before leaving the club',
      steps: [
        { screen: 'home', state: 'lost', does: 'Presses Same time next week' },
        { screen: 'nights/again', does: 'Checks the ticket and tells everyone' },
        { screen: 'match/new', state: 'saved', does: 'Everyone’s asked' },
      ],
      edges: [{ when: 'There’s no court yet', screen: 'ask/new', then: 'Asks who’s free first' }],
    },
    {
      id: 'look-back',
      title: 'Settle an argument about last year',
      who: 'Jay',
      goal: 'Find one old match',
      steps: [
        { screen: 'matches/results', state: 'all', does: 'Scans December' },
        { screen: 'nights/filter', does: 'Picks two faces' },
        { screen: 'matches/results', state: 'won', does: 'Finds it' },
      ],
      edges: [
        {
          when: 'Nothing matches',
          screen: 'matches/results',
          state: 'nothing',
          then: 'Clears the search in one press',
        },
        {
          when: 'It’s further back',
          screen: 'matches/results',
          state: 'older',
          then: 'Loads the next month and keeps the place',
        },
      ],
    },
    {
      id: 'bring-history',
      title: 'Bring in the old spreadsheet',
      who: 'Maya',
      goal: 'Six months of results before the app',
      steps: [
        { screen: 'nights/import', state: 'start', does: 'Drops the file in' },
        { screen: 'nights/import', state: 'check', does: 'Fixes two rows where they are' },
        { screen: 'nights/import', state: 'ready', does: 'Brings in six' },
        { screen: 'nights/import', state: 'done', does: 'Sees the new total' },
      ],
      edges: [
        {
          when: 'It’s a PDF',
          screen: 'nights/import',
          state: 'unreadable',
          then: 'Says what to save it as',
        },
        {
          when: 'Somebody in it needs a pass',
          screen: 'nights/import',
          state: 'cover',
          then: 'Shows six of eight, never who',
        },
        {
          when: 'There’s only one',
          screen: 'nights/past',
          state: 'who',
          then: 'Four faces on a court and a score',
        },
      ],
    },
  ],
} satisfies Section
