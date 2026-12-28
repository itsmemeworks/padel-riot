import { quantity } from './quantities'
import { useMemo, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { UserPlus, SlidersHorizontal, Palette, ChevronRight, Volume2 } from 'lucide-react'
import { targets, type Stats } from '../shared/stats'
import { useClub } from './context'
import { player, name, type Player, pretty } from './display'
import { tr, locale } from './language'
import { useWidth } from './useWidth'
import { Avatar, FormDots } from './ui'
import { AdminMark } from './PlayerLink'
import { squadTurf } from './style-lab'
import { NightCourt } from './NightCourt'
import { NightSheet } from './NightSheet'
import { avatarTint } from './design'
import { cardForm, squadPhoto, teammates, type Picture } from './squad-picture'
import './squad.css'

function bars(r: Stats) {
  return r.form.length ? (
    <span className="club-bars" aria-hidden>
      {r.form.map((f, i) => (
        <i key={i} data-result={f} />
      ))}
    </span>
  ) : undefined
}
function readRow(p: Player, r: Stats, owner: string, me: string) {
  return (
    [p.courtName ?? p.name, p.id === owner ? tr('Organiser') : '', p.id === me ? tr('You') : '']
      .filter(Boolean)
      .join(' · ') +
    (r.form.length ? tr(' · Last {0} · {1}', r.form.length, r.form.map((x) => tr(x)).join(' ')) : '')
  )
}
function arrow(e: KeyboardEvent<HTMLDivElement>) {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  const back = ['ArrowUp', 'ArrowLeft'].includes(e.key)
  if (!back && !['ArrowDown', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
  const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-seat]'))
  const i = buttons.findIndex((b) => b === e.target)
  if (i < 0) return
  e.preventDefault()
  buttons[
    e.key === 'Home'
      ? 0
      : e.key === 'End'
        ? buttons.length - 1
        : (i + buttons.length + (back ? -1 : 1)) % buttons.length
  ]?.focus()
}

function Photo({ photo, chosen, pick }: { photo: Picture; chosen?: string; pick: (p: Player) => void }) {
  const { g, me, dark } = useClub(),
    wide = useWidth(1080),
    single = !useWidth(768)
  const [more, show] = useState(8)
  const first = photo.line.slice(0, 10),
    others = photo.line.slice(10)
  const seat = (p: Player) => ({
    'data-seat': p.id,
    'data-over': false,
    'aria-label': readRow(p, photo.rows.get(p.id)!, g.owner, me),
    'aria-pressed': chosen === p.id,
  })
  return (
    <div onKeyDown={arrow} className="group-line">
      <div className="club-photo">
        <NightCourt
          camera={wide ? 'corner' : 'tall'}
          moment="five"
          squad={squadTurf(g.style?.palette, dark)}
          players={first}
          scale={wide && first.length <= 8 ? 2 : 1.75}
          layout="photo"
          seat={seat}
          select={pick}
          badge={(p) => p.id !== chosen && bars(photo.rows.get(p.id)!)}
        />
      </div>
      {others.length > 0 && (
        <section className="club-extra">
          <div>
            <h2>{tr('And {0} more', others.length)}</h2>
            <small>{tr('Latest to play first')}</small>
          </div>
          <div className="club-grid">
            {others.slice(0, single ? more : undefined).map((p) => (
              <button type="button" key={p.id} {...seat(p)} onClick={() => pick(p)}>
                <Avatar p={p} decorative size={46} />
                <b>{name(g, p.id)}</b>
                {bars(photo.rows.get(p.id)!)}
              </button>
            ))}
          </div>
          {single && more < others.length && (
            <button type="button" className="btn soft" onClick={() => show((n) => n + 8)}>
              {more + 8 >= others.length ? tr('Show everyone') : tr('Show more')}
            </button>
          )}
        </section>
      )}
    </div>
  )
}

function Chart({ r }: { r: Stats }) {
  const values = cardForm(r)
  const path = values.map((w, i) => [3 + (194 * i) / (values.length - 1), 46 - w * 42])
  const last = path.at(-1)!
  return (
    <figure className="club-graph">
      <figcaption>
        {tr('Win rate')}
        <b>{r.rate}%</b>
      </figcaption>
      <svg viewBox="0 0 200 50" aria-hidden>
        <polyline
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinejoin="round"
          fill="none"
          points={path.map(([x, y]) => x + ',' + y).join(' ')}
        />
        <circle cx={last[0]} cy={last[1]} r="3" fill="currentColor" />
      </svg>
    </figure>
  )
}

function sharedGames(together: Stats, against: Stats) {
  if (!against.total) return tr('Together') + ' ' + tr('{0} of {1}', together.wins, together.total)
  if (!together.total) return tr('Head-to-head') + ' ' + against.wins + '–' + against.losses
  return tr(
    '{0} of {1} together, {2}–{3} against',
    together.wins,
    together.total,
    against.wins,
    against.losses,
  )
}

function Card({
  p,
  photo,
  pick,
  pane,
}: {
  p: Player
  photo: Picture
  pick: (p: Player) => void
  pane: boolean
}) {
  const { g, me, go, move, busy } = useClub()
  const id = p.id,
    self = id === me,
    a = name(g, id)
  const blocked = player(g, me)?.blocked?.includes(id)
  const r = photo.rows.get(id)!
  const { best, good, hard, withMe, againstMe } = useMemo(() => teammates(photo, p, me), [photo, p, me])
  const why = !r.total
    ? tr('No matches yet. Unbeaten.')
    : photo.leaders.has(id)
      ? photo.leaders.size > 1
        ? tr('{0} share the lead.', photo.leaders.size)
        : tr('Top of the table. Will bring it up.')
      : r.streak >= 3
        ? tr('{0} wins on the bounce.', r.streak)
        : photo.rest?.id === id && photo.rest.run > 1
          ? tr('{0} since a rest. Due a sit-down.', photo.rest.run)
          : best && best.r.wins > best.r.losses
            ? quantity(
                '{0} wins from {1} with {2}. Ask for {2}.',
                best.r.wins,
                best.r.total,
                name(g, best.p.id),
              )
            : photo.next && photo.next.answers[id] === undefined
              ? tr('Hasn’t replied about {0}. Still.', pretty(photo.next.day))
              : r.total < 5
                ? tr('Early days.')
                : tr('{0} matches played', r.total)
  const fact = (title: string, t: typeof best, score: string) => (
    <button type="button" className="club-fact" onClick={() => pick(t.p)}>
      <Avatar p={t.p} size={38} decorative />
      <span>
        <small>{title}</small>
        {name(g, t.p.id)}
      </span>
      <strong>{score}</strong>
    </button>
  )
  const adminTag = <AdminMark id={p.id} />
  if (blocked)
    return (
      <article className="club-blocked night-panel">
        <Avatar p={{ ...p, photo: undefined }} decorative size={84} />
        <h2>
          {a}
          {adminTag}
        </h2>
        <p>
          {tr(
            'You’ve blocked {0}. You don’t see each other’s photo, phrases, reactions or messages. {0} hasn’t been told.',
            a,
          )}
        </p>
        <small>{tr('You can still be drawn in the same match, and results still count.')}</small>
        <button
          type="button"
          disabled={busy}
          className="btn primary"
          onClick={() => void move({ type: 'block', blocked: false, player: id })}
        >
          {tr('Unblock {0}', a)}
        </button>
      </article>
    )
  return (
    <article
      className="club-person"
      style={{ '--paint': avatarTint(p.colour ?? p.avatar) } as CSSProperties}
    >
      <div className="club-portrait">
        <Avatar p={p} size={96} decorative />
        {(p.alias || p.phrases?.[0]) && <b>{p.alias || p.phrases?.[0]}</b>}
      </div>
      <div>
        <h2>{a}</h2>
        <b className="club-identity">
          {p.name} {adminTag}
          {self && ' · ' + tr('You')}
        </b>
        <p>{why}</p>
      </div>
      {r.total ? (
        <>
          <div className="club-tally">
            <div className="club-victories">
              <strong>{r.wins}</strong> {tr(r.wins === 1 ? 'win from {0}' : 'wins from {0}', r.total)}
            </div>
            <FormDots values={r.form} />
          </div>
          {r.total < 5 && why !== tr('Early days.') && <small>{tr('Early days.')}</small>}
          {(best || good || hard) && (
            <div className="club-ties">
              {best && fact(tr('Best with'), best, tr('{0} of {1}', best.r.wins, best.r.total))}
              {good && fact(tr('Likes playing'), good, good.r.wins + '–' + good.r.losses)}
              {hard && fact(tr('Would rather not play'), hard, hard.r.wins + '–' + hard.r.losses)}
            </div>
          )}
          {withMe && againstMe && !!(withMe.total + againstMe.total) && (
            <div className="club-about">
              <b>{tr('You two')}</b>
              <small>{sharedGames(withMe, againstMe)}</small>
            </div>
          )}
          {pane && r.total >= 5 && <Chart r={r} />}
        </>
      ) : (
        <small>
          {tr('The numbers start with the first result, and stay marked as early until there are five.')}
        </small>
      )}
      <button type="button" className="btn club-season" onClick={() => go('player/' + p.id)}>
        {self ? tr('See your season') : tr('See {0}’s season', a)}
      </button>
      {self ? (
        <button type="button" className="club-more" onClick={() => go('account/profile')}>
          {tr('Edit your card')}
        </button>
      ) : (
        <button type="button" className="club-more" onClick={() => go('squad/safety/' + p.id)}>
          {tr('Block or report {0}', a)}
        </button>
      )}
    </article>
  )
}

function Row({
  icon,
  title,
  detail,
  path,
  count,
}: {
  icon: ReactNode
  title: string
  detail?: string
  path: string
  count?: number
}) {
  const { go } = useClub()
  return (
    <button type="button" className="night-row club-job" onClick={() => go(path)}>
      {icon}
      <span className="grow">
        <b>{title}</b>
        {detail && <small>{detail}</small>}
      </span>
      {!!count && <span className="club-pending">{count}</span>}
      <ChevronRight size={18} />
    </button>
  )
}

export function Squad() {
  const { g, go, me, board, now, games, admin, path, back, sound } = useClub()
  const photo = useMemo(() => squadPhoto(g, games, now), [g, games, now])
  const badges = useMemo(() => targets(g, me, now), [g, me, now])
  const pane = useWidth(768)
  const id = path.split('/')[1],
    shown = photo.line.find((p) => p.id === id)
  const selected =
    shown ??
    (pane
      ? (photo.line.find((p) => p.id !== me && !player(g, me)?.blocked?.includes(p.id)) ?? photo.line[0])
      : undefined)
  const size = photo.line.length
  const opening = games.at(-1)
  const wait = board.pending[0]
  const rest = photo.rest && player(g, photo.rest.id)
  const pick = (p: Player) => {
    if (p.id !== id) go('squad/' + p.id)
  }
  const heading =
    size === 1
      ? tr('Just you, so far.')
      : size === 8
        ? tr('Eight of you. One court.')
        : size === 10
          ? tr('Ten of you. One court.')
          : size === 24
            ? tr('Twenty-four of you. One court.')
            : tr('{0} of you. One court.', size)
  const invite = admin && (!g.settings.capacity || size < g.settings.capacity)
  const picture = selected && (
    <Card key={selected.id} p={selected} photo={photo} pick={pick} pane={pane} />
  )
  const call = invite && (
    <button type="button" className="btn primary club-invite" onClick={() => go('invite')}>
      <UserPlus size={21} />
      {tr('Invite someone')}
    </button>
  )
  const unanswered = board.pending.length + (g.concerns?.length ?? 0)
  return (
    <div className="club-squad">
      <div className="club-canvas">
        <div className="group-intro">
          <div>
            <h1>{heading}</h1>
            <p>
              {opening
                ? tr(
                    '{0}, since {1}. Press someone to see what they’re like.',
                    g.name,
                    new Intl.DateTimeFormat(locale(), { month: 'long' }).format(
                      new Date(opening.day + 'T12:00:00'),
                    ),
                  )
                : tr('Press someone to see what they’re like.')}
            </p>
          </div>
          {call}
        </div>
        <Photo photo={photo} chosen={pane ? selected?.id : undefined} pick={pick} />
        <div className="club-links">
          {call}
          <div className="night-panel flush">
            {admin ? (
              <>
                {wait && (
                  <Row
                    icon={<span className="club-knock">{Array.from(wait.name)[0]}</span>}
                    title={tr('{0}’s waiting to be let in', wait.name)}
                    path="requests"
                  />
                )}
                <Row
                  icon={<SlidersHorizontal />}
                  title={tr('Run the squad')}
                  detail={tr('Members, court and chat')}
                  path="admin"
                  count={unanswered}
                />
                <Row
                  icon={<Palette />}
                  title={tr('Squad style')}
                  detail={tr('Colours, badge, banter, sounds')}
                  path="style"
                />
              </>
            ) : (
              <>
                <Row
                  icon={<Avatar p={player(g, g.owner)} size={42} decorative />}
                  title={tr('{0} runs this', name(g, g.owner))}
                  detail={tr('Ask {0} to invite someone or change the court', name(g, g.owner))}
                  path={'squad/' + g.owner}
                />
                <Row
                  icon={<Volume2 />}
                  title={tr('Squad sounds')}
                  detail={sound ? tr('On') : tr('Off on this device')}
                  path="account/sound"
                />
              </>
            )}
          </div>
          <div className="club-highlights">
            {rest && photo.rest && (
              <div className="night-panel flush">
                <Row
                  icon={<Avatar p={rest} size={42} decorative />}
                  title={tr('{0}’s next to sit out', name(g, rest.id))}
                  detail={tr('{0} since a rest', photo.rest.run)}
                  path="squad/rotation"
                />
              </div>
            )}
            <div className="club-tiles">
              <button type="button" onClick={() => go('wrapped')}>
                <b>{tr('Wrapped')}</b>
                <small>{tr('Share the month or the year')}</small>
              </button>
              <button type="button" onClick={() => go('achievements/' + me)}>
                <b>{tr('Badges')}</b>
                <small>
                  {tr('{0} of {1} found', badges.filter((t) => t.earned).length, badges.length)}
                </small>
              </button>
            </div>
          </div>
        </div>
      </div>
      {pane ? (
        <aside aria-live="polite" className="club-support">
          {picture}
        </aside>
      ) : (
        shown && (
          <NightSheet title={shown.name} kind="person-card" close={back}>
            {picture}
          </NightSheet>
        )
      )}
    </div>
  )
}
