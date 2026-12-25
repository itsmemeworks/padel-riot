// Before the first match: everything between opening the app and the first agreed score, for the organiser and for the people they invite.
import {
  Award,
  Bell,
  CalendarCheck,
  CalendarPlus,
  CalendarSearch,
  Camera,
  ClipboardPaste,
  Copy,
  HeartPulse,
  KeyRound,
  Lock,
  MapPin,
  MessageCircle,
  Play,
  Plus,
  RotateCcw,
  Share,
  Share2,
  Shuffle,
  Target,
  Trophy,
  UserPlus,
  X,
  Zap,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import {
  A,
  Btn,
  Chip,
  Coin,
  Court,
  cx,
  COURT_MAX,
  short,
  Group,
  IconBtn,
  Medal,
  Note,
  Page,
  Panel,
  Rain,
  Reply,
  Row,
  Rows,
  Seg,
  Sheet,
  Tag,
  Text,
  Tick,
  useApp,
  useT,
  type Sky,
  type Fresh,
  type Turf,
} from '../kit'
import { NIGHT, PEOPLE, type Name } from '../data'
import type { Journey, Screen, Section } from '../registry'
import { COLOURS, CSS as DOOR, Scene, Token, type Me } from './door'

/* The idea. Chalk is what hasn't happened yet: a dashed ring, a dashed box. It goes solid when it's real. One next step, the same one on every tab. */
const CLUB = NIGHT.squad,
  SEC = 'Before the first match'
const CSS = `${DOOR}
.coin.pencil { background: rgba(12,18,64,.34); color: #f5f6ff; box-shadow: none; outline: 2.5px dashed #f5f6ff; outline-offset: -1px } .app .r .coin.pencil, .app .chalk .coin.pencil { background: none; color: inherit; outline-color: currentColor }
.name.pencil { background: #0c1240; outline: 1.5px dashed #f5f6ff }
.chalk { position: relative; display: flex; flex-direction: column; gap: 10px; padding: 16px; border-radius: 24px; border: 2.5px dashed color-mix(in srgb, var(--ink) 62%, transparent); color: var(--ink); min-width: 0 } .chalk .q { color: var(--ink-2) }
.sheet .chalk { color: var(--on); border-color: var(--edge) }
.app .chalk .btn.sm { align-self: flex-start }
.f-mix .spot { transition: left .17s linear, top .17s linear }
.f-real .pencil { animation: f-real .5s cubic-bezier(.2,.8,.2,1) both } @keyframes f-real { from { transform: scale(.6) } to { transform: none } }
.f-bench { position: relative; display: grid; justify-items: center; margin: -6px auto 0; padding-bottom: 22px } .f-bench::after { content: ''; position: absolute; bottom: 8px; width: 150px; height: 12px; border-radius: 4px; background: #f5f6ff; box-shadow: inset 28px 14px 0 -8px transparent }
.f-race { position: relative } .f-race > div { position: absolute; left: 0; right: 0; height: 46px; display: flex; align-items: center; gap: 10px; transition: transform .7s cubic-bezier(.3,.9,.3,1) } .f-race .bar { height: 36px; border-radius: 12px; display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 0 4px 0 12px; font-weight: 700; min-width: 92px; transition: width .7s cubic-bezier(.3,.9,.3,1); color: #0c1240 }
.f-race.off .bar { background: none !important; color: inherit; outline: 2px dashed color-mix(in srgb, currentColor 60%, transparent); outline-offset: -2px }
.f-step { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center } .f-step.later { outline: 2px dashed var(--edge); outline-offset: -2px } .f-step img { width: 30px; height: 30px; max-width: none }
.app .f-who { flex: 1; min-width: 0; min-height: 104px; padding: 12px; border-radius: 22px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background: var(--panel); color: var(--on); font-weight: 700; text-align: center; transition: transform .35s var(--spring) } .app .f-who:active { transform: scale(.96); transition-duration: .08s }
.f-dots { display: flex; gap: 5px } .f-dots i { flex: 1; height: 6px; border-radius: 3px; background: var(--ink); opacity: .22 } .f-dots i.on { opacity: 1 }
@keyframes f-in { from { opacity: 0; transform: translateY(14px) } } .app:not([data-still]) .f-in { animation: f-in .32s cubic-bezier(.2,.8,.2,1) both }
`
const SPOT: [number, number][] = [
  [-3, 7.4],
  [2.9, 4.2],
  [-3, -7],
  [2.9, -4.2],
]
const MATES = ['Jay', 'Finn', 'Zoe'],
  TINT = [COLOURS[2], COLOURS[1], COLOURS[6], COLOURS[4], COLOURS[5]]
/** Names typed this session carry on through the rest, as they will in the app. */
let typed: string[] = []
const pals = () => (typed.length > 2 ? typed : MATES)
const me = (photo = true): Me => ({
  name: 'Maya',
  colour: COLOURS[0],
  photo: photo ? 'maya' : undefined,
})
const chalk = (name: string): Me => ({ name, colour: 'transparent', chalk: true }),
  made = (name: string, i: number): Me => ({ name, colour: TINT[i % TINT.length] })
const real = (w: Name): Me => ({
  name: PEOPLE[w].name,
  colour: PEOPLE[w].colour,
  photo: PEOPLE[w].face ? w : undefined,
})
type On = { me: Me; k?: number } | null
const TALL: [number, number][] = [
    [-2.4, 5.6],
    [2.4, 5.6],
    [-2.4, -5.2],
    [2.4, -5.2],
  ],
  BACKS: [number, number][] = [
    [-3.4, 8.8],
    [3.4, 8.8],
    [-3.4, -8.6],
    [3.4, -8.6],
  ]
const stand = (who: On[], at: [number, number][]) =>
  who.flatMap((w, i) =>
    w ? [{ me: w.me, x: at[i][0], z: at[i][1], k: w.k, name: tag(w.me.name), under: at[i][1] > 0 }] : [],
  )
function useTall() {
  const [h, set] = useState(852),
    [port, up] = useState(true)
  return [
    h,
    (el: HTMLElement | null) => {
      const a = el?.closest('.app') as HTMLElement | null
      if (a) {
        set(a.clientHeight)
        up(a.clientHeight > a.clientWidth)
      }
    },
    port,
  ] as const
}
/** On court a long name is cut, so it never covers the person beside it. Everywhere else it’s whole. */
const tag = short
const place = (who: On[], names = true) =>
  who.flatMap((w, i) =>
    w
      ? [
          {
            me: w.me,
            x: SPOT[i][0],
            z: SPOT[i][1],
            k: w.k,
            name: names ? tag(w.me.name) : undefined,
            under: SPOT[i][0] > 0,
          },
        ]
      : [],
  )
const gaps = (who: On[]) =>
  who.flatMap((w, i) =>
    w ? [] : [{ who: null, ghost: true, x: SPOT[i][0], z: SPOT[i][1], name: false }],
  )
const list = (t: ReturnType<typeof useT>, a: string[]) =>
  a.length < 2 ? (a[0] ?? '') : t('{0} and {1}', a.slice(0, -1).join(', '), a[a.length - 1])
function useBeat(ms: number, run: boolean, key: any) {
  const { still } = useApp(),
    [done, set] = useState(still || !run)
  useEffect(() => {
    if (still || !run) return set(true)
    set(false)
    const id = setTimeout(() => set(true), ms)
    return () => clearTimeout(id)
  }, [key, still])
  return done
}

/* ---------- the one page every first-week screen uses: a headline, a picture, one thing to press, then what's next */
const TO: Record<'org' | 'player' | 'busy', Record<string, string>> = {
  org: {
    home: 'first/home',
    matches: 'first/matches',
    cup: 'first/cup',
    stats: 'first/stats',
    squad: 'first/squad',
  },
  player: {
    home: 'first/home#p-poll',
    matches: 'first/matches#player',
    cup: 'cup#member',
    stats: 'first/stats#player',
    squad: 'first/squad#player',
  },
  busy: { home: 'first/home#p-busy', stats: 'first/stats#mine', squad: 'squad#member' },
}
const fresh = (who: Me, over?: Record<string, string>): Fresh => ({
  to: { ...TO[who.name === 'Maya' ? 'org' : who.name === 'Zoe' ? 'player' : 'busy'], ...over },
  name: who.name,
  who: (who.name === 'Maya' ? 'maya' : who.name === 'Zoe' ? 'zoe' : 'alba') as Name,
})
type FP = {
  tabs?: Record<string, string>
  tab?: string
  sky: Sky
  h: ReactNode
  p?: ReactNode
  pic?: ReactNode
  act?: ReactNode
  top?: ReactNode
  kids?: ReactNode
  count?: number
  bell?: number
  who?: Me
  title?: string
  back?: boolean
  actions?: ReactNode
  over?: ReactNode
}
function First({
  tab = 'home',
  sky,
  h,
  p: lead,
  pic,
  act,
  top,
  kids,
  count = 0,
  bell = 0,
  who = me(),
  title,
  back,
  actions,
  over,
  tabs,
}: FP) {
  const { s, go } = useApp(),
    t = useT(),
    wide = s === 'wide',
    words = (
      <>
        <h1 className="scene">{h}</h1>
        {lead && (
          <p className="lead q" style={{ maxWidth: 620 }}>
            {lead}
          </p>
        )}
      </>
    ),
    press = act && (
      <div className="col g8" style={{ maxWidth: s === 'phone' ? undefined : 520 }}>
        {act}
      </div>
    )
  return (
    <Page
      tab={tab}
      fresh={fresh(who, tabs)}
      squad={!title}
      title={title}
      back={back}
      sky={sky}
      counts={{ matches: count }}
      over={over}
      actions={
        actions ?? (
          <>
            <IconBtn icon={Bell} label={t('Notifications')} count={bell} to="inbox#empty" />
            <button
              type="button"
              aria-label={t('Your account')}
              onClick={() => go('account')}
              style={{ minWidth: 44, minHeight: 44, display: 'grid', placeItems: 'center' }}
            >
              <Token me={who} size={36} />
            </button>
          </>
        )
      }
    >
      <style>{CSS}</style>
      {top}
      {wide ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)',
            gap: 28,
            alignItems: 'start',
          }}
        >
          <div className="col g16">
            {words}
            {pic}
            {press}
          </div>
          <div className="col g16" style={{ paddingTop: 8 }}>
            {kids}
          </div>
        </div>
      ) : (
        <>
          <div className="stage">
            {words}
            {pic}
            {press}
          </div>
          <div
            className={s === 'tablet' ? 'cols' : 'col g16'}
            style={s === 'tablet' ? { marginTop: 8, alignItems: 'start' } : undefined}
          >
            {kids}
          </div>
        </>
      )}
    </Page>
  )
}
/** Five steps to a first match. The ball is where you are. */
type Now = 0 | 1 | 2 | 3 | 4
function Road({ now, mine = true, four }: { now: Now; mine?: boolean; four?: number }) {
  const t = useT(),
    S: [string, string, string][] = [
      [
        t('Get four in'),
        mine ? t('One link does everybody') : t('Maya has the link'),
        mine ? 'first/send' : 'first/squad',
      ],
      [t('Pick a night'), t('Everyone ticks the ones they can do'), 'poll/new'],
      [t('Book the court'), t('At your club, like you always do'), 'first/book'],
      [t('Turn up and play'), t('We draw the teams. No arguing'), 'first/taste'],
      [t('Call the score'), t('One of you adds it, the rest agree'), 'score/practice'],
    ]
  return (
    <Group title={t('Your first match')}>
      <Rows>
        {S.map(([a, b, to], i) => (
          <Row
            key={a}
            me={i === now}
            lead={
              i < now ? (
                <Tick on round />
              ) : i === now ? (
                <span className="f-step">
                  <img src={A + 'ball.webp'} alt="" />
                </span>
              ) : (
                <span className="f-step later" />
              )
            }
            title={a}
            note={i < now ? undefined : i === 0 && four ? t('{0} of 4 so far', four) : b}
            chev={i >= now}
            to={i < now ? undefined : to}
          />
        ))}
      </Rows>
    </Group>
  )
}
/** What a month of this looks like, in chalk, with their names. */
const Later = ({ names = pals() }: { names?: string[] }) => {
  const t = useT()
  return (
    <section className="chalk">
      <div className="row between">
        <h2 className="title" style={{ fontSize: 24 }}>
          {t('Four weeks from now, maybe')}
        </h2>
        <Tag>{t('Pretend')}</Tag>
      </div>
      {[
        [names[0], '67%', 0],
        [t('You'), '58%', -1],
        [names[1] ?? 'Finn', '50%', 1],
      ].map(([w, r, i], k) => (
        <div className="row" key={k}>
          <span className="num sm" style={{ width: 18 }}>
            {k + 1}
          </span>
          <Token me={i === -1 ? me() : chalk(w as string)} size={32} />
          <b className="grow">{w}</b>
          <span className="num sm">{r}</span>
        </div>
      ))}
      <p className="small q">{t('{0}’s top. You’re disputing it.', names[0])}</p>
      <Btn soft size="sm" icon={Play} to="first/taste">
        {t('Try a pretend night')}
      </Btn>
    </section>
  )
}
const Chores = ({ player }: { player?: boolean }) => {
  const t = useT()
  return (
    <Group title={t('Two minutes, whenever')}>
      <Rows>
        <Row
          icon={Camera}
          title={t('Add your photo')}
          note={t('So the draw has a face')}
          to="account/photo"
        />
        <Row
          icon={KeyRound}
          title={t('Save your way back in')}
          note={t('Lose this phone and it’s how you get back')}
          to={player ? 'start/key#player' : 'start/key'}
        />
        {!player && (
          <Row
            icon={MapPin}
            title={t('Where do you play?')}
            note={t('Saves typing it for every match')}
            to="start/finish"
          />
        )}
      </Rows>
    </Group>
  )
}

