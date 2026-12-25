import { PollPreview } from './FindGame'
import { openWindows } from '../shared/windows'
import { PlayerLink } from './PlayerLink'
import { CalendarCheck, CalendarDays, Check, X } from 'lucide-react'
import { useClub } from './context'
import { Stack, Share } from './ui'
import { tr, languageQuery } from './language'
import { active, pretty, type Poll } from './display'
import { openPolls } from '../shared/schedule'
import { courtHours, YourTime } from './TimeZone'

export function Proposal({ p }: { p: Poll }) {
  const { decide, me, g, busy, go, move, admin, base, demo } = useClub()
  const yes = active(g)
    .filter((x) => p.votes[x.id] === true)
    .map((x) => x.id)
  const title = pretty(p.day, true) + ' ' + p.day.slice(0, 4) + ' · ' + courtHours(p)
  const label = tr('Who’s free?')
  const message = [
    label,
    title,
    p.venue,
    tr('This asks who’s free. Nobody is booked in and rotation stays the same.'),
  ]
  if (!demo) message.push(location.origin + '/' + languageQuery() + '#' + base + '/matches')
  return (
    <section className="card stack proposal">
      <div className="side-by">
        <span className="flag">{tr('Availability check')}</span>
        <small>
          <PlayerLink id={p.by} />
        </small>
      </div>
      <h2>
        <CalendarDays />
        {title}
      </h2>
      <YourTime b={p} />
      <p>
        {p.venue} · {tr('No court booked yet')}
      </p>
      <div className="flex">
        {!!yes.length && <Stack profiles g={g} list={yes} limit={6} />}
        <b>{tr('{0} available', yes.length)}</b>
      </div>
      <div className="button-row">
        {[true, false].map((v) => (
          <button
            type="button"
            key={String(v)}
            aria-pressed={p.votes[me] === v}
            disabled={busy}
            className={'btn ' + (p.votes[me] === v ? (v ? 'primary' : 'negative') : 'ghost')}
            onClick={() =>
              move({ type: 'vote', poll: p.id, yes: v }, v ? tr('I’m free') : tr('Marked unavailable'))
            }
          >
            {v ? <Check /> : <X />}
            {v ? tr('I’m free') : tr('Can’t play')}
          </button>
        ))}
        <Share label={tr('Share')} text={message.join('\n')} />
      </div>
      {(admin || me === p.by) && (
        <div className="button-row">
          <button className="btn soft compact" onClick={() => go('poll/' + p.id)}>
            <CalendarCheck />
            {tr('Add booking')}
          </button>
          <button
            className="plain"
            disabled={busy}
            onClick={async () => {
              if (await decide(tr('Close poll'), tr('Close this availability check?')))
                void move({ type: 'closePoll', poll: p.id })
            }}
          >
            {tr('Close')}
          </button>
        </div>
      )}
    </section>
  )
}
export function Availability({ first = false }: { first?: boolean }) {
  const { g, now, go, me } = useClub()
  const list = [
    ...openWindows(g, now).sort((a, b) => Number(!!a.votes[me]) - Number(!!b.votes[me])),
    ...openPolls(g, now),
  ]
  if (!list.length) return null
  return (
    <div className="stack proposals">
      {(first ? list.slice(0, 1) : list).map((p) =>
        'from' in p ? <PollPreview key={p.id} p={p} /> : <Proposal key={p.id} p={p} />,
      )}
      {first && list.length > 1 && (
        <button className="plain" onClick={() => go('matches')}>
          {tr('View all')}
        </button>
      )}
    </div>
  )
}
