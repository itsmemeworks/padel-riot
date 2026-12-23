import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, Flag, Play, RotateCcw, Trophy, UserRoundPlus, Users, Zap } from 'lucide-react'
import { active, name, type ID } from './display'
import { useClub } from './context'
import { tr, phrase } from './language'
import { PlayerLink } from './PlayerLink'
import { Burst, Meter, Tabs, useReducedMotion } from './ui'
import { cupSample } from './cupSample'

export function CupOrganiser({ launch = false }: { launch?: boolean }) {
  const { g, admin, demo, go } = useClub()
  const needed = Math.max(0, 4 - active(g).length)
  return (
    <section className="card cup-official">
      <div className="cup-official-name">
        <PlayerLink
          id={g.owner}
          size={44}
          showForm
          caption={tr('Organiser') + (admin ? ' ' + tr('· You') : '')}
        >
          {!admin ? tr('{0} starts and ends the season.', name(g, g.owner)) : undefined}
        </PlayerLink>
      </div>
      {admin && <p>{tr('You start and end the season.')}</p>}
      {launch && needed > 0 && (
        <div className="cup-spaces">
          <Users aria-hidden="true" />
          <div>
            <b>{needed === 1 ? tr('1 more player needed') : tr('{0} more players needed', needed)}</b>
            <small>{tr('Four players can start a Cup. Everyone in the squad gets a place.')}</small>
          </div>
        </div>
      )}
      {launch && admin && needed > 0 && (
        <button className="btn primary" onClick={() => go('invite')}>
          <UserRoundPlus />
          {tr('Invite players')}
        </button>
      )}
      {launch && !admin && demo && (
        <button className="btn soft" onClick={() => demo('switch', g.owner)}>
          {tr('Try as organiser')}
        </button>
      )}
    </section>
  )
}

// Animate actual rank changes, keeping the buttons mounted for keyboard users.
function useMovingRows(changes: string, quiet: boolean) {
  const body = useRef<HTMLTableSectionElement>(null)
  const previous = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    const rows = body.current
    if (!rows) return
    const positions = new Map<string, number>()
    for (const row of rows.rows) {
      const key = row.dataset.player!
      const prior = previous.current.get(key)
      positions.set(key, row.offsetTop)
      if (!quiet && prior !== undefined && prior !== row.offsetTop && row.animate) {
        row.animate(
          [{ transform: `translateY(${prior - row.offsetTop}px)` }, { transform: 'translateY(0)' }],
          { duration: 360, easing: 'cubic-bezier(.22,.8,.22,1)' },
        )
      }
    }
    previous.current = positions
    return () => {
      for (const row of rows.rows) row.getAnimations?.().forEach((a) => a.cancel())
    }
  }, [changes, quiet])
  return body
}