/* ---------- 1. Put some names down */
function Mates({ names: n0 = ['', '', ''] }: { names?: string[] }) {
  const { s } = useApp(),
    t = useT(),
    [H, probe] = useTall(),
    [names, set] = useState(n0),
    on = names.map((x) => x.trim()).filter(Boolean),
    wide = s !== 'phone'
  const h = !on.length
    ? t('Who do you play with?')
    : on.length < 3
      ? t('{0}. Who else?', on[on.length - 1])
      : on.length === 3
        ? t('That’s a four.')
        : t('Five. Somebody sits.')
  const five = names[3]?.trim()
  const form = (
    <div className="col g8">
      {names.map((x, i) => (
        <label className="inp d-inp" key={i}>
          <Token me={x.trim() ? made(x, i) : chalk('?')} size={30} />
          <input
            value={x}
            maxLength={COURT_MAX}
            placeholder={
              [
                t('Your usual partner'),
                t('The one who’s always late'),
                t('The one who argues'),
                t('The reserve'),
              ][i] ?? ''
            }
            aria-label={t('Name {0}', i + 1)}
            onChange={(e) => {
              const x = names.map((q, k) => (k === i ? e.target.value : q))
              set(x)
              typed = x.map((q) => q.trim()).filter(Boolean)
            }}
          />
        </label>
      ))}
      {names.length < 4 && <Text onClick={() => set([...names, ''])}>{t('There’s five of us')}</Text>}
    </div>
  )
  const lead = (
    <p className="lead q">{t('First names will do. They stay on this phone and nobody’s told.')}</p>
  )
  const art = (
    <div className="f-real">
      <Scene
        sky="orange"
        turf="blue"
        coin={2.2}
        motion="drop"
        people={
          gaps([
            { me: me() },
            ...[0, 1, 2].map((i) => (names[i]?.trim() ? { me: chalk(names[i]) } : null)),
          ]) as any
        }
        extra={place([
          { me: me(false) },
          ...[0, 1, 2].map((i) => (names[i]?.trim() ? { me: chalk(names[i]) } : null)),
        ])}
      />
    </div>
  )
  const acts = (
      <>
        <Btn
          size="lg"
          icon={Play}
          notReady={on.length < 3}
          to={five ? 'first/taste#five' : 'first/taste'}
        >
          {on.length < 3 ? t('Three names, then we play') : t('Play a pretend night')}
        </Btn>
      </>
    ),
    skip = <Text to="first/send">{t('Skip it')}</Text>
  return (
    <Page
      nav={false}
      back
      sky="orange"
      title={CLUB}
      actions={skip}
      dock={wide ? undefined : acts}
      bodyStyle={wide ? undefined : { paddingBottom: 130 }}
    >
      <style>{CSS}</style>
      {wide ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: s === 'wide' ? 'minmax(0,1fr) minmax(0,1.4fr)' : '1fr',
            gap: 28,
            alignItems: 'center',
          }}
        >
          <div className="col g16">
            <div className="col g8">
              <h1 className="scene">{h}</h1>
              {lead}
            </div>
            {s === 'tablet' && art}
            {form}
            <div className="row wrap">{acts}</div>
          </div>
          {s === 'wide' && art}
        </div>
      ) : (
        <>
          <div className="stage">
            <h1 className="scene">{h}</h1>
            {lead}
          </div>
          <div style={{ width: H < 740 ? '62%' : '100%', margin: '0 auto' }}>{art}</div>
          {form}
        </>
      )}
      <i ref={probe} hidden />
    </Page>
  )
}

