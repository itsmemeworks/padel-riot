import { quantity } from './quantities'
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronDown,
  Download,
  Ellipsis,
  Eye,
  FileSpreadsheet,
  Share2,
  Users,
  type LucideIcon,
} from 'lucide-react'
import Papa from 'papaparse'
import { useClub } from './context'
import { tr } from './language'
import { confirmed, localTime, name, player, pretty, type Game, type Player } from './display'
import { leagueTable, leaderboard, selectPeriod, type Period, type Stats as Line } from '../shared/stats'
import { exportCSV } from '../shared/csv'
import { leagueAnswers } from '../shared/season'
import { Avatar, Ball, download, stash } from './ui'
import { NightSheet } from './NightSheet'
import { Row } from './FirstHome'
import { StatsScope } from './StatCard'
import { StatProof, type Answer } from './StatProof'
import './stats-desk.css'

type WindowChoice = { value: Period; label: string; total: number }
export type Book = {
  period: Period
  options: WindowChoice[]
  select: (p: Period) => void
  label: string
  games: Game[]
  members: Player[]
  rows: Line[]
  places: Map<string, number>
  checked: Game[]
  reviews: Game[]
  preview: boolean
  toggle: (v: boolean) => void
}
const Desk = createContext<Book | null>(null)
export const useBook = () => useContext(Desk)!
export function useLeagueAnswers() {
  const { members, games, rows, checked } = useBook()
  return useMemo(() => leagueAnswers(members, games, rows, checked), [members, games, rows, checked])
}
export const choices: Record<string, () => string> = {
  top: () => tr('Who’s top?'),
  rivals: () => tr('Who owns who?'),
  pairs: () => tr('Who’s better together?'),
  carry: () => tr('Who’s carrying who?'),
  records: () => tr('What’s happened?'),
  guess: () => tr('Who’s the best guesser?'),
}
export function StatsDesk({
  children,
  period,
  official = false,
}: {
  children: ReactNode
  period?: string
  official?: boolean
}) {
  const { g, now, games: history } = useClub()
  const key = 'period:' + g.id
  const [saved, save] = useState(() => {
    try {
      return stash(key) ?? sessionStorage.getItem(key)
    } catch {
      return null
    }
  })
  const yr = localTime(now, g.settings.timeZone).day.slice(0, 4)
  const options = useMemo(() => {
    const past = [...new Set(history.map((m) => m.day.slice(0, 4)).filter((y) => y < yr))]
      .sort()
      .reverse()
    const labels: [Period, string][] = [
      ['all', tr('All time')],
      ['year', tr('This year')],
      ['90', tr('Last 90 days')],
      ['30', tr('Last 30 days')],
      ...past.map((y) => [y as Period, y] as [Period, string]),
    ]
    return labels.map(([value, label]) => ({ value, label, total: selectPeriod(g, value, now).length }))
  }, [g, history, now, yr])
  const sel = options.find((q) => q.value === (period || saved)) ?? options[0]
  const [include, change] = useState(false)
  const value = sel.value
  const select = (v: Period) => {
    save(v)
    stash(key, v)
  }
  const checked = useMemo(() => selectPeriod(g, value, now), [g, value, now])
  const provisional = useMemo(() => selectPeriod(g, value, now, true), [g, value, now])
  const reviews = provisional.filter((m) => !confirmed(m, now))
  const preview = include && !official && reviews.length > 0
  const games = preview ? provisional : checked
  const { members, rows, places } = useMemo(() => {
    const seen = new Set(games.flatMap((m) => m.slots))
    const members = g.players.filter((p) => !p.retired || seen.has(p.id))
    const { ordered, places } = leagueTable(members)(leaderboard(members, games))
    return { members, rows: ordered, places }
  }, [g.players, games])
  const label = preview ? tr('Including reviews') + ' · ' + sel.label : sel.label
  return (
    <Desk.Provider
      value={{
        period: value,
        options,
        select,
        label,
        games,
        members,
        rows,
        places,
        checked,
        reviews,
        preview,
        toggle: change,
      }}
    >
      <StatsScope.Provider value={label}>{children}</StatsScope.Provider>
    </Desk.Provider>
  )
}

