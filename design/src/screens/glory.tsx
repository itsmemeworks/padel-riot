/* Scores and disputes, the result, the proof, and the Cup. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  Bell,
  CalendarDays,
  CalendarX,
  Link2,
  RefreshCw,
  CalendarX,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Ellipsis,
  Eye,
  FastForward,
  Gavel,
  History,
  Image as Picture,
  ListChecks,
  Lock,
  MessageCircle,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Scale,
  Share2,
  Shuffle,
  Square,
  Timer,
  Trash2,
  Trophy,
  Undo2,
  UserPlus,
  Users,
  WifiOff,
} from 'lucide-react'
import {
  A,
  Alert,
  AppContext,
  Btn,
  Chip,
  Coin,
  Coins,
  Court as KitCourt,
  cx,
  Field,
  Group,
  IconBtn,
  Medal,
  Menu,
  Meter,
  Note,
  Page,
  Pair,
  Both,
  Panel,
  Row,
  Rows,
  Seg,
  seats,
  Select,
  Sets,
  Sheet,
  Stat,
  Switch,
  Tag,
  Text,
  Tick,
  Toast,
  useApp,
  useT,
  type PageProps,
  letters,
} from '../kit'
import { ME, n, NIGHT, PEOPLE, SQUAD, type Name } from '../data'
import { Four } from './system'
import type { Journey, Screen, Section } from '../registry'

type V = [number, number]
/** The kit's people sit above sheets and alerts unless the court keeps its own layers. */
const Court = (p: Parameters<typeof KitCourt>[0]) => (
  <KitCourt {...p} style={{ isolation: 'isolate', ...p.style }} />
)
type Two = [Name, Name]
const TEAMS = NIGHT.teams,
  SETS = NIGHT.sets