/* ---------- 2. A pretend night: two presses, four laughs, about thirty seconds */
type Beat = 'in' | 'rest' | 'teams' | 'score' | 'won' | 'lost' | 'table' | 'end'
function Taste({ five, guest, beat: b0 = 'in' }: { five?: boolean; guest?: boolean; beat?: Beat }) {
  const { s, go, still } = useApp(),
    t = useT(),
    [b, to] = useState<Beat>(b0),
    [k, spin] = useState(0),
    run = b === 'rest' || b === 'teams',
    done = useBeat(b === 'rest' ? 1900 : 1600, run, b),
    [won, setWon] = useState(b0 !== 'lost')
  const names = guest
      ? ['Maya', 'Finn', 'Jay']
      : [...pals().slice(0, 3), ...(five ? [pals()[3] ?? 'Liv'] : [])],
    self: Me = guest ? { name: 'Alba', colour: PEOPLE.alba.colour, photo: 'alba' } : me(),
    M: Me[] = names.map((x, i) => (guest && x === 'Maya' ? real('maya') : made(x, i)))
  useEffect(() => {
    if (still || !run || done) return
    const id = setInterval(() => spin((x) => x + 1), 175)
    return () => clearInterval(id)
  }, [b, done, still])
  const mix = (i: number) => (done ? i : (i + [1, 3, 2, 1, 2, 3][(k + i) % 6] * (k % 2 ? 1 : 3)) % 4),
    order = (() => {
      const seen = new Set<number>(),
        out: number[] = []
      ;[0, 1, 2, 3].forEach((i) => {
        let q = mix(i)
        while (seen.has(q)) q = (q + 1) % 4
        seen.add(q)
        out.push(q)
      })
      return out
    })()
  const quad = [self, M[0], M[1], M[2]],
    end = b === 'end',
    LIST: Beat[] = [
      ...(['in'] as Beat[]),
      ...(five ? (['rest'] as Beat[]) : []),
      'teams',
      'score',
      'won',
      'table',
      'end',
    ],
    at = LIST.indexOf(b === 'lost' ? 'won' : b)
  const C: Record<Beat, { sky: Sky; h: string; p: string; turf?: Turf }> = {
    in: five
      ? { sky: 'pink', h: t('Five of you. Four places.'), p: t('Say it’s Thursday and everyone’s in.') }
      : {
          sky: 'lilac',
          h: t('Say all four turn up.'),
          p: t('Thursday, 19:00. A miracle, but go with it.'),
        },
    rest: {
      sky: 'night',
      h: done ? t('{0}. Feet up.', names[3]) : t('Not me. Not me.'),
      p: done ? t('For real, it’s whoever’s gone longest without a rest.') : t('Somebody has to.'),
    },
    teams: {
      sky: 'violet',
      h: done ? t('You’re with {0}.', names[0]) : t('Who’s with who?'),
      p: done
        ? t('One draw, no second goes. You’ll have to make it work.')
        : t('Nobody picks. Nobody sulks.'),
      turf: 'clay',
    },
    score: {
      sky: 'night',
      h: t('A set each. Who nicks it?'),
      p: t('Press the winners. Be honest, it’s only pretend.'),
    },
    won: {
      sky: 'lime',
      h: t('You won.'),
      p: t('{0} would like a rematch. {1} says it was the racket.', names[1], names[2]),
    },
    lost: {
      sky: 'orange',
      h: t('Robbed.'),
      p: t('The app has excuses ready for this. You’ll need them.'),
    },
    table: {
      sky: 'violet',
      h: won ? t('Top of the league.') : t('Bottom. After one match.'),
      p: won ? t('Out of four, after one match. Still counts.') : t('It’s a long season. Probably.'),
    },
    end: {
      sky: 'chalk',
      h: t('None of that happened.'),
      p: guest
        ? t('Yet. Maya only has to let you in.')
        : t('Yet. You need three people and one free evening.'),
    },
  }
  const S = C[b],
    big = s !== 'phone',
    [H, probe, port] = useTall(),
    tall = port && b !== 'rest' && H >= 740,
    scored = b === 'won' || b === 'lost'
  const row = (m: Me, w: boolean, i: number) => (
    <div className="row f-in" key={m.name} style={{ animationDelay: i * 0.09 + 's', minHeight: 48 }}>
      <span className="num sm" style={{ width: 18 }}>
        {w ? 1 : 3}
      </span>
      <Token me={m} size={38} />
      <b className="grow">{m === self ? t('You') : m.name}</b>
      <span className="small q">{w ? t('1 won') : t('1 lost')}</span>
      <span className="num sm" style={{ minWidth: 62, textAlign: 'right' }}>
        {w ? '100%' : '0%'}
      </span>
    </div>
  )
  const pic =
    b === 'table' ? (
      <Panel>
        {(won ? [self, M[0], M[1], M[2]] : [M[1], M[2], self, M[0]]).map((m, i) => row(m, i < 2, i))}
      </Panel>
    ) : (
      <div
        className={cx(run && !done && 'f-mix')}
        style={
          tall
            ? {
                width: `min(80%, ${Math.round((H - (big ? 430 : b === 'score' || end ? 470 : 390)) * 0.62)}px)`,
                margin: '0 auto',
              }
            : !big && H < 740 && (end || b === 'rest')
              ? { width: '74%', margin: '0 auto' }
              : undefined
        }
      >
        <Scene
          view={tall ? 'tall' : undefined}
          sky={S.sky}
          turf={S.turf ?? 'blue'}
          coin={2.3}
          motion={b === 'in' ? 'drop' : b === 'won' ? 'hop' : undefined}
          flood={S.sky === 'night' ? true : undefined}
          paint={
            b === 'won' ? { near: '2', far: '1' } : b === 'lost' ? { near: '1', far: '2' } : undefined
          }
          extra={((x: On[]) =>
            tall
              ? stand(x, scored ? BACKS : TALL)
              : scored
                ? stand(x, [
                    [-3, 8.6],
                    [3.2, 8.4],
                    [-3, -8.6],
                    [3.2, -8.4],
                  ]).map((q) => ({ ...q, under: q.x > 0 }))
                : place(x))(
            order.map((q) => ({
              me:
                end && quad[q] !== self
                  ? guest && quad[q].name === 'Maya'
                    ? quad[q]
                    : chalk(quad[q].name)
                  : quad[q],
            })),
          )}
        />
      </div>
    )
  const next = (x: Beat) => () => to(x)
  const acts =
    b === 'in' ? (
      <Btn size="lg" icon={Shuffle} onClick={next(five ? 'rest' : 'teams')}>
        {five ? t('Pick who sits out') : t('Draw the teams')}
      </Btn>
    ) : b === 'rest' ? (
      done && (
        <Btn size="lg" icon={Shuffle} onClick={next('teams')}>
          {t('Draw the teams')}
        </Btn>
      )
    ) : b === 'teams' ? (
      done && (
        <Btn size="lg" onClick={next('score')}>
          {t('Play the match')}
        </Btn>
      )
    ) : b === 'score' ? (
      <div className="row g8" style={{ alignItems: 'stretch', width: '100%', maxWidth: 520 }}>
        {[
          [self, M[0]],
          [M[1], M[2]],
        ].map((p, i) => (
          <button
            type="button"
            className="f-who"
            key={i}
            onClick={() => {
              setWon(!i)
              to(i ? 'lost' : 'won')
            }}
          >
            <span className="row g8">
              <Token me={p[0]} size={40} />
              <Token me={p[1]} size={40} />
            </span>
            {i ? `${p[0].name} & ${p[1].name}` : t('You & {0}', p[1].name)}
          </button>
        ))}
      </div>
    ) : b === 'won' || b === 'lost' ? (
      <Btn size="lg" onClick={next('table')}>
        {t('See the damage')}
      </Btn>
    ) : b === 'table' ? (
      <Btn size="lg" onClick={next('end')}>
        {t('And for real?')}
      </Btn>
    ) : guest ? (
      <>
        <Btn size="lg" to="join/waiting">
          {t('Back to the gate')}
        </Btn>
        <Btn soft icon={RotateCcw} onClick={next('in')}>
          {t('Go again')}
        </Btn>
      </>
    ) : (
      <>
        <Btn size="lg" icon={UserPlus} to="first/send">
          {t('Get them in for real')}
        </Btn>
        <Btn soft icon={RotateCcw} onClick={next('in')}>
          {t('Go again')}
        </Btn>
      </>
    )
  return (
    <Page
      nav={false}
      sky={S.sky}
      bar={false}
      dock={big ? undefined : acts || undefined}
      bodyStyle={{ paddingBottom: big ? 40 : 190 }}
    >
      <style>{CSS}</style>
      <i ref={probe} hidden />
      {b === 'won' && <Rain n={big ? 40 : 22} />}
      <div className="row" style={{ minHeight: 56 }}>
        <IconBtn icon={X} label={t('Close')} onClick={() => go(guest ? 'join/waiting' : 'first/home')} />
        <div className="f-dots grow" role="img" aria-label={t('Step {0} of {1}', at + 1, LIST.length)}>
          {LIST.map((x, i) => (
            <i key={x} className={i <= at ? 'on' : undefined} />
          ))}
        </div>
        <Tag tone={b === 'won' ? 'ink' : 'lime'}>{t('Pretend')}</Tag>
      </div>
      {(() => {
        const words = (
            <>
              <h1
                className="shout"
                key={b + done}
                aria-live="polite"
                style={{
                  fontSize: big ? (port ? undefined : 'min(104px, 7cqw)') : 'calc(58px * var(--hs,1))',
                }}
              >
                <span className="mask">
                  <span>{S.h}</span>
                </span>
              </h1>
              <p className="lead q">{S.p}</p>
            </>
          ),
          bench = b === 'rest' && (
            <div className="f-bench" style={{ visibility: done ? 'visible' : 'hidden' }}>
              <Token me={M[3] ?? chalk('Liv')} size={H < 740 ? 58 : 84} />
            </div>
          ),
          press = big && (
            <div className="row wrap" style={{ paddingTop: 6, minHeight: 60 }}>
              {acts}
            </div>
          )
        return big && !port ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.35fr)',
              gap: 36,
              alignItems: 'center',
              flex: 1,
            }}
          >
            <div className="col g16">
              {words}
              {press}
            </div>
            <div>
              {pic}
              {bench}
            </div>
          </div>
        ) : (
          <div className="stage" style={{ gap: big ? 14 : 10 }}>
            {words}
            {pic}
            {bench}
            {press}
          </div>
        )
      })()}
    </Page>
  )
}

/* ---------- 3. The message that gets them in */
const WORDS = {
  cheeky: [
    'Cheeky',
    'I’ve made us a padel league. It draws the teams and keeps the scores, so nobody can lie about it any more. Get in:',
  ],
  straight: [
    'Straight',
    'I’ve set up our padel squad. It sorts nights, teams and scores in one place. Takes a minute to join:',
  ],
  night: ['With a night', 'Padel on Thursday? I need three. Join here and say you’re in:'],
} as const
function Send({ tone: t0 = 'cheeky', sent }: { tone?: keyof typeof WORDS; sent?: boolean }) {
  const { p, s } = useApp(),
    t = useT(),
    [tone, set] = useState(t0)
  return (
    <Home
      is="alone"
      over={
        <Sheet
          title={sent ? t('Did it go?') : t('Get them in')}
          side={s === 'wide'}
          foot={
            sent ? (
              <>
                <Btn to="first/home#sent">{t('Sent it')}</Btn>
                <Btn soft to="first/send">
                  {t('Pick another way')}
                </Btn>
              </>
            ) : (
              <>
                <Btn icon={p === 'ios' ? Share : Share2} to="first/send#sent">
                  {p === 'web' && s === 'wide'
                    ? t('Copy message and link')
                    : t('Send to the group chat')}
                </Btn>
                <Btn soft icon={Copy} to="first/send#sent">
                  {t('Just the link')}
                </Btn>
              </>
            )
          }
        >
          {sent ? (
            <p>
              {t(
                'We can’t see your group chat, so we only know once somebody knocks. You’ll get their name to say yes or no to.',
              )}
            </p>
          ) : (
            <>
              <div className="row wrap g8" role="group" aria-label={t('How it sounds')}>
                {(Object.keys(WORDS) as (keyof typeof WORDS)[]).map((k) => (
                  <Chip key={k} on={tone === k} onClick={() => set(k)}>
                    {t(WORDS[k][0])}
                  </Chip>
                ))}
              </div>
              <div
                className="bub f-in"
                key={tone}
                style={{
                  background: 'var(--raise)',
                  color: 'var(--on)',
                  maxWidth: '100%',
                  borderRadius: '20px 20px 6px 20px',
                  padding: '14px 16px',
                }}
              >
                {t(WORDS[tone][1])}
                <br />
                <b>{t('your invite link')}</b>
              </div>
              <Rows bare>
                <Row
                  icon={CalendarCheck}
                  title={t('It works for 48 hours')}
                  note={t('Make another any time')}
                />
                <Row
                  icon={Lock}
                  title={t('You let each person in')}
                  note={t('A link on its own gets nobody through the gate')}
                />
              </Rows>
            </>
          )}
        </Sheet>
      }
    />
  )
}

/* ---------- 4. Home, from nobody to a first score */
type HomeIs =
  | 'alone'
  | 'blank'
  | 'sent'
  | 'stuck'
  | 'gate'
  | 'two'
  | 'four'
  | 'asking'
  | 'works'
  | 'booked'
  | 'tonight'
  | 'score'
  | 'p-on'
  | 'p-poll'
  | 'p-nothing'
  | 'p-short'
  | 'p-busy'