// A page supplies its own two actions. Keep one header, including in a small split window.
export function BackTitle({ children }: { children: ReactNode }) {
  const { back } = useClub()
  return (
    <span className="q-return">
      <button type="button" aria-label={tr('Back')} onClick={back}>
        <ArrowLeft size={20} />
      </button>
      <span>{children}</span>
    </span>
  )
}
export function PageName({ children }: { children: ReactNode }) {
  const [host, target] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    target(document.getElementById('screen-name'))
    return () => target(null)
  }, [])
  return host && children ? createPortal(<span>{children}</span>, host) : null
}
export function HeaderTools({ children }: { children: ReactNode }) {
  const [host, target] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    target(document.getElementById('screen-tools'))
    return () => {
      target(null)
    }
  }, [])
  return host ? createPortal(<div className="screen-tools">{children}</div>, host) : null
}
export type Choice = { key: string; title: string; info?: ReactNode; icon?: LucideIcon; run: () => void }
export function PopChoice({
  label,
  trigger,
  options,
  current,
  edge = false,
}: {
  label: string
  trigger: ReactNode
  options: Choice[]
  current?: string
  edge?: boolean
}) {
  const title = useId(),
    button = useRef<HTMLButtonElement>(null),
    menu = useRef<HTMLDivElement>(null)
  const [open, show] = useState(false)
  const select = useRef(0)
  function close() {
    show(false)
    button.current?.focus({ preventScroll: true })
  }
  function begin(
    i = Math.max(
      0,
      options.findIndex((q) => q.key === current),
    ),
  ) {
    select.current = i
    show(true)
  }
  useLayoutEffect(() => {
    const el = menu.current,
      btn = button.current
    if (!open || !el || !btn) return
    const position = () => {
      const b = btn.getBoundingClientRect()
      const h = window.innerHeight
      const reverse = h - b.bottom < 230 && b.top > h - b.bottom
      el.style.maxHeight = Math.max(80, (reverse ? b.top : h - b.bottom) - 20) + 'px'
      el.style.top = (reverse ? Math.max(10, b.top - 6 - el.offsetHeight) : b.bottom + 6) + 'px'
      el.style.left =
        Math.max(
          10,
          Math.min(innerWidth - el.offsetWidth - 10, edge ? b.right - el.offsetWidth : b.left),
        ) + 'px'
    }
    position()
    const rows = el.querySelectorAll<HTMLButtonElement>('button')
    rows[select.current]?.focus({ preventScroll: true })
    rows[select.current]?.scrollIntoView({ block: 'nearest' })
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
    }
  }, [open, edge])
  return (
    <>
      <button
        type="button"
        ref={button}
        className={edge ? 'q-tool' : 'q-chip'}
        aria-label={edge ? label : label + ' · ' + options.find((q) => q.key === current)?.title}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? title : undefined}
        onClick={() => (open ? close() : begin())}
        onKeyDown={(e) => {
          if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.preventDefault()
            begin(e.key === 'ArrowDown' ? 0 : options.length - 1)
          }
        }}
      >
        {trigger}
      </button>
      {open &&
        createPortal(
          <div
            className="question-veil"
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) {
                e.preventDefault()
                close()
              }
            }}
          >
            <div
              ref={menu}
              role="menu"
              aria-label={label}
              id={title}
              className="night-panel flush q-menu"
              onKeyDown={(e) => {
                const nodes = Array.from(e.currentTarget.querySelectorAll('button'))
                const at = nodes.indexOf(document.activeElement as HTMLButtonElement)
                if (e.key === 'Escape' || e.key === 'Tab') {
                  if (e.key === 'Escape') {
                    e.preventDefault()
                    e.stopPropagation()
                  }
                  close()
                  return
                }
                const k = {
                  Home: 0,
                  End: nodes.length - 1,
                  ArrowUp: (at + nodes.length - 1) % nodes.length,
                  ArrowDown: (at + 1) % nodes.length,
                }[e.key]
                if (k !== undefined) {
                  e.preventDefault()
                  e.stopPropagation()
                  nodes[k].focus()
                }
              }}
            >
              {options.map(({ key, title, info, icon: Icon, run }) => (
                <button
                  type="button"
                  className="night-row"
                  key={key}
                  tabIndex={-1}
                  onClick={() => {
                    close()
                    run()
                  }}
                  role={current === undefined ? 'menuitem' : 'menuitemradio'}
                  aria-checked={current === undefined ? undefined : current === key}
                >
                  {Icon && <Icon size={19} aria-hidden />}
                  <b className="grow">
                    {title}
                    {info != null && (
                      <>
                        {' '}
                        <span>{info}</span>
                      </>
                    )}
                  </b>
                  {key === current && <Check size={18} />}
                </button>
              ))}
            </div>
          </div>,
          button.current!.closest('.app')!,
        )}
    </>
  )
}
export function PeriodPick({ choose }: { choose?: (p: Period) => void }) {
  const b = useBook()
  return (
    <PopChoice
      label={tr('Stats period')}
      current={b.period}
      trigger={
        <>
          <CalendarDays size={17} />
          {b.options.find((o) => o.value === b.period)!.label}
          <ChevronDown size={17} />
        </>
      }
      options={b.options.map((o) => ({
        title: o.label,
        key: o.value,
        info: o.total,
        run: () => (choose ?? b.select)(o.value),
      }))}
    />
  )
}
export function Export({ close }: { close: () => void }) {
  const { g, now } = useClub()
  const b = useBook()
  const [period, select] = useState(b.period)
  const [state, set] = useState<'ready' | 'saved' | 'failed'>('ready')
  const [done, saved] = useState({ total: 0, file: '' })
  const list = selectPeriod(g, period, now)
  const preview = Papa.parse<string[]>(exportCSV(g, list.slice(0, 2))).data
  const columns = [0, 5, 6, 7, 8, 9]
  function save() {
    const file = 'padel-riot-' + period + '.csv'
    try {
      download('\ufeff' + exportCSV(g, list), file, 'text/csv;charset=utf-8')
      saved({ file, total: list.length })
      set('saved')
    } catch {
      set('failed')
    }
  }
  return (
    <NightSheet
      title={tr('Export results')}
      close={close}
      foot={
        state === 'saved' ? (
          <button className="btn primary" onClick={close}>
            {tr('Back to Stats')}
          </button>
        ) : (
          <button className="btn primary" disabled={!list.length} onClick={save}>
            <Download size={20} />
            {state === 'failed' ? tr('Try again') : tr('Download the file')}
          </button>
        )
      }
    >
      {state === 'saved' ? (
        <div className="q-col" role="status">
          <h3 className="night-ticket">{quantity('{0} results', done.total)}</h3>
          <p>{tr('Download started. Look for {0} in your downloads.', done.file)}</p>
        </div>
      ) : (
        <div className="q-col">
          {state === 'failed' && (
            <p role="alert">
              {tr('The file didn’t save. Nothing’s lost. Check there’s space, then try again.')}
            </p>
          )}
          <p>
            {tr(
              'One row for each agreed result, with the date, both teams and every set. It opens in a spreadsheet. It’s a copy, not a backup.',
            )}
          </p>
          {list.length > 0 && (
            <div className="q-csv" role="region" tabIndex={0} aria-label={tr('Export results')}>
              <table>
                <thead>
                  <tr>
                    {columns.map((i) => (
                      <th key={i}>{preview[0][i]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.slice(1).map((r, i) => (
                    <tr key={i}>
                      {columns.map((j) => (
                        <td key={j}>{r[j]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="q-col">
            <b>{tr('Which results?')}</b>
            <div>
              {b.options.map((o) => (
                <Row
                  key={o.value}
                  current={period === o.value}
                  title={o.label}
                  detail={o.total ? quantity('{0} results', o.total) : tr('Nothing played yet')}
                  end={period === o.value ? <Check /> : <span />}
                  tap={() => {
                    set('ready')
                    select(o.value)
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </NightSheet>
  )
}
export function StatsEmpty({ id }: { id?: string }) {
  const { go, me, g, games } = useClub(),
    b = useBook()
  return (
    <section className="night-panel q-empty">
      <div className="q-line">
        <Ball size={48} />
        <div>
          <b>{id ? tr('{0} hasn’t played yet.', name(g, id)) : tr('Nothing played yet')}</b>
          <p>{tr('No agreed results in this period.')}</p>
        </div>
      </div>
      {b.period !== 'all' && games.length > 0 ? (
        <button className="btn primary" onClick={() => b.select('all')}>
          {tr('Show all time')}
        </button>
      ) : (
        <button
          type="button"
          className="btn primary"
          onClick={() => go(id && me !== id ? 'squad' : 'matches')}
        >
          {id && me !== id ? tr('Squad') : tr('Matches')}
        </button>
      )}
    </section>
  )
}
export function StatsPage({
  view,
  title,
  lead,
  tools,
  share,
  children,
  on,
  period = true,
  empty = false,
  help,
  choose,
}: {
  view: string
  title: ReactNode
  lead?: ReactNode
  tools?: ReactNode
  share?: Answer
  children: ReactNode
  on?: string
  period?: boolean
  empty?: boolean
  help?: () => void
  choose?: (p: Period) => void
}) {
  const { go, path, me } = useClub(),
    b = useBook()
  const [sheet, set] = useState('')
  useEffect(() => {
    set('')
  }, [path])
  const close = () => set('')
  const root = view === 'top'
  return (
    <div className="questions" data-question={view}>
      <PageName>
        {!root && (
          <BackTitle>
            {view === 'months'
              ? tr('Month by month')
              : view === 'pair'
                ? tr(path.split('/').slice(2).includes(me) ? 'The two of you' : 'The two of them')
                : view === 'teams'
                  ? tr('Pair against pair')
                  : (choices[view] ?? (() => tr('Stats')))()}
          </BackTitle>
        )}
      </PageName>
      <HeaderTools>
        {share && !empty && (
          <button type="button" className="q-tool" aria-label={tr('Share')} onClick={() => set('share')}>
            <Share2 size={19} />
          </button>
        )}
        <PopChoice
          label={tr('More in Stats')}
          trigger={<Ellipsis aria-hidden />}
          edge
          options={[
            {
              key: 'months',
              title: tr('Month by month'),
              icon: CalendarDays,
              run: () => go('stats/months'),
            },
            { key: 'teams', title: tr('Pair against pair'), icon: Users, run: () => go('stats/teams') },
            {
              key: 'export',
              title: tr('Export results'),
              icon: FileSpreadsheet,
              run: () => set('export'),
            },
            {
              key: 'help',
              title: tr('How the numbers work'),
              icon: Eye,
              run: help ?? (() => set('how')),
            },
          ]}
        />
      </HeaderTools>
      <nav aria-label={tr('Questions')} className="q-nav">
        {Object.entries(choices).map(([k, text]) => (
          <button
            key={k}
            className="q-chip"
            aria-current={k === (on ?? view) ? 'page' : undefined}
            onClick={() => go(k === 'top' ? 'stats' : 'stats/' + k)}
          >
            {text()}
          </button>
        ))}
      </nav>
      <div className="q-heading">
        <h1 className="night-title">{title}</h1>
        {lead && <p className="night-lead">{lead}</p>}
      </div>
      {(period || tools) && (
        <div className="q-ctrl">
          {period && <PeriodPick choose={choose} />}
          {tools}
        </div>
      )}
      {b.preview && !root && (
        <p className="q-provisional">
          {tr('Including reviews')}{' '}
          <button type="button" onClick={() => b.toggle(false)}>
            {tr('Confirmed only')}
          </button>
        </p>
      )}
      {empty ? <StatsEmpty /> : children}
      {sheet === 'export' && <Export close={close} />}
      {sheet === 'how' && (
        <NightSheet title={tr('How the numbers work')} close={close}>
          <div className="q-col">
            <p>
              {tr(
                'Win rate comes first. Level? Wins, set difference and then game difference decide it.',
              )}
            </p>
            <p>{tr('A place means nothing until you’ve played five.')}</p>
            <p>{tr('Three points for the right winner. Two more for the exact score.')}</p>
            <p>{tr('Match tie-break points aren’t games, so they’re left out.')}</p>
          </div>
        </NightSheet>
      )}
      {sheet === 'share' && share && <StatProof answer={share} scope={b.label} close={close} />}
    </div>
  )
}
export function Faces({
  ids,
  selected,
  pick,
  all,
  detail,
}: {
  ids: string[]
  selected: string
  pick: (x: string) => void
  all?: boolean
  detail?: boolean
}) {
  const { g, me } = useClub()
  return (
    <div className="q-faces" role="group" aria-label={tr('Whose numbers?')}>
      {all && (
        <button type="button" className="q-chip" aria-pressed={!selected} onClick={() => pick('')}>
          {tr('All')}
        </button>
      )}
      {ids.map((id) => (
        <button
          type="button"
          key={id}
          className="q-chip"
          aria-label={
            id === me && (detail || id === selected) ? tr('You') + ' · ' + name(g, id) : name(g, id)
          }
          aria-pressed={id === selected}
          onClick={() => pick(id)}
        >
          <Avatar size={30} p={player(g, id)} decorative />
          {(detail || id === selected) && (id === me ? tr('You') : name(g, id))}
        </button>
      ))}
    </div>
  )
}
export function GameRows({
  games,
  who,
  first = 3,
  note,
}: {
  games: Game[]
  who?: string
  first?: number
  note?: (game: Game) => ReactNode
}) {
  const { g, go } = useClub()
  const [limit, more] = useState(first)
  return (
    <div className="q-games">
      {games.slice(0, limit).map((m) => (
        <div className="q-result" key={m.id}>
          <button type="button" onClick={() => go('match/' + m.id)}>
            <span>
              <small>{pretty(m.day)}</small>
              {note?.(m)}
            </span>
            {[0, 1].map((s) => (
              <span key={s} className="q-result-row">
                <span>
                  {m.slots.slice(2 * s, 2 * s + 2).map((id) => (
                    <Avatar key={id} size={26} p={player(g, id)} decorative />
                  ))}
                </span>
                <b>
                  {m.slots
                    .slice(2 * s, 2 * s + 2)
                    .map((id) => (id === who ? tr('You') : name(g, id)))
                    .join(' & ')}
                </b>
                <span>
                  {m.score?.sets.map((set, i) => (
                    <b key={i} data-won={set[s] > set[1 - s]}>
                      {set[s]}
                    </b>
                  ))}
                </span>
              </span>
            ))}
          </button>
        </div>
      ))}
      {limit < games.length && (
        <button type="button" className="q-text" onClick={() => more((n) => n + 6)}>
          {tr('Show {0} more', Math.min(6, games.length - limit))}
        </button>
      )}
    </div>
  )
}