const nn = (a: number, b: number) => `${a}–${b}`
const line = (s: V[]) => s.map(([a, b]) => `${a}\u2060–\u2060${b}`).join(', ')
const useGo = () => useApp().go
/** Steps through a reveal. Still or reduced motion lands on the last frame. */
function useSteps(times: number[], run = true) {
  const { still, play } = useApp(),
    [i, set] = useState(still || !run ? times.length : 0)
  useEffect(() => {
    if (still || !run) return set(times.length)
    set(0)
    const ids = times.map((ms, k) => setTimeout(() => set(k + 1), ms))
    return () => ids.forEach(clearTimeout)
  }, [play, run])
  return [i, () => set(times.length)] as const
}
/** The scroll area is short on a small phone, so the pad packs itself tighter. */
function useShort() {
  const ref = useRef<HTMLDivElement>(null),
    [short, set] = useState(false)
  useEffect(() => {
    const el = ref.current?.closest('.scroll')
    if (!el) return
    const f = () => set(el.clientHeight - parseFloat(getComputedStyle(el).paddingTop) < 640)
    f()
    const o = new ResizeObserver(f)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return [ref, short] as const
}
function useWidth(start = 340) {
  const ref = useRef<HTMLDivElement>(null),
    [w, set] = useState(start)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const f = () => set(el.clientWidth || start)
    f()
    const o = new ResizeObserver(f)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return [ref, w] as const
}

/* ================================================================== the pad */
type PadInit = {
  sets?: V[]
  at?: number
  win?: 0 | 1
  tie?: boolean
  short?: number
  stop?: boolean
  half?: [number | null, number | null]
  guess?: boolean
}
const side = (x: V | null | undefined) =>
  (!x || x[0] === x[1] ? null : x[0] > x[1] ? 0 : 1) as 0 | 1 | null
function usePad({
  sets = [],
  at,
  win: w0,
  tie: t0 = false,
  short: s0,
  stop: st0 = false,
  half: h0,
  guess: g0,
}: PadInit) {
  type S = {
    v: (V | null)[]
    cur: number
    win: 0 | 1 | null
    tie: boolean
    short: number | null
    stop: boolean
    half: [number | null, number | null]
    guess?: boolean
  }
  const c0 = at ?? Math.min(sets.length, 2),
    [s, set] = useState<S>({
      v: [...sets, null, null, null].slice(0, 3) as (V | null)[],
      cur: c0,
      win: w0 ?? side(sets[c0]),
      tie: t0,
      short: s0 ?? null,
      stop: st0,
      half: h0 ?? [null, null],
      guess: g0,
    }),
    past = useRef<S[]>([])
  const to = (x: Partial<S>) => {
    past.current.push(s)
    set({ ...s, guess: false, ...x })
  }
  const score = (v: (V | null)[]) => [
    v.filter((x) => side(x) === 0).length,
    v.filter((x) => side(x) === 1).length,
  ]
  const { v, cur, win, tie, short, stop, half } = s,
    [a, b] = score(v),
    last = v.reduce((m, x, i) => (x ? i : m), -1),
    solid = last >= 0 && v.slice(0, last + 1).every(Boolean)
  const mode: 'tie' | 'timed' | 'sets' = tie && cur === 2 ? 'tie' : short === cur ? 'timed' : 'sets',
    ok = solid && (Math.max(a, b) >= 2 || last === 2 || stop || (short !== null && last === short)),
    who = a === b ? -1 : a > b ? 0 : 1
  const put = (k: number) => {
    if (win === null || mode === 'timed' || (mode === 'sets' && k > 6)) return
    const top = mode === 'tie' ? Math.max(10, k + 2) : k >= 5 ? 7 : 6,
      one: V = win === 0 ? [top, k] : [k, top],
      nx = v.map((x, i) => (i === cur ? one : x)),
      [p, q] = score(nx),
      on = cur < 2 && Math.max(p, q) < 2 && !stop && !nx[cur + 1]
    to({ v: nx, ...(on ? { cur: cur + 1, win: cur ? null : win, guess: !cur } : null) })
  }
  const part = (i: 0 | 1, k: number) => {
    const h = [...half] as typeof half
    h[i] = k
    const full = h[0] !== null && h[1] !== null && h[0] + h[1] > 0
    to({ half: h, v: v.map((x, j) => (j === cur ? (full ? (h as V) : null) : x)) })
  }
  return {
    v,
    cur,
    win,
    guess: !!s.guess,
    asking: win === null || !!s.guess,
    tie,
    short,
    stop,
    half,
    mode,
    ok,
    who,
    a,
    b,
    last,
    put,
    part,
    pick: (i: 0 | 1) =>
      to({
        win: i,
        ...(v[cur] && side(v[cur]) !== i
          ? { v: v.map((x, j) => (j === cur ? ([x![1], x![0]] as V) : x)) }
          : null),
      }),
    open: (i: number) => {
      if (i <= last + 1) to({ cur: i, win: side(v[i]) })
    },
    undo: () => {
      const p = past.current.pop()
      set(p ?? { ...s, v: v.map((x, i) => (i === cur ? null : x)), win: null, half: [null, null] })
    },
    superTie: () =>
      to({
        tie: true,
        stop: false,
        short: null,
        cur: 2,
        win: null,
        v: v.map((x, i) => (i === 2 ? null : x)),
      }),
    timed: () => {
      const i = Math.min(last + 1, 2)
      to({ short: i, tie: false, stop: false, cur: i, win: null, half: [null, null] })
    },
    enough: () => to({ stop: true }),
    clear: () =>
      to({
        v: [null, null, null],
        cur: 0,
        win: null,
        tie: false,
        short: null,
        stop: false,
        half: [null, null],
      }),
  }
}
type Pad = ReturnType<typeof usePad>
const both = (tm: readonly Name[]) => tm.map(n).join(' & ')
const us = (t: any, i: 0 | 1, teams: readonly Two[] = TEAMS) =>
  teams[i].includes(ME)
    ? t('You and {0}', n(teams[i].find((x) => x !== ME)!))
    : t('{0} and {1}', n(teams[i][0]), n(teams[i][1]))
/** The question, then the answer. It reads the result back in words before anything is sent. */
function usePadLine(p: Pad, teams: readonly Two[] = TEAMS) {
  const t = useT()
  if (p.ok) {
    if (p.who < 0) return p.a ? t('A draw. A set each.') : t('A draw. Dead level.')
    const w = us(t, p.who as 0 | 1, teams),
      hi = Math.max(p.a, p.b),
      lo = Math.min(p.a, p.b)
    return p.tie
      ? t('{0}, on a super tie-break.', w)
      : hi === 3
        ? t('{0}, all three sets.', w)
        : hi === 2
          ? lo
            ? t('{0}, two sets to one.', w)
            : t('{0}, in straight sets.', w)
          : t('{0}, by a set.', w)
  }
  if (p.mode === 'timed') return t('Where did it stop?')
  if (p.guess)
    return teams[p.win!].includes(ME)
      ? t('Second set. Still you two?')
      : t('Second set. Still {0}?', both(teams[p.win!]))
  if (p.win !== null)
    return teams[1 - p.win].includes(ME)
      ? t('And you two got?')
      : t('And {0} got?', both(teams[1 - p.win]))
  return p.mode === 'tie'
    ? t('Who took the tie-break?')
    : [t('Who took the first?'), t('And the second?'), t('And the decider?')][p.cur]
}
const key = (on: boolean, live: boolean, h: number): CSSProperties => ({
  minHeight: h,
  borderRadius: 18,
  display: 'grid',
  placeItems: 'center',
  textAlign: 'center',
  font: '400 31px/1 Anton',
  background: on ? '#d8ff3e' : live ? '#f5f6ff' : '#1b245f',
  color: on || live ? '#0c1240' : '#aab4e2',
  boxShadow: on ? '0 0 0 3px #f5f6ff' : undefined,
  transition: 'background .15s',
})
/** The bright things are the next thing to press. First the pairs light up, then the numbers. */
function Board({ p, sm, teams = TEAMS }: { p: Pad; sm?: boolean; teams?: readonly Two[] }) {
  const t = useT(),
    rows = p.v.map((x, i) => (p.mode === 'timed' && i === p.cur ? p.half : x)),
    cols = p.stop ? Math.max(p.last + 1, p.cur + 1) : p.short !== null ? p.short + 1 : 3
  return (
    <Panel style={sm ? { padding: '10px 12px' } : undefined}>
      <div className="sets" style={{ gap: sm ? '6px 10px' : undefined }}>
        {teams.map((tm, i) => [
          <Pair key={'p' + i} who={tm} size={sm ? 26 : 34} />,
          <span className="cells" key={'c' + i}>
            {rows.slice(0, cols).map((x, j) => {
              const full = x && x[i] !== null && x[1 - i] !== null,
                big = full ? x[i]! > x[1 - i]! : p.cur === j && p.win === i
              return (
                <button
                  type="button"
                  key={j}
                  aria-label={`${j === 2 && p.tie ? t('Tie-break') : t('Set {0}', j + 1)}, ${both(tm)}, ${x?.[i] ?? t('empty')}`}
                  onClick={() => p.open(j)}
                  className={cx('cell', big ? 'w' : 'l')}
                  style={{
                    minHeight: sm ? 44 : 52,
                    height: 'auto',
                    minWidth: j === 2 && p.tie ? 54 : 46,
                    textAlign: 'center',
                    color: x && !big ? 'var(--on)' : undefined,
                    boxShadow: j === p.cur && !p.ok ? '0 0 0 2.5px var(--chalk)' : undefined,
                  }}
                >
                  {x?.[i] ?? ''}
                </button>
              )
            })}
          </span>,
        ])}
      </div>
      {p.tie && !sm && (
        <p className="tiny q" style={{ textAlign: 'right' }}>
          {t('The last one’s in points, first to ten')}
        </p>
      )}
    </Panel>
  )
}
const Pairs = ({ p, sm, teams = TEAMS }: { p: Pad; sm?: boolean; teams?: readonly Two[] }) => {
  const t = useT()
  return (
    <div className="grid2" role="group" aria-label={t('Who won the set?')}>
      {teams.map((tm, i) => {
        const on = p.win === i,
          live = p.asking,
          bg = on ? '#d8ff3e' : live ? '#f5f6ff' : '#1b245f'
        return (
          <button
            type="button"
            key={i}
            aria-pressed={on}
            onClick={() => p.pick(i as 0 | 1)}
            style={{
              display: 'flex',
              flexDirection: sm ? 'row' : 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 0,
              gap: sm ? 10 : 8,
              minHeight: sm ? 62 : 104,
              padding: '10px 8px',
              borderRadius: 24,
              background: bg,
              color: on || live ? '#0c1240' : '#f5f6ff',
              transition: 'background .15s',
            }}
          >
            <Coins who={tm} size={sm ? 28 : 46} on={bg} />
            <span
              style={{
                minWidth: 0,
                display: 'flex',
                justifyContent: 'center',
                fontSize: sm ? 15 : undefined,
              }}
              className={cx('mid', sm && letters(tm.map(n).join('')).length > 13 && 'stack')}
            >
              <Both who={tm} />
            </span>
          </button>
        )
      })}
    </div>
  )
}
function Keys({
  p,
  sm,
  xs,
  teams = TEAMS,
}: {
  p: Pad
  sm?: boolean
  xs?: boolean
  teams?: readonly Two[]
}) {
  const t = useT(),
    live = p.win !== null,
    h = xs && p.mode === 'tie' ? 46 : sm ? 54 : 66,
    x = p.v[p.cur],
    lost = x && live ? x[1 - p.win!] : null
  if (p.mode === 'timed')
    return (
      <div className="col" style={{ gap: 14 }}>
        {teams.map((tm, i) => (
          <div className="col g8" key={i}>
            <b>{both(tm)}</b>
            <div
              style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 5 }}
              role="group"
              aria-label={t('Games for {0}', both(tm))}
            >
              {[0, 1, 2, 3, 4, 5, 6].map((k) => (
                <button
                  type="button"
                  key={k}
                  aria-pressed={p.half[i] === k}
                  onClick={() => p.part(i as 0 | 1, k)}
                  style={{
                    ...key(p.half[i] === k, true, h - 4),
                    borderRadius: 14,
                    font: '400 27px/1 Anton',
                  }}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  const tie = p.mode === 'tie',
    more = tie && lost !== null && lost >= 9
  return (
    <div
      style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8 }}
      role="group"
      aria-label={live ? t('{0} got', both(teams[1 - p.win!])) : t('Pick who won first')}
    >
      {(tie ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [0, 1, 2, 3, 4, 5, 6]).map((k) => (
        <button
          type="button"
          key={k}
          disabled={!live}
          aria-pressed={lost === k}
          aria-label={tie ? `10–${k}` : k >= 5 ? `7–${k}` : `6–${k}`}
          onClick={() => p.put(k)}
          style={key(lost === k, live, h)}
        >
          {k}
        </button>
      ))}
      {tie && (
        <button
          type="button"
          disabled={!live}
          aria-pressed={more}
          aria-label={t('Nine or more. Press again for one more')}
          onClick={() => p.put(more ? lost! + 1 : 9)}
          style={key(!!more, live, h)}
        >
          {more ? lost : '9+'}
        </button>
      )}
      <button
        type="button"
        aria-label={t('Undo')}
        onClick={p.undo}
        style={{ ...key(false, false, h), gridColumn: tie ? 'span 2' : undefined, color: '#f5f6ff' }}
      >
        <Undo2 size={25} strokeWidth={2.4} />
      </button>
    </div>
  )
}
/** The short ways out: only the ones that could be true at this point. */
const Outs = ({ p }: { p: Pad }) => {
  const t = useT(),
    go = useGo()
  return (
    <div className="chips" style={{ minHeight: 44 }}>
      {p.a === 1 && p.b === 1 && !p.v[2] && !p.tie && p.short === null && !p.stop && (
        <Chip onClick={p.superTie}>{t('Super tie-break')}</Chip>
      )}
      {p.last >= 0 && !p.ok && p.asking && p.mode === 'sets' && (
        <Chip onClick={p.enough}>{t('Stopped there')}</Chip>
      )}
      {(p.ok || p.last < 1) && !p.tie && p.short === null && (
        <Chip
          icon={Ellipsis}
          onClick={() => go('score/other', { sets: p.v.filter(Boolean), at: p.cur, over: true })}
        >
          {t('It didn’t end like that')}
        </Chip>
      )}
      {p.last >= 1 && !p.ok && p.win === null && p.mode === 'sets' && (
        <Chip onClick={p.timed}>{t('Out of time')}</Chip>
      )}
      {(p.tie || p.short !== null) && (
        <Chip
          icon={ChevronLeft}
          onClick={() => go('score/add', { sets: p.v.slice(0, 2).filter(Boolean) })}
        >
          {t('Back to a normal set')}
        </Chip>
      )}
    </div>
  )
}
/** On a big screen the court itself is the first press: hit the half that won. */
function PadCourt({ p, style }: { p: Pad; style?: CSSProperties }) {
  const t = useT(),
    x = p.mode === 'timed' ? p.half : p.v[p.cur],
    top = p.mode === 'tie' ? 10 : 6,
    near = x?.[0] ?? (p.win === 0 ? top : null),
    far = x?.[1] ?? (p.win === 1 ? top : null)
  return (
    <Court
      view="side"
      turf="blue"
      flood
      people={seats(TEAMS.flat(), 'side', {}, true)}
      coin={1.8}
      paint={{ near: near ?? '', far: far ?? '', size: Math.max(near ?? 0, far ?? 0) > 9 ? 110 : 150 }}
      style={style}
    >
      {p.mode !== 'timed' &&
        [0, 1].map((i) => (
          <button
            type="button"
            key={i}
            aria-label={t('{0} won it', both(TEAMS[i]))}
            onClick={() => p.pick(i as 0 | 1)}
            style={{
              position: 'absolute',
              zIndex: 999,
              top: '34%',
              bottom: '6%',
              left: i ? '50%' : '6%',
              width: '44%',
              borderRadius: 24,
            }}
          />
        ))}
    </Court>
  )
}
type ScoreP = PadInit & {
  note?: 'draft' | 'offline' | 'unsure' | 'beaten' | 'device'
  over?: boolean
  busy?: boolean
}
function Score({ note, over, busy, ...init }: ScoreP) {
  const { s, p: os } = useApp(),
    t = useT(),
    p = usePad(init),
    h = usePadLine(p),
    [ref, sm] = useShort(),
    [hide, setHide] = useState(false),
    phone = s === 'phone',
    on = note && !hide ? note : undefined
  useEffect(() => {
    if (phone || os === 'ios' || over) return
    const f = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') p.pick(0)
      else if (e.key === 'ArrowRight') p.pick(1)
      else if (e.key === 'Backspace') p.undo()
      else if (/^[0-9]$/.test(e.key)) p.put(+e.key)
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  })
  const say =
    on &&
    (
      {
        draft: (
          <Note icon={RotateCcw}>
            <b>{t('Picked up where you left off.')}</b>{' '}
            <button
              type="button"
              className="link"
              style={{ minHeight: 44, margin: '-12px 0' }}
              onClick={() => {
                p.clear()
                setHide(true)
              }}
            >
              {t('Start again')}
            </button>
          </Note>
        ),
        offline: (
          <Note icon={WifiOff} tone="err">
            <b>{t('That didn’t send.')}</b> {t('No signal. The score’s safe on this device.')}
          </Note>
        ),
        unsure: (
          <Note icon={WifiOff} tone="err">
            <b>{t('We don’t know if that got through.')}</b> {t('Check before you send it again.')}
          </Note>
        ),
        beaten: (
          <Note icon={Eye} tone="orange">
            <b>{t('Jay got there first.')}</b> {t('Yours hasn’t been sent.')}
          </Note>
        ),
        device: (
          <Note icon={Users} tone="orange">
            <b>{t('The line-up changed.')}</b>{' '}
            {t('Check who’s on each side, then put the score in again.')}
          </Note>
        ),
      } as Record<string, ReactNode>
    )[on]
  const tight = sm || (phone && (!!on || p.mode === 'tie')),
    head = (
      <h1
        className="scene"
        style={{
          minHeight: phone && !tight ? '2.12em' : undefined,
          fontSize: tight ? 'calc(34px * var(--hs,1))' : phone ? 'calc(42px * var(--hs,1))' : undefined,
        }}
        aria-live="polite"
      >
        {h}
      </h1>
    )
  const send =
    on === 'unsure' ? (
      <Btn size="lg" to="score/check">
        {t('Check the latest')}
      </Btn>
    ) : on === 'beaten' ? (
      <Btn size="lg" to="score/check">
        {t('See Jay’s score')}
      </Btn>
    ) : (
      <Btn size="lg" busy={busy} notReady={!p.ok} to="score/sent">
        {busy ? t('Sending') : on === 'offline' ? t('Try again') : t('Send it to the others')}
      </Btn>
    )
  const keys = (
    <>
      {p.mode !== 'timed' && <Pairs p={p} sm={tight} />}
      <Keys p={p} sm={tight} xs={sm} />
    </>
  )
  return (
    <Page
      sky="night"
      keep
      nav={false}
      close
      title={t('Add the score')}
      dock={send}
      over={over ? <Other p={p} /> : undefined}
    >
      {phone ? (
        <div ref={ref} className="col" style={{ gap: tight ? 10 : 13, flex: 1 }}>
          {head}
          {say}
          <Board p={p} sm={tight} />
          <span className="grow" style={{ minHeight: 0 }} />
          {keys}
          <Outs p={p} />
        </div>
      ) : s === 'tablet' ? (
        <div ref={ref} className="col g16">
          {head}
          {say}
          <PadCourt p={p} />
          <div className="cols">
            <div className="col g16">
              <Board p={p} />
              <Outs p={p} />
            </div>
            <div className="col g8">{keys}</div>
          </div>
        </div>
      ) : (
        <div ref={ref} className="cols" style={{ gridTemplateColumns: '1.25fr 1fr', gap: 28 }}>
          <div className="col g8">
            {head}
            {say}
            <PadCourt p={p} />
          </div>
          <div className="col g16" style={{ paddingTop: 8 }}>
            <Board p={p} />
            {keys}
            <Outs p={p} />
            {os === 'web' && (
              <p className="small q">
                {t('On a keyboard: left or right for the pair, then the number.')}
              </p>
            )}
          </div>
        </div>
      )}
    </Page>
  )
}
/** Everything a normal set isn't. Each choice goes straight back to the same pad. */
function Other({ p }: { p: Pad }) {
  const t = useT(),
    go = useGo(),
    sets = p.v.filter(Boolean) as V[],
    lv = side(sets[0]) !== null && side(sets[1]) !== null && side(sets[0]) !== side(sets[1])
  const to = (x: ScoreP) => () => go('score/add', { sets, ...x }),
    two = Math.min(sets.length, 2)
  return (
    <Sheet title={t('How did it end?')}>
      <Rows bare>
        <Row
          icon={Trophy}
          title={t('Super tie-break')}
          note={lv ? t('To ten points instead of a third set') : t('Only when it’s a set each')}
          onClick={lv ? to({ sets: sets.slice(0, 2), tie: true, at: 2 }) : undefined}
          chev={lv}
        />
        <Row
          icon={Timer}
          title={t('We ran out of time')}
          note={t('The last set counts where it stopped')}
          onClick={to({ sets: sets.slice(0, 2), short: two, at: two })}
          chev
        />
        <Row
          icon={Square}
          title={t('We only played one set')}
          note={t('That’s allowed, and somebody still won')}
          onClick={to({ sets: sets.slice(0, 1), at: 0, stop: true })}
          chev
        />
        <Row
          icon={Scale}
          title={t('We left it at a set each')}
          note={t('Goes down as a draw')}
          onClick={to({ sets: sets.slice(0, 2), at: Math.min(sets.length, 1), stop: true })}
          chev
        />
        <Row
          icon={Plus}
          title={t('We played a third for fun')}
          note={t('It goes on the score too')}
          onClick={to({ sets: sets.slice(0, 2), at: 2 })}
          chev
        />
      </Rows>
      <p className="small q">
        {t('A finished set is 6–0 to 6–4, 7–5 or 7–6. Anything else ran out of time.')}
      </p>
    </Sheet>
  )
}
/* ---------- before you can score */
function Wait({
  is = 'early',
}: {
  is?: 'early' | 'lineup' | 'watching' | 'passes' | 'yours' | 'ready'
}) {
  const { s, p } = useApp(),
    t = useT(),
    phone = s === 'phone'
  if (is === 'passes' || is === 'yours' || is === 'ready') {
    const count = is === 'ready' ? 4 : is === 'yours' ? 2 : 3,
      mine = is === 'yours',
      later = (
        <Btn soft size={phone ? undefined : 'lg'} to="pass/short#left">
          {t('Leave it for now')}
        </Btn>
      )
    const act =
      is === 'ready' ? (
        <Btn size="lg" to="score/sent">
          {t('Send it to the others')}
        </Btn>
      ) : mine ? (
        <>
          <Btn size="lg" to={p === 'web' ? 'pass/web' : 'pass/buy'}>
            {t('See the monthly pass')}
          </Btn>
          {later}
        </>
      ) : (
        <>
          <Btn size="lg" icon={RefreshCw} to="pass/short#ready">
            {t('Check again')}
          </Btn>
          {later}
        </>
      )
    return (
      <Page close title={t('Add the score')} sky="night" nav={false} dock={phone ? act : undefined}>
        <Split
          ratio="1fr 1fr"
          top={
            <>
              <div className="col g8">
                <h1 className="scene">
                  {is === 'ready'
                    ? t('All four ready.')
                    : mine
                      ? t('Two of four ready.')
                      : t('Three of four ready.')}
                </h1>
                <p className="lead q" style={{ maxWidth: 580 }}>
                  {is === 'ready'
                    ? t('Have a last look, then send it.')
                    : mine
                      ? t('You need a pass to save this one. Your free month ended on 18 January.')
                      : t('You’re covered. The score can go in once everyone on court is.')}
                </p>
              </div>
              <Four count={count} size={phone ? 62 : 76} />
              {!phone && (
                <div className="row wrap" style={{ paddingTop: 8 }}>
                  {act}
                </div>
              )}
            </>
          }
        >
          <Panel>
            <div className="row between">
              <b>{mine ? t('Thursday 21 January') : NIGHT.long}</b>
              <Tag tone="orange">{t('Not sent')}</Tag>
            </div>
            <Sets
              teams={TEAMS}
              sets={
                mine
                  ? [
                      [6, 4],
                      [6, 4],
                    ]
                  : SETS
              }
            />
            <p className="small q">
              {t('Kept on this {0} for seven days.', p === 'web' && !phone ? t('computer') : t('phone'))}
            </p>
          </Panel>
          {is !== 'ready' && (
            <Rows>
              {mine && <Row icon={Link2} title={t('I already pay in another squad')} to="pass/link" />}
              <Row
                icon={Lock}
                title={t('Who isn’t ready is private')}
                note={t('We don’t tell anyone, you included')}
              />
            </Rows>
          )}
        </Split>
      </Page>
    )
  }
  const S = (
    {
      early: [
        t('Play first. Score after.'),
        t('You can add it from 19:00 on Thursday, once you’ve started.'),
      ],
      lineup: [
        t('Who’s with who?'),
        t('It’s 19:05 and the teams aren’t set. The score needs two pairs.'),
      ],
      watching: [
        t('Over to those four.'),
        t('Maya, Finn, Jay or Zoe can add the score. You’ll see it here.'),
      ],
    } as Record<string, [string, string]>
  )[is]
  return (
    <Page
      sky="night"
      back
      title={NIGHT.day + ', ' + NIGHT.time}
      nav={!phone}
      tab="matches"
      dock={
        is === 'lineup' ? (
          <Btn size="lg" icon={Shuffle} to="draw/teams">
            {t('Draw the teams')}
          </Btn>
        ) : (
          <Btn size="lg" soft to="match">
            {t('Back to the match')}
          </Btn>
        )
      }
    >
      <div className="stage">
        <h1 className="scene">{S[0]}</h1>
        <p className="lead q" style={{ maxWidth: 520 }}>
          {S[1]}
        </p>
        <Court
          view={!phone ? 'corner' : is === 'lineup' ? 'side' : 'tall'}
          turf="blue"
          flood
          people={
            is === 'lineup'
              ? TEAMS.flat().map((w, i) => ({
                  who: w,
                  x: [-1.6, 1.6, -1.6, 1.6][i],
                  z: [2.6, 1.4, -2, -3.2][i],
                  name: true,
                  under: i % 2 === 1,
                }))
              : seats(TEAMS.flat(), phone ? 'tall' : 'side')
          }
          coin={phone && is !== 'lineup' ? 1.8 : 2}
          style={
            phone && is !== 'lineup'
              ? { width: '80%', margin: '0 auto' }
              : { marginTop: 10, maxWidth: 860 }
          }
        />
      </div>
      {is === 'lineup' && (
        <Rows>
          <Row
            icon={Users}
            title={t('Set the pairs yourselves')}
            note={t('If you’ve already sorted it out')}
            to="match/more"
          />
        </Rows>
      )}
    </Page>
  )
}
/* ---------- try the pad without a match */
const PRACTICE: Two[] = [
  ['maya', 'ruby'],
  ['nico', 'zoe'],
]
function Practice({ done, ...init }: PadInit & { done?: boolean }) {
  const { back, s } = useApp(),
    t = useT(),
    p = usePad(init),
    h = usePadLine(p, PRACTICE),
    [seen, see] = useState(!!done)
  return (
    <Page
      sky="night"
      nav={s !== 'phone'}
      tab="matches"
      title={t('Matches')}
      over={
        <Sheet
          full
          title={t('Have a go')}
          foot={
            seen ? (
              <>
                <Btn onClick={back}>{t('Got it')}</Btn>
                <Btn soft onClick={() => see(false)}>
                  {t('Change it')}
                </Btn>
              </>
            ) : (
              <Btn notReady={!p.ok} onClick={() => see(true)}>
                {t('See how it looks')}
              </Btn>
            )
          }
        >
          <span>
            <Tag tone="lilac">{t('Practice. Nothing is saved')}</Tag>
          </span>
          <h2 className="scene" style={{ fontSize: 34, color: 'inherit' }}>
            {h}
          </h2>
          {seen ? (
            <>
              <Court
                view="side"
                turf="blue"
                flood
                people={seats(PRACTICE.flat(), 'side', {}, true)}
                coin={2}
                paint={{ near: String(p.a), far: String(p.b) }}
              />
              <Panel>
                <Sets teams={PRACTICE} sets={p.v.filter(Boolean) as V[]} />
              </Panel>
              <p className="small q">{t('For real, the other three check it before it counts.')}</p>
            </>
          ) : (
            <>
              <Board p={p} sm teams={PRACTICE} />
              <Pairs p={p} sm teams={PRACTICE} />
              <Keys p={p} sm teams={PRACTICE} />
            </>
          )}
        </Sheet>
      }
    >
      <span />
    </Page>
  )
}

/* ================================================================== agreeing it */
/** Four coins, four stamps. The newest one lands; the rest are already there. */
function Votes({
  yes,
  fresh,
  size = 62,
  away,
}: {
  yes: Name[]
  fresh?: Name
  size?: number
  away?: boolean
}) {
  const t = useT(),
    { still, play } = useApp()
  return (
    <div className="grid4" style={{ gap: 6 }}>
      {NIGHT.four.map((w) => {
        const on = yes.includes(w)
        return (
          <div
            key={w}
            className="col g8"
            style={{ alignItems: 'center', position: 'relative', paddingTop: 4 }}
          >
            <Coin
              who={w}
              size={size}
              style={on ? undefined : { filter: 'grayscale(1)', opacity: 0.55 }}
            />
            {on && (
              <span key={play} style={{ position: 'absolute', top: size - 14, rotate: '-6deg' }}>
                <span
                  className={fresh === w && !still ? 'a-stamp' : undefined}
                  style={{
                    display: 'block',
                    animationDelay: '.5s',
                    padding: '3px 7px 4px',
                    borderRadius: 7,
                    background: '#d8ff3e',
                    color: '#0c1240',
                    font: '400 16px/1.05 Anton',
                    textTransform: 'uppercase',
                    boxShadow: '0 0 0 2.5px #0c1240',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t('Agreed')}
                </span>
              </span>
            )}
            <b className="small" style={{ marginTop: 10 }}>
              {w === ME && !away ? t('You') : n(w)}
            </b>
          </div>
        )
      })}
    </div>
  )
}
/** Twelve hours, one ring. It says when it counts, not how many seconds are left. */
function Clock12({ left, paused, children }: { left: number; paused?: boolean; children?: ReactNode }) {
  const t = useT(),
    r = 27,
    c = 2 * Math.PI * r
  return (
    <div className="row g16">
      <svg width="68" height="68" viewBox="0 0 68 68" aria-hidden="true" style={{ flex: 'none' }}>
        <circle cx="34" cy="34" r={r} fill="none" stroke="var(--raise)" strokeWidth="9" />
        {!paused && (
          <circle
            cx="34"
            cy="34"
            r={r}
            fill="none"
            stroke="#d8ff3e"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={`${(c * left) / 12} ${c}`}
            transform="rotate(-90 34 34)"
          />
        )}
        {paused ? (
          <path d="M29 25v18M39 25v18" stroke="var(--on)" strokeWidth="5" strokeLinecap="round" />
        ) : (
          <text x="34" y="42" textAnchor="middle" fontFamily="Anton" fontSize="22" fill="var(--on)">
            {left >= 1 ? Math.floor(left) : '<1'}
          </text>
        )}
      </svg>
      <div className="grow">
        {children ?? (
          <>
            <b className="h">{paused ? t('The clock’s stopped') : t('Counts at 09:12 tomorrow')}</b>
            <p className="small q">
              {paused
                ? t('Nothing counts until all four pick the same score.')
                : t('Sooner if everyone agrees. {0} hours left.', Math.floor(left))}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
const Painted = ({
  sets = SETS,
  turf = 'pink',
}: {
  sets?: V[]
  turf?: 'pink' | 'blue' | 'green' | 'clay' | 'violet'
}) => {
  const { s } = useApp(),
    a = sets.filter((x) => side(x) === 0).length,
    b = sets.filter((x) => side(x) === 1).length
  return (
    <Court
      view={s === 'phone' ? 'side' : 'corner'}
      turf={turf}
      people={seats(TEAMS.flat(), 'side', {}, true)}
      coin={2}
      paint={{ near: String(a), far: String(b) }}
      style={{ maxWidth: 820 }}
    />
  )
}
/** Big screens: the court on the left, what to do on the right. A phone stacks them. */
const Split = ({
  top,
  children,
  ratio = '1.25fr 1fr',
}: {
  top: ReactNode
  children: ReactNode
  ratio?: string
}) => {
  const { s } = useApp()
  return s === 'wide' ? (
    <div style={{ display: 'grid', gridTemplateColumns: ratio, gap: 28, alignItems: 'start' }}>
      <div className="stage">{top}</div>
      <div className="col" style={{ paddingTop: 10, gap: 14 }}>
        {children}
      </div>
    </div>
  ) : (
    <>
      <div className="stage">{top}</div>
      {children}
    </>
  )
}

function Sent({ is = 'one' }: { is?: 'one' | 'three' | 'late' | 'all' }) {
  const { s } = useApp(),
    t = useT(),
    yes = (
      {
        one: ['maya'],
        three: ['maya', 'finn', 'jay'],
        late: ['maya', 'finn'],
        all: ['maya', 'finn', 'jay', 'zoe'],
      } as Record<string, Name[]>
    )[is]
  const S = (
    {
      one: [
        t('Sent. Three to check it.'),
        t('Sending it counts as your yes. The others have been told.'),
      ],
      three: [t('Just Zoe to go.'), t('Zoe can agree, or say it was different.')],
      late: [t('Nobody’s arguing.'), t('Jay and Zoe haven’t answered. It counts without them.')],
      all: [t('All four agree.'), t('It’s final. The table’s already moved.')],
    } as Record<string, [string, string]>
  )[is]
  return (
    <Page
      sky="lime"
      back="match"
      title={NIGHT.day + ', ' + NIGHT.time}
      nav={s !== 'phone'}
      tab="matches"
      dock={
        is === 'all' ? (
          <Btn size="lg" to="result/won">
            {t('See what changed')}
          </Btn>
        ) : (
          <Btn size="lg" soft icon={MessageCircle} to="match/chat">
            {t('Say something in the chat')}
          </Btn>
        )
      }
    >
      <Split
        top={
          <>
            <h1 className="scene">{S[0]}</h1>
            <p className="lead q">{S[1]}</p>
            <Painted />
          </>
        }
      >
        <Panel gap={16}>
          <Votes yes={yes} fresh={yes[yes.length - 1]} />
          {is !== 'all' && (
            <>
              <hr className="hr" />
              <Clock12 left={is === 'one' ? 12 : is === 'three' ? 10.4 : 0.7}>
                {is === 'late' ? (
                  <>
                    <b className="h">{t('Counts at 09:12')}</b>
                    <p className="small q">{t('About 40 minutes from now')}</p>
                  </>
                ) : is === 'one' ? (
                  <>
                    <b className="h">{t('Counts at 09:12 tomorrow')}</b>
                    <p className="small q">
                      {t('Sooner if all four agree. Later if somebody doesn’t.')}
                    </p>
                  </>
                ) : undefined}
              </Clock12>
            </>
          )}
        </Panel>
        <Panel>
          <Sets teams={TEAMS} sets={SETS} />
          {is !== 'all' && (
            <div className="row between">
              <span className="small q">{t('Not final yet, so no stats have moved')}</span>
              <Text to="score/dispute">{t('Change it')}</Text>
            </div>
          )}
        </Panel>
      </Split>
    </Page>
  )
}
function CheckIt({ is = 'yours' }: { is?: 'yours' | 'agreed' | 'stale' | 'bench' }) {
  const { s } = useApp(),
    t = useT(),
    sets: V[] = is === 'stale' ? OTHER : SETS,
    yes: Name[] = is === 'agreed' ? ['jay', 'finn', 'maya'] : is === 'stale' ? ['zoe'] : ['jay', 'finn'],
    [open, set] = useState(is === 'stale')
  const S = (
    {
      yours: [t('{0}. Is that right?', line(sets)), t('Jay added it at 21:12.')],
      agreed: [t('Good. Just Zoe now.'), t('It’s final when Zoe agrees, or at 09:12 tomorrow.')],
      stale: [t('{0}. Is that right?', line(sets)), t('Zoe’s changed the third set.')],
      bench: [
        t('{0}. Probably.', line(sets)),
        t('The four who played are checking it. It isn’t final yet.'),
      ],
    } as Record<string, [string, string]>
  )[is]
  return (
    <Page
      sky="lime"
      back="match"
      title={NIGHT.day + ', ' + NIGHT.time}
      nav={s !== 'phone'}
      tab="matches"
      over={
        open ? (
          <Alert
            title={t('That score’s changed')}
            acts={<Btn onClick={() => set(false)}>{t('Show me the new one')}</Btn>}
          >
            <p>
              {t('Zoe suggested a different third set while you were looking. Your answer wasn’t sent.')}
            </p>
          </Alert>
        ) : undefined
      }
      dock={
        is === 'yours' || is === 'stale' ? (
          <div className="grid2" style={{ width: '100%', maxWidth: 560 }}>
            <Btn size="lg" to={is === 'stale' ? 'score/pick' : 'result/won'}>
              {is === 'stale' ? t('Compare') : t('That’s right')}
            </Btn>
            <Btn size="lg" soft to={is === 'stale' ? 'match' : 'score/dispute'}>
              {is === 'stale' ? t('Later') : t('No, it wasn’t')}
            </Btn>
          </div>
        ) : (
          <Btn size="lg" soft icon={MessageCircle} to="match/chat">
            {t('Say something in the chat')}
          </Btn>
        )
      }
    >
      <Split
        top={
          <>
            <h1 className="scene">{S[0]}</h1>
            <p className="lead q">{S[1]}</p>
            <Painted sets={sets} />
          </>
        }
      >
        <Panel>
          <Sets teams={TEAMS} sets={sets} />
        </Panel>
        <Panel gap={16}>
          <Votes
            yes={yes}
            fresh={is === 'agreed' ? 'maya' : undefined}
            size={54}
            away={is === 'bench'}
          />
          <hr className="hr" />
          <Clock12 left={11.5} paused={is === 'stale'} />
        </Panel>
        {is === 'bench' && (
          <Rows>
            <Row
              lead={<Coin who="liv" size={40} />}
              title={t('Liv’s call is still in')}
              note={t('Points land when the score’s final')}
              to="predict"
            />
          </Rows>
        )}
      </Split>
    </Page>
  )
}
/* ---------- it was different: find the set, fix the set */
const OTHER: V[] = [
  [6, 4],
  [3, 6],
  [7, 6],
]
function Differ({ a, b, i }: { a: V; b: V; i: number }) {
  const t = useT()
  return (
    <Panel tone="lilac">
      <b>{t('Set {0} is the only difference', i + 1)}</b>
      <div className="grid2" style={{ gap: 14 }}>
        <div>
          <span className="small q b">{t('Jay said')}</span>
          <div className="num lg" style={{ textDecoration: 'line-through', textDecorationThickness: 4 }}>
            {nn(...a)}
          </div>
        </div>
        <div>
          <span className="small q b">{t('You say')}</span>
          <div className="num lg">{nn(...b)}</div>
        </div>
      </div>
    </Panel>
  )
}
function Dispute({ at, sets = SETS }: { at?: number; sets?: V[] }) {
  const { s } = useApp(),
    t = useT(),
    [which, pick] = useState<number | undefined>(at),
    p = usePad({ sets, at: at ?? 0 }),
    diff = p.v.map((x, i) => (x && nn(...x) !== nn(...SETS[i]) ? i : -1)).filter((i) => i >= 0),
    ready = diff.length > 0 && p.ok,
    one = diff[diff.length - 1]
  return (
    <Page
      sky="night"
      keep
      nav={false}
      close
      title={t('It was different')}
      dock={
        which === undefined ? undefined : (
          <Btn size="lg" notReady={!ready} to="score/pick#waiting">
            {ready
              ? diff.length === 1
                ? t('Say it was {0}', nn(...p.v[one]!))
                : t('Send your version')
              : t('Change the set first')}
          </Btn>
        )
      }
    >
      <Split
        ratio="1fr 1fr"
        top={
          <>
            <h1 className="scene">
              {which === undefined
                ? t('Which set’s wrong?')
                : ready
                  ? t('So it was {0}.', nn(...p.v[one]!))
                  : t('What was set {0}?', which + 1)}
            </h1>
            <p className="lead q">
              {which === undefined
                ? t('Jay said {0}. Press the one that isn’t.', line(SETS))
                : t('This stops the 12-hour clock. Then all four pick one version.')}
            </p>
            <div className="grid3" style={{ marginTop: 10 }}>
              {SETS.map((x, i) => {
                const now = p.v[i] ?? x,
                  on = which === i,
                  ch = diff.includes(i),
                  lit = ch || on || which === undefined
                return (
                  <button
                    type="button"
                    key={i}
                    aria-pressed={on}
                    onClick={() => {
                      pick(i)
                      p.open(i)
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                      padding: '12px 4px',
                      minHeight: which === undefined ? 150 : 88,
                      borderRadius: 24,
                      background: ch ? '#cabaff' : lit ? '#f5f6ff' : '#1b245f',
                      color: lit ? '#0c1240' : '#f5f6ff',
                    }}
                  >
                    <b className="small">{t('Set {0}', i + 1)}</b>
                    <span className="num md">{nn(...(now as V))}</span>
                  </button>
                )
              })}
            </div>
            {which === undefined ? (
              <Court
                view={s === 'phone' ? 'side' : 'corner'}
                turf="blue"
                flood
                people={seats(TEAMS.flat(), 'side', {}, true)}
                coin={2}
                paint={{ near: '2', far: '1' }}
                style={{ maxWidth: 760, marginTop: 12 }}
              />
            ) : (
              s !== 'phone' && (
                <PadCourt
                  p={p}
                  style={{
                    maxWidth: s === 'tablet' ? 600 : 760,
                    margin: s === 'tablet' ? '0 auto' : undefined,
                  }}
                />
              )
            )}
          </>
        }
      >
        {which === undefined ? (
          <Rows>
            <Row
              icon={Timer}
              title={t('It ended another way')}
              note={t('A super tie-break, or you ran out of time')}
              to="score/other"
            />
            <Row icon={Users} title={t('Who played?')} note={t('Match details')} to="match" />
          </Rows>
        ) : (
          <>
            <Pairs p={p} sm />
            <Keys p={p} sm={s === 'phone'} />
            {ready && diff.length === 1 && <Differ a={SETS[one]} b={p.v[one]!} i={one} />}
          </>
        )}
      </Split>
    </Page>
  )
}
/** Two versions side by side. Matching sets go quiet; the one that differs is the only thing lit. */
function Versions({
  on,
  set,
  votes,
  vs = [SETS, OTHER],
  by = ['jay', 'zoe'],
}: {
  on?: number
  set?: (i: number) => void
  votes: [Name[], Name[]]
  vs?: V[][]
  by?: Name[]
}) {
  const t = useT()
  return (
    <div className="grid2" role={set ? 'radiogroup' : undefined} aria-label={t('Which score is right?')}>
      {vs.map((v, k) => {
        const act = on === k,
          El: any = set ? 'button' : 'div'
        return (
          <El
            key={k}
            {...(set
              ? { type: 'button', role: 'radio', 'aria-checked': act, onClick: () => set(k) }
              : null)}
            className="panel"
            style={
              {
                padding: '14px 12px 12px',
                gap: 10,
                textAlign: 'left',
                borderRadius: 26,
                background: act ? '#fff' : 'var(--panel)',
                color: act ? '#0c1240' : 'var(--on)',
                boxShadow: act ? '0 0 0 4px var(--ink)' : undefined,
                ...(act ? { '--on': '#0c1240', '--on-2': '#4b5679' } : null),
              } as any
            }
          >
            <span className="row g8">
              <Coin who={by[k]} size={30} />
              <b
                className="grow"
                style={{
                  lineHeight: 1.15,
                  minWidth: 0,
                  fontSize: by.some((x) => letters(n(x)).length > 8) ? '.92em' : undefined,
                  minHeight: by.some((x) => letters(n(x)).length > 6) ? '2.3em' : undefined,
                  alignContent: 'center',
                }}
              >
                {t('{0} says', n(by[k]))}
              </b>
              {act && <Check size={22} strokeWidth={3.4} style={{ flex: 'none' }} />}
            </span>
            <span className="col g4">
              {v.map((x, i) => {
                const same = vs[1 - k][i] && nn(...x) === nn(...vs[1 - k][i])
                return same ? (
                  <span key={i} className="row between" style={{ minHeight: 34, padding: '0 8px' }}>
                    <span className="small q">{t('Set {0}', i + 1)}</span>
                    <span className="num sm q">{nn(...x)}</span>
                  </span>
                ) : (
                  <span
                    key={i}
                    style={{
                      display: 'block',
                      padding: '9px 10px 11px',
                      borderRadius: 16,
                      background: act ? '#0c1240' : '#cabaff',
                      color: act ? '#d8ff3e' : '#0c1240',
                    }}
                  >
                    <b className="small" style={{ display: 'block' }}>
                      {t('Set {0}', i + 1)}
                    </b>
                    <span className="num lg">{nn(...x)}</span>
                  </span>
                )
              })}
            </span>
            <span className="row g8" style={{ minHeight: 28 }}>
              {!!votes[k].length && (
                <Coins who={votes[k]} size={24} on={act ? '#fff' : 'var(--panel)'} />
              )}
              <span className="small q b">{t('{0} of 4', votes[k].length)}</span>
            </span>
          </El>
        )
      })}
    </div>
  )
}
function PickOne({ is = 'pick' }: { is?: 'pick' | 'waiting' | 'stuck' | 'bench' }) {
  const { s } = useApp(),
    t = useT(),
    [on, set] = useState<number | undefined>(is === 'waiting' ? 1 : undefined)
  const S = (
    {
      pick: [t('One of these is right.'), t('They match until the third set.')],
      waiting: [
        t('Two scores. One match.'),
        t('You’ve said it was 7–6. It counts when all four pick the same one.'),
      ],
      stuck: [
        t('Two each. Again.'),
        t('Jay and Finn say 7–5. You and Zoe say 7–6. You’re the organiser, so you can settle it.'),
      ],
      bench: [t('They can’t agree.'), t('The four who played have to pick one. Everyone else waits.')],
    } as Record<string, [string, string]>
  )[is]
  const act =
    is === 'pick' ? (
      <Btn size="lg" notReady={on === undefined} to={on === 0 ? 'result/won' : 'score/pick#waiting'}>
        {on === undefined ? t('Press the right one') : t('It was {0}', on ? '7–6' : '7–5')}
      </Btn>
    ) : is === 'stuck' ? (
      <>
        <Btn size="lg" icon={Gavel} to="score/ruling">
          {t('Settle it')}
        </Btn>
        <Btn soft icon={MessageCircle} to="match/chat">
          {t('Talk it out first')}
        </Btn>
      </>
    ) : (
      <Btn size="lg" soft icon={MessageCircle} to="match/chat">
        {t('Talk it out')}
      </Btn>
    )
  return (
    <Page
      sky="lime"
      back="match"
      title={NIGHT.day + ', ' + NIGHT.time}
      nav={s !== 'phone'}
      tab="matches"
      dock={act}
    >
      <Split
        ratio="1fr 1.15fr"
        top={
          <>
            <h1 className="scene">{S[0]}</h1>
            <p className="lead q" style={{ maxWidth: 520 }}>
              {S[1]}
            </p>
            {s !== 'phone' && (
              <Court
                view={s === 'wide' ? 'side' : 'corner'}
                turf="pink"
                people={seats(TEAMS.flat(), 'side', {}, true)}
                coin={2}
                paint={{ near: '?', far: '?' }}
                style={{ maxWidth: 760 }}
              />
            )}
          </>
        }
      >
        <Versions
          on={is === 'stuck' || is === 'bench' ? undefined : on}
          set={is === 'bench' || is === 'stuck' ? undefined : set}
          votes={
            is === 'stuck'
              ? [
                  ['jay', 'finn'],
                  ['zoe', 'maya'],
                ]
              : is === 'waiting'
                ? [['jay'], ['zoe', 'maya']]
                : [['jay', 'finn'], ['zoe']]
          }
        />
        <Panel>
          <Clock12 left={11} paused />
        </Panel>
        {is === 'pick' && (
          <Rows>
            <Row
              icon={Pencil}
              title={t('Neither’s right')}
              note={t('Put in what it really was')}
              to="score/dispute"
            />
          </Rows>
        )}
      </Split>
    </Page>
  )
}
/* ---------- the organiser decides. No jokes here. */
function Ruling({
  is = 'friendly',
  ask,
}: {
  is?: 'friendly' | 'cup' | 'done'
  ask?: 'set' | 'void' | 'voidlast'
}) {
  const { s } = useApp(),
    t = useT(),
    [on, set] = useState<number | undefined>(ask || is === 'done' ? 0 : undefined),
    [dlg, open] = useState(ask),
    cup = is === 'cup',
    done = is === 'done'
  const alert =
    dlg === 'set' ? (
      <Alert
        title={t('Set the score to {0}?', line(on ? OTHER : SETS))}
        acts={
          <>
            <Btn to="score/ruling#done">{t('Set the score')}</Btn>
            <Btn soft onClick={() => open(undefined)}>
              {t('Not yet')}
            </Btn>
          </>
        }
      >
        <p>
          {cup
            ? t(
                'It counts straight away and the Cup table changes. The whole squad can see that you decided it.',
              )
            : t('It counts straight away. The match will say you decided it, not that all four agreed.')}
        </p>
      </Alert>
    ) : dlg ? (
      <Alert
        title={dlg === 'voidlast' ? t('Void it and end the Cup?') : t('Void this result?')}
        acts={
          <>
            <Btn danger to="cup/decisions#void">
              {dlg === 'voidlast' ? t('Void it, no champion') : t('Void the result')}
            </Btn>
            <Btn soft onClick={() => open(undefined)}>
              {t('Keep it')}
            </Btn>
          </>
        }
      >
        <p>
          {dlg === 'voidlast'
            ? t(
                'This Cup has finished. Voiding a result closes it with no champion, and it can’t be started again.',
              )
            : t(
                'Thursday’s match is removed for all four, from the Cup and from everyone’s stats. Its place in the Cup opens up again.',
              )}
        </p>
      </Alert>
    ) : undefined
  return (
    <Page
      sky="page"
      back
      title={t('Settle the score')}
      nav={s !== 'phone'}
      tab={cup ? 'cup' : 'matches'}
      over={alert}
      dock={
        done ? (
          <Btn size="lg" to="match">
            {t('Back to the match')}
          </Btn>
        ) : (
          <Btn size="lg" notReady={on === undefined} onClick={() => open('set')}>
            {on === undefined ? t('Pick a score') : t('Set it to {0}', line(on ? OTHER : SETS))}
          </Btn>
        )
      }
    >
      <Split
        ratio="1fr 1.1fr"
        top={
          <>
            <h1 className="scene">{done ? t('Settled. 7–5.') : t('Your call, Maya.')}</h1>
            <p className="lead q" style={{ maxWidth: 560 }}>
              {done
                ? t('The four have been told. The match says you decided it.')
                : t('Two players say 7–5. Two say 7–6. Whatever you set counts straight away.')}
            </p>
            {s !== 'phone' && (
              <Court
                view="corner"
                turf="blue"
                people={seats(TEAMS.flat(), 'side', {}, true)}
                coin={2}
                paint={done ? { near: '2', far: '1' } : { near: '?', far: '?' }}
                style={{ maxWidth: s === 'tablet' ? 680 : 760, margin: '8px auto' }}
              />
            )}
          </>
        }
      >
        {done ? (
          <>
            <Panel>
              <Sets teams={TEAMS} sets={SETS} />
            </Panel>
            <Rows>
              <Row
                icon={Gavel}
                title={t('Maya set the score')}
                note={t('Fri 8 Jan, 08:40. Zoe had suggested 6–4, 3–6, 7–6')}
                to="score/final#ruled"
              />
              <Row icon={History} title={t('Every Cup decision')} to="cup/decisions" />
            </Rows>
          </>
        ) : (
          <>
            <Versions
              on={on}
              set={set}
              votes={[
                ['jay', 'finn'],
                ['zoe', 'maya'],
              ]}
            />
            <Note icon={Eye}>{t('You played in this one. Everyone can see who settled it.')}</Note>
            <Rows>
              <Row
                icon={Pencil}
                title={t('Set a different score')}
                note={t('If neither version is right')}
                to="score/dispute"
              />
              {cup && (
                <Row
                  icon={Trash2}
                  danger
                  title={t('Void this result')}
                  note={t('The match can be played again')}
                  onClick={() => open('void')}
                />
              )}
            </Rows>
          </>
        )}
      </Split>
    </Page>
  )
}
/* ---------- final, for good */
function Final({ is = 'agreed' }: { is?: 'agreed' | 'time' | 'ruled' | 'tie' | 'draw' | 'old' }) {
  const { s } = useApp(),
    t = useT(),
    sets: V[] =
      is === 'tie'
        ? [
            [6, 4],
            [3, 6],
            [10, 7],
          ]
        : is === 'draw'
          ? [
              [6, 4],
              [4, 6],
            ]
          : SETS
  const how = (
    {
      agreed: [Check, t('All four agreed'), t('Thu 7 Jan, 22:05')],
      time: [Timer, t('Nobody argued for 12 hours'), t('Counted at 09:12 on Friday')],
      ruled: [Gavel, t('Maya settled it as organiser'), t('Zoe had suggested 7–6 in the third')],
      tie: [Check, t('All four agreed'), t('Thu 7 Jan, 22:05')],
      draw: [Timer, t('Ran out of time, then all four agreed'), t('Thu 7 Jan, 21:50')],
      old: [Download, t('Added from the squad’s old results'), t('Imported by Maya on 2 March')],
    } as Record<string, any>
  )[is]
  return (
    <Page
      sky="green"
      back
      title={NIGHT.day + ', ' + NIGHT.time}
      nav={s !== 'phone'}
      tab="matches"
      actions={<IconBtn icon={Share2} label={t('Send the proof')} to="share/result" />}
      dock={
        is === 'old' ? undefined : (
          <Btn size="lg" icon={CalendarDays} to="match/new">
            {t('Same again next Thursday')}
          </Btn>
        )
      }
    >
      <Split
        top={
          <>
            <h1 className="scene">
              {is === 'draw' ? t('A set each. Nobody won.') : t('You and Finn won, two sets to one.')}
            </h1>
            <Painted sets={sets} turf="blue" />
          </>
        }
      >
        <Panel>
          <Sets teams={TEAMS} sets={sets} />
          {is === 'tie' && (
            <p className="small q">
              {t('The last one’s a super tie-break, in points. It doesn’t count as games.')}
            </p>
          )}
        </Panel>
        <Rows>
          <Row icon={how[0]} title={how[1]} note={how[2]} />
          {is !== 'draw' && is !== 'old' && (
            <Row
              lead={<Coin who="liv" size={34} />}
              title={t('Liv called it, 2–1 exactly')}
              note={t('Five points')}
              to="predict"
            />
          )}
          <Row
            icon={MessageCircle}
            title={t('What everybody said')}
            note={t('Including the excuses')}
            to="match/chat"
          />
          {is !== 'old' && (
            <Row
              icon={RotateCcw}
              title={t('Watch the result again')}
              to={is === 'draw' ? 'result/draw' : 'result/won'}
            />
          )}
        </Rows>
      </Split>
    </Page>
  )
}

/* ================================================================== the result */
/** The rows that matter, swapping places. */
function Ladder({
  from,
  to: end,
  moved,
  link,
  tone = 'violet',
}: {
  link?: boolean
  from: [Name, string][]
  to: [Name, string][]
  moved: boolean
  tone?: 'violet' | 'lilac'
}) {
  const t = useT(),
    { ts } = useApp(),
    rows = moved ? end : from,
    h = Math.round(54 * Math.max(1, ts * 0.92)),
    up = from.findIndex((r) => r[0] === ME) - end.findIndex((r) => r[0] === ME)
  return (
    <Panel tone={tone} style={{ gap: 6 }}>
      <div className="row between">
        <b className="small">{t('Win rate, all matches')}</b>
        {link && <Text to="stats">{t('Whole table')}</Text>}
      </div>
      <div style={{ position: 'relative', height: h * rows.length }}>
        {SQUAD.filter((w) => rows.some((r) => r[0] === w)).map((w) => {
          const i = rows.findIndex((r) => r[0] === w),
            me = w === ME
          return (
            <div
              key={w}
              className="row"
              style={{
                position: 'absolute',
                left: me ? -8 : 0,
                right: me ? -8 : 0,
                top: 0,
                height: h - 6,
                padding: me ? '0 12px 0 8px' : '0 4px 0 0',
                borderRadius: 15,
                transform: `translateY(${i * h}px)`,
                transition: 'transform .7s cubic-bezier(.3,1.35,.4,1)',
                zIndex: me ? 2 : 1,
                background: me ? '#d8ff3e' : undefined,
                color: me ? '#0c1240' : undefined,
              }}
            >
              <span className="num sm" style={{ width: 20, textAlign: 'center' }}>
                {i + 1}
              </span>
              <Coin who={w} size={34} />
              <b className="grow">{me ? t('You') : n(w)}</b>
              {me && moved && up !== 0 && (
                <span className="small b">{up > 0 ? t('Up {0}', up) : t('Down {0}', -up)}</span>
              )}
              <span className="num sm">{rows[i][1]}</span>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}
/** One ball for every win in the run. Tonight's lands last. */
const Run = ({
  of,
  fresh,
  note,
  gone,
}: {
  of: number
  fresh?: boolean
  note: ReactNode
  gone?: boolean
}) => {
  const t = useT(),
    { still } = useApp()
  return (
    <Panel>
      <div>
        <span className="row g8" style={{ alignItems: 'baseline' }}>
          <span className="num lg" style={{ color: gone ? '#ff8f61' : 'var(--lime)' }}>
            {of}
          </span>
          <b className="h">{t('in a row')}</b>
        </span>
        <span className="small q">{note}</span>
      </div>
      <div className="row" style={{ gap: 5, flexWrap: 'wrap' }} aria-hidden="true">
        {Array.from({ length: of }, (_, i) => (
          <img
            key={i}
            src={A + 'ball.webp'}
            alt=""
            className={fresh && i === of - 1 && !still ? 'a-landed' : undefined}
            style={{ width: 32, height: 32, opacity: gone ? 0.45 : 1 }}
          />
        ))}
      </div>
    </Panel>
  )
}
const Big = ({ children }: { children: ReactNode }) => {
  const { s } = useApp()
  return (
    <h1 className="shout" style={{ fontSize: s === 'phone' ? 'calc(80px * var(--hs,1))' : undefined }}>
      <span className="mask">
        <span>{children}</span>
      </span>
    </h1>
  )
}
const Stamp = () => {
  const t = useT()
  return <p className="b">{t('Thursday 7 January. It’s final.')}</p>
}

/** Balls fall behind the words, never over a name or a score. */
const Rain = ({ n: count }: { n: number }) => {
  const { play } = useApp()
  return (
    <div className="rain" key={play} aria-hidden="true" style={{ zIndex: -1 }}>
      {Array.from({ length: count }, (_, i) => (
        <img
          key={i}
          src={A + 'ball.webp'}
          alt=""
          style={{
            left: `${(i * 61.8) % 98}%`,
            width: 18 + ((i * 13) % 22),
            animationDelay: ((i * 29) % 17) * 0.07 + 's',
            animationDuration: 1.4 + ((i * 11) % 7) * 0.15 + 's',
          }}
        />
      ))}
    </div>
  )
}
function Won({ is = 'top' }: { is?: 'top' | 'steady' | 'badge' | 'more' }) {
  const { s } = useApp(),
    t = useT(),
    [i, skip] = useSteps([420, 900, 1500, 2300, 3100]),
    top = is !== 'steady'
  const badges = is === 'badge' && (
    <Panel>
      <div className="row">
        <Medal shape="shield" colour="#ff9ccb" text="10" size={64} />
        <div className="grow">
          <b className="h">{t('Pressure player')}</b>
          <p className="small q">{t('Ten deciding sets won. That was the tenth.')}</p>
        </div>
      </div>
      <div className="row between">
        <span className="small q">{t('And three more')}</span>
        <Text to="badges">{t('See them')}</Text>
      </div>
    </Panel>
  )
  return (
    <Page
      sky="lime"
      keep
      nav={false}
      close
      dock={
        <>
          <Btn size="lg" icon={Share2} to="share/result">
            {t('Send the proof')}
          </Btn>
          {is === 'more' ? (
            <Btn soft to="result/lost">
              {t('One more result')}
            </Btn>
          ) : (
            s !== 'phone' && (
              <Btn soft to="stats">
                {t('See the table')}
              </Btn>
            )
          )}
        </>
      }
    >
      {i >= 2 && <Rain n={s === 'phone' ? 26 : 44} />}
      <div onClick={skip} style={{ display: 'contents' }}>
        <Split
          top={
            <>
              <Big>{t('You won.')}</Big>
              <Stamp />
              <Court
                view={s === 'phone' ? 'side' : 'corner'}
                turf="blue"
                flood={false}
                people={seats(TEAMS.flat(), 'side', {}, true)}
                coin={2}
                motion="hop"
                paint={i >= 2 ? { near: '2', far: '1' } : undefined}
                style={{ maxWidth: 860 }}
              />
            </>
          }
        >
          <Panel style={s === 'phone' ? { padding: '12px 14px' } : undefined}>
            <Sets teams={TEAMS} sets={SETS} sm={s === 'phone'} />
          </Panel>
          {badges}
          <div className={s === 'tablet' ? 'cols' : 'col'} style={{ gap: 14 }}>
            <Ladder
              link
              moved={i >= 4}
              from={
                top
                  ? [
                      ['jay', '63.9%'],
                      ['maya', '63.6%'],
                      ['finn', '54.0%'],
                    ]
                  : [
                      ['jay', '68.9%'],
                      ['maya', '63.6%'],
                      ['finn', '54.0%'],
                    ]
              }
              to={
                top
                  ? [
                      ['maya', '64.3%'],
                      ['jay', '62.9%'],
                      ['finn', '54.9%'],
                    ]
                  : [
                      ['jay', '67.7%'],
                      ['maya', '64.3%'],
                      ['finn', '54.9%'],
                    ]
              }
            />
            <Run
              of={i >= 5 ? 8 : 7}
              fresh={i >= 5}
              note={
                top
                  ? t('Your best yet. Jay has been told.')
                  : t('Your best yet. Still second, but closer.')
              }
            />
          </div>
          <Rows>
            <Row
              lead={<Coin who="liv" size={40} />}
              title={t('Liv called it. Exactly.')}
              note={t('Five points from the bench')}
              to="predict"
            />
            <Row
              lead={<img src={A + 'cup.webp'} alt="" style={{ width: 40 }} />}
              title={t('Twelve points in the Winter Cup')}
              note={t('Only Ruby and Max can catch you')}
              to="cup/race#after"
            />
          </Rows>
        </Split>
      </div>
    </Page>
  )
}
const LOSS: V[] = [
  [4, 6],
  [6, 3],
  [5, 7],
]
const LINES = [
  'Jay’s net cord',
  'The sun was in it',
  'New grip, old hands',
  'Finn said “yours”',
  'I was being polite',
]
function Lost({ is = 'run' }: { is?: 'run' | 'excuse' | 'said' | 'fell' }) {
  const { s, back } = useApp(),
    t = useT(),
    [i] = useSteps([700, 1300]),
    [say, set] = useState(0),
    said = is === 'said'
  const sheet = (
    <Sheet
      title={t('Excuse of the night')}
      foot={
        <>
          <Btn to="result/lost#said">{t('Put it in the chat')}</Btn>
          <Btn soft onClick={back}>
            {t('No excuse')}
          </Btn>
        </>
      }
    >
      <p className="q">{t('One for the whole match, and only the losers get it. Six words at most.')}</p>
      <div className="chips wrap">
        {LINES.map((x, k) => (
          <Chip key={x} on={say === k} onClick={() => set(k)}>
            {t(x)}
          </Chip>
        ))}
      </div>
      <Field
        label={t('Or your own')}
        value={t(LINES[say])}
        focus
        help={t('{0} of 48 characters', LINES[say].length)}
      />
    </Sheet>
  )
  return (
    <Page
      sky="orange"
      keep
      nav={false}
      close
      over={is === 'excuse' ? sheet : undefined}
      dock={
        <>
          <Btn size="lg" icon={CalendarDays} to="match/new">
            {t('Same again next Thursday')}
          </Btn>
          {said ? (
            <Btn soft icon={Share2} to="share/result#lost">
              {t('Own up to it')}
            </Btn>
          ) : (
            <Btn soft to="result/lost#excuse">
              {t('Get your excuse in')}
            </Btn>
          )}
        </>
      }
    >
      <Split
        top={
          <>
            <Big>{t('You lost.')}</Big>
            <Stamp />
            <Court
              view={s === 'phone' ? 'side' : 'corner'}
              turf="green"
              flood={false}
              people={seats(TEAMS.flat(), 'side', {}, true).map((q, k) =>
                said && k === 0 ? { ...q, z: s === 'phone' ? 6.2 : 8.6, say: t('Jay’s net cord') } : q,
              )}
              coin={2}
              paint={i >= 1 ? { near: '1', far: '2' } : undefined}
              motion="hop"
              style={{ maxWidth: 860 }}
            />
          </>
        }
      >
        <Panel style={s === 'phone' ? { padding: '12px 14px' } : undefined}>
          <Sets teams={TEAMS} sets={LOSS} sm={s === 'phone'} />
        </Panel>
        <Panel gap={12}>
          <div>
            <span className="title">{t('One game in it.')}</span>
            <p className="small q">{t('Thirty-one games. They won one more than you.')}</p>
          </div>
          <div className="row g8" aria-hidden="true">
            <span className="num sm">15</span>
            <span
              style={{ flex: 15, height: 18, borderRadius: '9px 3px 3px 9px', background: '#f5f6ff' }}
            />
            <span
              style={{ flex: 16, height: 18, borderRadius: '3px 9px 9px 3px', background: '#ff5b3d' }}
            />
            <span className="num sm">16</span>
          </div>
        </Panel>
        <div className={s === 'tablet' ? 'cols' : 'col'} style={{ gap: 14 }}>
          {is === 'fell' ? (
            <Ladder
              tone="lilac"
              moved={i >= 2}
              from={[
                ['jay', '63.9%'],
                ['maya', '63.6%'],
                ['zoe', '61.8%'],
              ]}
              to={[
                ['jay', '64.5%'],
                ['zoe', '62.7%'],
                ['maya', '62.5%'],
              ]}
            />
          ) : (
            <Run of={7} gone note={t('It had to end somewhere. Still your best.')} />
          )}
          <Rows>
            <Row
              lead={<Coin who="jay" size={40} />}
              title={t('You’re still 11–10 up on Jay')}
              note={t('Since March. The next one matters')}
              to="stats/rivals"
            />
            <Row
              lead={<Coin who="maya" size={40} />}
              title={is === 'fell' ? t('Third, by 0.2 of a point') : t('Still second')}
              note={is === 'fell' ? t('One win can put you back') : t('Two points behind Jay')}
              to="stats"
            />
          </Rows>
        </div>
      </Split>
    </Page>
  )
}
function Drawn() {
  const { s } = useApp(),
    t = useT()
  return (
    <Page
      sky="lilac"
      keep
      nav={false}
      close
      dock={
        <>
          <Btn size="lg" icon={CalendarDays} to="match/new">
            {t('Finish it next Thursday')}
          </Btn>
          <Btn soft icon={Share2} to="share/result#draw">
            {t('Send it anyway')}
          </Btn>
        </>
      }
    >
      <Split
        top={
          <>
            <Big>{t('A draw.')}</Big>
            <Stamp />
            <Court
              view={s === 'phone' ? 'side' : 'corner'}
              turf="violet"
              flood={false}
              people={seats(TEAMS.flat(), 'side', {}, true)}
              coin={2}
              paint={{ near: '1', far: '1' }}
              motion="hop"
              style={{ maxWidth: 860 }}
            />
          </>
        }
      >
        <Panel>
          <Sets
            teams={TEAMS}
            sets={[
              [6, 4],
              [4, 6],
            ]}
          />
          <p className="small q">
            {t('You ran out of time, so it’s a draw. Everybody will remember winning.')}
          </p>
        </Panel>
        <div className="grid2">
          <Panel>
            <Stat
              label={t('In the Cup')}
              value="+1"
              unit={t('point each')}
              note={t('You’re on ten')}
              colour="var(--lime)"
            />
          </Panel>
          <Panel>
            <Stat
              label={t('Your run')}
              value="7"
              unit={t('wins')}
              note={t('A draw ends it')}
              colour="#ff8f61"
            />
          </Panel>
        </div>
        <Rows>
          <Row
            lead={<Coins who={['jay', 'maya']} size={30} />}
            title={t('No change at the top')}
            note={t('Jay first, you second')}
            to="stats"
          />
        </Rows>
      </Split>
    </Page>
  )
}

/* ================================================================== the proof */
type Look = 'court' | 'numbers' | 'page'
type Kind = 'won' | 'lost' | 'draw'
const KIND = {
  won: { sets: SETS, sky: '#d8ff3e', turf: 'blue', near: '2', far: '1' },
  lost: { sets: LOSS, sky: '#ff7a45', turf: 'green', near: '1', far: '2' },
  draw: {
    sets: [
      [6, 4],
      [4, 6],
    ] as V[],
    sky: '#cabaff',
    turf: 'violet',
    near: '1',
    far: '1',
  },
} as const
const GRAIN = ' url(assets/grain.png) 0 0/220px'
/** The picture itself: always 360 wide inside, scaled to whatever room it has, so the preview is the export. */
function Proof({
  look = 'court',
  night,
  tall,
  names = true,
  caption,
  kind = 'won',
  w,
}: {
  look?: Look
  night?: boolean
  tall?: boolean
  names?: boolean
  caption?: string
  kind?: Kind
  w: number
}) {
  const app = useApp(),
    t = useT(),
    K = KIND[kind],
    H = tall ? 640 : 360,
    k = w / 360,
    bg = night ? '#0c1240' : look === 'page' ? '#f5f6ff' : look === 'numbers' ? '#6a3be8' : K.sky,
    dark = night || look === 'numbers',
    ink = dark ? '#f5f6ff' : '#0c1240',
    pop = night ? K.sky : dark ? '#d8ff3e' : '#0c1240',
    who = names ? TEAMS.flat() : [null, null, null, null]
  const mark = (
    <img
      src={A + `brand/wordmark-line-on-${dark ? 'dark' : 'light'}.svg`}
      alt="Padel Riot"
      style={{ height: 24, width: 'auto' }}
    />
  )
  const title =
    kind === 'won'
      ? names
        ? t('Maya and Finn nick it.')
        : t('We nicked it.')
      : kind === 'lost'
        ? look === 'page'
          ? t('Robbed. An inquiry is under way.')
          : t('We were robbed.')
        : look === 'page'
          ? t('Nobody won. Everybody claims it.')
          : t('Nobody won.')
  const people = seats(who as any, 'side', {}, true).map((q, i) =>
      caption && i === 0 ? { ...q, say: caption, z: 6.4 } : q,
    ),
    court = (st?: CSSProperties, v: 'side' | 'corner' | 'tall' = 'side') => (
      <Court
        view={v}
        turf={night ? (kind === 'lost' ? 'clay' : kind === 'draw' ? 'violet' : 'blue') : (K.turf as any)}
        flood={!!night}
        people={v === 'tall' ? seats(who as any, 'tall') : people}
        coin={2.1}
        paint={{ near: K.near, far: K.far }}
        style={st}
      />
    )
  const cells = (
    <div style={{ display: 'flex', gap: 14, font: '400 34px/1 Anton', color: pop }}>
      {K.sets.map((x, i) => (
        <span key={i}>{nn(...x)}</span>
      ))}
    </div>
  )
  const inner =
    look === 'numbers' ? (
      <>
        <div className="row between" style={{ padding: '16px 18px 0' }}>
          {mark}
          <b style={{ fontSize: 14 }}>7 Jan 2027</b>
        </div>
        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateRows: '1fr 1fr',
            padding: '4px 18px 14px',
            gap: tall ? 20 : 0,
            alignContent: 'center',
          }}
        >
          {[0, 1].map((i) => (
            <div
              key={i}
              className="row"
              style={{
                gap: 8,
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTop: i ? '2.5px solid rgba(245,246,255,.3)' : undefined,
              }}
            >
              <div className="col" style={{ width: 84, gap: 6 }}>
                {names ? (
                  <>
                    <Coins who={TEAMS[i]} size={36} on={bg} />
                    <b style={{ fontSize: 14, lineHeight: 1.2 }}>
                      {TEAMS[i].map(n).join(' ' + t('and') + ' ')}
                    </b>
                  </>
                ) : (
                  <b style={{ fontSize: 22, lineHeight: 1.1 }}>{i ? t('Them') : t('Us')}</b>
                )}
              </div>
              {K.sets.map((x, j) => (
                <span
                  key={j}
                  style={{
                    font: `400 ${tall ? 150 : 122}px/1 Anton`,
                    color: x[i] > x[1 - i] ? pop : ink,
                    opacity: x[i] > x[1 - i] ? 1 : 0.62,
                  }}
                >
                  {x[i]}
                </span>
              ))}
            </div>
          ))}
        </div>
        {caption && <b style={{ padding: '0 18px 16px', fontSize: 17 }}>“{caption}”</b>}
      </>
    ) : look === 'page' ? (
      <>
        <div
          style={{
            margin: '14px 16px 0',
            borderTop: `4px solid ${ink}`,
            borderBottom: `2px solid ${ink}`,
            padding: '5px 0 6px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
          }}
        >
          <span style={{ font: '400 25px/1 Anton', textTransform: 'uppercase' }}>
            {t('The Back Page')}
          </span>
          <b style={{ fontSize: 13 }}>{t('Thu 7 Jan 2027')}</b>
        </div>
        <h2
          style={
            {
              margin: '10px 16px 0',
              font: `400 ${tall ? 60 : 47}px/1.06 Anton`,
              textTransform: 'uppercase',
              color: night ? pop : ink,
              textWrap: 'balance',
            } as any
          }
        >
          {kind === 'won'
            ? names
              ? t('Eight in a row. Somebody stop Maya.')
              : t('Eight in a row. Somebody stop us.')
            : title}
        </h2>
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: tall ? 'column' : 'row',
            gap: 12,
            padding: '10px 16px 14px',
            minHeight: 0,
            alignItems: tall ? undefined : 'stretch',
          }}
        >
          <div
            style={{
              flex: tall ? 'none' : '1.35',
              borderRadius: 6,
              background: (night ? '#1b245f' : '#ff9ccb') + GRAIN,
              display: 'grid',
              placeItems: 'center',
              overflow: 'hidden',
              padding: tall ? '18px 4px' : '4px 2px',
              minHeight: 0,
            }}
          >
            {court()}
          </div>
          <div
            style={{
              flex: 1,
              fontSize: tall ? 19 : 13.5,
              lineHeight: 1.36,
              fontWeight: 600,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <span>
              {kind === 'won'
                ? names
                  ? t(
                      'Maya and Finn beat Jay and Zoe, {0}. Jay couldn’t be reached for comment.',
                      line(SETS),
                    )
                  : t('It finished {0}. The other two couldn’t be reached for comment.', line(SETS))
                : t('It finished {0}. A rematch has been demanded.', line(K.sets as V[]))}
            </span>
            <span style={{ marginTop: 'auto' }}>
              {night ? (
                <img
                  src={A + 'brand/wordmark-line-on-dark.svg'}
                  alt="Padel Riot"
                  style={{ height: 19 }}
                />
              ) : (
                mark && (
                  <img
                    src={A + 'brand/wordmark-line-on-light.svg'}
                    alt="Padel Riot"
                    style={{ height: 19 }}
                  />
                )
              )}
            </span>
          </div>
        </div>
      </>
    ) : (
      <>
        <div className="row between" style={{ padding: '16px 18px 0' }}>
          {mark}
          <b style={{ fontSize: 14 }}>7 Jan 2027</b>
        </div>
        <h2
          style={
            {
              margin: tall ? '26px 18px 0' : '10px 18px 0',
              font: `400 ${tall ? 74 : 45}px/1.06 Anton`,
              textTransform: 'uppercase',
              color: night ? pop : ink,
              textWrap: 'balance',
            } as any
          }
        >
          {title}
        </h2>
        <div style={{ flex: 1, display: 'grid', placeItems: 'center', padding: '0 12px', minHeight: 0 }}>
          {court({ width: tall ? '100%' : night ? '78%' : '90%', marginTop: tall || !night ? 0 : -26 })}
        </div>
        <div className="row between" style={{ padding: '0 18px 15px' }}>
          {cells}
          <span style={{ display: 'flex' }}>
            {kind === 'won' && (
              <span
                style={{
                  padding: '4px 9px 5px',
                  borderRadius: 8,
                  background: night ? '#d8ff3e' : '#0c1240',
                  color: night ? '#0c1240' : '#d8ff3e',
                  font: '400 19px/1.1 Anton',
                  textTransform: 'uppercase',
                  rotate: '-4deg',
                }}
              >
                {t('8 in a row')}
              </span>
            )}
          </span>
        </div>
      </>
    )
  return (
    <AppContext value={{ ...app, t: 'day', ts: 1, still: true }}>
      <div
        data-wide-ok
        style={{
          position: 'relative',
          width: w,
          height: H * k,
          borderRadius: 18 * Math.min(1, k),
          overflow: 'hidden',
          flex: 'none',
        }}
        role="img"
        aria-label={t('A picture of the result: {0}', line(K.sets as V[]))}
      >
        <div
          style={{
            width: 360,
            height: H,
            transform: `scale(${k})`,
            transformOrigin: '0 0',
            background: bg + GRAIN,
            color: ink,
            display: 'flex',
            flexDirection: 'column',
            letterSpacing: '-.01em',
          }}
        >
          {inner}
        </div>
      </div>
    </AppContext>
  )
}
const LOOKS: [Look, string][] = [
  ['court', 'Court'],
  ['numbers', 'Big score'],
  ['page', 'Back page'],
]
type ShareP = {
  look?: Look
  night?: boolean
  tall?: boolean
  names?: boolean
  caption?: string
  kind?: Kind
  is?: 'ready' | 'making' | 'failed' | 'copied' | 'back' | 'style' | 'handover'
}
const CAPS: [string | undefined, string][] = [
  [undefined, 'No words'],
  ['Mine.', 'Mine.'],
  ['Vamos.', 'Vamos.'],
  ['One more?', 'One more?'],
]
function Share({
  look: l0 = 'court',
  night: n0 = false,
  tall: t1 = false,
  names: w0 = true,
  caption: c0,
  kind = 'won',
  is = 'ready',
}: ShareP) {
  const { s, p, back } = useApp(),
    t = useT(),
    go = useGo(),
    [ref, W] = useWidth(361),
    [look, setLook] = useState(l0),
    [night, setNight] = useState(n0),
    [tall, setTall] = useState(t1),
    [names, setNames] = useState(w0),
    [cap, setCap] = useState(c0),
    phone = s === 'phone',
    st = { look, night, tall, names, caption: cap, kind }
  const full = Math.min(W, tall ? (phone ? 236 : 330) : phone ? 361 : 520),
    tab = s === 'tablet',
    small = phone ? Math.floor((W - 20) / 3) : tab ? 132 : 124
  const style = (
    <>
      <div className="col g8">
        <b>{t('Colours')}</b>
        <Seg
          label={t('Colours')}
          value={night ? 'night' : 'club'}
          set={(v) => setNight(v === 'night')}
          items={[
            ['club', t('Club colours')],
            ['night', t('Night')],
          ]}
        />
      </div>
      <div className="col g8">
        <b>{t('Shape')}</b>
        <Seg
          label={t('Shape')}
          value={tall ? 'tall' : 'square'}
          set={(v) => setTall(v === 'tall')}
          items={[
            ['square', t('Square')],
            ['tall', t('Tall')],
          ]}
        />
      </div>
      <div className="col g8">
        <b>{t('Say something')}</b>
        <div className="chips wrap">
          {CAPS.map(([v, l]) => (
            <Chip key={l} on={cap === v} onClick={() => setCap(v)}>
              {t(l)}
            </Chip>
          ))}
        </div>
      </div>
      <Rows bare>
        <Row
          title={t('Names and faces')}
          note={names ? t('All four are in the picture') : t('It just says us and them')}
          end={<Switch on={names} label={t('Names and faces')} set={setNames} />}
        />
      </Rows>
    </>
  )
  const inside = (
    <Panel gap={8}>
      <div className="row top g8">
        <Check size={20} strokeWidth={3} className="good" style={{ flex: 'none' }} />
        <span className="small">
          {names
            ? t('In the picture: first names, faces, the score, the date.')
            : t('In the picture: the score and the date. No names or faces.')}
        </span>
      </div>
      <div className="row top g8">
        <Lock size={19} strokeWidth={2.4} style={{ flex: 'none' }} />
        <span className="small">
          {t('Not in it: where you play, the chat, or any link to your squad.')}
        </span>
      </div>
    </Panel>
  )
  const send =
    is === 'failed' ? (
      <Btn size="lg" icon={Copy} to="share/result#copied">
        {t('Copy it as text')}
      </Btn>
    ) : (
      <>
        <Btn
          size="lg"
          icon={p === 'web' && s === 'wide' ? Download : Share2}
          busy={is === 'making'}
          to="share/handover"
        >
          {is === 'making'
            ? t('Making the picture')
            : p === 'web' && s === 'wide'
              ? t('Save the picture')
              : t('Send it')}
        </Btn>
        {!phone && (
          <Btn soft icon={Copy} to="share/result#copied">
            {t('Copy it as text')}
          </Btn>
        )}
      </>
    )
  const card =
    is === 'failed' ? (
      <Panel style={{ width: full, minHeight: full * 0.8, justifyContent: 'center' }}>
        <Picture size={34} strokeWidth={2} />
        <b className="h">{t('The picture didn’t come out.')}</b>
        <p className="q">{t('The words still work, and they’re quicker to read:')}</p>
        <p style={{ padding: 14, borderRadius: 14, background: 'var(--raise)', userSelect: 'text' }}>
          {t('Maya and Finn beat Jay and Zoe, {0}. Thursday 7 January.', line(SETS))}
        </p>
        <Text to="share/result">{t('Try the picture again')}</Text>
      </Panel>
    ) : (
      <div
        style={{
          position: 'relative',
          width: full,
          margin: '0 auto',
          opacity: is === 'making' ? 0.55 : 1,
        }}
      >
        <Proof {...st} w={full} />
      </div>
    )
  const thumbs = is !== 'failed' && (
    <div
      className={phone || tab ? 'row' : 'col'}
      style={{ gap: 10 }}
      role="group"
      aria-label={t('How it looks')}
    >
      {LOOKS.map(([k, l]) => (
        <button
          type="button"
          key={k}
          aria-pressed={look === k}
          onClick={() => setLook(k)}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            alignItems: 'center',
            width: small,
          }}
        >
          <span
            style={{
              display: 'block',
              borderRadius: 14,
              boxShadow: look === k ? '0 0 0 4px var(--ink)' : undefined,
            }}
          >
            <Proof {...st} tall={false} look={k} w={small} />
          </span>
          <b className="small">{t(l)}</b>
        </button>
      ))}
    </div>
  )
  const over =
    is === 'style' && phone ? (
      <Sheet title={t('Make it yours')} foot={<Btn onClick={back}>{t('Done')}</Btn>}>
        <div style={{ display: 'grid', placeItems: 'center' }}>
          <Proof {...st} w={tall ? 120 : 190} />
        </div>
        {style}
      </Sheet>
    ) : is === 'handover' ? (
      <Handover st={st} />
    ) : is === 'copied' ? (
      <Toast>{t('Copied. Paste it anywhere.')}</Toast>
    ) : is === 'back' ? (
      <Toast act={t('Send it')} to="share/handover">
        {t('Still here if you want it.')}
      </Toast>
    ) : undefined
  return (
    <Page
      sky="lilac"
      close
      nav={false}
      title={
        kind === 'won' ? t('Send the proof') : kind === 'lost' ? t('Own up to it') : t('Send it anyway')
      }
      dock={send}
      over={over}
    >
      <div ref={ref} style={{ height: 0 }} />
      {phone ? (
        <>
          {card}
          {thumbs}
          <Rows>
            <Row
              icon={Pencil}
              title={t('Make it yours')}
              note={[
                night ? t('Night') : t('Club colours'),
                tall ? t('tall') : t('square'),
                names ? t('names on') : t('names off'),
              ].join(', ')}
              onClick={() => go('share/style', { ...st, is: 'style' })}
              chev
            />
            <Row icon={Copy} title={t('Copy it as text')} to="share/result#copied" />
          </Rows>
          {inside}
        </>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: tab ? '1fr' : '1fr 420px',
            gap: tab ? 20 : 28,
            alignItems: 'start',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: tab ? 'column' : 'row-reverse',
              gap: 16,
              alignItems: tab ? 'center' : 'flex-start',
            }}
          >
            <div style={{ width: tab ? '100%' : undefined, flex: 1 }}>
              <ShareCard full={full}>
                {(w) =>
                  is === 'failed' ? (
                    card
                  ) : (
                    <Proof {...st} w={Math.min(w, tall ? 330 : tab ? 500 : 540)} />
                  )
                }
              </ShareCard>
            </div>
            {thumbs}
          </div>
          <div className="col g16">
            <Panel gap={18}>
              {tab ? (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '16px 24px',
                    alignItems: 'start',
                  }}
                >
                  {style}
                </div>
              ) : (
                style
              )}
            </Panel>
            {inside}
          </div>
        </div>
      )}
    </Page>
  )
}
const ShareCard = ({ children }: { full: number; children: (w: number) => ReactNode }) => {
  const [ref, w] = useWidth(400)
  return (
    <div ref={ref} style={{ display: 'grid', placeItems: 'center' }}>
      {children(w)}
    </div>
  )
}
/** The phone's own share sheet, drawn plainly. We never know who it went to, so we never say. */
function Handover({ st, cup }: { st?: any; cup?: boolean }) {
  const { p, s } = useApp(),
    t = useT(),
    dot = (c: string, I: any, l: string, to: string) => (
      <button
        type="button"
        key={l}
        onClick={useGoTo(to)}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          alignItems: 'center',
          width: 74,
          minHeight: 84,
          textAlign: 'center',
        }}
      >
        <span
          style={{
            width: 56,
            height: 56,
            borderRadius: p === 'android' ? 28 : 15,
            background: c,
            color: '#0c1240',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <I size={25} strokeWidth={2.2} />
        </span>
        <span className="tiny">{l}</span>
      </button>
    )
  const backTo = cup ? 'share/cup' : 'share/result#back'
  if (p === 'web' && s === 'wide')
    return <Toast>{t('Saved to your downloads. Drop it in the chat.')}</Toast>
  return (
    <Sheet title={p === 'android' ? t('Sharing a picture') : t('Send it')}>
      <div className="row" style={{ gap: 12 }}>
        {cup ? <CupCard w={56} /> : <Proof {...st} tall={false} w={56} />}
        <span className="grow">
          <b className="h">{cup ? t('Winter Cup table') : t('The proof')}</b>
          <span className="small q" style={{ display: 'block' }}>
            {t('Picture, 1080 by {0}', st?.tall ? 1920 : 1080)}
          </span>
        </span>
      </div>
      <div className="row" style={{ gap: 6, overflow: 'hidden' }}>
        {dot('#55e2a3', MessageCircle, t('Messages'), backTo)}
        {dot('#cabaff', Users, t('Group chat'), backTo)}
        {dot('#ff9ccb', Picture, t('Stories'), backTo)}
        {dot('#ffb13d', Ellipsis, t('More'), backTo)}
      </div>
      <Rows>
        <Row
          icon={Copy}
          title={t('Copy the picture')}
          to={cup ? 'share/cup' : 'share/result#copied'}
          chev={false}
        />
        <Row icon={Download} title={t('Save to photos')} to={backTo} chev={false} />
      </Rows>
      <p className="small q">
        {t('This part belongs to your device, so it’ll look the way your device does.')}
      </p>
    </Sheet>
  )
}
const useGoTo = (id: string) => {
  const go = useGo()
  return () => go(id)
}

/* ================================================================== the Cup */
type G = { day: string; four: [Name, Name, Name, Name]; sets: V[]; timed?: boolean }
type Line = {
  who: Name
  p: number
  w: number
  d: number
  l: number
  pts: number
  sd: number
  gd: number
  left: number
  hist: (0 | 1 | 2)[]
}
const DONE: G[] = [
  {
    day: 'Tue 8 Dec',
    four: ['maya', 'ruby', 'zoe', 'finn'],
    sets: [
      [6, 3],
      [6, 0],
    ],
  },
  {
    day: 'Fri 11 Dec',
    four: ['maya', 'jay', 'nico', 'finn'],
    sets: [
      [6, 0],
      [6, 0],
    ],
  },
  {
    day: 'Mon 14 Dec',
    four: ['maya', 'ruby', 'zoe', 'liv'],
    sets: [
      [6, 3],
      [4, 6],
      [7, 5],
    ],
  },
]
const THU: G = { day: NIGHT.day, four: TEAMS.flat() as any, sets: SETS }
const REST: G[] = [
  {
    day: 'Thu 14 Jan',
    four: ['max', 'ruby', 'nico', 'liv'],
    sets: [
      [6, 4],
      [3, 6],
      [6, 3],
    ],
  },
  {
    day: 'Sun 17 Jan',
    four: ['max', 'jay', 'nico', 'liv'],
    sets: [
      [4, 6],
      [6, 2],
      [7, 5],
    ],
  },
  {
    day: 'Thu 21 Jan',
    four: ['max', 'nico', 'ruby', 'liv'],
    sets: [
      [6, 2],
      [6, 3],
    ],
  },
  {
    day: 'Thu 28 Jan',
    four: ['max', 'zoe', 'jay', 'finn'],
    sets: [
      [6, 4],
      [4, 6],
      [7, 6],
    ],
  },
]
const ALL = [...DONE, THU, ...REST]
/** Win 3, draw 1. Level on points: sets, then games. The same order the server uses. */
function standing(games: G[], each = 4, roster: Name[] = SQUAD): Line[] {
  const m = new Map(
    roster.map((who) => [
      who,
      { who, p: 0, w: 0, d: 0, l: 0, pts: 0, sd: 0, gd: 0, left: each, hist: [] } as Line,
    ]),
  )
  for (const g of games) {
    const a = g.sets.filter((x) => x[0] > x[1]).length,
      b = g.sets.filter((x) => x[1] > x[0]).length,
      gd = g.sets.reduce((q, x) => q + x[0] - x[1], 0)
    g.four.forEach((w, i) => {
      const r = m.get(w)!,
        k = i < 2 ? 1 : -1,
        d = k * (a - b)
      r.p++
      r.left--
      r.sd += d
      r.gd += k * gd
      if (d > 0) {
        r.w++
        r.pts += 3
        r.hist.push(1)
      } else if (d < 0) {
        r.l++
        r.hist.push(0)
      } else {
        r.d++
        r.pts++
        r.hist.push(2)
      }
    })
  }
  return [...m.values()].sort((a, b) => b.pts - a.pts || b.sd - a.sd || b.gd - a.gd)
}
const NOW = standing(DONE),
  AFTER = standing([...DONE, THU]),
  END = standing(ALL)
const level = (a?: Line, b?: Line) => !!a && !!b && a.pts === b.pts && a.sd === b.sd && a.gd === b.gd
const place = (rows: Line[], i: number) => {
  let k = i
  while (k > 0 && level(rows[k], rows[k - 1])) k--
  return k + 1
}
const most = (r: Line) => r.pts + r.left * 3
const gone = (rows: Line[]) => rows.filter((r) => most(r) < rows[0].pts).map((r) => r.who)
const sgn = (v: number) => (v > 0 ? '+' + v : v < 0 ? '−' + -v : '0')
/** One mark for each match you get. Tall is a win, low is a loss, middle is a draw, a ring is still to play. */
const Pips = ({ r, each = 4 }: { r: Line; each?: number }) => {
  const t = useT(),
    w = each > 4 ? 6 : 11
  return (
    <span
      className="row"
      style={{ gap: each > 4 ? 2 : 4, alignItems: 'flex-end', height: 20, flex: 'none' }}
      role="img"
      aria-label={t('{0} won, {1} drawn, {2} lost, {3} to play', r.w, r.d, r.l, r.left)}
    >
      {Array.from({ length: each }, (_, i) => {
        const h = r.hist[i]
        return (
          <i
            key={i}
            style={{
              width: w,
              borderRadius: 4,
              height: h === 1 ? 20 : h === 2 ? 13 : h === 0 ? 7 : 20,
              background: h === 1 ? '#d8ff3e' : h === 2 ? '#cabaff' : h === 0 ? '#ff5b3d' : 'none',
              boxShadow: h === undefined ? 'inset 0 0 0 2px var(--edge)' : undefined,
            }}
          />
        )
      })}
    </span>
  )
}
/** Rows keep their player and slide to a new place, so you see who went past who. */
function CupTable({
  rows,
  was,
  each = 4,
  mode = 'results',
  full,
  me = true,
  over = rows.every((r) => !r.left),
  h: h0 = 54,
}: {
  rows: Line[]
  was?: Line[]
  each?: number
  mode?: 'results' | 'ties'
  full?: boolean
  me?: boolean
  over?: boolean
  h?: number
}) {
  const { ts } = useApp(),
    t = useT(),
    go = useGo(),
    [ref, tw] = useWidth(full ? 700 : 340),
    wdl = full && tw > 600,
    h = Math.round(h0 * Math.max(1, ts * 0.92)),
    outs = gone(rows),
    out = over ? [] : rows.some((r) => r.p) ? outs : [],
    k = 1 + (ts - 1) * 0.55,
    num = (v: ReactNode, w = 34) => (
      <span className="tab b" style={{ width: w * k, textAlign: 'center', flex: 'none' }}>
        {v}
      </span>
    )
  const head = (l: string, w = 34) => (
    <span style={{ width: w * k, textAlign: 'center', flex: 'none' }}>{l}</span>
  )
  return (
    <div data-wide-ok ref={ref}>
      <div
        className="row small q"
        style={{ gap: full ? 10 : 8, padding: '0 14px 6px', fontWeight: 700 }}
      >
        <span className="grow">{t('Player')}</span>
        {full && head(t('P'), 26)}
        {wdl && (
          <>
            {head(t('W'), 26)}
            {head(t('D'), 26)}
            {head(t('L'), 26)}
          </>
        )}
        {(full || mode === 'ties') && (
          <>
            {head(t('Sets'), 42)}
            {head(t('Games'), 52)}
          </>
        )}
        {mode === 'results' && (
          <span style={{ width: each > 4 ? 94 : 56, flex: 'none' }}>{full ? t('Matches') : ''}</span>
        )}
        {head(t('Pts'), 38)}
      </div>
      <div style={{ position: 'relative', height: h * rows.length }}>
        {SQUAD.filter((w) => rows.some((r) => r.who === w)).map((w) => {
          const i = rows.findIndex((r) => r.who === w),
            r = rows[i],
            mine = me && w === ME,
            from = was ? was.findIndex((x) => x.who === w) : i,
            o = out.includes(w)
          return (
            <button
              type="button"
              key={w}
              onClick={() => go('player', { who: w })}
              className="row"
              style={
                {
                  position: 'absolute',
                  left: 6,
                  right: 6,
                  top: 0,
                  height: h - 4,
                  gap: full ? 10 : 8,
                  padding: '0 8px',
                  borderRadius: 16,
                  textAlign: 'left',
                  transform: `translateY(${i * h}px)`,
                  transition: 'transform .6s cubic-bezier(.3,1.3,.4,1)',
                  transitionDelay: `${i * 0.03}s`,
                  zIndex: from > i ? 3 : 1,
                  background: mine ? '#d8ff3e' : undefined,
                  color: mine ? '#0c1240' : 'var(--on)',
                  ...(mine ? { '--edge': '#4d5a1f', '--on-2': '#1f2555' } : null),
                } as any
              }
            >
              <span
                className="num sm"
                style={{ width: 22, textAlign: 'center', flex: 'none', opacity: r.p ? 1 : 0.7 }}
              >
                {r.p ? place(rows, i) : '–'}
              </span>
              <Coin who={w} size={Math.min(36, h - 16)} style={o ? { opacity: 0.6 } : undefined} />
              <span className="grow row" style={{ gap: 0, minWidth: 0 }}>
                <b className="cut" style={{ fontSize: letters(n(w)).length > 8 ? '.9em' : undefined }}>
                  {n(w)}
                </b>
                {from !== i && was && (
                  <span className="small b" style={{ marginLeft: 6, flex: 'none' }}>
                    {from > i ? '▲' : '▼'}
                    {Math.abs(from - i)}
                  </span>
                )}
                {o && (
                  <span
                    className="small"
                    style={{
                      marginLeft: 4,
                      flex: 'none',
                      fontSize: '.8em',
                      color: mine ? undefined : 'var(--on-2)',
                    }}
                  >
                    {t('out')}
                  </span>
                )}
              </span>
              {full && num(r.p, 26)}
              {wdl && (
                <>
                  {num(r.w, 26)}
                  {num(r.d, 26)}
                  {num(r.l, 26)}
                </>
              )}
              {(full || mode === 'ties') && (
                <>
                  {num(sgn(r.sd), 42)}
                  {num(sgn(r.gd), 52)}
                </>
              )}
              {mode === 'results' && (
                <span
                  style={
                    {
                      background: mine ? '#0c1240' : undefined,
                      borderRadius: 7,
                      padding: mine ? '3px 4px' : '3px 0',
                      margin: mine ? '0 -4px' : 0,
                      flex: 'none',
                      ...(mine ? { '--edge': '#8d99cc' } : null),
                    } as any
                  }
                >
                  <Pips r={r} each={each} />
                </span>
              )}
              <span
                className="num sm"
                style={{ width: 38 * k, textAlign: 'center', flex: 'none', fontSize: 26 }}
              >
                {r.pts}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
/** How far everybody can still get. If your line stops short of the leader, you're out. */
function Race({ rows, h = 46, limit }: { rows: Line[]; h?: number; limit?: number }) {
  const t = useT(),
    { ts } = useApp(),
    top = Math.max(...rows.map(most)),
    lead = rows[0].pts,
    X = (v: number) => `${(100 * v) / top}%`,
    nw = Math.round(Math.max(46, ...rows.map((r) => letters(n(r.who)).length * 11.8)) * ts + 12),
    hh = Math.round(h * Math.max(1, ts * 0.92)),
    list = [...rows].sort((a, b) => most(b) - most(a) || b.pts - a.pts).slice(0, limit)
  return (
    <div style={{ position: 'relative', paddingTop: 26 }}>
      <div
        style={{
          position: 'absolute',
          left: nw + 16,
          right: 46,
          top: 0,
          bottom: 0,
          pointerEvents: 'none',
        }}
      >
        <span
          style={{
            position: 'absolute',
            left: X(lead),
            top: 0,
            bottom: 4,
            borderLeft: '2.5px dashed var(--on)',
            transition: 'left .6s cubic-bezier(.3,1.3,.4,1)',
          }}
        />
        <b
          className="tiny"
          style={{
            position: 'absolute',
            left: X(lead),
            top: 0,
            transform: lead > top * 0.6 ? 'translateX(calc(-100% - 6px))' : 'translateX(8px)',
            whiteSpace: 'nowrap',
            transition: 'left .6s',
          }}
        >
          {t('{0} to catch', lead)}
        </b>
      </div>
      {list.map((r) => {
        const out = most(r) < lead
        return (
          <div key={r.who} className="row" style={{ gap: 8, height: hh }}>
            <b className="cut" style={{ width: nw, flex: 'none' }}>
              {n(r.who)}
            </b>
            <span style={{ position: 'relative', flex: 1, height: 28, margin: '0 8px' }}>
              <i
                style={{
                  position: 'absolute',
                  left: X(r.pts),
                  width: X(most(r) - r.pts),
                  top: 11,
                  height: 6,
                  borderRadius: 3,
                  background: out ? 'var(--edge)' : '#d8ff3e',
                  transition: 'all .6s cubic-bezier(.3,1.3,.4,1)',
                }}
              />
              {r.left > 0 && (
                <i
                  style={{
                    position: 'absolute',
                    left: X(most(r)),
                    top: 7,
                    width: 14,
                    height: 14,
                    marginLeft: -7,
                    borderRadius: 7,
                    background: 'var(--panel)',
                    boxShadow: `inset 0 0 0 3.5px ${out ? 'var(--edge)' : '#d8ff3e'}`,
                    transition: 'left .6s cubic-bezier(.3,1.3,.4,1)',
                  }}
                />
              )}
              <span
                style={{
                  position: 'absolute',
                  left: X(r.pts),
                  top: 0,
                  marginLeft: -14,
                  transition: 'left .6s cubic-bezier(.3,1.3,.4,1)',
                }}
              >
                <Coin who={r.who} size={28} style={out ? { filter: 'grayscale(1)' } : undefined} />
              </span>
            </span>
            <span className="tab b" style={{ width: 34, textAlign: 'right', flex: 'none' }}>
              {out ? t('Out') : most(r)}
            </span>
          </div>
        )
      })}
    </div>
  )
}
/** A ball for every match in the season. */
const Season = ({ of, done, size = 26 }: { of: number; done: number; size?: number }) => {
  const t = useT()
  return (
    <div
      className="row"
      style={{ gap: of > 12 ? 3 : 6, flexWrap: 'wrap' }}
      role="img"
      aria-label={t('{0} of {1} played', done, of)}
    >
      {Array.from({ length: of }, (_, i) =>
        i < done ? (
          <img key={i} src={A + 'ball.webp'} alt="" style={{ width: size, height: size }} />
        ) : (
          <i
            key={i}
            style={{
              width: size,
              height: size,
              borderRadius: size,
              boxShadow: 'inset 0 0 0 2.5px color-mix(in srgb, var(--ink) 45%, transparent)',
            }}
          />
        ),
      )}
    </div>
  )
}
const Cup = ({ w, dim, style }: { w: number | string; dim?: boolean; style?: CSSProperties }) => (
  <img
    src={A + 'cup.webp'}
    alt=""
    style={{
      width: w,
      height: 'auto',
      flex: 'none',
      filter: dim ? 'grayscale(1) brightness(.75)' : undefined,
      ...style,
    }}
  />
)

/* ---------- what if */
type If = 'a' | 'd' | 'b' | undefined
const SAMPLE: Record<'a' | 'd' | 'b', G> = {
  a: {
    ...THU,
    sets: [
      [6, 4],
      [6, 4],
    ],
  },
  d: {
    ...THU,
    sets: [
      [6, 4],
      [4, 6],
    ],
    timed: true,
  },
  b: {
    ...THU,
    sets: [
      [4, 6],
      [4, 6],
    ],
  },
}
const world = (k: If) => (k ? standing([...DONE, SAMPLE[k]]) : NOW)
const useIf = (k: If) => {
  const t = useT()
  return k === 'a'
    ? [t('Win, and it’s two left.'), t('You finish on 12. Only Ruby and Max can still reach that.')]
    : k === 'd'
      ? [t('A draw lets Jay back in.'), t('You finish on 10. Jay, Ruby and Max can all get past it.')]
      : k === 'b'
        ? [
            t('Lose, and it’s wide open.'),
            t('You’re stuck on nine. Everyone but Finn and Zoe can catch you.'),
          ]
        : [t('So what if you win?'), t('Pick a result and watch the table move.')]
}
const IfPick = ({ k, set }: { k: If; set: (k: If) => void }) => {
  const t = useT()
  return (
    <div className="col g8">
      <div className="grid3" style={{ gap: 6 }} role="group" aria-label={t('What if')}>
        {(
          [
            ['a', TEAMS[0], t('You win')],
            ['d', null, t('Draw')],
            ['b', TEAMS[1], t('They win')],
          ] as [If, Two | null, string][]
        ).map(([v, who, l]) => {
          const on = k === v
          return (
            <button
              type="button"
              key={v}
              aria-pressed={on}
              onClick={() => set(on ? undefined : v)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                minHeight: 88,
                padding: '10px 4px',
                borderRadius: 22,
                background: on ? '#d8ff3e' : 'var(--panel)',
                color: on ? '#0c1240' : 'var(--on)',
              }}
            >
              {who ? (
                <Coins who={who} size={32} on={on ? '#d8ff3e' : 'var(--panel)'} />
              ) : (
                <Scale size={29} strokeWidth={2.2} />
              )}
              <b className="small">{l}</b>
            </button>
          )
        })}
      </div>
    </div>
  )
}
const CupAside = ({ rows = NOW, title }: { rows?: Line[]; title?: string }) => {
  const t = useT()
  return (
    <div className="scroll" style={{ padding: '18px 8px' }}>
      <h2 className="h" style={{ padding: '0 12px 12px' }}>
        {title ?? t('Winter Cup, 3 of 8')}
      </h2>
      <CupTable rows={rows} />
    </div>
  )
}
const Sub = ({
  h,
  lead,
  aside = <CupAside />,
  dock,
  over,
  children,
  actions,
  sky = 'violet',
}: {
  h: string
  lead?: ReactNode
  aside?: ReactNode
  dock?: ReactNode
  over?: ReactNode
  children?: ReactNode
  actions?: ReactNode
  sky?: PageProps['sky']
}) => {
  const { s } = useApp(),
    t = useT()
  return (
    <Page
      sky={sky}
      back="cup"
      title={t('Winter Cup')}
      tab="cup"
      nav={s !== 'phone'}
      aside={aside}
      dock={dock}
      over={over}
      actions={actions}
    >
      <div className="stage">
        <h1 className="scene">{h}</h1>
        {lead && (
          <p className="lead q" style={{ maxWidth: 620 }}>
            {lead}
          </p>
        )}
      </div>
      {children}
    </Page>
  )
}
function WhatIf({ k: k0 }: { k?: If }) {
  const t = useT(),
    { s } = useApp(),
    [k, set] = useState<If>(k0),
    rows = world(k),
    [h, p] = useIf(k)
  return (
    <Sub
      h={h}
      lead={p}
      aside={
        <div className="scroll" style={{ padding: 18 }}>
          <h2 className="h" style={{ paddingBottom: 8 }}>
            {t('Who can still win it')}
          </h2>
          <Race rows={rows} />
        </div>
      }
    >
      <IfPick k={k} set={set} />
      <Panel flush style={{ padding: '14px 0 8px' }}>
        <div className="row between" style={{ padding: '0 14px 8px' }}>
          <b>{k ? t('If it finished {0}', line(SAMPLE[k].sets)) : t('The table now')}</b>
          {k && <Tag tone="lilac">{t('Not real')}</Tag>}
        </div>
        <CupTable rows={rows} was={k ? NOW : undefined} full={s === 'wide'} />
      </Panel>
      <p className="small q">
        {t(
          'Thursday’s real teams, with a made-up score. Nothing here is saved, and it isn’t a prediction.',
        )}
      </p>
    </Sub>
  )
}
/* ---------- the tab */
const Links = ({ after, past }: { after?: boolean; past?: 'old' | 'closed' }) => {
  const t = useT()
  if (past)
    return (
      <Rows>
        <Row
          icon={CalendarDays}
          title={t('Every match')}
          note={past === 'old' ? t('All eight, with scores') : t('Four played, four became friendlies')}
          to="cup/fixtures#later"
        />
        <Row
          icon={Gavel}
          title={t('Decisions')}
          note={past === 'old' ? t('None in this one') : t('One score changed by Maya')}
          to={past === 'old' ? 'cup/decisions#none' : 'cup/decisions'}
        />
        <Row
          icon={History}
          title={t('Past winners')}
          note={t('Jay two, you one, Max one')}
          to="cup/titles"
        />
        {past === 'closed' && (
          <Row
            icon={Trophy}
            title={t('Start another')}
            note={t('Only the organiser can')}
            to="cup/start"
          />
        )}
      </Rows>
    )
  return (
    <Rows>
      <Row
        icon={Trophy}
        title={t('Who can still win it')}
        note={after ? t('You, Ruby or Max') : t('Six of you. Finn and Zoe are out')}
        to={after ? 'cup/race#after' : 'cup/race'}
      />
      <Row
        icon={ListChecks}
        title={t('Cup predictions')}
        note={t('Nico’s top, three from three')}
        to="cup/calls"
      />
      <Row
        icon={CalendarDays}
        title={t('Every match')}
        note={after ? t('4 played, 4 to go') : t('3 played, 5 to go')}
        to="cup/fixtures"
      />
      <Row
        icon={Gavel}
        title={t('Decisions')}
        note={t('One score changed by Maya')}
        to="cup/decisions"
      />
      <Row
        icon={History}
        title={t('Past winners')}
        note={t('Jay two, you one, Max one')}
        to="cup/titles"
      />
    </Rows>
  )
}
const Next = () => {
  const t = useT()
  return (
    <Row
      lead={<Coins who={NIGHT.four} size={30} />}
      title={t('Thursday, 19:00')}
      note={t('Your last Cup match')}
      to="match#teams"
    />
  )
}
const TopActs = () => {
  const t = useT()
  return (
    <>
      <IconBtn icon={Share2} label={t('Share the table')} to="share/cup" />
    </>
  )
}
const SeasonPick = ({ name = 'Winter Cup' }: { name?: string }) => {
  const go = useGo()
  return (
    <button
      type="button"
      className="chip"
      style={{ alignSelf: 'flex-start' }}
      onClick={() => go('cup/seasons')}
    >
      <Trophy size={17} strokeWidth={2.4} />
      {name}
      <ChevronDown size={18} strokeWidth={2.6} />
    </button>
  )
}
type CupP = { is?: 'now' | 'after' | 'zero' | 'closed' | 'old' | 'demo'; k?: If; over?: ReactNode }
function CupTab({ is = 'now', k: k0, over }: CupP) {
  const { s } = useApp(),
    t = useT(),
    go = useGo(),
    [k, set] = useState<If>(k0),
    [round, play] = useState(3),
    wide = s === 'wide',
    phone = s === 'phone'
  const rows =
      is === 'after'
        ? AFTER
        : is === 'zero'
          ? standing([])
          : is === 'old'
            ? OLD
            : is === 'demo'
              ? standing(ALL.slice(0, round))
              : is === 'closed'
                ? AFTER
                : world(k),
    done =
      is === 'after' || is === 'closed'
        ? 4
        : is === 'zero'
          ? 0
          : is === 'old'
            ? 8
            : is === 'demo'
              ? round
              : 3,
    iff = useIf(k)
  const S = (
    {
      now: k
        ? iff
        : [t('You’re top. One left.'), t('Win on Thursday and only Ruby and Max can catch you.')],
      after: [
        t('Twelve points. Now you wait.'),
        t('You’ve played all four. Ruby or Max would have to win everything.'),
      ],
      zero: [t('Nought all round.'), t('Whichever four lock next play the first match. Get in early.')],
      closed: [
        t('Nobody won this one.'),
        t('Maya ended it early on 9 January. The four matches played still count in your stats.'),
      ],
      old: [t('Jay and Max. Both of them.'), t('Level on points, sets and games, so they share it.')],
      demo: [
        round >= 8 ? t('Maya. By one set.') : t('Play it out.'),
        t('A made-up season with your names in it. None of it is kept.'),
      ],
    } as Record<string, string[]>
  )[is]
  const live = is === 'now',
    head = (
      <div className="row" style={{ gap: phone ? 6 : 24, alignItems: 'center' }}>
        <div className="col g8 grow">
          <SeasonPick
            name={is === 'old' ? 'Autumn Cup' : is === 'demo' ? t('Try a Cup') : 'Winter Cup'}
          />
          <h1
            className={wide ? 'scene' : 'scene'}
            style={{
              fontSize: phone
                ? 'calc(44px * var(--hs,1))'
                : wide
                  ? 'calc(72px * var(--hs,1))'
                  : undefined,
              minHeight: wide ? '1.06em' : undefined,
            }}
          >
            {S[0]}
          </h1>
        </div>
        <Cup
          w={phone ? 112 : wide ? 150 : 180}
          dim={is === 'closed'}
          style={phone ? { marginRight: -10, alignSelf: 'flex-start' } : undefined}
        />
      </div>
    )
  const table = (
    <Panel flush style={{ padding: '14px 0 8px' }}>
      <div className="row between" style={{ padding: '0 14px 8px' }}>
        <b>
          {k
            ? t('If it finished {0}', line(SAMPLE[k].sets))
            : is === 'old' || is === 'closed'
              ? t('How it finished')
              : t('{0} of 8 played', done)}
        </b>
        {k ? <Tag tone="lilac">{t('Not real')}</Tag> : <Text to="cup/table">{t('Tie-breaks')}</Text>}
      </div>
      <CupTable
        rows={rows}
        was={k ? NOW : undefined}
        full={!phone}
        over={is === 'old' || is === 'closed' || undefined}
      />
    </Panel>
  )
  const race = (
    <Panel gap={4}>
      <div className="row between">
        <b>{t('Who can still win it')}</b>
        <Text to="cup/race">{t('More')}</Text>
      </div>
      <Race rows={rows} h={wide ? 44 : 46} />
    </Panel>
  )
  const fixtures = (
    <Panel gap={6}>
      <div className="row between">
        <b>{t('Matches')}</b>
        <Text to="cup/fixtures">{t('All of them')}</Text>
      </div>
      <Rows bare>
        {live && <Next />}
        {[...(is === 'after' ? [THU] : []), ...[...DONE].reverse()].map((g) => (
          <Res key={g.day} g={g} />
        ))}
      </Rows>
    </Panel>
  )
  const demo = is === 'demo' && (
    <Panel tone="lime">
      <b className="h">{round >= 8 ? t('That’s a season.') : t('Match {0} of 8', round + 1)}</b>
      {round >= 8 ? (
        <>
          <Btn to="cup/champions">{t('See the ending')}</Btn>
          <div className="grid2">
            <Btn soft icon={RotateCcw} onClick={() => play(0)}>
              {t('Again')}
            </Btn>
            <Btn soft to="cup#before">
              {t('Leave it')}
            </Btn>
          </div>
        </>
      ) : (
        <>
          <Btn icon={Play} onClick={() => play(round + 1)}>
            {t('Play the next one')}
          </Btn>
          <div className="grid2">
            <Btn soft icon={FastForward} onClick={() => play(8)}>
              {t('Finish it')}
            </Btn>
            <Btn soft to="cup#before">
              {t('Leave it')}
            </Btn>
          </div>
        </>
      )}
    </Panel>
  )
  const lead = (
    <>
      <p className="lead q" style={{ maxWidth: 720 }}>
        {S[1]}
      </p>
      {is !== 'old' && is !== 'demo' && is !== 'closed' && (
        <Season of={8} done={done} size={phone ? 28 : 30} />
      )}
    </>
  )
  const org = is === 'zero' && (
    <Btn size="lg" icon={CalendarDays} to="match/new">
      {t('Book the first match')}
    </Btn>
  )
  return (
    <Page
      sky="violet"
      squad
      tab="cup"
      actions={is === 'zero' || is === 'demo' ? undefined : <TopActs />}
      over={over}
    >
      {head}
      {lead}
      {live && !phone && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: wide ? 'minmax(0,560px) 1fr' : '1fr',
            gap: 18,
            alignItems: 'center',
          }}
        >
          <IfPick k={k} set={set} />
          {wide && (
            <p className="q">
              {t(
                'What if? Press a result for Thursday and the table, the race and the headline all move. None of it is real until you play.',
              )}
            </p>
          )}
        </div>
      )}
      {demo}
      {org}
      {is === 'old' && (
        <Btn soft icon={Trophy} to="cup/awards">
          {t('The awards')}
        </Btn>
      )}
      {wide ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              is === 'demo' || is === 'old' || is === 'closed' ? '1.6fr 1fr' : '1.55fr 1.05fr 1fr',
            gap: 14,
            alignItems: 'start',
          }}
        >
          {table}
          {is === 'old' || is === 'closed' ? (
            <Links past={is} />
          ) : (
            <>
              {race}
              {is !== 'demo' && (is === 'zero' ? <Rules /> : fixtures)}
            </>
          )}
        </div>
      ) : phone ? (
        <>
          {live &&
            (k0 ? (
              <IfPick k={k} set={set} />
            ) : (
              <Btn size="lg" to="cup/whatif">
                {t('See what Thursday does')}
              </Btn>
            ))}
          {table}
          {live && (
            <Rows>
              <Next />
            </Rows>
          )}
          {is === 'zero' ? (
            <Rules />
          ) : (
            is !== 'demo' && (
              <Links after={is === 'after'} past={is === 'old' || is === 'closed' ? is : undefined} />
            )
          )}
        </>
      ) : (
        <>
          {table}
          {is === 'old' || is === 'closed' ? (
            <Links past={is} />
          ) : is === 'demo' ? (
            race
          ) : (
            <div className="cols">
              {race}
              {is === 'zero' ? <Rules /> : fixtures}
            </div>
          )}
        </>
      )}
      {wide && live && (
        <div className="cols three">
          <Rows>
            <Row
              icon={ListChecks}
              title={t('Cup predictions')}
              note={t('Nico’s top, three from three')}
              to="cup/calls"
            />
          </Rows>
          <Rows>
            <Row
              icon={Gavel}
              title={t('Decisions')}
              note={t('One score changed by Maya')}
              to="cup/decisions"
            />
          </Rows>
          <Rows>
            <Row
              icon={History}
              title={t('Past winners')}
              note={t('Jay two, you one, Max one')}
              to="cup/titles"
            />
          </Rows>
        </div>
      )}
      {s === 'tablet' && live && <Links />}
      {(live || is === 'after') && (
        <div className="row mid">
          <Text to="cup/end">{t('End the Cup early')}</Text>
        </div>
      )}
    </Page>
  )
}
const OLDG: G[] = [
  {
    day: '',
    four: ['jay', 'max', 'liv', 'nico'],
    sets: [
      [6, 2],
      [6, 3],
    ],
  },
  {
    day: '',
    four: ['jay', 'zoe', 'finn', 'ruby'],
    sets: [
      [6, 4],
      [3, 6],
      [6, 4],
    ],
  },
  {
    day: '',
    four: ['max', 'maya', 'zoe', 'ruby'],
    sets: [
      [6, 4],
      [3, 6],
      [6, 4],
    ],
  },
  {
    day: '',
    four: ['finn', 'nico', 'jay', 'maya'],
    sets: [
      [6, 4],
      [6, 4],
    ],
  },
  {
    day: '',
    four: ['liv', 'zoe', 'max', 'finn'],
    sets: [
      [6, 4],
      [6, 4],
    ],
  },
  {
    day: '',
    four: ['maya', 'finn', 'ruby', 'nico'],
    sets: [
      [6, 1],
      [6, 4],
    ],
  },
  {
    day: '',
    four: ['maya', 'liv', 'zoe', 'nico'],
    sets: [
      [7, 5],
      [2, 6],
      [6, 3],
    ],
  },
  {
    day: '',
    four: ['jay', 'max', 'liv', 'ruby'],
    sets: [
      [7, 5],
      [6, 4],
    ],
  },
]
const OLD = standing(OLDG)
const Res = ({ g }: { g: G }) => {
  const go = useGo(),
    a = g.sets.filter((x) => x[0] > x[1]).length > g.sets.length / 2
  return (
    <button
      type="button"
      className="r"
      onClick={() => go('score/final')}
      style={{ alignItems: 'center' }}
    >
      <span className="t">
        <span className="row g8">
          <Coins who={g.four.slice(0, 2)} size={26} />
          <Both who={g.four.slice(0, 2)} style={{ opacity: a ? 1 : 0.75 }} />
        </span>
        <small style={{ paddingTop: 5 }}>
          {g.day}, {both(g.four.slice(2))}
        </small>
      </span>
      <span className="col" style={{ gap: 2, alignItems: 'flex-end' }}>
        <span className="num xs">{line(g.sets).replace(/,/g, '')}</span>
      </span>
    </button>
  )
}
const Rules = ({ full }: { full?: boolean }) => {
  const t = useT()
  return (
    <Panel gap={12}>
      {(
        [
          ['3', t('A win. A draw is one.')],
          [full ? '12' : '4', t('Matches each, whoever you’re with.')],
          ['1', t('Cup. Yours, not your partner’s.')],
        ] as [string, string][]
      ).map(([a, b]) => (
        <div className="row" key={a}>
          <span className="num md" style={{ width: 34, textAlign: 'center', color: 'var(--lime)' }}>
            {a}
          </span>
          <b className="grow">{b}</b>
        </div>
      ))}
      <p className="small q">
        {t('Level on points? Sets decide it, then games. Still level, you share it.')}
      </p>
    </Panel>
  )
}
/* ---------- before there is one */
function Before({ is = 'organiser' }: { is?: 'organiser' | 'member' | 'few' }) {
  const { s } = useApp(),
    t = useT(),
    few = is === 'few',
    org = is !== 'member'
  const S = few
    ? [t('Three of you. It takes four.'), t('One more in the squad and you can start a Cup.')]
    : [
        t('Somebody has to win it.'),
        org
          ? t('You all change partners and keep your own points. The best of you takes the Cup.')
          : t('Maya starts it. Then you all change partners, and keep your own points.'),
      ]
  return (
    <Page sky="violet" squad tab="cup">
      <Split
        ratio="1.15fr 1fr"
        top={
          <>
            <h1 className={s === 'phone' ? 'scene' : 'shout'}>{S[0]}</h1>
            <p className="lead q" style={{ maxWidth: 560 }}>
              {S[1]}
            </p>
            <div
              style={{
                display: 'grid',
                placeItems: 'center',
                padding: s === 'phone' ? '2px 0 6px' : '20px 0',
              }}
            >
              <Cup w={s === 'phone' ? 216 : s === 'wide' ? 380 : 340} dim={few} />
            </div>
          </>
        }
      >
        {few ? (
          <>
            <div className="row mid" style={{ gap: 14 }}>
              {(['maya', 'finn', 'jay'] as Name[]).map((w) => (
                <Coin key={w} who={w} size={60} />
              ))}
              <Coin size={60} ghost />
            </div>
            <Btn size="lg" icon={UserPlus} to="invite">
              {t('Invite one more')}
            </Btn>
          </>
        ) : org ? (
          <Btn size="lg" icon={Trophy} to="cup/start">
            {t('Start a Cup')}
          </Btn>
        ) : (
          <Btn size="lg" icon={Play} to="cup/preview#member">
            {t('Play a pretend one')}
          </Btn>
        )}
        {is === 'organiser' && (
          <Btn soft icon={Play} to="cup/preview">
            {t('Play a pretend one first')}
          </Btn>
        )}
        <Rules />
        {!org && (
          <Rows>
            <Row
              lead={<Coin who="maya" size={38} />}
              title={t('Maya runs the Cup')}
              note={t('The organiser starts it and can end it')}
              to="player"
            />
          </Rows>
        )}
      </Split>
    </Page>
  )
}
/* ---------- a season on fast forward */
function sampleSeason(full: boolean): G[] {
  const c = new Map(SQUAD.map((w) => [w, 0])),
    out: G[] = [],
    N = full ? 24 : 8,
    S: V[][] = [
      [
        [6, 4],
        [6, 3],
      ],
      [
        [4, 6],
        [3, 6],
      ],
      [
        [6, 3],
        [4, 6],
        [7, 5],
      ],
      [
        [6, 7],
        [6, 2],
        [3, 6],
      ],
      [
        [6, 1],
        [6, 4],
      ],
      [
        [2, 6],
        [4, 6],
      ],
      [
        [7, 5],
        [6, 4],
      ],
    ]
  for (let i = 0; i < N; i++) {
    const f = [...SQUAD]
      .sort(
        (a, b) =>
          c.get(a)! - c.get(b)! ||
          ((SQUAD.indexOf(a) * 5 + i * 3) % 8) - ((SQUAD.indexOf(b) * 5 + i * 3) % 8),
      )
      .slice(0, 4) as any
    f.forEach((w: Name) => c.set(w, c.get(w)! + 1))
    out.push({ day: '', four: f, sets: S[(i * 3 + (full ? 1 : 0)) % 7] })
  }
  return out
}
function Preview({
  step = 2,
  full: f0 = false,
  member,
}: {
  step?: number
  full?: boolean
  member?: boolean
}) {
  const { s } = useApp(),
    t = useT(),
    [full, setFull] = useState(f0),
    games = sampleSeason(full),
    N = games.length,
    [i, go] = useState(step),
    k = Math.min(i, N),
    each = full ? 12 : 4,
    rows = standing(games.slice(0, k), each),
    was = k ? standing(games.slice(0, k - 1), each) : undefined,
    g = games[Math.max(0, k - 1)],
    end = k === N,
    win = rows.filter((r) => level(r, rows[0]))
  return (
    <Page
      sky="violet"
      back="cup"
      title={t('A pretend Cup')}
      tab="cup"
      nav={s !== 'phone'}
      dock={
        end ? (
          <>
            {member ? (
              <Btn size="lg" icon={MessageCircle} to="chat">
                {t('Tell Maya you want one')}
              </Btn>
            ) : (
              <Btn size="lg" to="cup/start">
                {t('Start a real one')}
              </Btn>
            )}
            <Btn soft icon={RotateCcw} onClick={() => go(0)}>
              {t('Again')}
            </Btn>
          </>
        ) : (
          <>
            <Btn size="lg" icon={Play} onClick={() => go(k + 1)}>
              {t('Play match {0}', k + 1)}
            </Btn>
            {s !== 'phone' && (
              <Btn soft icon={FastForward} onClick={() => go(N)}>
                {t('Skip to the end')}
              </Btn>
            )}
          </>
        )
      }
    >
      <Split
        ratio="1fr 1.2fr"
        top={
          <>
            <h1 className="scene">
              {end
                ? t('{0} takes it.', win.map((r) => n(r.who)).join(' & '))
                : k
                  ? t('{0} leads after {1}.', n(rows[0].who), k)
                  : t('Nought all round.')}
            </h1>
            <p className="lead q">{t('Your names, made-up scores. Nothing here counts.')}</p>
            <div className="col g16" style={{ paddingTop: 8 }}>
              <Seg
                label={t('How long')}
                value={full ? 'full' : 'mini'}
                set={(v) => {
                  setFull(v === 'full')
                  go(0)
                }}
                items={[
                  ['mini', t('Mini, 8 matches')],
                  ['full', t('Full, 24 matches')],
                ]}
              />
              <Season of={N} done={k} size={full ? 20 : 28} />
              {k > 0 && (
                <Panel>
                  <b className="small q">{t('Match {0}', k)}</b>
                  <Sets teams={[g.four.slice(0, 2), g.four.slice(2)]} sets={g.sets} sm size={28} />
                </Panel>
              )}
              <div className="row between">
                <Btn
                  soft
                  size="sm"
                  icon={ChevronLeft}
                  notReady={!k}
                  onClick={() => go(Math.max(0, k - 1))}
                >
                  {t('Back one')}
                </Btn>
                {s === 'phone' && !end && (
                  <Btn soft size="sm" icon={FastForward} onClick={() => go(N)}>
                    {t('Skip to the end')}
                  </Btn>
                )}
              </div>
            </div>
          </>
        }
      >
        <Panel flush style={{ padding: '14px 0 8px' }}>
          <div className="row between" style={{ padding: '0 14px 8px' }}>
            <b>{end ? t('How it finished') : t('The table')}</b>
            <Tag tone="lilac">{t('Not real')}</Tag>
          </div>
          <CupTable rows={rows} was={was} each={each} full={s === 'wide'} />
        </Panel>
      </Split>
    </Page>
  )
}
/* ---------- start one */
function Start({ full: f0 = false, ask, busy }: { full?: boolean; ask?: boolean; busy?: boolean }) {
  const { s } = useApp(),
    t = useT(),
    [full, set] = useState(f0),
    [dlg, open] = useState(!!ask),
    name = full ? 'The Long One' : 'Spring Cup'
  const pick = (f: boolean, title: string, a: string, b: string, c: string) => {
    const on = full === f
    return (
      <button
        type="button"
        role="radio"
        aria-checked={on}
        onClick={() => set(f)}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          padding: '16px 16px 15px',
          borderRadius: 26,
          textAlign: 'left',
          background: on ? '#d8ff3e' : 'var(--panel)',
          color: on ? '#0c1240' : 'var(--on)',
        }}
      >
        <span className="row between">
          <b className="h">{title}</b>
          <Tick round on={on} />
        </span>
        <span className="num xl" style={{ fontSize: 76 }}>
          {a}
        </span>
        <b>{t('matches in all')}</b>
        <span className="small" style={{ opacity: 0.85 }}>
          {b}
        </span>
        <span className="small" style={{ opacity: 0.85 }}>
          {c}
        </span>
      </button>
    )
  }
  const dialog = (
    <Alert
      title={t('Start the {0}?', name)}
      acts={
        <>
          <Btn to="cup#zero">{t('Start it and tell everyone')}</Btn>
          <Btn soft onClick={() => open(false)}>
            {t('Not yet')}
          </Btn>
        </>
      }
    >
      <p>
        {t(
          'These eight play it, and nobody can be added once it starts. {0} matches, {1} each.',
          full ? 24 : 8,
          full ? 12 : 4,
        )}
      </p>
    </Alert>
  )
  return (
    <Page
      sky="violet"
      back="cup"
      title={t('Start a Cup')}
      tab="cup"
      nav={s !== 'phone'}
      over={dlg ? dialog : undefined}
      dock={
        <Btn size="lg" busy={busy} icon={Trophy} onClick={() => open(true)}>
          {busy ? t('Starting') : full ? t('Start a Full Cup') : t('Start a Mini Cup')}
        </Btn>
      }
    >
      <Split
        ratio="1.1fr 1fr"
        top={
          <>
            <h1 className="scene">{t('How long have you got?')}</h1>
            <div
              className="grid2"
              role="radiogroup"
              aria-label={t('How long')}
              style={{ marginTop: 10 }}
            >
              {pick(false, t('Mini'), '8', t('Four each'), t('About a month, the way you lot play'))}
              {pick(true, t('Full'), '24', t('Twelve each'), t('Two or three months of it'))}
            </div>
            {s !== 'phone' && (
              <div style={{ display: 'grid', placeItems: 'center', paddingTop: 26 }}>
                <Cup w={s === 'wide' ? 250 : 210} />
              </div>
            )}
          </>
        }
      >
        <Field
          label={t('Call it something')}
          value={name}
          help={t('{0} of 42 characters. Leave it blank and we’ll name it.', name.length)}
        />
        <Panel>
          <div className="row between">
            <b>{t('Who’s in')}</b>
            <span className="small q">{t('Everyone in the squad')}</span>
          </div>
          <div className="row wrap" style={{ gap: 6 }}>
            {SQUAD.map((w) => (
              <Coin key={w} who={w} size={33} />
            ))}
          </div>
          <p className="small q">
            {t(
              'This is fixed once you start. Anyone who joins later plays friendlies until the next Cup.',
            )}
          </p>
        </Panel>
        <Rules full={full} />
        <p className="small q">
          {t('Only line-ups locked after you start can count. Games already locked stay friendlies.')}
        </p>
      </Split>
    </Page>
  )
}
/* ---------- the pages behind it */
function TablePage({
  mode: m0 = 'results',
  rows = NOW,
  tied,
}: {
  mode?: 'results' | 'ties'
  rows?: Line[]
  tied?: boolean
}) {
  const t = useT(),
    { s } = useApp(),
    [m, set] = useState(m0),
    data = tied ? END : rows,
    ties = m === 'ties'
  return (
    <Sub
      h={
        tied
          ? t('Level on twelve. One set in it.')
          : ties
            ? t('It comes down to sets.')
            : t('You’re three clear.')
      }
      lead={
        tied
          ? t('Maya’s six sets up. Max is five. That’s the Cup.')
          : ties
            ? t('Level on points? Most sets up wins. Then most games up.')
            : t('Three points for a win, one for a draw.')
      }
      aside={
        tied ? null : (
          <div className="scroll" style={{ padding: 18 }}>
            <h2 className="h" style={{ paddingBottom: 8 }}>
              {t('Who can still win it')}
            </h2>
            <Race rows={data} />
          </div>
        )
      }
      actions={<IconBtn icon={Share2} label={t('Share the table')} to="share/cup" />}
    >
      {s !== 'wide' && (
        <Seg
          label={t('Show')}
          value={m}
          set={(v) => set(v as any)}
          items={[
            ['results', t('Matches')],
            ['ties', t('Tie-breaks')],
          ]}
        />
      )}
      <Panel flush style={{ padding: '14px 0 8px' }}>
        <CupTable rows={data} mode={m} full={s === 'wide'} />
      </Panel>
      {ties || s === 'wide' ? (
        <Panel gap={6}>
          <b>{t('If you’re level')}</b>
          {[
            t('Most points'),
            t('Then sets won minus sets lost'),
            t('Then games won minus games lost'),
            t('Still level, you share the Cup'),
          ].map((x, i) => (
            <div className="row" key={x}>
              <span className="num sm" style={{ width: 22, color: 'var(--lime)' }}>
                {i + 1}
              </span>
              <span>{x}</span>
            </div>
          ))}
        </Panel>
      ) : (
        <p className="small q">
          {t(
            'A tall mark is a win, a low one is a loss, a ring is still to play. No number until you’ve played.',
          )}
        </p>
      )}
    </Sub>
  )
}
function RacePage({ after, more }: { after?: boolean; more?: boolean }) {
  const t = useT(),
    rows = after ? AFTER : NOW,
    out = gone(rows),
    [all, set] = useState(!!more)
  return (
    <Sub
      h={after ? t('Ruby or Max. That’s it.') : t('Six of you can still win.')}
      lead={
        after
          ? t('You’ve finished on 12. They’d both have to win everything they’ve got left.')
          : t(
              'The line shows how far you’d get by winning the rest. Stop short of Maya’s nine and you’re out.',
            )
      }
      aside={<CupAside rows={rows} title={after ? t('Winter Cup, 4 of 8') : undefined} />}
      dock={
        after ? undefined : (
          <Btn size="lg" to="cup/whatif">
            {t('See what Thursday does')}
          </Btn>
        )
      }
    >
      <Panel gap={4}>
        <Race rows={rows} limit={all ? undefined : 8} h={52} />
      </Panel>
      <Rows>
        {out.map((w) => (
          <Row
            key={w}
            lead={<Coin who={w} size={38} style={{ filter: 'grayscale(1)' }} />}
            title={t('{0}’s out', n(w))}
            note={t(
              '{0} is the most they can reach. Still playing for pride.',
              most(rows.find((r) => r.who === w)!),
            )}
          />
        ))}
      </Rows>
      <p className="small q">
        {t('Out means it can’t be done, even winning every match left. We never guess.')}
      </p>
    </Sub>
  )
}
const CALLS: [Name, number, number, number][] = [
    ['nico', 3, 3, 1],
    ['maya', 3, 3, 0],
    ['liv', 2, 2, 1],
    ['ruby', 1, 1, 1],
    ['jay', 2, 1, 0],
    ['finn', 1, 0, 0],
  ],
  BENCH: [Name, number, number, number][] = [
    ['nico', 2, 2, 1],
    ['liv', 2, 2, 1],
    ['ruby', 1, 1, 1],
    ['jay', 2, 1, 0],
  ]
function Calls({ who = 'all', none }: { who?: 'all' | 'bench'; none?: boolean }) {
  const t = useT(),
    [v, set] = useState(who),
    list = v === 'all' ? CALLS : BENCH,
    pts = (r: number[]) => r[2 - 1] * 3 + r[3 - 1] * 2
  return (
    <Sub
      h={
        none
          ? t('Nobody’s called one yet.')
          : v === 'all'
            ? t('Nico hasn’t missed yet.')
            : t('Good view from the bench.')
      }
      lead={
        none
          ? t('Predictions open once the teams are out, and close when the match starts.')
          : t('Three points for the right winner. Two more for the exact score.')
      }
      dock={
        <Btn size="lg" to="predict">
          {t('Call Thursday’s')}
        </Btn>
      }
    >
      <Seg
        label={t('Whose calls')}
        value={v}
        set={(x) => set(x as any)}
        items={[
          ['all', t('Everyone')],
          ['bench', t('Only when resting')],
        ]}
      />
      {none ? (
        <>
          <Court
            view={'side'}
            turf="clay"
            people={seats(TEAMS.flat(), 'side')}
            coin={2.1}
            style={{ maxWidth: 620 }}
          />
          <Panel>
            <b className="h">{t('Be first')}</b>
            <p className="q">
              {v === 'all'
                ? t('Points appear when a Cup score is final.')
                : t('Nobody sitting out has made a call yet.')}
            </p>
          </Panel>
        </>
      ) : (
        <>
          <Panel flush style={{ padding: '14px 14px 8px' }}>
            <div className="row small q b" style={{ gap: 8 }}>
              <span className="grow">{t('Player')}</span>
              <span style={{ width: 58, textAlign: 'center' }}>{t('Right')}</span>
              <span style={{ width: 50, textAlign: 'center' }}>{t('Exact')}</span>
              <span style={{ width: 38, textAlign: 'center' }}>{t('Pts')}</span>
            </div>
            {list.map(([w, c, r, x], i) => (
              <div
                key={w}
                className="row"
                style={{
                  gap: 8,
                  minHeight: 52,
                  ...(w === ME
                    ? {
                        background: '#d8ff3e',
                        color: '#0c1240',
                        borderRadius: 16,
                        margin: '0 -8px',
                        padding: '0 8px',
                      }
                    : null),
                }}
              >
                <span className="num sm" style={{ width: 20, textAlign: 'center' }}>
                  {v === 'bench' && i === 1 ? 1 : i + 1}
                </span>
                <Coin who={w} size={34} />
                <b className="grow">{n(w)}</b>
                <span className="tab b" style={{ width: 58, textAlign: 'center' }}>
                  {t('{0} of {1}', r, c)}
                </span>
                <span className="tab b" style={{ width: 50, textAlign: 'center' }}>
                  {x}
                </span>
                <span className="num sm" style={{ width: 38, textAlign: 'center' }}>
                  {pts([c, r, x])}
                </span>
              </div>
            ))}
          </Panel>
          <Group title={t('Your calls')}>
            <Rows>
              <Row
                icon={Lock}
                title={t('Thursday')}
                note={t('Yours is hidden until the match starts')}
                to="predict"
              />
              {(
                [
                  ['Mon 14 Dec', '2–0', '2–1'],
                  ['Fri 11 Dec', '2–1', '2–0'],
                  ['Tue 8 Dec', '2–1', '2–0'],
                ] as string[][]
              ).map(([d, a, b]) => (
                <Row
                  key={d}
                  title={d}
                  note={t('You said {0}. It was {1}.', a, b)}
                  end={<Tag tone="lime">+3</Tag>}
                  to="score/final"
                />
              ))}
            </Rows>
          </Group>
        </>
      )}
    </Sub>
  )
}
/* ---------- fixtures, moving and settling */
function Fixtures({
  is = 'now',
  moved,
  over,
}: {
  is?: 'now' | 'first' | 'later'
  moved?: boolean
  over?: ReactNode
}) {
  const t = useT(),
    go = useGo(),
    first = is === 'first',
    later = is === 'later'
  const tick = (
    c: string,
    day: string,
    tag: string,
    note: string,
    who: (Name | null)[],
    to: string,
    extra?: ReactNode,
  ) => (
    <article className="ticket" data-c={c}>
      <button
        type="button"
        onClick={() => go(to)}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          textAlign: 'left',
          color: 'inherit',
        }}
      >
        <span className="row between">
          <span className="title" style={{ fontSize: 26 }}>
            {day}
          </span>
          <span className="tag ink" style={{ background: '#0c1240', color: '#f5f6ff' }}>
            {tag}
          </span>
        </span>
        <span className="row g8">
          {who.map((w, i) => (
            <Coin key={i} who={w} ghost={!w} size={36} />
          ))}
          <span className="small b" style={{ marginLeft: 4 }}>
            {note}
          </span>
        </span>
      </button>
      {extra}
    </article>
  )
  return (
    <Sub
      h={
        first ? t('First four in play first.') : later ? t('Four to go.') : t('Three down. Five to go.')
      }
      lead={
        first
          ? t('Whichever four lock next get the opening match.')
          : t('Any line-up locked now counts, if all four have a Cup match left.')
      }
      over={over}
      aside={
        <CupAside
          rows={first ? standing([]) : later ? AFTER : NOW}
          title={first ? t('Winter Cup, not started') : later ? t('Winter Cup, 4 of 8') : undefined}
        />
      }
      dock={
        <Btn size="lg" icon={CalendarDays} to="match/new">
          {first ? t('Book the first match') : t('Book the next one')}
        </Btn>
      }
    >
      {later &&
        tick(
          'lilac',
          'Thu 14 Jan, 19:00',
          t('Three in'),
          t('One place open'),
          ['max', 'ruby', 'nico', null],
          'match',
        )}
      {later &&
        tick(
          'lime',
          'Thu 7 Jan',
          t('Being agreed'),
          t('6–4, 3–6, 7–5, not final'),
          NIGHT.four,
          'score/check',
        )}
      {is === 'now' &&
        tick(
          'green',
          moved ? 'Sat 9 Jan, 11:00' : 'Thu 7 Jan, 19:00',
          t('Teams are out'),
          t('You and Finn, Jay and Zoe'),
          NIGHT.four,
          'match#teams',
          <div className="grid2">
            <Btn size="sm" soft onClick={() => go('cup/move')}>
              {t('Move it')}
            </Btn>
            <Btn size="sm" soft onClick={() => go('cup/move#cancel')}>
              {t('Cancel it')}
            </Btn>
          </div>,
        )}
      {!first && (
        <Group title={t('Played')}>
          <Panel>
            <Rows bare>
              {[...DONE].reverse().map((g) => (
                <Res key={g.day} g={g} />
              ))}
            </Rows>
          </Panel>
        </Group>
      )}
      <Group title={t('Not in this Cup')}>
        <Rows>
          {!first && (
            <Row
              icon={CalendarDays}
              title={t('2 and 5 December')}
              note={t('Locked before the Cup started, so they’re friendlies')}
              to="matches/results"
            />
          )}
          <Row
            lead={<Coin who="alba" size={34} />}
            title={t('Alba')}
            note={t('Joined after it started. Friendlies until the next one')}
            to="player"
          />
        </Rows>
      </Group>
      {first && <Rules />}
    </Sub>
  )
}
function Move({ is = 'move' }: { is?: 'move' | 'past' | 'clock' | 'cancel' | 'done' }) {
  const t = useT(),
    { back, s } = useApp(),
    [w, set] = useState('first')
  const sheet =
    is === 'cancel' ? (
      <Alert
        title={t('Cancel Thursday’s Cup match?')}
        acts={
          <>
            <Btn danger to="cup/decisions#cancelled">
              {t('Cancel the match')}
            </Btn>
            <Btn soft onClick={back}>
              {t('Keep it')}
            </Btn>
          </>
        }
      >
        <p>
          {t(
            'The line-up, the teams and the predictions go. All four keep their Cup match, so somebody has to book another. The court itself isn’t cancelled: ring Riverside.',
          )}
        </p>
      </Alert>
    ) : is === 'done' ? (
      <Toast>{t('Moved to Saturday at 11:00. Everyone’s been told.')}</Toast>
    ) : (
      <Sheet
        side={s !== 'phone'}
        title={t('Move Thursday’s match')}
        foot={
          <>
            <Btn to="cup/move#done" notReady={is === 'past'}>
              {is === 'clock'
                ? t('Move it to Sunday, 01:30')
                : is === 'past'
                  ? t('Pick a time that hasn’t gone')
                  : t('Move it to Saturday, 11:00')}
            </Btn>
            <Btn soft onClick={back}>
              {t('Leave it')}
            </Btn>
          </>
        }
      >
        <Panel gap={8}>
          <b className="small q">{t('Now')}</b>
          <span className="title">Thu 7 Jan, 19:00</span>
          <span className="row g8">
            <Coins who={NIGHT.four} size={28} />
            <b>{t('Same four, same teams')}</b>
          </span>
        </Panel>
        <div className="grid2">
          <Select
            label={t('New day')}
            value={is === 'clock' ? 'Sun 31 Oct' : is === 'past' ? 'Sun 3 Jan' : 'Sat 9 Jan'}
          />
          <Select label={t('New time')} value={is === 'clock' ? '01:30' : '11:00'} />
        </div>
        {is === 'past' && <Note tone="err">{t('That’s already gone. Pick a time from now on.')}</Note>}
        {is === 'clock' && (
          <>
            <b>{t('The clocks go back that night. Which 01:30?')}</b>
            <Seg
              label={t('Which one')}
              value={w}
              set={set}
              items={[
                ['first', t('The first one')],
                ['second', t('An hour later')],
              ]}
            />
          </>
        )}
        <Rows bare>
          <Row
            icon={Users}
            title={t('The teams stay as drawn')}
            note={t('Moving it never redraws them')}
          />
          <Row
            icon={Eye}
            title={t('Predictions stay too')}
            note={t('They’re open until the new start')}
          />
          <Row icon={Bell} title={t('Everyone gets told')} note={t('Old standby offers are dropped')} />
        </Rows>
      </Sheet>
    )
  return <Fixtures over={sheet} moved={is === 'done'} />
}
function Settle({ is = 'pick' }: { is?: 'pick' | 'new' | 'sure' | 'void' | 'last' }) {
  const t = useT(),
    { back, s } = useApp(),
    p = usePad({
      sets: [
        [6, 3],
        [4, 6],
        [7, is === 'pick' ? 5 : 6],
      ],
      at: 2,
    }),
    G14 = DONE[2],
    tm: Two[] = [
      ['maya', 'ruby'],
      ['zoe', 'liv'],
    ],
    old: V[] = G14.sets,
    chg = line(p.v.filter(Boolean) as V[]) !== line(old)
  const over =
    is === 'sure' ? (
      <Alert
        title={t('Change it to 6–3, 4–6, 7–6?')}
        acts={
          <>
            <Btn to="cup/decisions">{t('Change the score')}</Btn>
            <Btn soft onClick={back}>
              {t('Go back')}
            </Btn>
          </>
        }
      >
        <p>
          {t(
            'It was 6–3, 4–6, 7–5. The Cup table updates straight away, and the change is listed under your name.',
          )}
        </p>
      </Alert>
    ) : is === 'void' ? (
      <Alert
        title={t('Void Monday’s result?')}
        acts={
          <>
            <Btn danger to="cup/decisions#void">
              {t('Void the result')}
            </Btn>
            <Btn soft onClick={back}>
              {t('Keep it')}
            </Btn>
          </>
        }
      >
        <p>
          {t(
            'Maya and Ruby lose three points each. All four get that Cup match back. It also leaves everyone’s stats.',
          )}
        </p>
      </Alert>
    ) : is === 'last' ? (
      <Alert
        title={t('Void it and end the Cup?')}
        acts={
          <>
            <Btn danger to="cup#closed">
              {t('Void it, no champion')}
            </Btn>
            <Btn soft onClick={back}>
              {t('Keep it')}
            </Btn>
          </>
        }
      >
        <p>
          {t(
            'This Cup has finished. Voiding a result closes it with no champion, and it can’t be reopened.',
          )}
        </p>
      </Alert>
    ) : (
      <Sheet
        side={s !== 'phone'}
        full={s === 'phone'}
        title={t('Mon 14 Dec, change the score')}
        foot={
          <>
            <Btn notReady={!chg} to="cup/settle#sure">
              {chg ? t('Check the change') : t('Change something first')}
            </Btn>
            <Btn soft icon={Trash2} to="cup/settle#void">
              {t('Void it instead')}
            </Btn>
          </>
        }
      >
        <p className="q">
          {t('It’s already final. You can still correct it, and everyone will see that you did.')}
        </p>
        <Board p={p} sm teams={tm} />
        <Pairs p={p} sm teams={tm} />
        <Keys p={p} sm teams={tm} />
        {chg && (
          <Panel tone="lilac">
            <b className="small">{t('Was 6–3, 4–6, 7–5')}</b>
            <span className="title">{t('Now {0}', line(p.v.filter(Boolean) as V[]))}</span>
          </Panel>
        )}
      </Sheet>
    )
  return <Fixtures over={over} />
}
function Decisions({ is = 'one' }: { is?: 'one' | 'void' | 'cancelled' | 'none' }) {
  const t = useT(),
    item = (
      who: ReactNode,
      head: string,
      was: string | null,
      now: string,
      body: string,
      when: string,
      I: any = Pencil,
    ) => (
      <Panel key={head} gap={10}>
        <div className="row">
          <i
            className="ico"
            style={{
              width: 40,
              height: 40,
              borderRadius: 13,
              background: 'var(--raise)',
              display: 'grid',
              placeItems: 'center',
              flex: 'none',
            }}
          >
            <I size={20} strokeWidth={2.2} />
          </i>
          <div className="grow">
            <b>{head}</b>
            <p className="small q">{when}</p>
          </div>
          {who}
        </div>
        <div className="row wrap" style={{ gap: '4px 14px', alignItems: 'baseline' }}>
          {was && (
            <span
              className="num sm q"
              style={{ textDecoration: 'line-through', textDecorationThickness: 2 }}
            >
              {was}
            </span>
          )}
          <span className="num sm">{now}</span>
        </div>
        <p className="small">{body}</p>
      </Panel>
    )
  return (
    <Sub
      sky="page"
      h={is === 'none' ? t('No decisions so far.') : t('What Maya changed.')}
      lead={
        is === 'none'
          ? t('If the organiser changes or voids a Cup score, it’s listed here for everyone.')
          : t('Every Cup score the organiser has set or voided. Everyone can read this.')
      }
    >
      {is === 'none' && (
        <Rows>
          <Row icon={Pencil} title={t('A changed score')} note={t('With the old one next to it')} />
          <Row icon={Trash2} title={t('A voided result')} note={t('And who got their match back')} />
          <Row
            icon={CalendarX}
            title={t('A cancelled match')}
            note={t('So it’s never mistaken for a result')}
          />
        </Rows>
      )}
      {is === 'void' &&
        item(
          <Coin who="maya" size={34} />,
          t('Maya voided Thu 7 Jan'),
          '6–4 3–6 7–5',
          t('No result'),
          t('Zoe had suggested 6–4, 3–6, 7–6. The match can be played again.'),
          t('Fri 8 Jan, 08:40'),
          Trash2,
        )}
      {is === 'cancelled' &&
        item(
          <Coin who="maya" size={34} />,
          t('Maya cancelled Thu 7 Jan'),
          t('19:00, Riverside'),
          t('Not played'),
          t('No score was ever added. All four still have that Cup match to play.'),
          t('Wed 6 Jan, 18:42'),
          CalendarX,
        )}
      {is !== 'none' &&
        item(
          <Coin who="maya" size={34} />,
          t('Maya set the score for Tue 8 Dec'),
          '6–3 6–1',
          '6–3 6–0',
          t('Finn posted 6–1. Ruby suggested 6–0. Maya played in this one.'),
          t('Wed 9 Dec, 08:15'),
          Gavel,
        )}
    </Sub>
  )
}
function End({ is = 'ask' }: { is?: 'ask' | 'member' }) {
  const t = useT(),
    { back } = useApp()
  return (
    <CupTab
      over={
        is === 'ask' ? (
          <Alert
            title={t('End the Winter Cup now?')}
            acts={
              <>
                <Btn danger to="cup#closed">
                  {t('End it, no champion')}
                </Btn>
                <Btn soft onClick={back}>
                  {t('Keep playing')}
                </Btn>
              </>
            }
          >
            <p>
              {t(
                'Nobody wins it, and it can’t be restarted. The three results stay in your stats. Thursday’s match becomes a friendly.',
              )}
            </p>
          </Alert>
        ) : (
          <Alert title={t('Only Maya can end it')} acts={<Btn onClick={back}>{t('Fair enough')}</Btn>}>
            <p>{t('The organiser starts and ends the Cup.')}</p>
          </Alert>
        )
      }
    />
  )
}
function Seasons() {
  const { p, s } = useApp(),
    t = useT(),
    items = [
      ['Winter Cup', t('On now, 3 of 8 played'), 'cup'],
      ['Autumn Cup', t('Jay and Max shared it'), 'cup#old'],
      ['Summer Cup', t('Maya won it'), 'cup/titles'],
      ['Spring Cup', t('Jay won it'), 'cup/titles'],
    ] as string[][]
  const over =
    s === 'phone' ? (
      <Sheet title={t('Which Cup?')}>
        <Rows bare>
          {items.map(([a, b, to], i) => (
            <Row
              key={a}
              lead={<Cup w={38} />}
              title={a}
              note={b}
              to={to}
              chev={false}
              end={i === 0 ? <Tick on round /> : undefined}
            />
          ))}
          <Row icon={History} title={t('All-time winners')} to="cup/titles" />
        </Rows>
      </Sheet>
    ) : (
      <Menu
        style={{
          top: p === 'web' && s === 'wide' ? 110 : 142,
          left: p === 'web' && s === 'wide' ? 264 : p === 'android' ? 120 : 24,
          minWidth: 320,
        }}
        items={[
          ...items.map(([a, b, to], i) => ({
            text: (
              <span style={{ display: 'block' }}>
                {a}
                <span className="small q" style={{ display: 'block', color: 'var(--on-2)' }}>
                  {b}
                </span>
              </span>
            ),
            on: i === 0,
            to,
          })),
          null,
          { icon: History, text: t('All-time winners'), to: 'cup/titles' },
        ]}
      />
    )
  return <CupTab over={over} />
}

/* ================================================================== the ending */
/** The Cup lands on the court, the lights come up, and the winner is sitting in it. */
function Trophy3({ who, land, up }: { who: Name[]; land: boolean; up: boolean }) {
  const { s, still, play } = useApp(),
    [ref, short] = useShort(),
    phone = s === 'phone',
    c =
      phone && short && s === 'phone'
        ? who.length > 1
          ? 70
          : 92
        : who.length > 1
          ? phone
            ? 84
            : 118
          : phone
            ? 116
            : 164
  return (
    <div
      ref={ref}
      style={{
        position: 'relative',
        width: short && phone ? '78%' : '100%',
        maxWidth: 860,
        margin: '0 auto',
        paddingTop: phone ? (up ? (short ? '52%' : '66%') : '42%') : s === 'tablet' ? '41%' : '26%',
      }}
    >
      <Court
        key={up ? 'up' : 'dark'}
        view={phone ? 'side' : 'low'}
        turf="clay"
        flood={!up}
        people={
          up
            ? [
                { who: 'max' as Name, x: 0.4, z: 7.6, name: true, under: true, k: 1.1 },
                {
                  who: (who.length > 1 ? 'maya' : 'ruby') as Name,
                  x: 0.4,
                  z: -7.6,
                  name: true,
                  under: true,
                  k: 1.1,
                },
              ].filter((q) => !who.includes(q.who))
            : []
        }
        coin={2.1}
        motion={up ? 'drop' : undefined}
      />
      <div
        key={play}
        className={land && !still ? 'a-landed' : undefined}
        style={{
          position: 'absolute',
          left: '50%',
          bottom: phone ? '27%' : '30%',
          width: phone ? '60%' : '38%',
          marginLeft: phone ? '-30%' : '-19%',
          opacity: land ? 1 : 0,
          zIndex: 3,
        }}
      >
        <i
          style={{
            position: 'absolute',
            left: '22%',
            right: '22%',
            bottom: '-3%',
            height: '9%',
            borderRadius: '50%',
            background: 'rgba(4,6,28,.45)',
          }}
        />
        {up && (
          <span
            className="row mid"
            style={{ position: 'absolute', left: 0, right: 0, top: -c * 0.78, gap: 0 }}
          >
            <span className={still ? undefined : 'a-hopin'} style={{ display: 'flex' }}>
              {who.map((w, i) => (
                <Coin key={w} who={w} size={c} style={{ marginLeft: i ? -c * 0.16 : 0 }} />
              ))}
            </span>
          </span>
        )}
        <img
          src={A + 'cup.webp'}
          alt=""
          style={{ position: 'relative', width: '100%', display: 'block' }}
        />
      </div>
    </div>
  )
}
function Champions({ joint, dark }: { joint?: boolean; dark?: boolean }) {
  const { s } = useApp(),
    t = useT(),
    [i0, skip] = useSteps([700, 1300, 1900, 3000, 3900]),
    i = dark ? 0 : i0,
    phone = s === 'phone',
    up = i >= 2,
    who: Name[] = joint ? ['jay', 'max'] : ['maya'],
    rows = joint ? OLD : END,
    last = rows[rows.length - 1]
  const h = !up
    ? t('The {0} goes to…', joint ? 'Autumn Cup' : 'Winter Cup')
    : joint
      ? t('Jay and Max. Share it.')
      : t('Maya. By one set.')
  const text = joint
    ? t('Same points, same sets, same games. They’re both champions.')
    : t('Level with Max on twelve points. Six sets up against five.')
  const podium = (
    <Panel gap={2}>
      {rows.slice(0, 3).map((r, k) => (
        <div className="row" key={r.who} style={{ minHeight: 56 }}>
          <span className="num sm" style={{ width: 22, textAlign: 'center' }}>
            {place(rows, k)}
          </span>
          <Coin who={r.who} size={38} />
          <span className="grow">
            <b>{n(r.who)}</b>
            <span className="small q" style={{ display: 'block' }}>
              {t('{0} sets, {1} games', sgn(r.sd), sgn(r.gd))}
            </span>
          </span>
          <span className="num md">{r.pts}</span>
        </div>
      ))}
      <div className="row between">
        {joint ? (
          <Text to="cup#old">{t('The whole table')}</Text>
        ) : (
          <Text to="cup/table#tied">{t('The whole table')}</Text>
        )}
        <Text to={joint ? 'cup/champions#joint' : 'cup/champions'}>{t('Watch it again')}</Text>
      </div>
    </Panel>
  )
  const spoon = i >= 4 && (
    <Panel tone="pink">
      <div className="row" style={{ gap: 14 }}>
        <img
          src={A + 'spoon.webp'}
          alt=""
          className="a-stamp"
          style={{ width: 40, rotate: '18deg', margin: '-4px 6px -4px 8px' }}
        />
        <Coin who={last.who} size={50} />
        <div className="grow">
          <b className="h">{t('{0} takes the spoon', n(last.who))}</b>
          <p className="small q">
            {joint ? t('Last place, first to laugh about it') : t('And top predictor, so it evens out')}
          </p>
        </div>
      </div>
    </Panel>
  )
  const acts = (
    <>
      <Btn size="lg" icon={Share2} to="share/cup#final">
        {t('Send the proof')}
      </Btn>
      <Btn soft to="cup/awards">
        {t('Now the awards')}
      </Btn>
    </>
  )
  return (
    <Page
      sky={up ? 'violet' : 'night'}
      keep
      nav={false}
      close
      dock={
        up ? (
          acts
        ) : (
          <Btn soft onClick={skip}>
            {t('Skip')}
          </Btn>
        )
      }
    >
      {i >= 3 && <Rain n={phone ? 34 : 60} />}
      <style>
        {
          '@keyframes hopin{0%{transform:translateY(70%)}55%{transform:translateY(-22%)}100%{transform:none}}.a-hopin{animation:hopin .7s cubic-bezier(.2,.8,.2,1) both .1s}'
        }
      </style>
      {phone ? (
        <>
          <div className="stage c">
            <h1
              className="shout"
              style={{
                fontSize: 'calc(58px * var(--hs,1))',
                minHeight: '2.12em',
                display: 'grid',
                placeContent: 'center',
              }}
              aria-live="polite"
            >
              {h}
            </h1>
            {up && <p className="lead">{text}</p>}
            <Trophy3 who={who} land={i >= 1} up={up} />
          </div>
          {up && (
            <>
              {podium}
              {spoon}
            </>
          )}
        </>
      ) : s === 'tablet' ? (
        <>
          <div className="stage c">
            <h1 className="shout" aria-live="polite">
              {h}
            </h1>
            {up && <p className="lead">{text}</p>}
            <Trophy3 who={who} land={i >= 1} up={up} />
          </div>
          {up && (
            <div className="cols">
              {podium}
              {spoon}
            </div>
          )}
        </>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: up ? '1.5fr 1fr' : 'minmax(0,600px)',
            justifyContent: 'center',
            gap: up ? 28 : 0,
            alignItems: 'center',
            textAlign: up ? 'left' : 'center',
          }}
        >
          {!up && (
            <h1 className="shout" aria-live="polite">
              {h}
            </h1>
          )}
          <Trophy3 who={who} land={i >= 1} up={up} />
          <div className="col g16">
            {up && (
              <>
                <h1 className="shout" aria-live="polite">
                  {h}
                </h1>
                <p className="lead">{text}</p>
                {podium}
                {spoon}
              </>
            )}
          </div>
        </div>
      )}
    </Page>
  )
}
type Aw = {
  k: string
  sky: PageProps['sky']
  who: Name[]
  title: string
  big: string
  unit: string
  say: string
  art?: 'cup' | 'spoon'
}
const AWARDS: Aw[] = [
  {
    k: 'champion',
    sky: 'violet',
    who: ['maya'],
    title: 'Cup champion',
    big: '12',
    unit: 'points, four wins from four',
    say: 'Every match, a win. Annoying, really.',
    art: 'cup',
  },
  {
    k: 'second',
    sky: 'lilac',
    who: ['max'],
    title: 'So close, Max.',
    big: '1',
    unit: 'set short of the Cup',
    say: 'Four wins from four as well. Cruel game.',
  },
  {
    k: 'pair',
    sky: 'pink',
    who: ['maya', 'ruby'],
    title: 'Best pair',
    big: '6',
    unit: 'points together, twelve games up',
    say: 'Played two, won two. Book them again.',
  },
  {
    k: 'calls',
    sky: 'green',
    who: ['liv'],
    title: 'Liv saw it coming.',
    big: '21',
    unit: 'prediction points, three exact',
    say: 'Watched from the bench. Knew everything.',
  },
  {
    k: 'margin',
    sky: 'lime',
    who: ['maya'],
    title: 'Most dominant',
    big: '+25',
    unit: 'games up over the season',
    say: 'Twelve of them came in one night.',
  },
  {
    k: 'rise',
    sky: 'chalk',
    who: ['nico', 'zoe', 'finn'],
    title: 'Most improved',
    big: '+3',
    unit: 'points in the second half',
    say: 'All three saved a win for later.',
  },
  {
    k: 'bottle',
    sky: 'orange',
    who: ['nico', 'liv'],
    title: 'Spoke too soon',
    big: '1',
    unit: 'match lost after winning set one',
    say: 'It was looking good. Then it wasn’t.',
  },
  {
    k: 'spoon',
    sky: 'pink',
    who: ['liv'],
    title: 'The wooden spoon',
    big: '0',
    unit: 'points, four matches',
    say: 'Turned up for every one of them. That’s the hard part.',
    art: 'spoon',
  },
]
function Awards({ at = 0, list }: { at?: number; list?: boolean }) {
  const { s, still } = useApp(),
    t = useT(),
    [i, go] = useState(at),
    [run, set] = useState(!still),
    a = AWARDS[i],
    phone = s === 'phone',
    step = (d: number) => go((x) => Math.max(0, Math.min(AWARDS.length - 1, x + d)))
  useEffect(() => {
    if (!run || still || list) return
    const id = setTimeout(() => (i < AWARDS.length - 1 ? go(i + 1) : set(false)), 6000)
    return () => clearTimeout(id)
  }, [i, run])
  const rows = (
    <Rows>
      {AWARDS.map((x, k) => (
        <Row
          key={x.k}
          me={!phone && k === i}
          lead={
            x.art === 'spoon' ? (
              <img
                src={A + 'spoon.webp'}
                alt=""
                style={{ height: 44, width: 'auto', margin: '0 13px' }}
              />
            ) : (
              <Coins who={x.who.slice(0, 1)} size={40} />
            )
          }
          title={AWT(t, x.k)}
          note={`${x.who.map(n).join(', ')}. ${x.big} ${t(x.unit)}`}
          onClick={() => {
            go(k)
            set(false)
          }}
        />
      ))}
    </Rows>
  )
  if (list && phone)
    return (
      <Page
        sky="violet"
        back="cup/champions"
        title={t('Winter Cup')}
        nav={false}
        dock={
          <Btn size="lg" icon={Play} to="cup/awards">
            {t('Play them')}
          </Btn>
        }
      >
        <div className="stage">
          <h1 className="scene">{t('Eight awards. No speeches.')}</h1>
        </div>
        {rows}
      </Page>
    )
  const c =
    a.who.length > 2
      ? phone
        ? 92
        : 120
      : a.who.length > 1
        ? phone
          ? 124
          : 170
        : phone
          ? 168
          : s === 'tablet'
            ? 184
            : 230
  const show = (
    <div className="stage" key={i} style={{ gap: 14, flex: 1 }}>
      <h1
        className={phone ? 'shout' : 'shout'}
        style={{ fontSize: phone ? 'calc(58px * var(--hs,1))' : undefined }}
      >
        <span className="mask">
          <span>{t(a.title)}</span>
        </span>
      </h1>
      <div
        className="row"
        style={{ gap: 12, alignItems: 'flex-end', padding: '8px 6px', minHeight: c + 20 }}
      >
        {a.who.map((w) => (
          <div key={w} className="col g8" style={{ alignItems: 'center' }}>
            <Coin who={w} size={c} />
            <b className="h">{n(w)}</b>
          </div>
        ))}
        {a.art && (
          <img
            src={A + a.art + '.webp'}
            alt=""
            className={still ? undefined : 'a-landed'}
            style={{
              height: c * (a.art === 'spoon' ? 1.25 : 0.95),
              width: 'auto',
              marginLeft: 8,
              rotate: a.art === 'spoon' ? '14deg' : undefined,
            }}
          />
        )}
      </div>
      <div className="row" style={{ gap: 14, alignItems: 'flex-end' }}>
        <span
          className="num"
          style={{ fontSize: phone ? 120 : 170, lineHeight: 0.95, color: 'var(--tone)' }}
        >
          {a.big}
        </span>
        <b className="h" style={{ paddingBottom: 12, maxWidth: 190 }}>
          {t(a.unit)}
        </b>
      </div>
      <p className="lead">{t(a.say)}</p>
    </div>
  )
  const bars = (
    <div className="row g4" role="img" aria-label={t('Award {0} of {1}', i + 1, AWARDS.length)}>
      {AWARDS.map((x, k) => (
        <i
          key={x.k}
          style={{
            flex: 1,
            height: 5,
            borderRadius: 3,
            background: 'var(--ink)',
            opacity: k <= i ? 1 : 0.28,
          }}
        />
      ))}
    </div>
  )
  const ctl = (
    <div className="row g8" style={{ width: phone ? '100%' : undefined }}>
      <IconBtn
        icon={ChevronLeft}
        label={t('Back one')}
        onClick={() => {
          step(-1)
          set(false)
        }}
      />
      <IconBtn
        icon={run ? Pause : Play}
        label={run ? t('Pause') : t('Play')}
        onClick={() => {
          if (i === AWARDS.length - 1) go(0)
          set(!run)
        }}
      />
      <IconBtn
        icon={ChevronRight}
        label={t('Next')}
        onClick={() => {
          step(1)
          set(false)
        }}
      />
      <span className="grow" />
      {phone && <Text to="cup/awards#list">{t('See all eight')}</Text>}
    </div>
  )
  return (
    <Page
      sky={a.sky}
      keep
      nav={false}
      close
      title={t('Winter Cup')}
      dock={
        <>
          {phone && ctl}
          <Btn size="lg" icon={Share2} to="share/cup#award" params={{ at: i }}>
            {t('Send this one')}
          </Btn>
          {!phone && ctl}
        </>
      }
    >
      {phone ? (
        <>
          {bars}
          {show}
        </>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: s === 'wide' ? '1fr 440px' : '1fr 330px',
            gap: 28,
            alignItems: 'start',
          }}
        >
          <div className="col g16">
            {bars}
            {show}
          </div>
          {rows}
        </div>
      )}
    </Page>
  )
}
const AWT = (t: any, k: string) =>
  t(
    (
      {
        champion: 'Champion',
        second: 'Runner-up',
        pair: 'Best pair',
        calls: 'Top predictor',
        margin: 'Most dominant',
        rise: 'Most improved',
        bottle: 'Spoke too soon',
        spoon: 'Wooden spoon',
      } as any
    )[k],
  )