const Nights = ({ rows, foot }: { rows: [string, number][]; foot?: ReactNode }) => {
  const t = useT()
  return (
    <Panel>
      {rows.map(([d, k], i) => (
        <div className="row" key={d}>
          <b style={{ width: 96 }}>{t(d)}</b>
          <span className="row grow" style={{ gap: 6 }}>
            {[0, 1, 2, 3].map((q) => (
              <i
                key={q}
                style={{
                  flex: 1,
                  height: 18,
                  borderRadius: 9,
                  background: q < k ? (i ? 'var(--edge)' : 'var(--lime)') : 'none',
                  boxShadow: q < k ? undefined : 'inset 0 0 0 2px var(--line)',
                }}
              />
            ))}
          </span>
          <span className="num sm" style={{ minWidth: 34, textAlign: 'right' }}>
            {k}/4
          </span>
        </div>
      ))}
      {foot}
    </Panel>
  )
}
const OnTheNight = () => {
  const t = useT()
  return (
    <Group title={t('What happens on the night')}>
      <Rows>
        <Row
          icon={Shuffle}
          title={t('Draw the teams')}
          note={t('When you’re all there. One go, no swaps')}
          to="first/taste"
        />
        <Row icon={Zap} title={t('Play')} note={t('Put your phone down for this bit')} />
        <Row
          icon={Target}
          title={t('One of you adds the score')}
          note={t('Have a practice now and look like a pro')}
          to="score/practice"
        />
      </Rows>
    </Group>
  )
}
function Home({ is = 'alone', said, over }: { is?: HomeIs; said?: boolean; over?: ReactNode }) {
  const t = useT(),
    P = pals(),
    [r, set] = useState<'yes' | 'no' | undefined>(said ? 'yes' : undefined),
    J: On = { me: real('jay') },
    F: On = { me: real('finn') },
    Z: On = { me: real('zoe') },
    M: On = { me: me() },
    c = (x: string): On => ({ me: chalk(x) }),
    al: Me = { name: 'Alba', colour: PEOPLE.alba.colour, photo: 'alba' }
  const player = is.startsWith('p-'),
    yes = r === 'yes'
  const night = t('Thursday 14 January, 19:00. Riverside Padel, Court 2.')
  const S: Record<
    HomeIs,
    {
      sky: Sky
      h: string
      p: string
      on: On[]
      now: Now
      act: ReactNode
      four?: number
      turf?: Turf
      mid?: ReactNode
      count?: number
      bell?: number
      knock?: Me
    }
  > = {
    alone: {
      sky: 'orange',
      h: t('One in. Three in chalk.'),
      p: t('{0} don’t know about this yet. One link does all three.', list(t, pals().slice(0, 3))),
      on: [M, c(P[0]), c(P[1]), c(P[2])],
      now: 0,
      four: 1,
      act: (
        <>
          <Btn size="lg" icon={UserPlus} to="first/send">
            {t('Send them the link')}
          </Btn>
          <Btn soft icon={Plus} to="match/new">
            {t('I’ve already got a court')}
          </Btn>
        </>
      ),
    },
    blank: {
      sky: 'orange',
      h: t('Just you, then.'),
      p: t('Padel takes four. Send one link and they’ll land on this court.'),
      on: [M, null, null, null],
      now: 0,
      four: 1,
      act: (
        <>
          <Btn size="lg" icon={UserPlus} to="first/send">
            {t('Invite three more')}
          </Btn>
          <Btn soft icon={Play} to="first/mates">
            {t('See how it works first')}
          </Btn>
        </>
      ),
    },
    sent: {
      sky: 'orange',
      h: t('Sent. Now we wait.'),
      p: t(
        'The link works until Saturday, 18:42. While they faff about, ask which nights work and it’ll be there when they join.',
      ),
      on: [M, c(P[0]), c(P[1]), c(P[2])],
      now: 0,
      four: 1,
      act: (
        <>
          <Btn size="lg" icon={CalendarSearch} to="poll/new">
            {t('Ask which nights work')}
          </Btn>
          <Btn soft icon={UserPlus} to="first/send">
            {t('Send it again')}
          </Btn>
        </>
      ),
    },
    stuck: {
      sky: 'orange',
      h: t('Quiet lot, aren’t they?'),
      p: t('Nobody’s joined yet. People answer a night faster than a link, so give them one.'),
      on: [M, c(P[0]), c(P[1]), c(P[2])],
      now: 0,
      four: 1,
      act: (
        <>
          <Btn size="lg" icon={MessageCircle} to="first/send#night">
            {t('Send it with a night')}
          </Btn>
          <Btn soft icon={CalendarPlus} to="match/new">
            {t('Add a court I’ve booked')}
          </Btn>
        </>
      ),
      mid: (
        <Note icon={CalendarCheck}>
          {t('Add a booking and the invite itself says there’s a match on Thursday.')}
        </Note>
      ),
    },
    gate: {
      sky: 'pink',
      h: t('Jay’s at the gate.'),
      p: t('Is that your Jay? Say yes and they’re on the court.'),
      on: [M, null, c('Finn'), c('Zoe')],
      knock: real('jay'),
      now: 0,
      four: 1,
      bell: 1,
      act: (
        <>
          <Btn size="lg" to="requests#one">
            {t('Let Jay in')}
          </Btn>
          <Btn soft to="requests#one">
            {t('Not sure it’s them')}
          </Btn>
        </>
      ),
    },
    two: {
      sky: 'pink',
      h: t('Two in. Two to go.'),
      p: t('Jay’s here. Finn and Zoe are still in chalk, so give the group chat a prod.'),
      on: [M, J, c('Finn'), c('Zoe')],
      now: 0,
      four: 2,
      act: (
        <>
          <Btn size="lg" icon={MessageCircle} to="first/send">
            {t('Prod the group chat')}
          </Btn>
          <Btn soft icon={CalendarSearch} to="poll/new">
            {t('Ask which nights work')}
          </Btn>
        </>
      ),
    },
    four: {
      sky: 'lime',
      h: t('Four of you. No night.'),
      p: t('Best problem to have. Ask once, and see which evening all four can do.'),
      on: [M, J, F, Z],
      now: 1,
      act: (
        <>
          <Btn size="lg" icon={CalendarSearch} to="poll/new">
            {t('Find a night')}
          </Btn>
          <Btn soft icon={Plus} to="match/new">
            {t('We’ve got a court')}
          </Btn>
        </>
      ),
    },
    asking: {
      sky: 'lilac',
      h: t('Thursday’s winning.'),
      p: t('Three can do it. Zoe hasn’t answered, which is very Zoe.'),
      on: [M, J, F, c('Zoe')],
      now: 1,
      count: 1,
      act: (
        <Btn size="lg" to="poll#short">
          {t('See everyone’s answers')}
        </Btn>
      ),
      mid: (
        <Nights
          rows={[
            ['Thursday', 3],
            ['Tuesday', 2],
            ['Wednesday', 1],
          ]}
        />
      ),
    },
    works: {
      sky: 'lime',
      h: t('All four can do Thursday.'),
      p: t(
        'Quick, before somebody’s washing machine breaks. We don’t book courts, so one of you does it at the club.',
      ),
      on: [M, J, F, Z],
      now: 2,
      count: 1,
      act: (
        <>
          <Btn size="lg" to="first/book">
            {t('How to book it')}
          </Btn>
          <Btn soft icon={ClipboardPaste} to="match/new">
            {t('It’s booked')}
          </Btn>
        </>
      ),
      mid: (
        <Nights
          rows={[
            ['Thursday', 4],
            ['Tuesday', 3],
            ['Wednesday', 1],
          ]}
        />
      ),
    },
    booked: {
      sky: 'green',
      h: t('It’s on. Thursday, 19:00.'),
      p: t('Riverside Padel, Court 2. All four are in, and nobody can say they weren’t told.'),
      on: [M, J, F, Z],
      now: 3,
      count: 1,
      act: (
        <>
          <Btn size="lg" to="match">
            {t('See the match')}
          </Btn>
          <Btn soft icon={MessageCircle} to="match/chat#empty">
            {t('Start the arguing')}
          </Btn>
        </>
      ),
      mid: <OnTheNight />,
    },
    tonight: {
      sky: 'night',
      h: t('First one. Tonight.'),
      p: t('Draw the teams when you’re all at the court. Everybody’s phone shows the same draw.'),
      on: [M, J, F, Z],
      now: 3,
      count: 1,
      turf: 'blue',
      act: (
        <Btn size="lg" icon={Shuffle} to="draw/pairs">
          {t('Draw the teams')}
        </Btn>
      ),
      mid: <OnTheNight />,
    },
    score: {
      sky: 'night',
      h: t('So, who won?'),
      p: t('Any of the four can add it. When the others agree, you’ve got a league.'),
      on: [M, J, F, Z],
      now: 4,
      count: 1,
      act: (
        <Btn size="lg" to="score/add#start">
          {t('Add the score')}
        </Btn>
      ),
      mid: (
        <Note icon={Trophy}>
          {t('This one switches on the table, head-to-head and your first badges.')}
        </Note>
      ),
    },
    'p-on': {
      sky: yes ? 'lime' : 'lilac',
      h: yes ? t('That’s four. It’s on.') : t('They’re one short. Hello.'),
      p: night,
      on: [yes ? { me: real('zoe') } : null, M, J, F],
      now: 3,
      count: 1,
      act: <Reply value={r} set={set} />,
      mid: <OnTheNight />,
    },
    'p-poll': {
      sky: 'lilac',
      h: t('Which nights can you do?'),
      p: t('Maya’s asking. Tick what works and you’re done. Three have answered.'),
      on: [{ me: real('zoe') }, M, J, F],
      now: 1,
      count: 1,
      act: (
        <Btn size="lg" to="poll">
          {t('Pick your nights')}
        </Btn>
      ),
      mid: (
        <Nights
          rows={[
            ['Thursday', 3],
            ['Tuesday', 2],
            ['Wednesday', 1],
          ]}
          foot={<p className="small q">{t('You’d make it four on Thursday.')}</p>}
        />
      ),
    },
    'p-nothing': {
      sky: 'orange',
      h: t('Four of you. No match.'),
      p: t('Anyone can start one, and today that’s you. It takes two presses.'),
      on: [{ me: real('zoe') }, M, J, F],
      now: 1,
      act: (
        <>
          <Btn size="lg" icon={CalendarSearch} to="poll/new">
            {t('Ask which nights work')}
          </Btn>
          <Btn soft icon={Plus} to="match/new">
            {t('I’ve got a court')}
          </Btn>
        </>
      ),
    },
    'p-short': {
      sky: 'pink',
      h: t('You’re number two.'),
      p: t(
        'Two more and there’s a match. Maya has the link, so lean on them. Meanwhile, say when you’re free.',
      ),
      on: [{ me: real('zoe') }, M, null, null],
      now: 0,
      four: 2,
      act: (
        <Btn size="lg" icon={CalendarSearch} to="poll/new">
          {t('Ask which nights work')}
        </Btn>
      ),
    },
    'p-busy': {
      sky: yes ? 'lime' : 'lilac',
      h: yes ? t('You’re in the running.') : t('Nobody’s got anything on you. Yet.'),
      p: yes
        ? t('Six want four places. We’ll pick on the night, and somebody always drops out.')
        : t('They’ve played 96 matches. Your first could be Thursday 7 January, 19:00.'),
      on: [{ me: al }, M, F, J],
      now: 3,
      count: 1,
      act: <Reply value={r} set={set} />,
      mid: (
        <>
          <Panel>
            <div className="row between">
              <b>{t('Your record')}</b>
              <span className="small q">{t('Spotless')}</span>
            </div>
            <div
              className="grid3"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}
            >
              {[
                [t('Won'), 0],
                [t('Lost'), 0],
                [t('Excuses'), 0],
              ].map(([l, v]) => (
                <div className="col" style={{ gap: 2 }} key={l as string}>
                  <span className="num lg">{v}</span>
                  <span className="small q">{l}</span>
                </div>
              ))}
            </div>
          </Panel>
          <Group title={t('Who to watch')}>
            <Rows>
              <Row
                lead={<Coin who="jay" size={40} />}
                title={t('Jay')}
                note={t('Top of the league. Will mention it')}
                to="squad/person"
              />
              <Row
                lead={<Coin who="zoe" size={40} />}
                title={t('Zoe')}
                note={t('Has a new racket. Again')}
                to="squad/person"
              />
              <Row
                lead={<Coin who="maya" size={40} />}
                title={t('Maya')}
                note={t('Runs the squad. Let you in')}
                to="squad/person"
              />
            </Rows>
          </Group>
        </>
      ),
    },
  }
  const x = S[is],
    who = is === 'p-busy' ? al : player ? real('zoe') : me(),
    scene = (
      <Scene
        sky={x.sky}
        turf={x.turf ?? 'blue'}
        coin={2.15}
        motion="drop"
        flood={x.sky === 'night' ? true : undefined}
        people={gaps(x.on) as any}
        extra={[
          ...place(x.on),
          ...(x.knock
            ? [{ me: x.knock, x: 7.3, z: 0.2, k: 1.2, name: x.knock.name, under: true, knock: true }]
            : []),
        ]}
      />
    )
  return (
    <First
      sky={x.sky}
      h={x.h}
      p={x.p}
      count={x.count}
      bell={x.bell}
      who={who}
      pic={x.knock ? <div style={{ marginBottom: 22 }}>{scene}</div> : scene}
      act={x.act}
      over={over}
      tabs={{
        home: `first/home#${is}`,
        ...(['booked', 'tonight', 'score', 'p-on'].includes(is)
          ? { matches: 'match' }
          : ['asking', 'works'].includes(is)
            ? { matches: 'first/matches#asking' }
            : {}),
        ...(['two', 'gate'].includes(is)
          ? { squad: 'first/squad#two' }
          : ['four', 'asking', 'works', 'booked', 'tonight', 'score'].includes(is)
            ? { squad: 'first/squad#four', cup: 'cup#before' }
            : is === 'p-short'
              ? { squad: 'first/squad#short', cup: 'first/cup#member', matches: 'first/matches#player' }
              : {}),
      }}
      kids={
        <>
          {x.mid}
          {is !== 'p-busy' && (
            <Road now={is === 'p-on' && yes ? 3 : x.now} mine={!player} four={x.four} />
          )}
          {['alone', 'sent', 'two', 'p-short', 'p-nothing'].includes(is) && (
            <Later names={is === 'p-short' || is === 'p-nothing' ? ['Maya', 'Jay'] : pals()} />
          )}
          {['alone', 'blank', 'sent', 'p-on', 'p-nothing', 'p-busy'].includes(is) && (
            <Chores player={player} />
          )}
        </>
      }
    />
  )
}

