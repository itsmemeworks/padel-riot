import { useRef, useState, type KeyboardEvent } from 'react'
import {
  Bell,
  CalendarSearch,
  CheckCheck,
  ChevronRight,
  Settings,
  ShieldCheck,
  Shuffle,
  Trophy,
  UserRoundPlus,
  X,
} from 'lucide-react'
import { useClub } from './context'
import { Page } from './Club'
import { ConfirmRequests } from './SquadAccess'
import {
  courtLabel,
  noticeText,
  pretty,
  startLabel,
  type Game,
  type Group,
  type Notice,
} from './display'
import { useWidth } from './useWidth'
import { locale, tr } from './language'
import { letters, ticketAction, type NightMail, type NeedsReturn } from './inbox-data'
import { CourtScene, useNight } from './NightHero'
import { NightCourt } from './NightCourt'
import { unopened } from './matchReveal'
import { Stack } from './ui'
import { YourTime } from './TimeZone'
import './inbox.css'

// “read” on the server always covers the whole inbox. Never send it for
// a single ticket. Keep a bounded list of what this viewer actually opened.
export function useOpened(g: Group, me: string) {
  const scope = g.id + ':' + me
  const [state, save] = useState<{ scope: string; ids: Set<string> }>()
  const ids = scope === state?.scope ? state.ids : new Set<string>()
  const fresh = (n: Notice) => !n.read.includes(me) && !ids.has(n.id)
  const mark = (updates: Notice[]) =>
    save((previous) => {
      const visible = new Set(g.notices.map((n) => n.id))
      const ids = new Set<string>()
      if (previous?.scope === scope) for (const id of previous.ids) if (visible.has(id)) ids.add(id)
      for (const n of updates) ids.add(n.id)
      return { scope, ids }
    })
  return { fresh, mark }
}
function Unread() {
  return <i className="mail-unread" role="img" aria-label={tr('Unread')} />
}
function posted(n: Pick<Notice, 'at'>) {
  return new Date(n.at).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' })
}
function PendingReport({
  report,
  notice,
}: {
  report: NonNullable<Group['concerns']>[number]
  notice?: Notice
}) {
  const { go, shelf } = useClub()
  return (
    <button
      className="notice mail-info"
      onClick={() => {
        if (notice) shelf.mark([notice])
        go('admin/reports/' + (report.game ?? 'player') + '/' + report.id)
      }}
    >
      <ShieldCheck aria-hidden />
      <span>
        <b>{tr('Report for review')}</b>
        {report.kind === 'message' && <span>{tr('Review message')}</span>}
        <small>{posted(report)}</small>
      </span>
      {notice && shelf.fresh(notice) && <Unread />}
      <ChevronRight aria-hidden />
    </button>
  )
}
function SquadInfo({ n }: { n: Notice }) {
  const { admin, go, shelf, board } = useClub()
  const Icon =
    n.windowId || n.title === 'Availability check'
      ? CalendarSearch
      : n.title === 'Join request'
        ? UserRoundPlus
        : n.title === 'Admin handover' || n.title === 'A new device joined'
          ? ShieldCheck
          : n.cup || n.title === 'Season closed' || n.copy?.title?.key === '{0} is on!'
            ? Trophy
            : Bell
  const link = n.cup
    ? 'cups/' + n.cup + '/champions'
    : n.windowId
      ? 'find/' + n.windowId
      : n.title === 'Availability check'
        ? 'matches'
        : n.title === 'Join request' && admin
          ? 'requests'
          : n.title === 'Admin handover' && (admin || board.handover)
            ? 'admin/handover'
            : n.title === 'A new device joined'
              ? 'account/devices'
              : Icon === Trophy
                ? 'cups'
                : ''
  const content = (
    <>
      <Icon aria-hidden />
      <span>
        <b>{noticeText(n, 'title')}</b>
        {n.body && <span>{noticeText(n, 'body')}</span>}
        <small>{posted(n)}</small>
      </span>
      {shelf.fresh(n) && <Unread />}
      {link && <ChevronRight aria-hidden />}
    </>
  )
  return link ? (
    <button
      className="notice mail-info"
      onClick={() => {
        shelf.mark([n])
        go(link)
      }}
    >
      {content}
    </button>
  ) : (
    <div className="notice mail-info">{content}</div>
  )
}
function actionFor(task: NeedsReturn, id: string) {
  const match = 'match/' + id
  switch (task) {
    case 'agree':
      return [tr('Review the score'), match + '/score']
    case 'score':
      return [tr('Add the score'), match + '/score']
    case 'lineup':
      return [tr('Who played?'), match]
    case 'swap':
      return [tr('Confirm substitution'), match + '/reserve']
    case 'reserve':
      return [tr('Open spot'), match + '/reserve']
    case 'rest':
      return [tr('Pick who sits out'), match + '/pick']
    case 'four':
      return [tr('Pick the four'), match + '/pick']
    case 'eight':
      return [tr('Pick the eight'), match + '/pick']
    case 'teams':
      return [tr('Sort the teams'), match + '/pick']
    case 'answer':
      return [tr('Can you play?'), match]
    default:
      return [tr('Open the match'), match]
  }
}
type Card = NightMail & { match: Game }
function TicketView({
  mail,
  wide,
  selected,
  focus,
  detail = false,
}: {
  mail: Card
  wide: boolean
  selected?: boolean
  focus?: () => void
  detail?: boolean
}) {
  const { go, shelf, me, g, now } = useClub()
  const { match: m, updates } = mail
  const { people, moment, headline, closed } = useNight(m)
  const fresh = updates.some(shelf.fresh)
  const task = ticketAction(g, m, me, now)
  const sealed = unopened(m, me, now)
  // Older hosts sent all four names in the rotation announcement. The
  // same saved notice may still be here after a redraw or a team pick.
  const body = (n: Notice) => {
    if (sealed && (n.title === 'The four are locked' || n.copy?.body?.key === '{0} are on court.'))
      return tr('Watch the line-up reveal.')
    if (sealed && n.title === 'You’re playing!' && (!n.copy?.body || n.copy.body.key === '{0} vs {1}'))
      return tr('Watch the draw')
    return noticeText(n, 'body')
  }
  const chat =
    g.settings.chat && (updates[0].chatBy || updates[0].copy?.title?.key === '{0} in match chat')
  const [act, route] = sealed
    ? [tr('Watch the draw'), 'match/' + m.id]
    : task === 'open' && chat
      ? [tr('Match chat'), 'chat/' + m.id]
      : actionFor(task, m.id)
  const open = () => {
    shelf.mark(updates)
    go(route)
  }
  const draw = task === 'rest' || task === 'four' || task === 'eight' || task === 'teams'
  const tile = closed
    ? 'closed'
    : moment === 'five'
      ? 'pink'
      : moment === 'teams' || moment === 'court'
        ? 'violet'
        : moment === 'agree' || moment === 'loss'
          ? 'lime'
          : 'lilac'
  const facts = [m.venue, courtLabel(g, m), startLabel(m)].filter(Boolean).join(', ')
  if (detail)
    return (
      <aside className="mail-night" aria-label={pretty(m.day)}>
        <div>
          <h2 className="night-title">{headline}</h2>
          <p>{facts}</p>
        </div>
        <CourtScene m={m} />
        <ol className="settings-box mail-story">
          {updates.map((n) => (
            <li key={n.id} className="mail-info">
              <Bell aria-hidden />
              <span>
                <b>{noticeText(n, 'title')}</b>
                {n.body && <span>{body(n)}</span>}
                <small>{posted(n)}</small>
              </span>
              {shelf.fresh(n) && <Unread />}
            </li>
          ))}
        </ol>
        <button className="btn tall primary" onClick={open}>
          {draw && <Shuffle />}
          {act}
        </button>
      </aside>
    )
  const latest = updates[0]
  const line = noticeText(latest, 'title')
  const rest = updates.length - 1
  return (
    <article className={'night-ticket-row mail-ticket t-' + tile} data-picked={selected || undefined}>
      <button
        type="button"
        className="ticket-top"
        data-ticket={m.id}
        onFocus={focus}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') focus?.()
        }}
        onClick={open}
      >
        <span className="mail-date">
          <strong>{pretty(m.day, true)}</strong>
          <b>{startLabel(m)}</b>
        </span>
        {moment === 'five' && (
          <span className="mail-count">{tr('{0} in', people.filter(Boolean).length)}</span>
        )}
        {fresh && <Unread />}
      </button>
      <div className="mail-brief">
        <div>
          <b>{headline}</b>
          <YourTime b={m} />
        </div>
        <Stack g={g} list={people.flatMap((p) => (p ? [p.id] : []))} limit={6} size={32} />
      </div>
      {!wide && task !== 'open' && (
        <button className="mail-do" onClick={open}>
          {draw && <Shuffle />}
          {act}
        </button>
      )}
      <button
        className="mail-last"
        onClick={() => {
          shelf.mark(updates)
          go('match/' + m.id + '/details')
        }}
      >
        <span>
          <b>{line}</b>
          {rest === 0 && latest.body && <span>{body(latest)}</span>}
          <small>
            {rest === 0
              ? posted(latest)
              : rest === 1
                ? tr('And one more update since {0}', posted(updates[rest]))
                : tr('And {0} more updates since {1}', rest, posted(updates[rest]))}
          </small>
        </span>
        <ChevronRight aria-hidden />
      </button>
    </article>
  )
}
function Gone({ mail }: { mail: NightMail }) {
  const { shelf, toast, go } = useClub()
  const last = mail.updates[0]
  return (
    <button
      className="mail-info settings-box"
      data-ticket={mail.id}
      onClick={() => {
        shelf.mark(mail.updates)
        if (mail.match?.cancelled && !mail.match.score) go('match/' + mail.match.id)
        else toast(tr('No match to open.'))
      }}
    >
      <X aria-hidden />
      <span>
        <b>{mail.match?.cancelled ? tr('Cancelled') : tr('No match to open.')}</b>
        <span>{noticeText(last, 'title')}</span>
        <small>{noticeText(last, 'body') || posted(last)}</small>
      </span>
      {mail.updates.some(shelf.fresh) && <Unread />}
    </button>
  )
}
export function Inbox() {
  const { g, me, go, move, admin, board, busy, now, status } = useClub()
  const view = useWidth(1000)
  const [choice, pick] = useState('')
  const list = useRef<HTMLDivElement>(null)
  const requests = admin ? board.pending : []
  // The report itself is the task. It can outlive the notice list or arrive
  // from an older host which did not yet link that notice to a report.
  const reports = admin ? (g.concerns ?? []) : []
  const { nights, squad: notices } = letters(
    g,
    new Set(requests.flatMap((r) => (r.noticeId ? [r.noticeId] : []))),
  )
  const squad = notices.filter((n) => !n.report && n.title !== 'Report for review')
  const valid = (mail: NightMail): mail is Card => !!mail.match && !mail.match.cancelled
  const matches = nights.filter(valid)
  const active = matches.find((t) => t.id === choice) ?? matches[0]
  const wide = view && !!active
  const empty = nights.length + squad.length + requests.length + reports.length === 0
  const needs = (mail: NightMail) => valid(mail) && ticketAction(g, mail.match, me, now) !== 'open'
  const todo = reports.length + requests.length + nights.filter(needs).length
  const tickets = (urgent: boolean) =>
    nights
      .filter((x) => needs(x) === urgent)
      .map((mail) =>
        valid(mail) ? (
          <TicketView
            key={mail.id}
            mail={mail}
            wide={wide}
            selected={wide && active === mail}
            focus={wide ? () => pick(mail.id) : undefined}
          />
        ) : (
          <Gone key={mail.id} mail={mail} />
        ),
      )
  const unread = g.notices.some((n) => !n.read.includes(me))
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.metaKey || e.ctrlKey || !list.current) return
    const rows = Array.from(list.current.querySelectorAll<HTMLButtonElement>('button[data-ticket]'))
    const key = rows.indexOf(e.target as HTMLButtonElement)
    if (key < 0 || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? rows.length - 1
          : e.key === 'ArrowDown'
            ? Math.min(key + 1, rows.length - 1)
            : Math.max(key - 1, 0)
    e.preventDefault()
    rows[next]?.focus()
  }
  return (
    <Page
      title={tr('Inbox')}
      action={
        <div className="mail-tools">
          {!empty && (
            <button
              className="icon-btn"
              title={tr('Mark all read')}
              aria-label={tr('Mark all read')}
              disabled={!unread || busy || status === 'offline'}
              onClick={() => move({ type: 'read' }, tr('All caught up'))}
            >
              <CheckCheck />
            </button>
          )}
          <button
            className="icon-btn"
            title={tr('Alert settings')}
            aria-label={tr('Alert settings')}
            onClick={() => go('alerts')}
          >
            <Settings />
          </button>
        </div>
      }
    >
      {empty ? (
        <section className="mail-empty">
          <div>
            <h2 className="night-shout">{tr('Nothing yet. Enjoy it.')}</h2>
            <p>{tr('Bookings, replies and scores land here, one ticket for each night.')}</p>
            <button className="btn tall primary" onClick={() => go('find')}>
              <CalendarSearch />
              {tr('Find a night')}
            </button>
          </div>
          <NightCourt moment="find" players={[undefined, undefined, undefined, undefined]} scale={2.2} />
        </section>
      ) : (
        <div className={'mail-deck' + (wide ? ' twin-mail' : '')}>
          <div className="mail-feed" ref={list} onKeyDown={keys}>
            <div>
              <h2 className="night-title">
                {todo === 0
                  ? tr('Nothing needs you.')
                  : todo === 1
                    ? tr('One thing needs you.')
                    : todo === 2
                      ? tr('Two things need you.')
                      : tr('{0} things need you.', todo)}
              </h2>
              {!todo && <p>{tr('You’re up to date. Here’s what happened.')}</p>}
            </div>
            {!!reports.length && (
              <div className="settings-box">
                {reports.map((report) => (
                  <PendingReport
                    key={report.id}
                    report={report}
                    notice={notices.find((n) => n.report === report.id)}
                  />
                ))}
              </div>
            )}
            {tickets(true)}
            {!!requests.length && <ConfirmRequests mail />}
            {tickets(false)}
            {!!squad.length && (
              <section className="setting-series">
                <h2>{tr('The squad')}</h2>
                <div className="settings-box">
                  {squad.map((n) => (
                    <SquadInfo n={n} key={n.id} />
                  ))}
                </div>
              </section>
            )}
          </div>
          {wide && <TicketView mail={active} wide detail />}
        </div>
      )}
    </Page>
  )
}
