import { quantity } from './quantities'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, UserRoundPlus } from 'lucide-react'
import { type SeasonDesk, type SeasonLine } from '../shared/cup-desk'
import { type ID, name } from './display'
import { tr } from './language'
import { useClub } from './context'
import { PlayerLink } from './PlayerLink'
import { useReducedMotion } from './ui'
import ball from '../design/assets/ball.webp'
import cup from '../design/assets/cup.webp'

export function CupArt({ dim = false }: { dim?: boolean }) {
  return <img className="league-gold" src={cup} data-dim={dim || undefined} alt="" />
}

export function SeasonCap({
  title,
  children,
  home = 'cups',
}: {
  title: string
  children?: ReactNode
  home?: string
}) {
  const { go } = useClub()
  return (
    <header className="season-cap">
      <button type="button" className="icon-btn return" aria-label={tr('Back')} onClick={() => go(home)}>
        <ChevronLeft />
      </button>
      <b className="grow">{title}</b>
      {children}
    </header>
  )
}

export function CupProgress({ total, played }: { total: number; played: number }) {
  return (
    <div
      aria-label={tr('{0} of {1} played', played, total)}
      className="league-turns"
      role="img"
      data-many={total > 12 || undefined}
      data-long={total > 24 || undefined}
    >
      {Array.from({ length: total }, (_, i) =>
        i < played ? <img key={i} src={ball} alt="" /> : <i key={i} />,
      )}
    </div>
  )
}

export function useOvertake(sequence: string) {
  const reduced = useReducedMotion(),
    { quiet } = useClub()
  const body = useRef<HTMLTableSectionElement>(null)
  const last = useRef(new Map<ID, number>())
  useLayoutEffect(() => {
    if (!body.current) return
    const current = new Map<ID, number>()
    const rows = Array.from(body.current.rows)
    const timing = getComputedStyle(body.current)
    const moving: Animation[] = []
    for (const row of rows) {
      const id = row.dataset.player!
      current.set(id, row.offsetTop)
      const previous = last.current.get(id)
      if (!reduced && !quiet && row.animate && previous !== undefined && previous !== row.offsetTop) {
        moving.push(
          row.animate(
            [{ transform: 'translateY(' + (previous - row.offsetTop) + 'px)' }, { transform: 'none' }],
            { duration: 600, easing: timing.getPropertyValue('--pr-ease-spring').trim() },
          ),
        )
      }
    }
    last.current = current
    return () => moving.forEach((a) => a.cancel())
  }, [sequence, reduced, quiet])
  return body
}

export function SeasonPlayer({
  id,
  slots,
  face = 0,
}: {
  id: ID
  slots?: Map<ID, string>
  face?: number
}) {
  return slots?.has(id) ? (
    <span className="league-guest">
      {face > 0 && <UserRoundPlus size={20} aria-hidden />}
      {slots.get(id)}
    </span>
  ) : (
    <PlayerLink id={id} size={face} showForm={false} />
  )
}

export function delta(n: number) {
  return n > 0 ? '+' + n : n === 0 ? '0' : String(n).replace('-', '−')
}