/* ---------- 5. Booking happens somewhere else. This gets them there and back. */
function Book({ is = 'how' }: { is?: 'how' | 'back' | 'full' }) {
  const { s } = useApp(),
    t = useT(),
    [ok, copy] = useState(false)
  return (
    <Home
      is="works"
      over={
        <Sheet
          side={s === 'wide'}
          title={
            is === 'how'
              ? t('Book it at your club')
              : is === 'back'
                ? t('Did you get one?')
                : t('No courts on Thursday?')
          }
          foot={
            is === 'how' ? (
              <>
                <Btn icon={ClipboardPaste} to="match/new">
                  {t('I’ve booked it')}
                </Btn>
                <Btn soft to="first/book#back">
                  {t('Going to book it now')}
                </Btn>
              </>
            ) : is === 'back' ? (
              <>
                <Btn icon={ClipboardPaste} to="match/new">
                  {t('Paste the booking')}
                </Btn>
                <Btn soft to="first/book#full">
                  {t('Nothing was free')}
                </Btn>
              </>
            ) : (
              <>
                <Btn to="first/book">{t('Go for Tuesday')}</Btn>
                <Btn soft to="poll/new">
                  {t('Ask about next week')}
                </Btn>
              </>
            )
          }
        >
          {is === 'how' ? (
            <>
              <p>
                {t(
                  'Padel Riot doesn’t book or pay for courts. Use the app, website or phone number you always use, then bring the confirmation back here.',
                )}
              </p>
              <div className="chalk">
                <b>{t('What to ask for')}</b>
                <p>{t('Thursday 14 January, evening. 90 minutes, four players.')}</p>
                <Btn soft size="sm" icon={Copy} onClick={() => copy(true)}>
                  {ok ? t('Copied') : t('Copy that')}
                </Btn>
              </div>
              <Rows bare>
                {[
                  [t('Book it'), t('Whoever’s quickest. Split it later')],
                  [t('Copy the confirmation'), t('The whole message is best')],
                  [t('Paste it here'), t('We fill in the day, time and court, and ask everyone')],
                ].map(([a, b], i) => (
                  <Row
                    key={a}
                    lead={
                      <span className="num" style={{ width: 26, textAlign: 'center' }}>
                        {i + 1}
                      </span>
                    }
                    title={a}
                    note={b}
                  />
                ))}
              </Rows>
            </>
          ) : is === 'back' ? (
            <p>
              {t(
                'Paste the confirmation and we’ll read the day, time and court out of it. Then everybody gets asked.',
              )}
            </p>
          ) : (
            <>
              <p>{t('Next best is Tuesday. Three can do it, and Zoe only said no because of yoga.')}</p>
              <Nights
                rows={[
                  ['Tuesday', 3],
                  ['Wednesday', 1],
                ]}
              />
            </>
          )}
        </Sheet>
      }
    />
  )
}