function Titles({ after }: { after?: boolean }) {
  const t = useT(),
    list: [Name, number, string][] = after
      ? [
          ['jay', 2, 'Spring, Autumn (shared)'],
          ['maya', 2, 'Summer, Winter'],
          ['max', 1, 'Autumn (shared)'],
        ]
      : [
          ['jay', 2, 'Spring, Autumn (shared)'],
          ['maya', 1, 'Summer'],
          ['max', 1, 'Autumn (shared)'],
        ]
  return (
    <Sub
      h={after ? t('Jay two. You two. Awkward.') : t('Jay’s got two. You’ve got one.')}
      lead={t('A shared Cup counts for everyone who shared it.')}
      aside={after ? <CupAside rows={END} title={t('How the Winter Cup finished')} /> : undefined}
    >
      <div className="col g8">
        {list.map(([w, k, l], i) => (
          <Panel key={w} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Coin who={w} size={56} />
            <div className="grow">
              <b className="h">{n(w)}</b>
              <p className="small q">{t(l)}</p>
            </div>
            <span className="row g4">
              {Array.from({ length: k }, (_, j) => (
                <Cup key={j} w={54} />
              ))}
            </span>
          </Panel>
        ))}
      </div>
      <Rows>
        <Row
          lead={<Coins who={['finn', 'ruby', 'liv', 'nico', 'zoe']} size={30} />}
          title={t('Still waiting')}
          note={t('Finn, Ruby, Liv, Nico and Zoe')}
        />
      </Rows>
      <Group title={t('Every Cup')}>
        <Rows>
          {after && (
            <Row lead={<Cup w={36} />} title="Winter Cup" note={t('Maya, Mini')} to="cup/champions" />
          )}
          <Row lead={<Cup w={36} />} title="Autumn Cup" note={t('Jay and Max, Mini')} to="cup#old" />
          <Row lead={<Cup w={36} />} title="Summer Cup" note={t('Maya, Full')} to="cup/titles" />
          <Row lead={<Cup w={36} />} title="Spring Cup" note={t('Jay, Mini')} to="cup/titles" />
        </Rows>
      </Group>
    </Sub>
  )
}
/* ---------- share the table */
function CupCard({
  w,
  kind = 'now',
  night,
  names = true,
  tall,
  at = 7,
}: {
  at?: number
  w: number
  kind?: 'now' | 'final' | 'closed' | 'award'
  night?: boolean
  names?: boolean
  tall?: boolean
}) {
  const app = useApp(),
    t = useT(),
    H = tall ? 640 : 360,
    k = w / 360,
    rows = kind === 'final' ? END : kind === 'closed' ? AFTER : NOW,
    aw = AWARDS[at],
    AC: Record<string, string> = {
      violet: '#6a3be8',
      lilac: '#cabaff',
      pink: '#ff9ccb',
      green: '#22a56f',
      lime: '#d8ff3e',
      chalk: '#f5f6ff',
      orange: '#ff7a45',
    },
    bg = kind === 'award' ? AC[aw.sky as string] : night ? '#0c1240' : '#6a3be8',
    ink = kind === 'award' && aw.sky !== 'violet' ? '#0c1240' : '#f5f6ff',
    nm = (w2: Name, i: number) => (names ? n(w2) : t('Player {0}', i + 1))
  const inner =
    kind === 'award' ? (
      <>
        <div className="row between" style={{ padding: '16px 18px 0' }}>
          <img
            src={A + 'brand/wordmark-line-on-' + (aw.sky === 'violet' ? 'dark' : 'light') + '.svg'}
            alt=""
            style={{ height: 24 }}
          />
          <b style={{ fontSize: 14 }}>Winter Cup</b>
        </div>
        <h2
          style={
            {
              margin: '14px 18px 0',
              font: '400 54px/1.04 Anton',
              textTransform: 'uppercase',
              textWrap: 'balance',
            } as any
          }
        >
          {AWT(t, aw.k)}
        </h2>
        <div className="row" style={{ flex: 1, padding: '0 18px', gap: aw.who.length > 1 ? 4 : 18 }}>
          {aw.who.map((q) => (
            <Coin key={q} who={names ? q : null} size={aw.who.length > 2 ? 86 : 126} />
          ))}
          {aw.art && (
            <img
              src={A + aw.art + '.webp'}
              alt=""
              style={{
                height: aw.art === 'spoon' ? 150 : 120,
                rotate: aw.art === 'spoon' ? '16deg' : undefined,
              }}
            />
          )}
        </div>
        <b style={{ padding: '0 18px 18px', fontSize: 17, lineHeight: 1.25 }}>
          {names ? aw.who.map(n).join(', ') + '. ' : ''}
          {aw.big} {t(aw.unit)}
        </b>
      </>
    ) : (
      <>
        <div className="row between" style={{ padding: '16px 18px 0' }}>
          <img src={A + 'brand/wordmark-line-on-dark.svg'} alt="" style={{ height: 24 }} />
          <b style={{ fontSize: 14 }}>
            {kind === 'now' ? t('After 3 of 8') : kind === 'final' ? t('28 Jan 2027') : t('Ended early')}
          </b>
        </div>
        <div className="row" style={{ padding: '8px 12px 0 18px', gap: 0 }}>
          <h2
            className="grow"
            style={
              {
                textWrap: 'balance',
                font: `400 ${tall ? 66 : 43}px/1.05 Anton`,
                textTransform: 'uppercase',
                color: night ? '#cabaff' : ink,
              } as any
            }
          >
            {kind === 'final'
              ? names
                ? t('Maya. By one set.')
                : t('By one set.')
              : kind === 'closed'
                ? t('Nobody won it.')
                : names
                  ? t('Maya’s three clear.')
                  : t('Three clear.')}
          </h2>
          <Cup w={tall ? 130 : 92} dim={kind === 'closed'} />
        </div>
        <div
          style={{
            flex: 1,
            margin: '8px 12px 12px',
            borderRadius: 18,
            background: night ? '#1b245f' : '#0c1240',
            padding: '6px 12px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-evenly',
          }}
        >
          {rows.slice(0, tall ? 8 : 5).map((r, i) => (
            <div key={r.who} className="row" style={{ gap: 9 }}>
              <span style={{ font: '400 18px/1 Anton', width: 16, textAlign: 'center' }}>
                {r.p ? place(rows, i) : '–'}
              </span>
              <Coin who={names ? r.who : null} size={tall ? 32 : 24} />
              <b className="grow" style={{ fontSize: 15 }}>
                {nm(r.who, i)}
              </b>
              <span style={{ fontSize: 14, fontWeight: 600, color: '#bdc5e8' }}>
                {t('{0} played', r.p)}
              </span>
              <span
                style={{
                  font: '400 21px/1 Anton',
                  width: 28,
                  textAlign: 'right',
                  color: i === 0 && kind !== 'closed' ? '#d8ff3e' : undefined,
                }}
              >
                {r.pts}
              </span>
            </div>
          ))}
        </div>
      </>
    )
  return (
    <AppContext value={{ ...app, t: 'day', ts: 1, still: true }}>
      <div
        data-wide-ok
        role="img"
        aria-label={t('A picture of the Cup table')}
        style={{
          width: w,
          height: H * k,
          borderRadius: 18 * Math.min(1, k),
          overflow: 'hidden',
          flex: 'none',
        }}
      >
        <div
          style={
            {
              width: 360,
              height: H,
              transform: `scale(${k})`,
              transformOrigin: '0 0',
              background: bg + GRAIN,
              color: ink,
              display: 'flex',
              flexDirection: 'column',
              '--on': '#f5f6ff',
            } as any
          }
        >
          {inner}
        </div>
      </div>
    </AppContext>
  )
}
function ShareCup({
  kind = 'now',
  none,
  hand,
  at,
  tall: t1 = false,
}: {
  at?: number
  kind?: 'now' | 'final' | 'closed' | 'award'
  none?: boolean
  hand?: boolean
  tall?: boolean
}) {
  const { s, p } = useApp(),
    t = useT(),
    [ref, W] = useWidth(361),
    [night, setN] = useState(false),
    [names, setW] = useState(true),
    [tall, setT] = useState(t1),
    phone = s === 'phone',
    w = Math.min(s === 'wide' ? W - 450 : W, tall ? (phone ? 250 : 330) : phone ? 361 : 560)
  const ctl = (
    <Panel gap={16}>
      {kind !== 'award' && (
        <Seg
          label={t('Colours')}
          value={night ? 'n' : 'c'}
          set={(v) => setN(v === 'n')}
          items={[
            ['c', t('Club colours')],
            ['n', t('Night')],
          ]}
        />
      )}
      {kind !== 'award' && (
        <Seg
          label={t('Shape')}
          value={tall ? 't' : 's'}
          set={(v) => setT(v === 't')}
          items={[
            ['s', t('Square, top five')],
            ['t', t('Tall, everyone')],
          ]}
        />
      )}
      <Rows bare>
        <Row
          title={t('Names and faces')}
          note={names ? t('First names and photos') : t('Numbers only')}
          end={<Switch on={names} label={t('Names and faces')} set={setW} />}
        />
      </Rows>
      <p className="small q">
        {kind === 'award'
          ? t('No link and no squad name. Just the award.')
          : t('No link, no squad name, no fixtures. Just the table.')}
      </p>
    </Panel>
  )
  return (
    <Page
      sky="lilac"
      close
      nav={false}
      title={kind === 'award' ? t('Send this one') : t('Share the table')}
      over={hand ? <Handover cup /> : undefined}
      dock={
        none ? (
          <Btn size="lg" soft to="cup">
            {t('Back to the Cup')}
          </Btn>
        ) : (
          <>
            <Btn size="lg" icon={p === 'web' && s === 'wide' ? Download : Share2} to="share/cup#hand">
              {p === 'web' && s === 'wide' ? t('Save the picture') : t('Send it')}
            </Btn>
            {!phone && (
              <Btn soft icon={Copy} to="share/result#copied">
                {t('Copy it as text')}
              </Btn>
            )}
          </>
        )
      }
    >
      <div ref={ref} style={{ height: 0 }} />
      {none ? (
        <div className="stage">
          <h1 className="scene">{t('Nothing to show off yet.')}</h1>
          <p className="lead q">
            {t('Come back when somebody’s won something. The first score puts the table here.')}
          </p>
          <div style={{ display: 'grid', placeItems: 'center', paddingTop: 40 }}>
            <Cup w={phone ? 230 : 320} dim />
          </div>
        </div>
      ) : (
        <div
          style={
            phone
              ? { display: 'contents' }
              : {
                  display: 'grid',
                  gridTemplateColumns: s === 'wide' ? '1fr 420px' : '1fr',
                  gap: 28,
                  alignItems: 'start',
                }
          }
        >
          <div style={{ display: 'grid', placeItems: 'center' }}>
            <CupCard at={at} w={w} kind={kind} night={night} names={names} tall={tall} />
          </div>
          {ctl}
        </div>
      )}
    </Page>
  )
}