function Marks({ line, quota }: { line: SeasonLine; quota: number }) {
  return (
    <span className="league-marks" data-long={quota > 4 || undefined} aria-hidden>
      {Array.from({ length: quota }, (_, i) => (
        <i key={i} data-result={line.marks[i]} />
      ))}
    </span>
  )
}
export function outLabel(r: SeasonLine, desk: SeasonDesk) {
  return desk.out.includes(r.id)
    ? r.max < desk.rows[0].points
      ? tr('Out')
      : tr('Out with these teams')
    : ''
}
export function SeasonBoard({
  desk,
  slots,
  title,
  link,
  legend = false,
  pretend = false,
  simulated = false,
  tiebreaks = false,
  highlight,
  controlled = false,
  previous,
  action,
}: {
  desk: SeasonDesk
  slots?: Map<ID, string>
  title: ReactNode
  link?: string
  legend?: boolean
  pretend?: boolean
  simulated?: boolean
  tiebreaks?: boolean
  controlled?: boolean
  previous?: SeasonDesk
  highlight?: ID
  action?: ReactNode
}) {
  const { g, me, go } = useClub()
  const [show, set] = useState(tiebreaks)
  const tie = controlled ? tiebreaks : show
  const ref = useOvertake(desk.rows.map((r) => r.id).join('/'))
  const viewer = highlight ?? me
  return (
    <section className="night-panel season-board" data-tie={tie || undefined}>
      <div className="season-board-label">
        <b>{title}</b>
        {(pretend || simulated) && <span className="season-tag">{tr('Not real')}</span>}
        {link && !pretend && !simulated ? (
          <button type="button" className="season-line" data-cup="table" onClick={() => go(link)}>
            {tr('Tie-breaks')}
          </button>
        ) : (
          !pretend &&
          !controlled && (
            <button
              type="button"
              className="season-line season-tie"
              aria-pressed={tie}
              onClick={() => set(!tie)}
            >
              {tie ? tr('Matches') : tr('Tie-breaks')}
            </button>
          )
        )}
      </div>
      <table className="season-results" aria-label={tr('The table')}>
        <thead>
          <tr>
            <th scope="col" className="season-identity">
              {tr('Player')}
            </th>
            <th scope="col" className="season-p">
              {tr('P')}
            </th>
            <th scope="col" className="season-extra">
              {tr('W')}
            </th>
            <th scope="col" className="season-extra">
              {tr('D')}
            </th>
            <th scope="col" className="season-extra">
              {tr('L')}
            </th>
            <th scope="col" className="season-diff">
              {tr('Sets')}
            </th>
            <th scope="col" className="season-diff">
              {tr('Games')}
            </th>
            <th scope="col" className="season-form">
              <span className="sr-only">{tr('Matches')}</span>
              <span aria-hidden>{tr('Matches')}</span>
            </th>
            <th scope="col" className="season-points">
              {tr('Pts')}
            </th>
          </tr>
        </thead>
        <tbody ref={ref}>
          {desk.rows.map((r) => {
            const label = slots?.has(r.id) ? slots.get(r.id)! : name(g, r.id)
            const out = outLabel(r, desk)
            const prior = previous?.rows.find((p) => p.id === r.id)?.place
            const rise = prior && r.place ? prior - r.place : 0
            const fact = quantity(
              '{0}, {1} points, {2} won, {3} to play',
              label,
              r.points,
              r.wins,
              desk.quota - r.total,
            )
            return (
              <tr
                key={r.id}
                data-player={r.id}
                data-out={out ? true : undefined}
                aria-current={r.id === viewer ? 'true' : undefined}
                aria-label={[r.place === null ? '' : r.place + '.', fact, out].filter(Boolean).join(' ')}
              >
                <th scope="row" className="season-identity">
                  <div>
                    <span className="night-number season-place">{r.place ?? '–'}</span>
                    <span className="season-who">
                      <SeasonPlayer id={r.id} slots={slots} face={32} />
                      {!out && rise !== 0 && (
                        <small aria-label={quantity('{0} places', delta(rise))}>
                          {rise > 0 ? '▲' : '▼'}
                          {Math.abs(rise)}
                        </small>
                      )}
                      {out && <small>{out}</small>}
                    </span>
                  </div>
                </th>
                <td className="season-p">{r.total}</td>
                <td className="season-extra">{r.wins}</td>
                <td className="season-extra">{r.draws}</td>
                <td className="season-extra">{r.losses}</td>
                <td className="season-diff">{delta(r.setDiff)}</td>
                <td className="season-diff">{delta(r.gameDiff)}</td>
                <td className="season-form">
                  <Marks line={r} quota={desk.quota} />
                  <span className="sr-only">{r.marks.map((x) => tr(x)).join(', ')}</span>
                </td>
                <td className="season-points">
                  <b className="night-number">{r.points}</b>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {legend && (
        <p className="season-legend">
          {tie
            ? tr('Level on points? Sets decide it, then games. Still level, you share it.')
            : tr('A tall mark is a win, a low one is a loss, a ring is still to play.')}
        </p>
      )}
      {action}
    </section>
  )
}