export function CupPreview() {
  const { g, quiet } = useClub()
  const [cupPreview, setCupPreview] = useState({
    format: 'mini' as 'mini' | 'full',
    played: 2,
    all: false,
  })
  const { format, all } = cupPreview
  const { rows, leaders, played, total, quota, last, winner, guests, earned } = cupSample(
    active(g).map((p) => p.id),
    format,
    cupPreview.played,
  )
  const end = played === total
  const show = (id: ID, face = false) =>
    guests.has(id) ? (
      <span className="cup-space">
        {face && (
          <span aria-hidden="true">
            <UserRoundPlus size={15} />
          </span>
        )}
        {tr('Open spot {0}', guests.get(id)!)}
      </span>
    ) : (
      <PlayerLink id={id} size={face ? 30 : 0} />
    )
  const page = (played: number) => setCupPreview({ ...cupPreview, played })
  const stateKey = format + played + ':' + rows.map((r) => r.id).join(',')
  const reduced = useReducedMotion()
  const table = useMovingRows(stateKey, quiet || reduced)
  return (
    <section className="card cup-preview" aria-label={tr('Cup preview')}>
      <div className="cup-preview-head">
        <h2>
          <Zap />
          {tr('Cup preview')}
        </h2>
        <Tabs
          label={tr('Preview format')}
          value={format}
          options={[
            ['mini', tr('Mini Cup')],
            ['full', tr('Full Cup')],
          ]}
          onChange={(format) => {
            if (format !== cupPreview.format) setCupPreview({ ...cupPreview, format, played: 2 })
          }}
        />
      </div>
      <p className="explain">{tr('Sample scores only. Your stats stay the same.')}</p>
      <div className="cup-progress" role="status" aria-atomic="true">
        <strong>{phrase('Match {0} of {1}', played, total)}</strong>
        <span>{phrase('{0} matches each', quota)}</span>
        <Meter value={played / total} />
      </div>
      <div className="cup-score">
        {[0, 1].map((side) => (
          <div key={side} className={winner === side ? 'winner' : ''}>
            <b>
              {show(last.slots[2 * side])} <span>&amp;</span> {show(last.slots[2 * side + 1])}
            </b>
            <span className="cup-sets" key={played}>
              {last.score!.sets.map((set, n) => (
                <span key={n} className={set[side] > set[1 - side] ? 'won' : ''}>
                  {set[side]}
                </span>
              ))}
            </span>
          </div>
        ))}
      </div>
      <div className="cup-actions">
        <button
          className="icon-btn"
          aria-label={tr('Previous')}
          title={tr('Previous')}
          disabled={played === 1}
          onClick={() => page(played - 1)}
        >
          <ChevronLeft />
        </button>
        <button className="btn primary" onClick={() => page(end ? 1 : played + 1)}>
          {end ? <RotateCcw /> : <Play fill="currentColor" />}
          {end ? tr('Replay') : tr('Next match')}
        </button>
        <button className="btn soft" disabled={end} onClick={() => page(total)}>
          <Flag />
          {tr('Final table')}
        </button>
      </div>
      <div className="cup-chart">
        {end && !quiet && !reduced && <Burst count={18} />}
        {end && (
          <div role="status" className="cup-celebration">
            <Trophy aria-hidden="true" />
            <b>
              {phrase(
                leaders.length === 1 ? '{0} wins the Cup!' : '{0} share the Cup!',
                leaders.map((id, i) => (
                  <Fragment key={id}>
                    {i > 0 && ', '}
                    {show(id)}
                  </Fragment>
                )),
              )}
            </b>
          </div>
        )}
        <table>
          <caption>{end ? tr('Final table') : tr('Standings')}</caption>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">{tr('Player')}</th>
              <th scope="col" title={tr('Played')}>
                {tr('P')}
              </th>
              <th scope="col" title={tr('Won')}>
                {tr('W')}
              </th>
              <th scope="col" title={tr('Set difference')}>
                ±
              </th>
              <th scope="col">{tr('Pts')}</th>
            </tr>
          </thead>
          <tbody ref={table}>
            {rows.slice(0, all ? undefined : 6).map((row, i) => {
              const lead = leaders.includes(row.id)
              const gain = earned(row.id)
              return (
                <tr key={row.id} data-player={row.id} className={lead ? 'leading' : ''}>
                  <td>
                    {lead ? (
                      <Trophy size={16} aria-label={end ? tr('Champion') : tr('Leader')} />
                    ) : (
                      i + 1
                    )}
                  </td>
                  <th scope="row">{show(row.id, true)}</th>
                  <td>{row.total}</td>
                  <td>{row.wins}</td>
                  <td>
                    {row.setDiff > 0 && '+'}
                    {row.setDiff}
                  </td>
                  <td>
                    <span key={played}>
                      {gain > 0 && <small>+{gain}</small>}
                      <b>{row.points}</b>
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {rows.length > 6 && (
        <button
          className="plain"
          aria-expanded={all}
          onClick={() => setCupPreview({ ...cupPreview, all: !all })}
        >
          {all ? tr('Show less') : tr('All players')}
        </button>
      )}
      <small className="cup-note">
        {tr(
          'Win 3 pts · Draw 1 pt. Ties use set difference, then game difference. Still level? Share the title.',
        )}
      </small>
    </section>
  )
}