/* ---------- 6. The other four tabs, before there's anything to put in them */
function MatchesTab({ is = 'none' }: { is?: 'none' | 'results' | 'asking' | 'player' }) {
  const { go } = useApp(),
    t = useT(),
    seg = (
      <Seg
        label={t('Matches')}
        value={is === 'results' ? 'r' : 'c'}
        set={(v) => go(v === 'r' ? 'first/matches#results' : 'first/matches')}
        items={[
          ['c', t('Coming up')],
          ['r', t('Results')],
        ]}
      />
    )
  if (is === 'results')
    return (
      <First
        tab="matches"
        sky="page"
        top={seg}
        h={t('The evidence goes here.')}
        p={t('Every agreed score, for good. Handy in month three when Finn says it never happened.')}
        pic={
          <section className="chalk">
            <div className="row between">
              <b>{t('Thursday 14 January')}</b>
              <Tag>{t('Pretend')}</Tag>
            </div>
            {[
              [t('You & {0}', 'Jay'), '6', '4', '7'],
              ['Finn & Zoe', '4', '6', '5'],
            ].map(([a, ...x]) => (
              <div className="row" key={a}>
                <b className="grow">{a}</b>
                {x.map((q, i) => (
                  <span
                    key={i}
                    className="num sm"
                    style={{
                      width: 34,
                      height: 38,
                      borderRadius: 10,
                      display: 'grid',
                      placeItems: 'center',
                      outline: '2px dashed color-mix(in srgb, var(--ink) 45%, transparent)',
                      outlineOffset: -2,
                    }}
                  >
                    {q}
                  </span>
                ))}
              </div>
            ))}
          </section>
        }
        act={
          <Btn size="lg" icon={CalendarSearch} to="poll/new">
            {t('Find a night')}
          </Btn>
        }
        kids={
          <Rows>
            <Row
              icon={ClipboardPaste}
              title={t('Already been playing?')}
              note={t('Bring the old scores and skip the empty table')}
              to="nights/import"
            />
          </Rows>
        }
      />
    )
  const pl = is === 'player',
    ask = is === 'asking' || pl
  return (
    <First
      tab="matches"
      who={pl ? real('zoe') : undefined}
      sky="orange"
      top={seg}
      count={ask ? 1 : 0}
      h={ask ? t('Nearly a match.') : t('Your first one goes here.')}
      p={
        pl
          ? t('Thursday’s on three. You’d make it four.')
          : ask
            ? t('Thursday’s on three. One more yes and somebody books it.')
            : t('It needs a night, a court and four people. You can start with any of them.')
      }
      pic={
        <section className="chalk" style={{ gap: 14 }}>
          <div className="row between">
            <span className="title">{ask ? t('Thursday, probably') : t('Some evening soon')}</span>
            <span className="num" aria-hidden="true">
              {ask ? '3/4' : '?'}
            </span>
          </div>
          <div className="row" style={{ gap: 12 }}>
            {(pl
              ? [me(), real('jay'), real('finn'), chalk('Zoe')]
              : [me(), ...pals().slice(0, 3).map(chalk)]
            ).map((m, i) => (
              <Token
                key={i}
                me={ask && !pl && i < 3 && i > 0 ? real(['jay', 'finn'][i - 1] as Name) : m}
                size={52}
              />
            ))}
          </div>
          <p className="small q">
            {ask ? t('Court still to book') : t('Court still to book. People still to ask.')}
          </p>
        </section>
      }
      act={
        pl ? (
          <Btn size="lg" to="poll">
            {t('Pick your nights')}
          </Btn>
        ) : ask ? (
          <Btn size="lg" to="poll#short">
            {t('See everyone’s answers')}
          </Btn>
        ) : (
          <>
            <Btn size="lg" icon={CalendarSearch} to="poll/new">
              {t('Start with a night')}
            </Btn>
            <Btn soft icon={Plus} to="match/new">
              {t('Start with a court')}
            </Btn>
          </>
        )
      }
      kids={<Road now={ask ? 1 : 0} mine={!pl} four={ask ? undefined : 1} />}
    />
  )
}
function CupTab({ member }: { member?: boolean }) {
  const t = useT(),
    { s } = useApp()
  const self = member ? real('zoe') : me(),
    pic2 = member ? me() : real('jay')
  return (
    <First
      tab="cup"
      sky="violet"
      who={self}
      h={t('Two more and there’s a Cup.')}
      p={
        member
          ? t(
              'You swap partners every match and keep your own points. Maya starts it once there are four of you.',
            )
          : t(
              'You swap partners every match and keep your own points. Four people and it’s yours to start.',
            )
      }
      pic={
        <div style={{ display: 'grid', placeItems: 'center' }}>
          <img src={A + 'cup.webp'} alt="" style={{ width: s === 'phone' ? '52%' : 300 }} />
        </div>
      }
      act={
        <>
          <Btn size="lg" icon={Play} to="cup/preview">
            {t('Play a pretend Cup')}
          </Btn>
          {!member && (
            <Btn soft icon={UserPlus} to="first/send">
              {t('Get two more in')}
            </Btn>
          )}
        </>
      }
      kids={
        <>
          <section className="chalk">
            <div className="row between">
              <h2 className="title" style={{ fontSize: 24 }}>
                {t('How it might end')}
              </h2>
              <Tag>{t('Pretend')}</Tag>
            </div>
            {(
              [
                [t('You'), 10],
                [pic2.name, 7],
                ...(member ? ['Jay', 'Finn'] : ['Finn', 'Zoe']).map(
                  (x, i) => [x, i ? 1 : 4] as [string, number],
                ),
              ] as [string, number][]
            ).map(([w, p], i) => (
              <div className="row" key={w}>
                <span className="num sm" style={{ width: 18 }}>
                  {i + 1}
                </span>
                <Token me={i ? (i === 1 ? pic2 : chalk(w)) : self} size={32} />
                <b className="grow">{w}</b>
                <span className="num sm">{p}</span>
              </div>
            ))}
          </section>
          <Rows>
            {[
              ['4', t('Players to start one. More is fine.')],
              ['3', t('Points for a win. A draw is one.')],
              ['1', t('Champion. Your partner gets nothing.')],
            ].map(([k, x]) => (
              <Row
                key={k}
                lead={
                  <span className="num" style={{ width: 26, textAlign: 'center' }}>
                    {k}
                  </span>
                }
                title={x}
              />
            ))}
          </Rows>
        </>
      }
    />
  )
}
const SEASON = [
  [50, 50, 50, 50],
  [100, 100, 0, 0],
  [100, 50, 50, 0],
  [67, 67, 33, 33],
  [75, 50, 50, 25],
  [60, 60, 40, 40],
  [50, 67, 50, 33],
  [57, 71, 43, 29],
]
function StatsTab({ is = 'level' }: { is?: 'level' | 'pretend' | 'after' | 'mine' | 'player' }) {
  const t = useT(),
    { still } = useApp(),
    [k, set] = useState(is === 'pretend' ? 5 : is === 'after' ? 7 : 0),
    [run, go] = useState(false),
    on = k > 0
  useEffect(() => {
    if (!run) return
    if (still) {
      set(7)
      return go(false)
    }
    if (k >= 7) return go(false)
    const id = setTimeout(() => set(k + 1), 850)
    return () => clearTimeout(id)
  }, [run, k])
  if (is === 'mine')
    return (
      <First
        tab="stats"
        sky="lilac"
        who={{ name: 'Alba', colour: PEOPLE.alba.colour, photo: 'alba' }}
        count={1}
        h={t('You’re not on it. Yet.')}
        p={t('One agreed match puts you on the table. Anywhere above Ruby would be a start.')}
        pic={
          <Panel>
            {(
              [
                ['jay', '63.9%', '39 of 61'],
                ['maya', '63.6%', '35 of 55'],
                ['finn', '54.0%', '27 of 50'],
              ] as [Name, string, string][]
            ).map(([w, r, o], i) => (
              <div className="row" key={w}>
                <span className="num sm" style={{ width: 18 }}>
                  {i + 1}
                </span>
                <Coin who={w} size={38} />
                <b className="grow">{PEOPLE[w].name}</b>
                <span className="small q">{o}</span>
                <span className="num sm" style={{ minWidth: 66, textAlign: 'right' }}>
                  {r}
                </span>
              </div>
            ))}
            <p className="small q">{t('and five more')}</p>
            <div
              className="row"
              style={{
                padding: 10,
                margin: '0 -6px',
                borderRadius: 16,
                outline: '2.5px dashed var(--edge)',
              }}
            >
              <span className="num sm" style={{ width: 18 }}>
                ?
              </span>
              <Token me={{ name: 'Alba', colour: PEOPLE.alba.colour, photo: 'alba' }} size={38} />
              <b className="grow">{t('You')}</b>
              <span className="small q">{t('Yet to play')}</span>
            </div>
          </Panel>
        }
        act={
          <Btn size="lg" to="match">
            {t('Get on Thursday’s match')}
          </Btn>
        }
        kids={
          <Rows>
            <Row
              icon={Target}
              title={t('Call the score from the bench')}
              note={t('Points for guessing right, no running involved')}
              to="predict"
            />
            <Row
              icon={Award}
              title={t('First serve')}
              note={t('Your first badge, for turning up')}
              to="first/badges"
            />
          </Rows>
        }
      />
    )
  const pl = is === 'player',
    self = pl ? real('zoe') : me(),
    v = SEASON[k],
    W: [string, Me, string][] = [
      [t('You'), self, pl ? '#f5f6ff' : COLOURS[0]],
      ...(pl ? ['Maya', 'Jay', 'Finn'] : pals().slice(0, 3)).map(
        (x, i) =>
          [
            x,
            pl
              ? real(['maya', 'jay', 'finn'][i] as Name)
              : on
                ? { ...made(x, i), colour: '#f5f6ff' }
                : chalk(x),
            pl && !i ? COLOURS[0] : TINT[i],
          ] as [string, Me, string],
      ),
    ],
    rank = [0, 1, 2, 3].sort((a, b) => v[b] - v[a] || a - b),
    top = W[rank[0]][0]
  return (
    <First
      tab="stats"
      sky="lilac"
      who={self}
      h={
        !on
          ? t('All square. Enjoy it.')
          : k === 7 && !run
            ? t('None of that counts.')
            : rank[0]
              ? t('{0}’s top.', top)
              : t('You’re top.')
      }
      p={
        !on
          ? t('Nobody’s played, so nobody’s losing. One match and this starts moving.')
          : k === 7 && !run
            ? t('Yours starts level, on your first night.')
            : t('Match {0} of 7, all made up.', k)
      }
      pic={
        <Panel>
          <div className="row between">
            <b className="small">{t('Win rate')}</b>
            {on && <Tag tone="lime">{t('Pretend')}</Tag>}
          </div>
          <div className={cx('f-race', !on && 'off')} style={{ height: 4 * 50 }}>
            {W.map(([w, m, c], i) => (
              <div key={i} style={{ transform: `translateY(${rank.indexOf(i) * 50}px)` }}>
                <span className="num sm" style={{ width: 16 }}>
                  {on ? rank.indexOf(i) + 1 : '-'}
                </span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="bar" style={{ width: `${34 + v[i] * 0.64}%`, background: c }}>
                    {w}
                    <Token me={m} size={28} />
                  </span>
                </span>
                <span className="num sm" style={{ minWidth: 50, textAlign: 'right' }}>
                  {on ? v[i] + '%' : ''}
                </span>
              </div>
            ))}
          </div>
        </Panel>
      }
      act={
        <>
          <Btn
            size="lg"
            icon={Play}
            busy={run && !still}
            onClick={() => {
              set(0)
              go(true)
            }}
          >
            {on ? t('Run it again') : t('Run a pretend season')}
          </Btn>
          <Btn soft icon={CalendarSearch} to="poll/new">
            {t('Find a night')}
          </Btn>
        </>
      }
      kids={
        <>
          <Group title={t('What you’ll be arguing about')}>
            <Rows>
              <Row
                lead={<span className="f-step later" />}
                title={t('Who owns who')}
                note={t('After one match')}
              />
              <Row
                lead={<span className="f-step later" />}
                title={t('Who’s better together')}
                note={t('After two or three')}
              />
              <Row
                lead={<span className="f-step later" />}
                title={t('Who’s carrying who')}
                note={t('Give it a month. Bring tissues')}
              />
            </Rows>
          </Group>
          {!pl && (
            <Rows>
              <Row
                icon={ClipboardPaste}
                title={t('Already been playing?')}
                note={t('Bring the old scores and skip the empty table')}
                to="nights/import"
              />
            </Rows>
          )}
        </>
      }
    />
  )
}
function SquadTab({ is = 'alone' }: { is?: 'alone' | 'two' | 'four' | 'player' | 'short' }) {
  const t = useT(),
    { s } = useApp(),
    P = pals(),
    two = is === 'two',
    view = s === 'phone' ? 'side' : 'corner',
    short = is === 'short',
    pl = is === 'player' || short
  if (pl || is === 'four') {
    const w = (
      short ? ['zoe', 'maya'] : pl ? ['zoe', 'maya', 'jay', 'finn'] : ['maya', 'jay', 'finn', 'zoe']
    ) as Name[]
    return (
      <First
        tab="squad"
        sky="pink"
        who={pl ? real('zoe') : undefined}
        count={pl ? 1 : 0}
        h={short ? t('Two of you. Halfway.') : t('Four of you. No excuses.')}
        p={
          short
            ? t('Two more makes a match. Maya has the link, so ask them to send it round.')
            : pl
              ? t('That’s a match. More can join any time, and Maya has the link.')
              : t(
                  'That’s a match. More can join any time, and a fifth saves you when somebody drops out.',
                )
        }
        pic={
          <Scene
            view={view as any}
            sky="pink"
            turf="blue"
            coin={2.2}
            motion="drop"
            people={gaps([0, 1, 2, 3].map((i) => (w[i] ? { me: real(w[i]) } : null))) as any}
            extra={place(w.map((x) => ({ me: real(x) })))}
          />
        }
        act={
          <>
            <Btn size="lg" icon={CalendarSearch} to="poll/new">
              {t('Find a night')}
            </Btn>
            {!pl && (
              <Btn soft icon={UserPlus} to="first/send">
                {t('Invite a fifth')}
              </Btn>
            )}
          </>
        }
        kids={
          <Group title={t('In')}>
            <Rows>
              {w.map((x, i) => (
                <Row
                  key={x}
                  lead={<Coin who={x} size={40} />}
                  title={i ? PEOPLE[x].name : t('You')}
                  note={
                    x === 'maya'
                      ? t('Organiser')
                      : i
                        ? t('Nothing on their record yet')
                        : t('Spotless record')
                  }
                  to={i ? 'squad/person#new' : 'account'}
                />
              ))}
            </Rows>
          </Group>
        }
      />
    )
  }
  return (
    <First
      tab="squad"
      sky="pink"
      h={two ? t('Two real, two chalk.') : t('It’s mostly chalk.')}
      p={
        two
          ? t('Jay’s in. Finn and Zoe turn solid when they join.')
          : t('You’re the only one here. They turn solid when they join.')
      }
      pic={
        <Scene
          view={view as any}
          sky="pink"
          turf="blue"
          coin={2.2}
          motion="drop"
          extra={place([
            { me: me() },
            two ? { me: real('jay') } : { me: chalk(P[0]) },
            { me: chalk(two ? 'Finn' : P[1]) },
            { me: chalk(two ? 'Zoe' : P[2]) },
          ])}
        />
      }
      act={
        <Btn size="lg" icon={UserPlus} to="first/send">
          {two ? t('Prod the other two') : t('Send them the link')}
        </Btn>
      }
      kids={
        <>
          <Group title={t('In')}>
            <Rows>
              <Row
                lead={<Token me={me()} size={40} />}
                title={t('You')}
                note={t('Organiser')}
                to="account"
              />
              {two && (
                <Row
                  lead={<Coin who="jay" size={40} />}
                  title="Jay"
                  note={t('Joined today')}
                  to="squad/person#new"
                />
              )}
            </Rows>
          </Group>
          <Group title={t('In chalk')} more={t('Change names')} to="first/mates">
            <Rows>
              {(two ? ['Finn', 'Zoe'] : P).map((x) => (
                <Row
                  key={x}
                  lead={<Token me={chalk(x)} size={40} />}
                  title={x}
                  note={t('Not here yet')}
                />
              ))}
            </Rows>
          </Group>
          <Note icon={Lock}>{t('Chalk names are only on this phone. Nobody else sees them.')}</Note>
        </>
      }
    />
  )
}
function BadgesPage() {
  const t = useT(),
    { s } = useApp(),
    B = [
      ['First serve', 'Play your first match', 'coin', Zap, COLOURS[0]],
      ['Off the mark', 'Win one', 'shield', Trophy, COLOURS[1]],
      ['Never say die', 'Win from a set down', 'coin', HeartPulse, COLOURS[2]],
      ['Daylight robbery', 'Win with fewer games than they got', 'shield', Target, COLOURS[4]],
    ] as const
  return (
    <First
      tab="stats"
      back
      title={t('Badges')}
      actions={<span />}
      sky="violet"
      h={t('Nought out of 70.')}
      p={t(
        'One’s guaranteed the first time you play. The other three are there if you’re good, or lucky.',
      )}
      pic={
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: s === 'phone' ? '1fr 1fr' : 'repeat(4,1fr)',
            gap: 12,
          }}
        >
          {B.map(([a, b, sh, I, c], i) => (
            <section
              className={i ? 'chalk' : 'panel'}
              key={a}
              style={{ alignItems: 'center', textAlign: 'center', gap: 8 }}
            >
              <Medal shape={sh} icon={I} size={72} colour={c} locked={!!i} />
              <b>{t(a)}</b>
              <span className="small q">{t(b)}</span>
            </section>
          ))}
        </div>
      }
      act={
        <Btn size="lg" icon={CalendarSearch} to="poll/new">
          {t('Get that first one')}
        </Btn>
      }
      kids={
        <Rows>
          <Row
            icon={Award}
            title={t('See all 70')}
            note={t('Some of them are insults')}
            to="badges#want"
          />
        </Rows>
      }
    />
  )
}