/* ================================================================== the section */
const P = (...ids: string[]) =>
  ids.map((x) => {
    const [d, id] = x.split(' ')
    return {
      device: (
        { i: 'iphone', w: 'web-phone', d: 'web-desktop', p: 'pad', a: 'droid' } as Record<string, string>
      )[d],
      theme: 'dark' as const,
      id,
    }
  })
const shot = (x: string) => P(x)[0]
const WIN_BUILD = `Order and timing, from the moment the page is on screen. Everything can be cut short with one tap anywhere.
0 ms: lime floods in with the page. “You won.” rises out of its mask, 420 ms, ease-out (0.2, 0.8, 0.2, 1). Sound: riot_win at 0 ms, or the squad’s own win clip if one is set. Never both.
420 ms: the four coins hop onto the court, 70 ms apart, winners first, 380 ms spring with one bounce. Light tick as each pair lands.
900 ms: 2 and 1 are painted on the turf (opacity 0 to 1, scale 1.15 to 1, 260 ms). One firm haptic. Ball rain starts with it: 26 balls on a phone, 44 on anything bigger, falling 1.6 to 2.6 s behind the text, never over the names or the score. It runs once.
2300 ms: your row changes places in the table, 700 ms, spring (0.3, 1.35, 0.4, 1). The percentage changes as it passes. One light tick.
3100 ms: tonight’s ball lands at the end of your run, 500 ms, and 7 becomes 8. One light tick. Still from here.
Reduced motion: the final picture at once, cross-faded over 200 ms. No rain, no movement, one haptic, sound still follows the sound setting. VoiceOver and TalkBack read “You won, 6–4, 3–6, 7–5. First in the table, up one. Eight in a row.” as one line.`
const CHAMP_BUILD = `Order and timing. Skip is always on screen and goes to the finished picture.
0 ms: lights down. Night page, empty clay court, “The Winter Cup goes to…” rises from its mask, 420 ms. Sound: riot_tick once, quiet.
700 ms: the Cup drops from above the screen onto the net line, 520 ms, ease-in then one 60 ms squash and a 180 ms settle. Its shadow grows under it. Heavy haptic on contact with riot_lock.
1300 ms: the floodlights come on. The page turns from night to violet, 350 ms, ease-out. No haptic, so the next one counts.
1900 ms: the champion’s coin pops up out of the Cup, 700 ms, overshoots by a fifth, settles with chin on the rim. The headline becomes “Maya. By one set.” Success haptic and riot_win. Second and third drop onto the court either side, 80 ms apart. Joint champions share the Cup, side by side, same moment.
3000 ms: balls rain once, 34 on a phone and 60 on bigger screens, always behind the coin and the name.
3900 ms: the wooden spoon tips in from the right with the last-placed coin, 450 ms. One light tick, no sound.
Reduced motion: no dark page. The finished picture fades in over 200 ms with one success haptic. No rain on any platform.
It plays once for each player and Cup, the first time they open it. After that it opens finished, with “Watch it again” under the top three.`
const SETTINGS =
  'Sounds follow the app’s sound setting and the phone’s silent switch. Haptics follow the system setting.'