/* ---------- 7. The first agreed score. Chalk goes solid. */
function Result({ is = 'won' }: { is?: 'won' | 'lost' }) {
  const t = useT(),
    { s, go } = useApp(),
    won = is === 'won',
    on = useBeat(1100, true, is),
    big = s !== 'phone',
    T: [Name, boolean][] = won
      ? [
          ['maya', true],
          ['jay', true],
          ['finn', false],
          ['zoe', false],
        ]
      : [
          ['finn', true],
          ['zoe', true],
          ['maya', false],
          ['jay', false],
        ]
  const acts = (
    <>
      <Btn size="lg" icon={CalendarPlus} to="match/new">
        {t('Same time next week?')}
      </Btn>
      <Btn soft icon={Share2} to="share/result">
        {t('Send the proof')}
      </Btn>
    </>
  )
  const table = (
    <section className={cx(on ? 'panel' : 'chalk')} style={{ transition: 'background .4s' }}>
      <div className="row between">
        <b>{t('The league')}</b>
        <span className="small q">{t('1 match')}</span>
      </div>
      {T.map(([w, x], i) => (
        <div className="row" key={w} style={{ minHeight: 44 }}>
          <span className="num sm" style={{ width: 18 }}>
            {on ? (x ? 1 : 3) : '-'}
          </span>
          {on ? <Coin who={w} size={38} /> : <Token me={chalk(PEOPLE[w].name)} size={38} />}
          <b className="grow">{w === 'maya' ? t('You') : PEOPLE[w].name}</b>
          <span className="num sm">{on ? (x ? '100%' : '0%') : ''}</span>
        </div>
      ))}
    </section>
  )
  return (
    <Page
      nav={false}
      sky={won ? 'lime' : 'orange'}
      bar={false}
      dock={big ? undefined : acts}
      bodyStyle={{ paddingBottom: big ? 40 : 200 }}
    >
      <style>{CSS}</style>
      {won && <Rain n={big ? 40 : 24} />}
      <div className="row" style={{ minHeight: 56 }}>
        <IconBtn icon={X} label={t('Close')} onClick={() => go('home')} />
      </div>
      <h1 className="shout" style={{ fontSize: big ? undefined : 'calc(66px * var(--hs,1))' }}>
        <span className="mask">
          <span>{t('It’s official.')}</span>
        </span>
      </h1>
      <p className="lead q">
        {won
          ? t('You and Jay beat Finn and Zoe. That’s one match, so it’s a league now.')
          : t('Finn and Zoe beat you and Jay. That’s one match, so it’s a league now. Sorry.')}
      </p>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: big ? '1fr 1fr' : '1fr',
          gap: 14,
          alignItems: 'start',
        }}
      >
        <div className="col g16">
          {big && (
            <Scene
              sky={won ? 'lime' : 'orange'}
              turf="blue"
              coin={2.2}
              motion={won ? 'hop' : undefined}
              paint={won ? { near: '2', far: '1' } : { near: '1', far: '2' }}
              extra={stand(
                [{ me: me() }, { me: real('jay') }, { me: real('finn') }, { me: real('zoe') }],
                [
                  [-3, 8.6],
                  [3.2, 8.4],
                  [-3, -8.6],
                  [3.2, -8.4],
                ],
              ).map((q) => ({ ...q, under: q.x > 0 }))}
            />
          )}
          {big ? <div className="row wrap">{acts}</div> : table}
        </div>
        <div className="col g16">
          {big && table}
          <Panel tone="violet">
            <div className="row">
              <Medal shape="coin" icon={Zap} size={60} colour={COLOURS[0]} />
              <div className="grow">
                <b>{won ? t('First serve, and Off the mark') : t('First serve')}</b>
                <p className="small q">
                  {won
                    ? t('Two badges on your first night. Unbearable.')
                    : t('A badge for turning up. You’ve earned it.')}
                </p>
              </div>
            </div>
          </Panel>
          <Group title={t('Now switched on')}>
            <Rows>
              <Row
                icon={Target}
                title={t('Who owns who')}
                note={won ? t('You 1, Finn 0') : t('Finn 1, you 0')}
                to="stats/rivals"
              />
              <Row
                icon={Trophy}
                title={t('The Cup')}
                note={t('Four of you, so you can start one')}
                to="cup#before"
              />
            </Rows>
          </Group>
        </div>
      </div>
    </Page>
  )
}

const st = (id: string, name: string, params: any = {}, reg?: string[]) => ({ id, name, params, reg }),
  ev = (id: string, device = 'iphone', theme: 'dark' | 'light' = 'light') => ({ device, theme, id })
const LOCAL =
  'Chalk names live on this device only, under this squad. Never send them, log them or turn them into profiles. Drop a chalk name when somebody whose court name or first name matches joins, ignoring case and accents; if none matches, take the next free place. Clear the rest after the first agreed result.'
const screens: Screen[] = [
  {
    id: 'first/mates',
    title: 'Who do you play with?',
    section: SEC,
    status: 'new',
    kind: 'full',
    states: [
      st('empty', 'Nobody yet'),
      st('typing', 'Two names down', { names: ['Jay', 'Finn', ''] }),
      st('three', 'That’s a four', { names: MATES }),
      st('five', 'Five of you', { names: [...MATES, 'Liv'] }),
    ],
    render: (p) => <Mates key={JSON.stringify(p)} {...p} />,
    why: 'The first thing you do is about your mates, not a settings form. Their names land on your court as you type, in chalk, and everything after this uses them.',
    build: {
      all:
        LOCAL +
        ' Comes straight after the squad is created. Three names switch the button on; Skip goes to the invite.',
      web: 'localStorage, keyed by squad. Enter moves to the next field.',
    },
    motion: ['Drop'],
  },
  {
    id: 'first/taste',
    title: 'A pretend night',
    section: SEC,
    status: 'new',
    kind: 'full',
    states: [
      st('four', 'Four of you'),
      st('five', 'Five of you', { five: true }),
      st('rest', 'Somebody sits', { five: true, beat: 'rest' }),
      st('teams', 'The teams', { beat: 'teams' }),
      st('score', 'You decide who wins', { beat: 'score' }),
      st('won', 'You won', { beat: 'won' }),
      st('lost', 'You didn’t', { beat: 'lost' }),
      st('table', 'What it does to the table', { beat: 'table' }),
      st('end', 'None of that happened', { beat: 'end' }),
      st('guest', 'While you wait to be let in', { guest: true }),
    ],
    render: (p) => <Taste key={JSON.stringify(p)} {...p} />,
    why: 'You feel the whole app in about thirty seconds, with your own mates’ names, before a single one has joined. The last screen takes the colour back out of them, and that’s the reason to press invite.',
    build: {
      all: 'On court, names are six letters at most, the same as a court name, so they always fit. All local. It never calls the server, the draw, stats or badges, and “Pretend” stays on screen throughout. The draw always puts you with the first name. Won and lost both lead to a table. Reuse the real parts, not copies: court, coins, ball rain, table row. A person waiting for approval sees only their own name, the organiser’s, and faces the invite already showed them; the other two are made up. Can be left at any moment and replayed from Home.',
      web: 'Escape leaves. Focus moves to the headline on every step.',
    },
    motion: ['Drop', 'Ball rain'],
  },
  {
    id: 'first/send',
    title: 'Get them in',
    section: SEC,
    status: 'changed',
    kind: 'sheet',
    states: [
      st('cheeky', 'Cheeky'),
      st('straight', 'Straight', { tone: 'straight' }),
      st('night', 'With a night', { tone: 'night' }),
      st('sent', 'Did it go?', { sent: true }),
    ],
    render: (p) => <Send key={JSON.stringify(p)} {...p} />,
    why: 'The hardest part of an invite is what to say with it. Pick a tone and it’s written.',
    build: {
      all: 'Makes the invite if there isn’t a live one, then opens the share sheet with the words and the link. Organiser only. We can’t know whether it was sent, so ask, and never claim that somebody has seen it. The link never appears on screen in full.',
      web: 'navigator.share on phones, copy on desktop.',
    },
  },
  {
    id: 'first/home',
    title: 'Home, before the first match',
    section: SEC,
    status: 'changed',
    kind: 'page',
    states: [
      st('alone', 'Three in chalk'),
      st('blank', 'Skipped the names', { is: 'blank' }),
      st('sent', 'Invite sent', { is: 'sent' }),
      st('stuck', 'A day later, nobody', { is: 'stuck' }),
      st('gate', 'First one knocks', { is: 'gate' }),
      st('two', 'Two in', { is: 'two' }),
      st('four', 'Four in, no night', { is: 'four' }),
      st('asking', 'Waiting on answers', { is: 'asking' }),
      st('works', 'A night works', { is: 'works' }),
      st('booked', 'It’s booked', { is: 'booked' }),
      st('tonight', 'First match day', { is: 'tonight' }),
      st('score', 'It’s finished', { is: 'score' }),
      st('p-on', 'Player: a match needs you', { is: 'p-on' }),
      st('p-poll', 'Player: pick your nights', { is: 'p-poll' }),
      st('p-nothing', 'Player: nothing booked', { is: 'p-nothing' }),
      st('p-short', 'Player: not four yet', { is: 'p-short' }),
      st('p-busy', 'Player: joined an old squad', { is: 'p-busy' }),
      st('p-said', 'Player: in for Thursday', { is: 'p-busy', said: true }),
    ],
    render: (p) => <Home key={JSON.stringify(p)} {...p} />,
    why: 'There’s always one headline and one obvious button, and they change the moment something happens. The five steps underneath show how close you are. A new player gets the same page with their own job on it, not the organiser’s.',
    build: {
      all: 'Pick the state from real data, in this order: a finished match with no score, today’s match, a booking, a poll slot with four, an open poll, four or more players, someone waiting, an invite sent, nobody. Use it until this person has one agreed result, then the normal Home takes over. “Joined an old squad” is for someone new where others have results. Only the organiser sees invite buttons. Anyone can ask about nights or add a court. “A day later” shows 24 hours after an invite was made with nobody in; it’s a screen, not an alert. The five steps are worked out each time, not stored. No streaks, ranks or percentages for somebody who hasn’t played.',
      web: 'Replaces FirstMatch in Home, Matches and Stats.',
    },
    motion: ['Drop'],
  },
  {
    id: 'first/book',
    title: 'Book it at your club',
    section: SEC,
    status: 'new',
    kind: 'sheet',
    states: [
      st('how', 'Before you go'),
      st('back', 'Back from booking', { is: 'back' }),
      st('full', 'Nothing was free', { is: 'full' }),
    ],
    render: (p) => <Book key={p.is} {...p} />,
    why: 'We don’t book courts, and this is where people leave the app. So it says what to ask for, and it’s waiting with the right question when they come back.',
    build: {
      all: 'Never suggest we book or pay. “Back from booking” appears once when the app returns to the front within an hour of pressing “Going to book it now”; keep that time on the device. Only read the clipboard when they press Paste. “Go for” offers the next best slot from the poll, and a slot still needs four free to become a booking from the poll, so with three the court is added as an ordinary booking.',
    },
  },
  {
    id: 'first/matches',
    title: 'Matches, before the first',
    section: SEC,
    status: 'changed',
    kind: 'page',
    states: [
      st('none', 'Nothing yet'),
      st('asking', 'Nearly one', { is: 'asking' }),
      st('results', 'Results', { is: 'results' }),
      st('player', 'Player: needs your nights', { is: 'player' }),
    ],
    render: (p) => <MatchesTab key={p.is} {...p} />,
    why: 'An empty list becomes a chalk ticket with the gaps showing. You can see what a match needs, and fill any part first.',
    build: {
      all: 'Old scores can only be brought in by the organiser, or by anyone if the squad allows it, and need four people who’ve joined. Hide that row until then.',
    },
  },
  {
    id: 'first/cup',
    title: 'The Cup, before there are four',
    section: SEC,
    status: 'changed',
    kind: 'page',
    states: [st('two', 'Organiser'), st('member', 'Player', { member: true })],
    render: (p) => <CupTab key={JSON.stringify(p)} {...p} />,
    why: 'It says how many more you need, and lets you play a pretend one now.',
    build: {
      all: 'A Cup needs four players. From four, use the normal “before there is one” page. The count is four minus the people who’ve joined.',
    },
  },
  {
    id: 'first/stats',
    title: 'Stats, before the first result',
    section: SEC,
    status: 'changed',
    kind: 'page',
    states: [
      st('level', 'All square'),
      st('pretend', 'A pretend season', { is: 'pretend' }),
      st('after', 'When it stops', { is: 'after' }),
      st('mine', 'New in an old squad', { is: 'mine' }),
      st('player', 'Player', { is: 'player' }),
    ],
    render: (p) => <StatsTab key={p.is} {...p} />,
    why: 'The race is the best thing in Stats, so you get to watch one with your own names instead of a grid of A, B, C and D.',
    build: {
      all: 'The pretend season is seven fixed rows of numbers, stored in the app. Label it for as long as it’s on screen and put everybody back to level afterwards. Never mix it with real figures, sharing or export.',
    },
  },
  {
    id: 'first/squad',
    title: 'Squad, before they join',
    section: SEC,
    status: 'changed',
    kind: 'page',
    states: [
      st('alone', 'Only you'),
      st('two', 'Jay’s in', { is: 'two' }),
      st('four', 'Four of you', { is: 'four' }),
      st('player', 'Player', { is: 'player' }),
      st('short', 'Player, two of you', { is: 'short' }),
    ],
    render: (p) => <SquadTab key={p.is} {...p} />,
    why: 'You can see who’s missing by name, which is a better nudge than a number.',
    build: { all: LOCAL },
  },
  {
    id: 'first/badges',
    title: 'Badges, before the first',
    section: SEC,
    status: 'changed',
    kind: 'page',
    render: () => <BadgesPage />,
    why: 'It shows four you could win on your first night, not a wall of 70 locks.',
    build: {
      all: 'These four all have a goal of one in badges.ts: First serve, Off the mark, Never say die and Daylight robbery. Only the first is certain.',
    },
  },
  {
    id: 'first/result',
    title: 'The first result',
    section: SEC,
    status: 'new',
    kind: 'full',
    states: [st('won', 'You won'), st('lost', 'You lost', { is: 'lost' })],
    render: (p) => <Result key={p.is} {...p} />,
    why: 'The first agreed score is the moment it becomes a real league. Chalk goes solid, you get a badge, and the biggest button is next week.',
    build: {
      all: 'Once per person, after the normal result screen, the first time an agreed result includes them. Others in the squad see the normal one. “Same time next week” copies the weekday and time, never the court or link. Don’t show it if old scores were brought in first.',
    },
    motion: ['Ball rain'],
  },
]
const journeys: Journey[] = [
  {
    id: 'first-organiser',
    title: 'From nobody to a first match',
    who: 'Maya, who’s just started a squad',
    goal: 'Four people, one night, one agreed score',
    steps: [
      { screen: 'start', state: 'typed', does: 'Names the squad' },
      { screen: 'first/mates', state: 'empty', does: 'Is asked who they play with' },
      { screen: 'first/mates', state: 'three', does: 'Puts three mates on the court in chalk' },
      { screen: 'first/taste', state: 'four', does: 'Presses to draw the teams' },
      { screen: 'first/taste', state: 'teams', does: 'Gets Jay' },
      { screen: 'first/taste', state: 'score', does: 'Decides who wins' },
      { screen: 'first/taste', state: 'won', does: 'Enjoys it far too much' },
      { screen: 'first/taste', state: 'end', does: 'Finds out none of it’s real yet' },
      { screen: 'first/send', state: 'cheeky', does: 'Sends the message' },
      { screen: 'first/home', state: 'sent', does: 'Uses the wait to ask about nights' },
      { screen: 'first/home', state: 'gate', does: 'Lets Jay in' },
      { screen: 'first/home', state: 'two', does: 'Watches the chalk go solid' },
      { screen: 'first/home', state: 'four', does: 'Has four and needs a night' },
      { screen: 'first/home', state: 'works', does: 'Sees Thursday works' },
      { screen: 'first/book', state: 'how', does: 'Finds out what to ask the club for' },
      { screen: 'match/new', state: 'read', does: 'Pastes the booking' },
      { screen: 'first/home', state: 'booked', does: 'Knows what happens on the night' },
      { screen: 'first/home', state: 'tonight', does: 'Draws the teams at the court' },
      { screen: 'first/home', state: 'score', does: 'Adds the score' },
      { screen: 'first/result', state: 'won', does: 'Gets a league, a badge and next week' },
    ],
    edges: [
      {
        when: 'Skips the names',
        screen: 'first/home',
        state: 'blank',
        then: 'Home still works, with question marks',
      },
      {
        when: 'There are five of them',
        screen: 'first/taste',
        state: 'five',
        then: 'The pretend night includes the sit-out',
      },
      {
        when: 'Nobody joins for a day',
        screen: 'first/home',
        state: 'stuck',
        then: 'A better message, with a night in it',
      },
      { when: 'The club’s full', screen: 'first/book', state: 'full', then: 'The next best night' },
      {
        when: 'They’ve played for years',
        screen: 'first/matches',
        state: 'results',
        then: 'Bring the old scores in',
      },
      { when: 'They lose the first one', screen: 'first/result', state: 'lost', then: 'A badge anyway' },
    ],
  },
  {
    id: 'first-player',
    title: 'Invited, and playing by Thursday',
    who: 'Zoe, sent a link by Maya',
    goal: 'In the squad and in a match',
    steps: [
      { screen: 'join', state: 'open', does: 'Opens the link' },
      { screen: 'join/waiting', state: 'asked', does: 'Waits to be let in' },
      { screen: 'first/taste', state: 'guest', does: 'Plays a pretend night while waiting' },
      { screen: 'join/in', state: 'live', does: 'Gets let in' },
      { screen: 'first/home', state: 'p-poll', does: 'Picks the nights they can do' },
      { screen: 'first/home', state: 'p-on', does: 'Says yes and makes it four' },
      { screen: 'first/result', state: 'lost', does: 'Loses, gets a badge, books a rematch' },
    ],
    edges: [
      {
        when: 'Nothing’s booked',
        screen: 'first/home',
        state: 'p-nothing',
        then: 'Anyone can start one',
      },
      {
        when: 'There aren’t four yet',
        screen: 'first/home',
        state: 'p-short',
        then: 'Says when they’re free',
      },
      {
        when: 'The squad’s been going for months',
        screen: 'first/home',
        state: 'p-busy',
        then: 'A clean record, and who to watch',
      },
      {
        when: 'They open Stats first',
        screen: 'first/stats',
        state: 'mine',
        then: 'A chalk place at the bottom of the table',
      },
    ],
  },
  {
    id: 'first-tabs',
    title: 'A nose round an empty app',
    who: 'Maya, pressing everything',
    goal: 'See what each part is for',
    steps: [
      { screen: 'first/home', state: 'alone', does: 'Starts here' },
      { screen: 'first/matches', state: 'none', does: 'Sees what a match needs' },
      { screen: 'first/cup', state: 'two', does: 'Finds out how a Cup works' },
      { screen: 'first/stats', state: 'level', does: 'Runs a pretend season' },
      { screen: 'first/stats', state: 'after', does: 'Goes back to level' },
      { screen: 'first/squad', state: 'alone', does: 'Sees who’s missing' },
      { screen: 'first/badges', does: 'Picks out a first badge' },
    ],
  },
]
export default { screens, journeys } satisfies Section