export default {
  screens: [
    {
      id: 'score/add',
      title: 'Add the score',
      section: 'Score',
      kind: 'full',
      status: 'changed',
      motion: ['Paint the score', 'Press'],
      states: [
        { id: 'start', name: 'Who won the first set?', params: {} },
        { id: 'got', name: 'Now the losers’ games', params: { win: 0 } },
        {
          id: 'second',
          name: 'Second set, winner remembered',
          params: { sets: [[6, 4]], at: 1, win: 0, guess: true },
        },
        {
          id: 'third',
          name: 'The decider',
          params: {
            sets: [
              [6, 4],
              [3, 6],
            ],
          },
        },
        { id: 'done', name: 'Read it back and send', params: { sets: SETS, at: 2 } },
        {
          id: 'tie',
          name: 'Super tie-break',
          params: {
            sets: [
              [6, 4],
              [3, 6],
            ],
            tie: true,
            at: 2,
            win: 0,
          },
        },
        {
          id: 'timed',
          name: 'Ran out of time',
          params: {
            sets: [
              [6, 4],
              [3, 6],
              [4, 3],
            ],
            short: 2,
            at: 2,
            half: [4, 3],
          },
        },
        { id: 'draft', name: 'Picked up where you left off', params: { sets: [[6, 4]], note: 'draft' } },
        { id: 'offline', name: 'No signal', params: { sets: SETS, at: 2, note: 'offline' } },
        { id: 'unsure', name: 'Did it send?', params: { sets: SETS, at: 2, note: 'unsure' } },
        {
          id: 'beaten',
          name: 'Somebody got there first',
          params: { sets: SETS, at: 2, note: 'beaten' },
        },
        { id: 'busy', name: 'Sending', params: { sets: SETS, at: 2, busy: true } },
      ],
      render: (p) => <Score key={JSON.stringify(p ?? {})} {...p} />,
      why: 'You say who won the set, then how many the losers got. The app works out the rest, so an impossible score can’t be typed. It isn’t fewer taps than today’s one-tap list, but every key is thumb-sized, in the same place each time, and the only bright thing is the next press.',
      build: {
        all: 'Taps, honestly: today a listed set is one tap (3 for a three-setter, more if you scroll to find it). Here straight sets take 3, because the winner of set one is remembered for set two, and a three-setter takes 5 or 6. The gain is size and certainty: 14 same-looking score chips and 22 small keys become 2 pair keys and 7 numbers, 66 px high. Rules: losers’ games 0 to 4 make 6, 5 makes 7–5, 6 makes 7–6, so every finished set is covered by two presses. Remember the winner only from set one to set two; the decider always asks. Undo is the eighth key and steps back one press at a time. Tap any set on the board to redo it. After two sets to nil, or three sets, Send lights up; Send never sits where a number was. The headline reads each step aloud. Keep the draft on the device for 7 days, tied to match and score round. If a send times out, read the match again before offering another send.',
        web: 'Replace the steppers in ScoreEditor.tsx; keep scoreDraft.ts. Route /match/:id/score. Left and right arrows pick the pair, 0 to 6 the games, Backspace undoes, Enter sends. With room, the two halves of the court are buttons too. Visible focus on every key.',
      },
      before: P('i 27-game', 'i 28-practice-score', 'w 27-score', 'a 27-game'),
    },
    {
      id: 'score/other',
      title: 'How did it end?',
      section: 'Score',
      kind: 'sheet',
      status: 'changed',
      states: [
        {
          id: 'pick',
          name: 'Other endings',
          params: {
            sets: [
              [6, 4],
              [3, 6],
            ],
            over: true,
          },
        },
      ],
      render: (p) => (
        <Score
          {...(p ?? {
            sets: [
              [6, 4],
              [3, 6],
            ],
          })}
          over
        />
      ),
      why: 'The odd endings are in one place, each said the way you’d say it: a super tie-break, out of time, or stopped there. They’re one press away and out of the way the rest of the time.',
      build: {
        all: 'One sheet with plain rows. A super tie-break is offered only at one set each. Out of time turns the last set into an unfinished one, 0 to 6 games a side, but not 0–0. Stopped there ends the match at the sets already in, and says if that makes it a draw. The choices rule each other out. First to 10, two clear, stored as points, and never added to games.',
        web: 'Popover beside the pad on a wide screen, bottom sheet on a phone. Escape closes. ScoreEditor.tsx.',
      },
      before: P('i 27-break', 'w 27-break'),
    },
    {
      id: 'score/wait',
      title: 'Can’t add it yet',
      section: 'Score',
      kind: 'page',
      status: 'changed',
      states: [
        { id: 'early', name: 'Before the start', params: { is: 'early' } },
        { id: 'lineup', name: 'No four chosen', params: { is: 'lineup' } },
        { id: 'watching', name: 'You weren’t playing', params: { is: 'watching' } },
        { id: 'passes', name: 'You’re covered, someone isn’t', params: { is: 'passes' } },
        { id: 'yours', name: 'You need one', params: { is: 'yours' } },
        { id: 'ready', name: 'All four ready', params: { is: 'ready' } },
      ],
      render: (p) => <Wait {...(p ?? {})} />,
      why: 'When you can’t add a score yet, the page says why and gives you the way forward. Passes are counted out of four and nobody is ever named for not having one.',
      build: {
        all: 'One page with one reason at a time, in this order: no four chosen, not started, not one of the four, passes. Pass states exist only when the server asks for passes; free Cloud and self-hosted never see them. Show four balls, filled for each one ready, and the viewer’s own status, never a list. This is the same page as pass/short; build it once. A failed pass check keeps the score that was typed.',
        web: 'PassReady in MatchScore.tsx.',
      },
      before: P('i 90-gate', 'i 24-locked', 'w 90-gate'),
    },
    {
      id: 'score/practice',
      title: 'Have a practice',
      section: 'Score',
      kind: 'sheet',
      status: 'changed',
      only: ['ios', 'android'],
      states: [
        { id: 'try', name: 'Try the pad', params: {} },
        {
          id: 'done',
          name: 'That’s all there is to it',
          params: {
            sets: [
              [6, 4],
              [6, 2],
            ],
            at: 1,
            done: true,
          },
        },
      ],
      render: (p) => <Practice {...(p ?? {})} />,
      why: 'The same pad with nothing at stake, for learning it on the sofa instead of at the net.',
      build: {
        all: 'The real pad component with a local result. It never touches the match list and never makes a draft.',
      },
      before: P('i 27-practice', 'i 29-practice-preview'),
    },
    {
      id: 'score/sent',
      title: 'Waiting for the others',
      section: 'Score',
      kind: 'page',
      status: 'changed',
      motion: ['Stamp', 'Paint the score'],
      states: [
        { id: 'one', name: 'Just sent', params: { is: 'one' } },
        { id: 'three', name: 'One to go', params: { is: 'three' } },
        { id: 'late', name: 'Last half hour', params: { is: 'late' } },
        { id: 'all', name: 'All four agreed', params: { is: 'all' } },
      ],
      render: (p) => <Sent {...(p ?? {})} />,
      why: 'Four coins, and each one is stamped as that person agrees. The clock says the time it counts by itself, so nobody has to do sums with twelve hours.',
      build: {
        all: 'Votes come from the live match record. The poster counts as agreed. Stamp in for a vote that arrives while you’re watching: 320 ms, scale 1.6 to 1, light haptic. Votes already there are drawn, not played. Show the deadline as a local time (“Counts at 09:12 tomorrow”) with whole hours left, then minutes under an hour, never seconds or UTC. When all four agree go straight to the result. No reminder button: the 12 hours do that job.',
        web: 'Review in MatchScore.tsx. Announce new votes with aria-live=polite.',
      },
      before: P('i 28-review', 'w 28-review'),
    },
    {
      id: 'score/check',
      title: 'Is that right?',
      section: 'Score',
      kind: 'page',
      status: 'changed',
      motion: ['Stamp'],
      states: [
        { id: 'yours', name: 'Your turn', params: { is: 'yours' } },
        { id: 'agreed', name: 'You’ve agreed', params: { is: 'agreed' } },
        { id: 'stale', name: 'It changed while you looked', params: { is: 'stale' } },
        { id: 'bench', name: 'From the bench', params: { is: 'bench' } },
      ],
      render: (p) => <CheckIt {...(p ?? {})} />,
      why: 'The score is the headline and the question, with two answers under your thumb. It says who added it and exactly when it counts if you do nothing.',
      build: {
        all: 'Send the vote with the version of the score the person was looking at. If the server says it has moved on, show the change and don’t send anything. People on the bench see the votes and no buttons.',
        web: 'Review in MatchScore.tsx. Enter agrees only when the button has focus.',
      },
      before: P('i 28-review', 'w 28-review', 'd 28-review'),
    },
    {
      id: 'score/dispute',
      title: 'It was different',
      section: 'Score',
      kind: 'full',
      status: 'changed',
      states: [
        { id: 'which', name: 'Which set?', params: {} },
        { id: 'fix', name: 'Put it right', params: { at: 2 } },
        { id: 'ready', name: 'Set three is the only difference', params: { at: 2, sets: OTHER } },
      ],
      render: (p) => <Dispute key={JSON.stringify(p ?? {})} {...p} />,
      why: 'You start from the score that was sent and touch only the set that’s wrong. Before it goes, you see the old and new set side by side and what it does to the clock.',
      build: {
        all: 'Who played? opens the match to check the teams. The line-up cannot be changed once a score has been sent. Prefill from the current version. Same pad and rules as Add the score. Send is off until something is different, and the button says the new set. Sending pauses the 12 hours, starts a second version with your vote on it, and takes your vote off the first. Everybody else’s stays where it is, so nobody has to press twice. If somebody changes the second version, only the votes on that one are cleared.',
        web: 'ScoreEditor.tsx from Review. The pad sits beside the court on a wide screen.',
      },
      before: P('i 28-correct', 'w 28-correct'),
    },
    {
      id: 'score/pick',
      title: 'Pick the right one',
      section: 'Score',
      kind: 'page',
      status: 'changed',
      states: [
        { id: 'pick', name: 'Two versions', params: { is: 'pick' } },
        { id: 'waiting', name: 'You’ve picked', params: { is: 'waiting' } },
        { id: 'stuck', name: 'Two each', params: { is: 'stuck' } },
        { id: 'bench', name: 'From the bench', params: { is: 'bench' } },
      ],
      render: (p) => <PickOne {...(p ?? {})} />,
      why: 'Both versions sit side by side with the sets that match turned down and the one that differs made huge. Today both look the same and you have to find the difference yourself.',
      build: {
        all: 'Compare set by set and light only the ones that differ. Each version shows who backs it. The clock is stopped and says so. If it’s still split, say that the organiser can settle it.',
        web: 'Decision.tsx. A radiogroup with arrow keys, then one button.',
      },
      before: P('i 28-decide', 'd 28-decide'),
    },
    {
      id: 'score/ruling',
      title: 'The organiser settles it',
      section: 'Score',
      kind: 'page',
      status: 'changed',
      states: [
        { id: 'friendly', name: 'A friendly they can’t agree on', params: {} },
        { id: 'cup', name: 'A Cup match', params: { is: 'cup' } },
        { id: 'set', name: 'Are you sure?', params: { ask: 'set' } },
        { id: 'void', name: 'Void it?', params: { is: 'cup', ask: 'void' } },
        { id: 'voidlast', name: 'Void it after the Cup’s over', params: { is: 'cup', ask: 'voidlast' } },
        { id: 'done', name: 'Settled', params: { is: 'done' } },
      ],
      render: (p) => <Ruling {...(p ?? {})} />,
      why: 'Maya sees who said what, picks one, and is told what it changes before it happens. It’s recorded as Maya’s decision and never dressed up as four people agreeing.',
      build: {
        all: 'Friendly: only once a second version exists, and only to set a score. Cup: at any time, set or void. Every ruling writes settledByOrganiser and, for a Cup, an entry in the decisions. Say so if the organiser played in the match. Native has no route for a friendly today; add it.',
        web: 'Decision.tsx already does both. Same layout.',
      },
      before: P('i 28-ruling', 'i 28-confirm-void', 'w 28-resolve'),
    },
    {
      id: 'score/final',
      title: 'Final score',
      section: 'Score',
      kind: 'page',
      status: 'changed',
      states: [
        { id: 'agreed', name: 'All four agreed', params: { is: 'agreed' } },
        { id: 'time', name: 'Twelve hours passed', params: { is: 'time' } },
        { id: 'ruled', name: 'Settled by Maya', params: { is: 'ruled' } },
        { id: 'tie', name: 'Won on a super tie-break', params: { is: 'tie' } },
        { id: 'draw', name: 'A draw', params: { is: 'draw' } },
        { id: 'old', name: 'Before the app', params: { is: 'old' } },
      ],
      render: (p) => <Final {...(p ?? {})} />,
      why: 'It says who won, in words. Today a finished match shows the numbers and leaves you to work it out. Under it, how it became final: four people, the clock, or the organiser.',
      build: {
        all: 'Headline from the viewer’s side for the four, by pair names for everyone else. Provenance is one of agreed, time, ruled or imported. A super tie-break reads as points and says so. No voting controls. The one button is a rematch with the same four.',
        web: 'Finish.tsx. Keep the rematch it already has.',
      },
      before: P('i 29-result', 'w 29-rematch', 'w 29-result'),
    },
    {
      id: 'result/won',
      title: 'You won',
      section: 'Results',
      kind: 'full',
      status: 'changed',
      motion: ['Ball rain', 'Paint the score', 'Hop', 'Overtake'],
      states: [
        { id: 'top', name: 'And you’re top', params: { is: 'top' } },
        { id: 'steady', name: 'Won, and nobody moved', params: { is: 'steady' } },
        { id: 'badge', name: 'With a badge', params: { is: 'badge' } },
        { id: 'more', name: 'Another result waiting', params: { is: 'more' } },
      ],
      render: (p) => <Won {...(p ?? {})} />,
      why: 'The best four seconds in the app. The score is painted on the turf, balls come down, you go past Jay in the table, and tonight’s ball lands on your run.',
      build: {
        all:
          WIN_BUILD +
          `\n${SETTINGS} Only the four who played get it, once each, and only when the score is final. If several are waiting show the latest and count the rest. Badges get one panel, with the rest behind “See them”. Today’s table change comes from the league before and after this match; if nobody moved, the row stays put and only the number changes.`,
        web: 'ScoreCard.tsx result view. CSS keyframes on transform and opacity only, prefers-reduced-motion respected. Sound only if the page has already been pressed. navigator.vibrate where it exists.',
      },
      before: P('i 29-new-result', 'i 29-new-goals', 'w 29-new-result'),
    },
    {
      id: 'result/lost',
      title: 'You lost',
      section: 'Results',
      kind: 'full',
      status: 'changed',
      motion: ['Paint the score', 'Hop'],
      states: [
        { id: 'run', name: 'The run’s over', params: { is: 'run' } },
        { id: 'excuse', name: 'Excuse of the night', params: { is: 'excuse' } },
        { id: 'said', name: 'Excuse accepted', params: { is: 'said' } },
        { id: 'fell', name: 'Down a place', params: { is: 'fell' } },
      ],
      render: (p) => <Lost {...(p ?? {})} />,
      why: 'Straight about it, then on your side: how close it was, what you’ve still got, and a rematch as the main button. The losers get one excuse, and it goes in the chat.',
      build: {
        all: 'Same page, shorter and quieter. 0 ms “You lost.” rises, 420 ms. 700 ms the score is painted, one soft haptic. 1300 ms the table moves if it has to. No rain, no win sound, no buzz. Reduced motion shows the final picture. The line under the score is the kindest true thing: closest margin, then a set won, then a rivalry still ahead, then “Same time next week”. Never a joke about how someone played. Excuse: losers only, one a match, six words and 48 characters at most, only once it’s final.',
        web: 'ScoreCard.tsx. Dialog for the excuse.',
      },
      before: P('i 29-new-result', 'a 29-new-result'),
    },
    {
      id: 'result/draw',
      title: 'A draw',
      section: 'Results',
      kind: 'full',
      status: 'changed',
      motion: ['Paint the score'],
      render: () => <Drawn />,
      why: 'Out of time at a set each is a real result here, so it gets its own page. It says what a draw does: a Cup point each, and the end of a run.',
      build: {
        all: 'Shown when sets are level. Same timing as a loss. A draw ends a streak and is worth one Cup point; say both only when they apply.',
        web: 'ScoreCard.tsx.',
      },
      before: P('i 29-new-result'),
    },
    {
      id: 'share/result',
      title: 'Send the proof',
      section: 'Sharing',
      kind: 'full',
      status: 'changed',
      states: [
        { id: 'court', name: 'Court', params: {} },
        { id: 'numbers', name: 'Big score', params: { look: 'numbers' } },
        { id: 'page', name: 'Back page', params: { look: 'page' } },
        { id: 'night', name: 'At night', params: { night: true } },
        { id: 'tall', name: 'Tall, for a story', params: { tall: true } },
        { id: 'hidden', name: 'Names off', params: { names: false } },
        { id: 'lost', name: 'After a loss', params: { kind: 'lost' } },
        { id: 'draw', name: 'After a draw', params: { kind: 'draw' } },
        { id: 'making', name: 'Making it', params: { is: 'making' } },
        { id: 'failed', name: 'The picture failed', params: { is: 'failed' } },
        { id: 'copied', name: 'Copied as text', params: { is: 'copied' } },
        { id: 'back', name: 'Back from the share sheet', params: { is: 'back' } },
      ],
      render: (p) => <Share key={JSON.stringify(p ?? {})} {...p} />,
      why: 'Three pictures you’d actually post: the court with the score on the turf, the score as big as it goes, and a back page that takes your side. What you see is the picture that gets sent, and it says what’s in it and what never is.',
      build: {
        all: 'One renderer draws the preview and the export, at 1080 by 1080 or 1080 by 1920, so they can’t differ. Never include the venue, start time, chat, booking, squad name or a link. Always offer the text version. The headline follows the result: a close win is “nick it”, straight sets “no trouble”, a loss “We were robbed”. Remember the last look on this device. Names wrap or shrink before they’re cut. A player without a photo gets their letter on their colour, and one without a match gets no numbers.',
        web: 'MatchCard and ImageActions in ScoreCard.tsx with CardStyle.tsx. Draw to a canvas; wait for the fonts first.',
      },
      before: P('i 29-result-card', 'w 29-result-card'),
    },
    {
      id: 'share/style',
      title: 'Make it yours',
      section: 'Sharing',
      kind: 'sheet',
      status: 'changed',
      states: [{ id: 'style', name: 'Colours, shape, words, names', params: { caption: 'Mine.' } }],
      render: (p) => <Share key={JSON.stringify(p ?? {})} {...p} is="style" />,
      why: 'Colours, shape, a few words and whether names and faces are on, with the picture changing above as you press. With more room these sit beside the picture and there’s no sheet at all.',
      build: {
        all: 'Club colours or Night. Square or tall. A caption from a short list or none: no free text, so nobody can put words in somebody’s mouth. Names and faces off swaps every name for us and them, including in the headline and the text version.',
        web: 'CardStyle.tsx. A side panel from 900 px, a bottom sheet below.',
      },
      before: P('i 29-card-colours', 'i 29-result-card'),
    },
    {
      id: 'share/handover',
      title: 'Off it goes',
      section: 'Sharing',
      kind: 'system',
      status: 'existing',
      states: [{ id: 'sheet', name: 'The phone’s share sheet', params: {} }],
      render: (p) => <Share {...(p ?? {})} is="handover" />,
      why: 'This is the phone’s own sheet, so we don’t draw over it. When you come back we say it’s still here if you want it, because we can’t know if you sent it.',
      build: {
        all: 'Never say sent or delivered. Closing the sheet returns to the same picture with the same choices.',
        web: 'navigator.share with files where it works. If not, download, plus copy with ClipboardItem. Say which one happened.',
      },
      before: P('i 29-native-share', 'w 29-result-card'),
    },
    /* ---- Cup */
    {
      id: 'cup',
      title: 'The Cup',
      section: 'Cup',
      kind: 'page',
      status: 'changed',
      motion: ['Overtake'],
      states: [
        { id: 'now', name: 'Three played, five to go', params: {} },
        { id: 'if', name: 'What if you win on Thursday?', params: { k: 'a' } },
        { id: 'after', name: 'You’ve finished yours', params: { is: 'after' } },
        { id: 'before', name: 'Before there is one', params: { before: 'organiser' } },
        { id: 'member', name: 'Before, not the organiser', params: { before: 'member' } },
        { id: 'few', name: 'Three of you', params: { before: 'few' } },
        { id: 'zero', name: 'Started, none played', params: { is: 'zero' } },
        { id: 'demo', name: 'Try a Cup, in the demo', params: { is: 'demo' } },
        { id: 'closed', name: 'Ended early', params: { is: 'closed' } },
        { id: 'old', name: 'An old season', params: { is: 'old' } },
      ],
      render: (p) =>
        p?.before ? <Before is={p.before} /> : <CupTab key={JSON.stringify(p ?? {})} {...p} />,
      why: 'The tab tells you where you stand and what the next match does to it. On a tablet or a computer it’s a broadcast table: standings, title race and matches together, with three buttons that play out Thursday across all of it.',
      build: {
        all: 'The headline comes from the table: leading, chasing, finished, out or not started. The balls are matches played out of the total. Each row shows its matches as marks: tall for a win, low for a loss, middle for a draw, a ring for still to play. Someone who hasn’t played has a dash and no rank. “Out” is written, not only faded, when the most they can reach is below the leader. If the locked pairs rule them out, explain why instead. A row that changes place slides there, 600 ms, spring; reduced motion swaps it at once. Before launch, show the trophy and one button, and three rules in plain words. Members get the pretend Cup, not a button that won’t work. The score that settles it goes straight into the ceremony for whoever’s there. Everyone gets one alert, and it names the champion.',
        web: 'Cups.tsx with Race and WhatIf from CupStory.tsx. Three columns from 1180 px. A real table element with row headers. Routes /cup and /cup/:id.',
      },
      before: P('i 42-cup-table', 'p 42-cup-table', 'd 42-cup-table', 'i 40-cup'),
    },
    {
      id: 'cup/seasons',
      title: 'Which Cup?',
      section: 'Cup',
      kind: 'sheet',
      status: 'changed',
      states: [{ id: 'list', name: 'All of them', params: {} }],
      render: () => <Seasons />,
      why: 'Every Cup with who won it, so you’re choosing by memory and not by date.',
      build: {
        all: 'Newest first. The current one is ticked. Old seasons are read-only and never offer move, settle or end, except the organiser’s right to settle a finished one.',
        web: 'Cups.tsx. A listbox under the name. Arrow keys and Escape.',
      },
      before: P('i 44-cup-final', 'w 44-switch'),
    },
    {
      id: 'cup/preview',
      title: 'A pretend Cup',
      section: 'Cup',
      kind: 'page',
      status: 'changed',
      motion: ['Overtake'],
      states: [
        { id: 'two', name: 'Two matches in', params: {} },
        { id: 'start', name: 'Nothing played', params: { step: 0 } },
        { id: 'full', name: 'A Full one', params: { step: 9, full: true } },
        { id: 'end', name: 'Somebody wins', params: { step: 8 } },
        { id: 'member', name: 'For a member', params: { step: 8, member: true } },
      ],
      render: (p) => <Preview key={JSON.stringify(p ?? {})} {...p} />,
      why: 'You learn the Cup by playing one: press, a match is played with your names, and the rows move. It’s marked not real on the table itself, so nobody screenshots it as news.',
      build: {
        all: 'Local only, never written. One button plays a match; the table animates from the standing before to the one after. Today it cuts straight to a re-sorted table. Replay starts from nought. Members end on “Tell Maya you want one”.',
        web: 'CupPreview.tsx.',
      },
      before: P('i 41-cup-preview', 'i 41-cup-preview-final'),
    },
    {
      id: 'cup/start',
      title: 'Start a Cup',
      section: 'Cup',
      kind: 'page',
      status: 'changed',
      states: [
        { id: 'mini', name: 'Mini', params: {} },
        { id: 'full', name: 'Full', params: { full: true } },
        { id: 'sure', name: 'Start it?', params: { ask: true } },
        { id: 'busy', name: 'Starting', params: { busy: true } },
      ],
      render: (p) => <Start key={JSON.stringify(p ?? {})} {...p} />,
      why: 'One real choice, asked as a person would ask it: how long have you got? The rules are three numbers, and the thing you can’t undo is said before you press.',
      build: {
        all: 'Mini is one match for each person in the squad, four each. Full is three times that, twelve each. Work out the length from how often this squad has played in the last eight weeks; leave it out if there’s no history. Title is optional, 42 characters. The confirmation names the people count, the matches and that the list of players is fixed. One Cup at a time.',
        web: 'CupForm in Cups.tsx. Add the confirmation: today it starts straight away.',
      },
      before: P('i 40-organiser', 'i 40-confirm', 'w 40-organiser'),
    },
    {
      id: 'cup/table',
      title: 'The table',
      section: 'Cup',
      kind: 'page',
      status: 'changed',
      states: [
        { id: 'results', name: 'Matches', params: {} },
        { id: 'ties', name: 'Tie-breaks', params: { mode: 'ties' } },
        { id: 'tied', name: 'Settled on sets', params: { mode: 'ties', tied: true } },
      ],
      render: (p) => <TablePage key={JSON.stringify(p ?? {})} {...p} />,
      why: 'Points and matches first, the tie-break numbers one press away. If it comes down to a set, the headline says so.',
      build: {
        all: 'Order: points, set difference, game difference, then share the place. Show played, won, drawn and lost as numbers when the table is wider than 600. Screen readers get “Second, Ruby, six points, two won, two to play”.',
        web: 'Cups.tsx. One table with every column from 600 px, the switch below that.',
      },
      before: P('i 42-cup-table', 'a 44-tiebreak', 'w 44-cup-ties'),
    },
    {
      id: 'cup/whatif',
      title: 'What if?',
      section: 'Cup',
      kind: 'page',
      status: 'changed',
      motion: ['Overtake'],
      states: [
        { id: 'none', name: 'Pick a result', params: {} },
        { id: 'win', name: 'You win', params: { k: 'a' } },
        { id: 'draw', name: 'A draw', params: { k: 'd' } },
        { id: 'lose', name: 'They win', params: { k: 'b' } },
      ],
      render: (p) => <WhatIf key={JSON.stringify(p ?? {})} {...p} />,
      why: 'Press a result and the table plays it out, with one sentence on what it means for you. It’s the argument people have in the car, settled.',
      build: {
        all: 'Three samples only: 6–4 6–4, 6–4 4–6 out of time, 4–6 4–6, with the real teams if they’re out. Tag the table “Not real”. Pressing the same one again puts the real table back. Keep it apart from predictions: nothing is stored.',
        web: 'WhatIf in CupStory.tsx. aria-pressed buttons, the sentence in a polite live region.',
      },
      before: P('i 42-what-if', 'w 42-what-if'),
    },
    {
      id: 'cup/race',
      title: 'Who can still win it',
      section: 'Cup',
      kind: 'page',
      status: 'changed',
      motion: ['Overtake'],
      states: [
        { id: 'now', name: 'Six still in it', params: {} },
        { id: 'after', name: 'Two left', params: { after: true } },
      ],
      render: (p) => <RacePage {...(p ?? {})} />,
      why: 'Your coin is on your points and the line runs to the most you can still get. If the line stops short of the leader, you’re out, and it says so.',
      build: {
        all: 'Most points is points plus three for each match left. Use “Out” when that is below the leader’s points. A tie on points is possible unless the locked teams make it impossible. In that case say “Out with these teams”. Never call it a chance or a percentage.',
        web: 'Race in CupStory.tsx.',
      },
      before: P('i 42-race', 'w 42-race'),
    },
    {
      id: 'cup/calls',
      title: 'Cup predictions',
      section: 'Cup',
      kind: 'page',
      status: 'changed',
      states: [
        { id: 'all', name: 'Everyone', params: {} },
        { id: 'bench', name: 'Only when resting', params: { who: 'bench' } },
        { id: 'none', name: 'Nobody yet', params: { none: true } },
        { id: 'nobench', name: 'Nobody from the bench', params: { none: true, who: 'bench' } },
      ],
      render: (p) => <Calls key={JSON.stringify(p ?? {})} {...p} />,
      why: 'Something to win for whoever’s sitting out. Your own calls are listed with what happened, and tonight’s stays hidden until it starts.',
      build: {
        all: 'Three for the winner, two more for the exact sets. Order by points, exact, then fewer calls. Cup matches only. The two empty versions are different sentences.',
        web: 'Picks.tsx.',
      },
      before: P('i 48-cup-pick', 'w 48-predictions'),
    },
    {
      id: 'cup/fixtures',
      title: 'Every match',
      section: 'Cup',
      kind: 'page',
      status: 'changed',
      states: [
        { id: 'now', name: 'Teams are out', params: {} },
        { id: 'later', name: 'One open, one being agreed', params: { is: 'later' } },
        { id: 'first', name: 'None yet', params: { is: 'first' } },
      ],
      render: (p) => <Fixtures {...(p ?? {})} />,
      why: 'What’s next is a ticket in the colour of where it’s up to. It also answers the question everyone asks: why a match in the first week didn’t count.',
      build: {
        all: 'Status in words: one place open, four in, teams are out, being agreed, final. Matches locked before the start and people who joined later are listed under “Not in this Cup” with the reason. Load ten at a time in a Full Cup.',
        web: 'Cups.tsx.',
      },
      before: P('i 42-fixtures', 'w 42-fixtures'),
    },
    {
      id: 'cup/move',
      title: 'Move a Cup match',
      section: 'Cup',
      kind: 'sheet',
      status: 'changed',
      states: [
        { id: 'move', name: 'A new time', params: {} },
        { id: 'clock', name: 'The clocks go back', params: { is: 'clock' } },
        { id: 'past', name: 'That’s already gone', params: { is: 'past' } },
        { id: 'cancel', name: 'Cancel it?', params: { is: 'cancel' } },
        { id: 'done', name: 'Moved', params: { is: 'done' } },
      ],
      render: (p) => <Move {...(p ?? {})} />,
      why: 'You see the old time, the new time and what stays the same. Cancelling says plainly that the court itself is still booked.',
      build: {
        all: 'The four and the teams stay. Drop old standby offers. A new time has to be in the future. Ask which one when the clock repeats an hour. Cancelling gives all four their Cup match back. It appears in the squad alerts. Only show it as a cancellation in Decisions when the match record is available.',
        web: 'CupDecisions.tsx. Native date and time inputs in a side panel.',
      },
      before: P('i 43-cup-move', 'i 43-cup-cancel', 'w 43-cup-move'),
    },
    {
      id: 'cup/settle',
      title: 'Change a Cup score',
      section: 'Cup',
      kind: 'sheet',
      status: 'changed',
      states: [
        { id: 'pick', name: 'A final score', params: {} },
        { id: 'new', name: 'Something’s changed', params: { is: 'new' } },
        { id: 'sure', name: 'Change it?', params: { is: 'sure' } },
        { id: 'void', name: 'Void it?', params: { is: 'void' } },
        { id: 'last', name: 'Void it after the end', params: { is: 'last' } },
      ],
      render: (p) => <Settle key={JSON.stringify(p ?? {})} {...p} />,
      why: 'Same pad as adding a score, with the old one kept in view. Voiding says who loses points and what comes back, before you do it.',
      build: {
        all: 'Organiser only, Cup only. Show was and now. Voiding in a running Cup returns the match to the pool; in a finished Cup it closes it with no champion and can’t be undone. Always attributed.',
        web: 'CupDecisions.tsx and Decision.tsx.',
      },
      before: P('i 28-ruling', 'i 28-confirm-void'),
    },
    {
      id: 'cup/decisions',
      title: 'Decisions',
      section: 'Cup',
      kind: 'page',
      status: 'changed',
      states: [
        { id: 'one', name: 'One so far', params: {} },
        { id: 'void', name: 'A voided result', params: { is: 'void' } },
        { id: 'cancelled', name: 'A cancelled match', params: { is: 'cancelled' } },
        { id: 'none', name: 'None', params: { is: 'none' } },
      ],
      render: (p) => <Decisions {...(p ?? {})} />,
      why: 'If the table changed and nobody played, this is why. Old score crossed out, new one beside it, who did it and when.',
      build: {
        all: 'Newest first. Keep the previous score, the suggested one, the person, the time, and whether they played in it where the match record is still available. A cancelled match reads as not played, never as a result.',
        web: 'CupDecisions.tsx.',
      },
      before: P('i 40-decisions', 'w 40-decisions'),
    },
    {
      id: 'cup/end',
      title: 'End the Cup early',
      section: 'Cup',
      kind: 'dialog',
      status: 'changed',
      states: [
        { id: 'ask', name: 'End it?', params: {} },
        { id: 'member', name: 'Not the organiser', params: { is: 'member' } },
      ],
      render: (p) => <End {...(p ?? {})} />,
      why: 'It tells you exactly what goes and what stays before you do it. There’s no champion, and that’s on the button.',
      build: {
        all: 'Only the website can do this today. Add it to both apps so an organiser on a phone isn’t stuck. Unscored Cup matches become friendlies. Posted scores still need agreement. Confirmed results still count in stats. Use the closing date without naming the organiser unless the decision records who closed it.',
        web: 'Cups.tsx.',
      },
      before: P('w 44-end-cup', 'd 44-end-cup'),
    },
    {
      id: 'cup/champions',
      title: 'Champions',
      section: 'Cup',
      kind: 'full',
      status: 'changed',
      motion: ['Lights up', 'Trophy lands', 'Ball rain', 'Stamp'],
      states: [
        { id: 'solo', name: 'Maya, by one set', params: {} },
        { id: 'dark', name: 'Before the lights come up', params: { dark: true } },
        { id: 'joint', name: 'Two champions', params: { joint: true } },
      ],
      render: (p) => <Champions {...(p ?? {})} />,
      why: 'Two months of Thursdays end here, so it gets the whole screen. The Cup lands on the court, the lights come up and the champion is sitting in it. Today it’s a small blue banner with no face, and the confetti covers the name.',
      build: {
        all: CHAMP_BUILD + '\n' + SETTINGS,
        web: 'Ceremony in CupStory.tsx. Route /cup/:id/champions. Sound only after a press.',
      },
      before: P('i 44-cup-final', 'i 46-ceremony', 'w 46-ceremony'),
    },
    {
      id: 'cup/awards',
      title: 'The awards',
      section: 'Cup',
      kind: 'full',
      status: 'changed',
      motion: ['Mask reveal'],
      states: [
        ...AWARDS.map((a, at) => ({
          id: a.k,
          name: (
            {
              champion: 'Champion',
              second: 'Runner-up',
              pair: 'Best pair',
              calls: 'Top predictor',
              margin: 'Most dominant',
              rise: 'Most improved',
              bottle: 'Spoke too soon',
              spoon: 'The wooden spoon',
            } as any
          )[a.k],
          params: { at },
        })),
        { id: 'list', name: 'All eight', params: { list: true } },
      ],
      render: (p) => <Awards key={JSON.stringify(p ?? {})} {...p} />,
      why: 'One award a page, each its own colour, with a face, a number and a line. Whoever’s last gets the spoon and the best joke, and it’s about turning up.',
      build: {
        all: 'Six seconds each, with play, pause, back and next always on screen. Any press stops it. Tap the left or right third to step. Give an award only when it was earned; the top predictor needs at least two people predicting. Ties show everyone. Reduced motion: no autoplay, opens paused.',
        web: 'Ceremony in CupStory.tsx and Prizes.tsx. Arrow keys step, Space pauses, Escape closes. The list sits beside it from 900 px.',
      },
      before: P('i 46-ceremony', 'i 47-ceremony-list'),
    },
    {
      id: 'cup/titles',
      title: 'All-time winners',
      section: 'Cup',
      kind: 'page',
      status: 'changed',
      states: [
        { id: 'now', name: 'So far', params: {} },
        { id: 'after', name: 'After the Winter Cup', params: { after: true } },
      ],
      render: (p) => <Titles {...(p ?? {})} />,
      why: 'A shelf of cups for each person, which is what a title count is for.',
      build: {
        all: 'A shared Cup counts as one for each of them. Cups ended early don’t appear. People who’ve left keep theirs, with “Former player” if they’ve deleted their account.',
        web: 'Cups.tsx.',
      },
      before: P('w 44-titles'),
    },
    {
      id: 'share/cup',
      title: 'Share the table',
      section: 'Cup',
      kind: 'full',
      status: 'changed',
      states: [
        { id: 'now', name: 'Mid-season', params: {} },
        { id: 'final', name: 'The final table', params: { kind: 'final' } },
        { id: 'tall', name: 'Tall, everyone', params: { tall: true } },
        { id: 'award', name: 'One award', params: { kind: 'award' } },
        { id: 'closed', name: 'Ended early', params: { kind: 'closed' } },
        { id: 'none', name: 'Nothing played', params: { none: true } },
        { id: 'hand', name: 'The phone’s share sheet', params: { hand: true } },
      ],
      render: (p) => <ShareCup key={JSON.stringify(p ?? {})} {...p} />,
      why: 'A headline and a table, in the same style as the match cards. Mid-season it says how many have been played, and an ended Cup never looks like a win.',
      build: {
        all: 'Same renderer as the result card. Square has the top five, tall has everyone. No link, squad name or fixtures. Closing goes back to the same season and the same scroll position.',
        web: 'CardStyle.tsx and CupStory.tsx.',
      },
      before: P('i 45-cup-card', 'w 45-cup-card'),
    },
  ],
  journeys: [
    {
      id: 'glory-score',
      title: 'From the last point to “You won”',
      who: 'Maya',
      goal: 'Get the score in before anyone leaves the court',
      steps: [
        { screen: 'home', state: 'score', does: 'Sees “So, who won?” and presses Add the score' },
        { screen: 'score/add', state: 'start', does: 'Presses Maya and Finn for set one' },
        { screen: 'score/add', state: 'got', does: 'Presses 4. The board says 6–4' },
        {
          screen: 'score/add',
          state: 'second',
          does: 'Presses Jay and Zoe, then 3, because it went the other way',
        },
        { screen: 'score/add', state: 'third', does: 'Presses Maya and Finn, then 5' },
        { screen: 'score/add', state: 'done', does: 'Reads it back and sends it' },
        { screen: 'score/sent', state: 'one', does: 'Watches the first stamp land' },
        { screen: 'score/sent', state: 'three', does: 'Three agreed. Just Zoe' },
        { screen: 'score/sent', state: 'all', does: 'The last stamp lands' },
        { screen: 'result/won', state: 'top', does: 'Goes top' },
        { screen: 'share/result', state: 'court', does: 'Sends the proof' },
      ],
      edges: [
        {
          when: 'No signal at the court',
          screen: 'score/add',
          state: 'offline',
          then: 'The score stays on the phone and the send button waits',
        },
        {
          when: 'The send times out',
          screen: 'score/add',
          state: 'unsure',
          then: 'Checks the match first, so it can’t be added twice',
        },
        {
          when: 'Jay sent one while Maya was typing',
          screen: 'score/add',
          state: 'beaten',
          then: 'Shows Jay’s and asks if it’s right',
        },
        {
          when: 'The phone went in the bag halfway',
          screen: 'score/add',
          state: 'draft',
          then: 'Picks up from set two',
        },
        {
          when: 'It’s not seven o’clock yet',
          screen: 'score/wait',
          state: 'early',
          then: 'Says when it opens',
        },
        {
          when: 'Nobody chose the four',
          screen: 'score/wait',
          state: 'lineup',
          then: 'Sends you to choose them',
        },
        {
          when: 'You weren’t playing',
          screen: 'score/wait',
          state: 'watching',
          then: 'Says who can add it',
        },
        {
          when: 'The server asks for passes',
          screen: 'score/wait',
          state: 'passes',
          then: 'Counts them out of four and names nobody',
        },
      ],
    },
    {
      id: 'glory-odd',
      title: 'The court ran out',
      who: 'Nico',
      goal: 'Record a score that isn’t a tidy one',
      steps: [
        { screen: 'score/add', state: 'third', does: 'A set each, and the lights are going off' },
        { screen: 'score/other', state: 'pick', does: 'Presses Out of time' },
        { screen: 'score/add', state: 'timed', does: 'Puts in 4–3 for the last set' },
        { screen: 'score/sent', state: 'one', does: 'Sends it' },
      ],
      edges: [
        {
          when: 'They played a super tie-break',
          screen: 'score/add',
          state: 'tie',
          then: 'Types the points the losers got',
        },
        {
          when: 'They stopped at a set each',
          screen: 'result/draw',
          then: 'It’s a draw, and a Cup point each',
        },
      ],
    },
    {
      id: 'glory-agree',
      title: 'Agree a score',
      who: 'Zoe',
      goal: 'Say yes and get on with the evening',
      steps: [
        { screen: 'home', state: 'check', does: 'Opens the score from home or a notification' },
        { screen: 'score/check', state: 'yours', does: 'Reads it and presses That’s right' },
        { screen: 'score/check', state: 'agreed', does: 'Gets a stamp' },
        { screen: 'result/lost', state: 'run', does: 'Finds out it’s final' },
      ],
      edges: [
        {
          when: 'Someone changed it while Zoe was looking',
          screen: 'score/check',
          state: 'stale',
          then: 'Nothing is sent. Zoe sees the new one',
        },
        { when: 'Zoe does nothing', screen: 'score/final', state: 'time', then: 'It counts at 09:12' },
        {
          when: 'Liv looks from the bench',
          screen: 'score/check',
          state: 'bench',
          then: 'Sees the votes and has no buttons',
        },
      ],
    },
    {
      id: 'glory-dispute',
      title: 'It was 7–6',
      who: 'Zoe',
      goal: 'Put the third set right without a row',
      steps: [
        { screen: 'score/check', state: 'yours', does: 'Presses No, it wasn’t' },
        { screen: 'score/dispute', state: 'which', does: 'Picks set three' },
        { screen: 'score/dispute', state: 'fix', does: 'Presses 6' },
        { screen: 'score/dispute', state: 'ready', does: 'Sees old and new, and sends it' },
        { screen: 'score/pick', state: 'waiting', does: 'Waits. The clock has stopped' },
        { screen: 'score/final', state: 'agreed', does: 'All four picked the same one' },
      ],
      edges: [
        {
          when: 'It’s two against two',
          screen: 'score/pick',
          state: 'stuck',
          then: 'Says that Maya can settle it',
        },
        {
          when: 'Maya settles it',
          screen: 'score/ruling',
          state: 'friendly',
          then: 'Picks one, and it’s recorded as Maya’s call',
        },
        {
          when: 'Liv looks from the bench',
          screen: 'score/pick',
          state: 'bench',
          then: 'Can compare, can’t pick',
        },
      ],
    },
    {
      id: 'glory-ruling',
      title: 'Settle an argument',
      who: 'Maya',
      goal: 'End a stuck score fairly',
      steps: [
        { screen: 'score/pick', state: 'stuck', does: 'Two each, and nobody’s budging' },
        { screen: 'score/ruling', state: 'friendly', does: 'Compares them and picks one' },
        { screen: 'score/ruling', state: 'set', does: 'Is told what it does and confirms' },
        { screen: 'score/ruling', state: 'done', does: 'It’s final' },
        { screen: 'score/final', state: 'ruled', does: 'The record says Maya settled it' },
      ],
      edges: [
        {
          when: 'It’s a Cup match and should never have counted',
          screen: 'score/ruling',
          state: 'void',
          then: 'All four get the match back',
        },
        {
          when: 'The Cup’s already over',
          screen: 'score/ruling',
          state: 'voidlast',
          then: 'Warned that it leaves no champion',
        },
      ],
    },
    {
      id: 'glory-lost',
      title: 'Lose, and come back',
      who: 'Finn',
      goal: 'Get an excuse in and get a rematch',
      steps: [
        { screen: 'result/lost', state: 'run', does: 'Sees it was one game' },
        { screen: 'result/lost', state: 'excuse', does: 'Picks “Jay’s net cord”' },
        { screen: 'result/lost', state: 'said', does: 'It’s on the court and in the chat' },
        { screen: 'match/new', does: 'Books next Thursday' },
      ],
      edges: [
        {
          when: 'Finn dropped a place',
          screen: 'result/lost',
          state: 'fell',
          then: 'Says how close it is',
        },
        {
          when: 'Finn wants to own up',
          screen: 'share/result',
          state: 'lost',
          then: '“We were robbed.”',
        },
      ],
    },
    {
      id: 'glory-share',
      title: 'Post it',
      who: 'Jay',
      goal: 'Put a win in the other group chat',
      steps: [
        { screen: 'share/result', state: 'court', does: 'Sees the picture already made' },
        { screen: 'share/result', state: 'page', does: 'Switches to the back page' },
        { screen: 'share/style', state: 'style', does: 'Goes for Night and “Mine.”' },
        { screen: 'share/handover', state: 'sheet', does: 'Picks the chat' },
        { screen: 'share/result', state: 'back', does: 'Comes back to where Jay was' },
      ],
      edges: [
        { when: 'The picture fails', screen: 'share/result', state: 'failed', then: 'Offers the words' },
        {
          when: 'Zoe doesn’t want to be in it',
          screen: 'share/result',
          state: 'hidden',
          then: 'Names and faces off',
        },
        { when: 'It’s for a story', screen: 'share/result', state: 'tall', then: 'Tall version' },
      ],
    },
    {
      id: 'glory-cup-start',
      title: 'Start a Cup',
      who: 'Maya',
      goal: 'Give the squad something to play for',
      steps: [
        { screen: 'cup', state: 'before', does: 'Opens the Cup for the first time' },
        { screen: 'cup/preview', state: 'two', does: 'Plays a pretend one' },
        { screen: 'cup/preview', state: 'end', does: 'Somebody wins it' },
        { screen: 'cup/start', state: 'mini', does: 'Goes for Mini and names it' },
        { screen: 'cup/start', state: 'sure', does: 'Confirms' },
        { screen: 'cup', state: 'zero', does: 'Books the first match' },
      ],
      edges: [
        { when: 'There are only three of you', screen: 'cup', state: 'few', then: 'Invite one more' },
        {
          when: 'You’re not the organiser',
          screen: 'cup',
          state: 'member',
          then: 'Play a pretend one, then tell Maya',
        },
        {
          when: 'You’re in the demo',
          screen: 'cup',
          state: 'demo',
          then: 'Play a whole season, nothing’s kept',
        },
      ],
    },
    {
      id: 'glory-cup-follow',
      title: 'Work out what Thursday means',
      who: 'Ruby',
      goal: 'Know who to cheer for',
      steps: [
        { screen: 'cup', state: 'now', does: 'Checks the table' },
        { screen: 'cup/whatif', state: 'none', does: 'Opens What if' },
        { screen: 'cup/whatif', state: 'lose', does: 'If Maya loses, it’s wide open' },
        { screen: 'cup/race', state: 'now', does: 'Sees who can still win' },
        { screen: 'cup/calls', state: 'bench', does: 'Checks the predictions and makes one' },
        { screen: 'cup/fixtures', state: 'now', does: 'Looks for a night to play' },
      ],
      edges: [
        { when: 'Level on points', screen: 'cup/table', state: 'ties', then: 'Sets, then games' },
        { when: 'Nobody’s made a prediction', screen: 'cup/calls', state: 'none', then: 'Be first' },
        {
          when: 'A match didn’t count',
          screen: 'cup/fixtures',
          state: 'now',
          then: 'It’s listed with the reason',
        },
      ],
    },
    {
      id: 'glory-cup-run',
      title: 'Keep the Cup straight',
      who: 'Maya',
      goal: 'Move a match and fix a score',
      steps: [
        { screen: 'cup/fixtures', state: 'now', does: 'Finds Thursday' },
        { screen: 'cup/move', state: 'move', does: 'Moves it to Saturday' },
        { screen: 'cup/move', state: 'done', does: 'Everyone’s told' },
        { screen: 'cup/settle', state: 'pick', does: 'Opens a score that went in wrong' },
        { screen: 'cup/settle', state: 'sure', does: 'Checks the change' },
        { screen: 'cup/decisions', state: 'one', does: 'It’s there for everyone to read' },
      ],
      edges: [
        { when: 'The new time has gone', screen: 'cup/move', state: 'past', then: 'Asks for another' },
        { when: 'The clocks go back', screen: 'cup/move', state: 'clock', then: 'Asks which 01:30' },
        { when: 'It’s off', screen: 'cup/move', state: 'cancel', then: 'All four keep their Cup match' },
        {
          when: 'Nobody can finish it',
          screen: 'cup/end',
          state: 'ask',
          then: 'Ends it with no champion',
        },
        { when: 'You’re not the organiser', screen: 'cup/end', state: 'member', then: 'Says who can' },
      ],
    },
    {
      id: 'glory-cup-end',
      title: 'Win the Cup',
      who: 'Maya',
      goal: 'Enjoy it',
      steps: [
        { screen: 'home', state: 'champion', does: 'Finds out on Home, and presses Watch it' },
        { screen: 'cup/champions', state: 'dark', does: 'The lights go down' },
        { screen: 'cup/champions', state: 'solo', does: 'The Cup lands, and it’s Maya' },
        { screen: 'cup/awards', state: 'champion', does: 'The awards start' },
        { screen: 'cup/awards', state: 'spoon', does: 'Liv gets the spoon' },
        { screen: 'share/cup', state: 'final', does: 'Sends the table' },
        { screen: 'cup/titles', state: 'after', does: 'Two each with Jay' },
      ],
      edges: [
        { when: 'It’s a dead heat', screen: 'cup/champions', state: 'joint', then: 'They share it' },
        {
          when: 'You’d rather read than watch',
          screen: 'cup/awards',
          state: 'list',
          then: 'All eight on one page',
        },
        {
          when: 'You want last season',
          screen: 'cup/seasons',
          state: 'list',
          then: 'Every Cup, with who won it',
        },
        { when: 'It ended early', screen: 'cup', state: 'closed', then: 'No champion, and it says why' },
      ],
    },
  ],
} satisfies Section
