import { useCatchphrases } from './Catchphrases'
import { browserSubscription, alertSupport } from './browserAlerts'
import { problemText, locale, LanguagePicker, tr, phrase } from './language'
import { useState, type FormEvent, type ReactNode } from 'react'
import {
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  CircleUserRound,
  Database,
  CalendarRange,
  Download,
  FlaskConical,
  Info,
  KeyRound,
  Link2,
  MailPlus,
  Monitor,
  Palette,
  Play,
  RefreshCw,
  Settings2,
  Share2,
  ShieldCheck,
  Smartphone,
  Sun,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react'
import { active, player, name, ids, archiveSize } from './display.js'
import { currentCup } from '../shared/rotation.js'
import { MomentLink } from './MomentLink'
import { record, targets } from '../shared/stats.js'
import { exportCSV } from '../shared/csv.js'
import type { StoragePreview } from '../shared/protocol'
import { HostRelease } from './HostUpdate'
import { useClub } from './context'
import { deepUrl } from './api'
import { Avatar, FormDots, Select, Share, Toggle, download, isReduced } from './ui.js'
import { Page } from './Club'
import { FinishSetup, InvitesStep } from './Setup'
import { AdminMark, PlayerLink } from './PlayerLink'
import { ShareUsage, CloudTerms, stepView } from './Plan'
import { SettingsFields } from './SettingsFields'
import { cloud, liveEntry, standalone, sourceUrl } from './edition'
import { RotationBox } from './Home'
import { CupForm } from './Cups'
import { PhotoChoice } from './Photo'
import { thumbnail } from './thumbnail'
import { VoiceSettings } from './VoiceEditor'
import { ping, enableSound } from './Draw'
import { LinkBox, when } from './Devices'
export function Squad() {
  const { g, go, admin, me, games, now } = useClub()
  const list = active(g)
  const badges = targets(g, me, now)
  return (
    <Page
      title={g.name}
      subtitle={
        !g.settings.capacity ? (
          <>
            {tr('{0} players', list.length)} · {phrase('{0} · Organiser', <PlayerLink id={g.owner} />)}
          </>
        ) : (
          phrase(
            '{0} of {1} · Organised by {2}',
            list.length,
            g.settings.capacity,
            <PlayerLink id={g.owner} />,
          )
        )
      }
      back={false}
      action={
        admin ? (
          <button className="btn primary" onClick={() => go('admin')}>
            <Settings2 />
            {tr('Organiser panel')}
          </button>
        ) : (
          <button className="btn soft" onClick={() => go('settings')}>
            {tr('My account')}
          </button>
        )
      }
    >
      <div className="split">
        <section className="card">
          <div className="card-head">
            <h2>
              <Users />
              {tr('Your squad')}
            </h2>
            {admin && (
              <button className="plain" onClick={() => go('invite')}>
                <UserPlus />
                {tr('Invite')}
              </button>
            )}
          </div>
          {list.map((p) => (
            <button className="person-row touch" key={p.id} onClick={() => go('player/' + p.id)}>
              <Avatar p={p} size={41} />
              <b>
                {p.name}
                <AdminMark id={p.id} />
                {p.id === me ? ' ' + tr('· You') : ''}
                <small>{p.id === g.owner ? tr('Organiser') : p.alias || tr('Player')}</small>
              </b>
              <FormDots values={record(games, p.id).form} />
            </button>
          ))}
        </section>
        <RotationBox full />
        <MomentLink
          scene="wrapped"
          title={tr('Squad Wrapped')}
          detail={tr('Share the month or the year')}
          to="wrapped"
        />
        <MomentLink
          scene="badges"
          title={tr('Achievements')}
          detail={
            games.length
              ? tr('{0} / {1} badges', badges.filter((t) => t.earned).length, badges.length)
              : tr('Track your personal goals')
          }
          to={'achievements/' + me}
        />
      </div>
    </Page>
  )
}
export function ConfirmRequests() {
  const { board, send, busy, g } = useClub()
  const [chosen, put] = useState<Record<string, string>>({})
  const [processing, reading] = useState<Record<string, boolean>>({})
  if (!board.pending.length) return null
  return (
    <section className="card stack">
      <h2>
        <UserPlus />
        {tr('Join requests')}
      </h2>
      {board.pending.map((p) => (
        <div key={p.id} data-testid="join-request" className="choice-block stack join-request">
          <div className="side-by">
            <b>{tr('{0} wants in', p.name)}</b>
            <small>{phrase('Expires {0}', when(p.until))}</small>
          </div>
          <details className="join-check-code">
            <summary>{tr('Not sure it’s them?')}</summary>
            <p>{tr('Ask them for their four digits in a private chat. Only approve if they match.')}</p>
            <strong className="confirm-code">{p.code}</strong>
          </details>
          {p.hasPhoto && <small>{tr('Player photo ready')}</small>}
          {g.settings.photos && !p.hasPhoto && (
            <PhotoChoice
              person={{ id: p.id, name: p.name }}
              starter
              photo={chosen[p.id]}
              disabled={busy}
              change={(v) => put((a) => ({ ...a, [p.id]: v }))}
              loading={(v) => reading((a) => ({ ...a, [p.id]: v }))}
            />
          )}
          <div className="button-row">
            <button
              disabled={busy || processing[p.id]}
              className="btn primary"
              onClick={() =>
                send(
                  {
                    op: 'decide',
                    id: p.id,
                    accept: true,
                    photo: g.settings.photos ? chosen[p.id] || undefined : undefined,
                  },
                  tr('Approved {0}', p.name),
                )
              }
            >
              <Check />
              {tr('Approve')}
            </button>
            <button
              className="btn ghost"
              disabled={busy}
              onClick={() => send({ op: 'decide', id: p.id, accept: false }, tr('Request declined'))}
            >
              {tr('Decline')}
            </button>
          </div>
        </div>
      ))}
    </section>
  )
}
function StyleLink({ setup = false }: { setup?: boolean }) {
  const { go } = useClub()
  return (
    <button className="card style-link" onClick={() => go(setup ? 'style/kickoff' : 'style')}>
      <span>
        <Palette />
      </span>
      <span>
        <b>{tr('Squad style')}</b>
        <small>{tr('Badge, colours, banter and sounds')}</small>
      </span>
      <ChevronDown />
    </button>
  )
}
export function Kickoff({ feedback }: { feedback: ReactNode }) {
  const { g, me, base, status, board, move, busy, send } = useClub()
  const club = { name: g.name, admin: name(g, me), settings: g.settings }
  return (
    <InvitesStep
      busy={busy}
      club={club}
      base={'#' + base}
      more={
        <>
          {feedback}
          <ConfirmRequests />
          <FinishSetup
            club={club}
            busy={busy}
            save={async (settings) => {
              if (
                ((g.settings.photos && !settings.photos) || (g.settings.chat && !settings.chat)) &&
                !confirm(
                  tr(
                    'Turning off photos or chat permanently removes that content for the squad. Continue?',
                  ),
                )
              )
                return false
              return !!(await move({ type: 'prefs', name: g.name, settings }))
            }}
            usage={
              !cloud &&
              board.usageSharing !== undefined && (
                <ShareUsage
                  enabled={board.usageSharing}
                  disabled={busy}
                  change={(enabled) => {
                    void send({ op: 'reporting', enabled }, tr('Usage preference saved'))
                  }}
                />
              )
            }
          />
          <StyleLink setup />
        </>
      }
    >
      {status === 'offline' && (
        <div role="status" className="hint warn">
          {tr('Reconnecting. New requests may take a moment.')}
        </div>
      )}
      <LinkBox invite />
    </InvitesStep>
  )
}
export function Invite() {
  const { go } = useClub()
  return (
    <Page title={tr('Invite players')}>
      <div className="split">
        <div className="stack">
          <LinkBox invite />
          <ConfirmRequests />
        </div>
        <aside className="card stack">
          <h2>
            <ShieldCheck />
            {tr('How it works')}
          </h2>
          <p>
            {tr(
              'If the host restricts access, each player needs permission to open the site before they can use your invite.',
            )}
          </p>
          <p>
            {tr(
              'Approve friends here or in Notifications. If you’re unsure, check their code privately first.',
            )}
          </p>
          <p>
            {tr(
              'Already joined on another phone or laptop? Create your own one-use sign-in link instead.',
            )}
          </p>
          <button className="btn soft" onClick={() => go('devices')}>
            {tr('My devices')}
          </button>
        </aside>
      </div>
    </Page>
  )
}
function Order() {
  const { g, move, busy } = useClub(),
    [order, arrange] = useState(g.order)
  const shift = (i: number, n: number) => {
    const next = [...order]
    ;[next[i], next[n]] = [next[n], next[i]]
    arrange(next)
  }
  return (
    <section className="card stack">
      <h2>
        <RefreshCw />
        {tr('Starting order')}
      </h2>
      <p>
        {tr(
          'The first person rests first when availability and match history are tied. Real turns always take priority.',
        )}
      </p>
      <div>
        {order.map((id, i) => (
          <div key={id} className="person-row sort-row">
            <small>{i + 1}</small>
            <PlayerLink id={id} size={30} faceOnly />
            <b>
              <PlayerLink id={id} />
            </b>
            <button
              className="icon-btn"
              disabled={i === 0}
              aria-label={tr('Move {0} up', name(g, id))}
              onClick={() => shift(i, i - 1)}
            >
              <ChevronUp />
            </button>
            <button
              className="icon-btn"
              disabled={i === order.length - 1}
              aria-label={tr('Move {0} down', name(g, id))}
              onClick={() => shift(i, i + 1)}
            >
              <ChevronDown />
            </button>
          </div>
        ))}
      </div>
      <div className="button-row">
        <button className="btn soft" onClick={() => arrange(ids(g))}>
          {tr('Reset')}
        </button>
        <button
          className="btn primary"
          disabled={busy || order.join() === g.order.join()}
          onClick={() => move({ type: 'order', order }, tr('Starting order saved'))}
        >
          {tr('Save order')}
        </button>
      </div>
    </section>
  )
}
function fileSize(amount: number) {
  if (!amount) return '0 KB'
  if (amount < 1000) return '<1 KB'
  return amount < 1000000
    ? Math.round(amount / 1000).toLocaleString(locale()) + ' KB'
    : (amount / 1000000).toLocaleString(locale(), { maximumFractionDigits: 1 }) + ' MB'
}
function Retention() {
  const { g, board, send, busy } = useClub()
  const current = g.retainDays ?? 0
  const [days, setDays] = useState(String(current))
  const [summary, show] = useState<StoragePreview>()
  const options: [string, string][] = [
    ['0', tr('Keep all chats')],
    ['365', tr('Keep one year')],
    ['90', tr('Keep 90 days')],
  ]
  const pending =
    !!summary &&
    summary.revision === board.revision &&
    board.now <= summary.cutoff + Number(days) * 86400000 + 300000
  const prepare = async () => {
    const result = await send({ op: 'storage', days: Number(days) })
    show(result?.storage)
  }
  const apply = async () => {
    if (!pending) return
    await send({ op: 'storage', days: Number(days), apply: summary }, tr('Chat settings saved'))
    show(undefined)
  }
  return (
    <details>
      <summary>
        {tr('Chat retention')} · {options.find((o) => o[0] === String(current))?.[1]}
      </summary>
      <div className="stack retention-settings">
        <Select
          label={tr('Chat retention')}
          value={days}
          onChange={(x) => {
            setDays(x)
            show(undefined)
          }}
          options={options}
        />
        <small>
          {days === '0'
            ? tr('Keeps all remaining chats. Deleted chats cannot be restored.')
            : tr(
                'Removes entire chats for confirmed matches after this period without a new message. Checked now and daily when someone posts. Scores and draw records stay.',
              )}
        </small>
        {pending ? (
          <div className="stack hint warn">
            <b>
              {phrase('Chats marked for deletion · {0} ({1})', summary.count, fileSize(summary.bytes))}
            </b>
            {days !== '0' && <span>{tr('This permanently deletes the chats for everyone.')}</span>}
            <button
              className={days === '0' ? 'btn primary' : 'btn danger'}
              onClick={apply}
              disabled={busy}
            >
              {tr('Confirm chat settings')}
            </button>
            <button className="btn soft" disabled={busy} onClick={() => show(undefined)}>
              {tr('Cancel')}
            </button>
          </div>
        ) : (
          Number(days) !== current && (
            <>
              {summary && <small>{tr('Review the storage changes again.')}</small>}
              <button className="btn soft" onClick={prepare} disabled={busy}>
                {tr('Review changes')}
              </button>
            </>
          )
        )}
      </div>
    </details>
  )
}
function Storage() {
  const { board, g, go } = useClub()
  const cost = board.space
  if (!cost) return null
  const parts = [
    [tr('Matches'), cost.gameBytes],
    [tr('Draw records'), cost.receiptBytes],
    [tr('Match chat'), cost.chatBytes],
    [tr('Photos'), cost.photoBytes],
    [tr('Squad style'), cost.styleBytes ?? 0],
  ] as const
  const total = archiveSize(cost)
  const budget = board.archiveBudget
  const near = budget && total >= budget * 0.8
  return (
    <section className="card stack archive-storage">
      <div className="card-head">
        <h2>
          <Database /> {tr('Squad storage')}
        </h2>
        <strong>{fileSize(total)}</strong>
      </div>
      {budget && (
        <div className={near ? 'hint warn budget-warn' : 'side-by'}>
          <b>{phrase('{0}% of {1} allocated', Math.floor((100 * total) / budget), fileSize(budget))}</b>
          {near ? (
            <span>
              {phrase(
                '{0} Ask the host for more room. Scores and reviews can still be saved while the database has space.',
                total >= budget * 0.9
                  ? tr('Photo, chat and import space is limited.')
                  : tr('Getting close to the space reserved for matches.'),
              )}
            </span>
          ) : (
            <small>{tr('10% reserved for matches')}</small>
          )}
        </div>
      )}
      <div className="size-chart" aria-hidden="true">
        {parts.map(([label, n], i) => (
          <i key={label} data-part={i} style={{ width: (100 * n) / (total || 1) + '%' }} />
        ))}
      </div>
      <dl>
        {parts.map(([label, n], i) => (
          <div key={label}>
            <dt>
              <i data-part={i} />
              {label}
            </dt>
            <dd>{fileSize(n)}</dd>
          </div>
        ))}
      </dl>
      <small>
        {tr(
          'Sizes show saved data across every season. Your host’s database also stores account details and indexes. A CSV or backup leaves storage unchanged.',
        )}
      </small>
      {g.settings.chat && <Retention key={g.id + '-' + g.retainDays} />}
      {cloud && (
        <button className="btn soft" onClick={() => go('support/storage')}>
          {tr('Request more storage')}
        </button>
      )}
      <details>
        <summary>{tr('How can I make more room?')}</summary>
        <p>
          {tr(
            'Ask your host to increase storage first. Players can remove their own photos. Turning off chat or photos in Squad settings permanently clears that content for everyone. Results and draw records stay put.',
          )}
        </p>
      </details>
    </section>
  )
}
function Decade() {
  const { demo, g, go } = useClub()
  if (!demo) return null
  const added = g.games.some((m) => m.id.startsWith('decade-'))
  return (
    <section className="decade-preview stack">
      <h2>
        <CalendarRange /> {added ? tr('Ten years on court') : tr('Try a decade')}
      </h2>
      <p>
        {added
          ? tr('Ten years of evidence. Pick the year you remember being good.')
          : tr(
              'Add 944 earlier matches to the demo. Plenty of time to settle a rivalry. Or keep it going.',
            )}
      </p>
      <button className="btn soft" onClick={() => (added ? go('matches/results') : demo('decade'))}>
        {added ? tr('Browse by year') : tr('Add ten years of results')}
      </button>
    </section>
  )
}
import { Reports } from './Safety'

function Reconnect({ id }: { id: string }) {
  const { board, g, send, busy, now } = useClub()
  const [open, show] = useState(false)
  const [issued, keep] = useState<{ value: string; until: number }>()
  const until = board.reconnectUntil?.[id]
  const active = until && until > now ? until : undefined
  const url = active && issued?.until === active ? deepUrl(g.id, 'recovery', issued.value) : undefined
  const person = name(g, id)
  async function issue(cancel = false) {
    const result = await send(
      { op: 'reconnect', player: id, cancel },
      cancel ? tr('Link cancelled') : undefined,
    )
    if (result) {
      keep(result.reconnect)
      show(false)
    }
  }
  return (
    <>
      <button
        type="button"
        className="btn soft"
        aria-expanded={open || !!active}
        disabled={busy || !!active}
        onClick={() => show(!open)}
      >
        <KeyRound />
        {tr('Reconnect {0}', person)}
      </button>
      {(open || active) && (
        <div className="stack">
          <p>
            {phrase(
              'Send this only to {0}. It works once for 24 hours. Using it signs out their other devices and keeps their stats.',
              <PlayerLink id={id} />,
            )}
          </p>
          {active && <small>{phrase('Expires {0}. A new link replaces this one.', when(active))}</small>}
          {url ? (
            <Share key={url} copy text={url} label={tr('Copy link')} />
          ) : (
            <button type="button" className="btn primary" disabled={busy} onClick={() => issue()}>
              {tr('Create private link')}
            </button>
          )}
          {active ? (
            <button type="button" className="plain danger" disabled={busy} onClick={() => issue(true)}>
              {tr('Cancel link')}
            </button>
          ) : (
            <button type="button" className="plain" disabled={busy} onClick={() => show(false)}>
              {tr('Cancel')}
            </button>
          )}
        </div>
      )}
    </>
  )
}
export function Organiser() {
  const { board, g, me, now, go, busy, demo, send, move, games } = useClub()
  const [s, update] = useState(g.settings),
    [title, setTitle] = useState(g.name)
  const others = active(g).filter((p) => p.id !== me)
  const [chosen, pick] = useState(others[0]?.id || '')
  const [check, type] = useState('')
  const current = others.find((p) => p.id === chosen) || others[0]
  const c = currentCup(g, now)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (
      ((g.settings.photos && !s.photos) || (g.settings.chat && !s.chat)) &&
      !confirm(
        tr('Turning off photos or chat permanently removes that content for the squad. Continue?'),
      )
    )
      return
    await move({ type: 'prefs', name: title, settings: s }, tr('Squad settings saved'))
  }
  return (
    <Page
      title={tr('Organiser panel')}
      subtitle={g.name}
      action={
        <button className="btn primary" onClick={() => go('invite')}>
          <UserPlus />
          {tr('Invite')}
        </button>
      }
    >
      <div className="split">
        <div className="stack">
          <ConfirmRequests />
          <Reports />
          {demo && (
            <a href="#demo/setup" className="btn soft">
              <FlaskConical /> {tr('Try organiser setup')}
            </a>
          )}
          {!demo && cloud && (
            <section className="card stack">
              <h2>Padel Riot Cloud</h2>
              <p>
                <CloudTerms />
              </p>
              <a className="btn soft" href="/about.html" onClick={() => stepView('price')}>
                {tr('About the beta')}
              </a>
            </section>
          )}
          <StyleLink />
          <form className="card stack" onSubmit={submit}>
            <h2>
              <Settings2 />
              {tr('Squad settings')}
            </h2>
            <label>
              {tr('Squad name')}
              <input required maxLength={42} value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <SettingsFields settings={s} update={update} limit={cloud && !demo ? 0 : 16} />
            <Toggle on={s.history} onChange={(history) => update({ ...s, history })}>
              {tr('Let everyone add past results')}
              <small>
                {s.history
                  ? tr('All players can add and import history.')
                  : tr('Only you can add or import past results.')}
              </small>
            </Toggle>
            <button className="btn primary" disabled={busy}>
              {tr('Save settings')}
            </button>
          </form>
          {!demo && !cloud && board.usageSharing !== undefined && (
            <section className="card stack">
              <ShareUsage
                enabled={board.usageSharing}
                disabled={busy}
                change={(enabled) => {
                  void send({ op: 'reporting', enabled }, tr('Squad settings saved'))
                }}
              />
            </section>
          )}
          <section className="card stack">
            <h2>
              <Download />
              {tr('Match history')}
            </h2>
            <div className="archive-count">
              <strong>{games.length.toLocaleString(locale())}</strong>
              <span>
                {games.length === 1 ? tr('confirmed match') : tr('confirmed matches')}
                {games.length > 0 && (
                  <small>
                    {games.at(-1)!.day.substring(0, 4) === games[0].day.substring(0, 4)
                      ? games[0].day.substring(0, 4)
                      : games.at(-1)!.day.substring(0, 4) + ' – ' + games[0].day.substring(0, 4)}
                  </small>
                )}
              </span>
            </div>
            {!!games.length && (
              <button className="plain" onClick={() => go('matches/results')}>
                {tr('Browse results')}
              </button>
            )}
            <div className="button-row">
              <button className="btn soft" onClick={() => go('history')}>
                {tr('Add results')}
              </button>
              <button
                className="btn ghost"
                disabled={!games.length}
                onClick={() => download(exportCSV(g, games), 'confirmed-results.csv', 'text/csv')}
              >
                {tr('Export CSV')}
              </button>
            </div>
          </section>
          {demo ? <Decade /> : <Storage />}
          {!cloud && !demo && <HostRelease />}
          <Order key={g.order.join()} />
        </div>
        <aside className="stack">
          {c ? (
            <MomentLink scene="cup" title={c.title} detail={tr('View or manage season')} to="cups" />
          ) : (
            <CupForm />
          )}
          <section className="card stack">
            <h2>
              <Users />
              {tr('Manage members')}
            </h2>
            {current ? (
              <>
                <Select
                  label={tr('Manage member')}
                  value={current.id}
                  onChange={pick}
                  options={others.map((p) => [p.id, p.name])}
                />
                {!demo && <Reconnect key={current.id} id={current.id} />}
                {!demo &&
                  (board.handover ? (
                    <div className="stack">
                      <p>
                        {phrase(
                          '{0} can accept the organiser role until {1}.',
                          <PlayerLink id={board.handover.to} />,
                          when(board.handover.until),
                        )}
                      </p>
                      <button
                        className="btn soft"
                        onClick={() => send({ op: 'cancel', kind: 'handover' }, tr('Offer cancelled'))}
                      >
                        {tr('Cancel handover')}
                      </button>
                    </div>
                  ) : (
                    <button
                      className="btn soft"
                      disabled={busy}
                      onClick={() => {
                        if (
                          confirm(
                            tr(
                              'Offer the organiser role to {0}? If accepted, they control this squad and receive a fresh recovery link.',
                              current.name,
                            ),
                          )
                        )
                          void send({ op: 'transfer', player: current.id }, tr('Handover offered'))
                      }}
                    >
                      {tr('Offer organiser role')}
                    </button>
                  ))}
                <p>
                  {tr(
                    'Removing a player signs them out and frees a place. Their past scores stay in the squad.',
                  )}
                </p>
                <button
                  className="plain danger"
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        tr('Remove {0} from the squad? Their past results will remain.', current.name),
                      )
                    )
                      void move({ type: 'retire', player: current.id }, tr('Member removed'))
                  }}
                >
                  {phrase('Remove {0}', current.name)}
                </button>
              </>
            ) : (
              <p>{tr('Invite your first teammate to manage members.')}</p>
            )}
          </section>
          {!demo && (
            <>
              <section className="card stack">
                <h2>
                  <KeyRound />
                  {tr('Recovery')}
                </h2>
                <p>
                  {tr(
                    'Keep your organiser recovery link in a password manager. You can replace a lost link here.',
                  )}
                </p>
                <button
                  className="btn soft"
                  onClick={() => {
                    if (confirm(tr('Replace the old recovery link? This cannot be undone.')))
                      void send({ op: 'issue', kind: 'recovery' })
                  }}
                >
                  {tr('New recovery link')}
                </button>
              </section>
              <details className="card danger-zone">
                <summary>{tr('Delete squad')}</summary>
                <div className="stack">
                  <p>
                    {tr(
                      'This permanently removes the squad and all its live results, messages, device sessions and photos. Save any results you need first.',
                    )}
                  </p>
                  <label>
                    {phrase('Type “{0}” to confirm', g.name)}
                    <input value={check} autoComplete="off" onChange={(e) => type(e.target.value)} />
                  </label>
                  <button
                    className="btn negative"
                    disabled={busy || check !== g.name}
                    onClick={() => {
                      if (confirm(tr('Permanently delete {0} for everyone?', g.name)))
                        void send({ op: 'delete', confirm: check })
                    }}
                  >
                    {tr('Delete this squad')}
                  </button>
                </div>
              </details>
            </>
          )}
        </aside>
      </div>
    </Page>
  )
}
export function Account() {
  const { g, admin, go, me, demo, move, pref, dark, quiet, sound, busy, toast, send } = useClub()
  const [confirmName, setConfirmName] = useState('')
  const p = player(g, me)!
  const [nick, nameIt] = useState(p.name),
    favourites = useCatchphrases(p),
    [photo, pic] = useState<string>()
  const [n, size] = useState(String(Math.max(4, active(g).length)))
  return (
    <Page title={tr('My account')}>
      <div className="split">
        <div className="stack">
          <form
            className="card stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (favourites.valid)
                void move(
                  { type: 'profile', name: nick, ...favourites.payload, photo },
                  tr('Profile saved'),
                ).then((ok) => {
                  if (ok) favourites.onSave()
                })
            }}
          >
            <div className="player-title">
              <Avatar p={{ ...p, photo: photo ?? p.photo }} size={72} />
              <div>
                <h2>
                  <PlayerLink id={p.id} />
                </h2>
                <p>
                  {admin ? tr('Organiser') : tr('Player')} · {g.name}
                </p>
              </div>
            </div>
            {g.settings.photos && (
              <div className="button-row">
                <label className="btn soft file">
                  <Upload />
                  {tr('Choose photo')}
                  <input
                    type="file"
                    accept="image/jpeg,image/webp,image/png"
                    onChange={async (e) => {
                      const f = e.target.files?.[0]
                      e.target.value = ''
                      if (f)
                        try {
                          pic(await thumbnail(f))
                        } catch (e) {
                          toast(problemText((e as Error).message), true)
                        }
                    }}
                  />
                </label>
                {(photo ?? p.photo) && (
                  <button className="plain" type="button" onClick={() => pic('')}>
                    {tr('Remove photo')}
                  </button>
                )}
              </div>
            )}
            {g.settings.photos && (
              <small>{tr('Anyone with a valid squad invite can see player photos.')}</small>
            )}
            <label>
              {tr('Nickname')}
              <input value={nick} required maxLength={22} onChange={(e) => nameIt(e.target.value)} />
            </label>
            {favourites.fields}
            <button className="btn primary" disabled={busy || !favourites.valid}>
              {tr('Save profile')}
            </button>
          </form>
          <section className="card stack">
            <h2>
              <Sun />
              {tr('On this device')}
            </h2>
            <LanguagePicker full />
            <Toggle on={dark} onChange={(v) => pref('dark', v)}>
              {tr('Dark mode')}
            </Toggle>
            <Toggle on={quiet || isReduced()} disabled={isReduced()} onChange={(v) => pref('quiet', v)}>
              {phrase(
                'Reduce motion{0}',
                isReduced() && <small>{tr('Your system preference is on.')}</small>,
              )}
            </Toggle>
            <Toggle on={sound} onChange={(v) => pref('sound', v)}>
              {tr('Sound effects')}
              <small>{tr('Short tones during draws and saves.')}</small>
            </Toggle>
            {sound && <VoiceSettings />}
            {sound && (
              <button
                className="plain"
                onClick={() => {
                  enableSound()
                  setTimeout(() => ping(true), 190)
                }}
                type="button"
              >
                {tr('Test sound')}
              </button>
            )}
          </section>
        </div>
        <aside className="stack">
          <section className="card options">
            {admin && (
              <button onClick={() => go('admin')}>
                <Settings2 />
                {tr('Organiser panel')}
              </button>
            )}
            <button onClick={() => go('player/' + me)}>
              <CircleUserRound />
              {tr('My stats')}
            </button>
            <button onClick={() => go('alerts')}>
              <Bell />
              {tr('Alerts')}
            </button>
            {admin && (
              <button onClick={() => go('invite')}>
                <MailPlus />
                {tr('Invite players')}
              </button>
            )}
            <button onClick={() => go('devices')}>
              <Monitor />
              {tr('My devices')}
            </button>
            <button onClick={() => go('start')}>
              <Play />
              {tr('How to play')}
            </button>
            {!standalone && (
              <a href={liveEntry}>
                <Users />
                {tr('Switch squad or link a device')}
              </a>
            )}
            <a href="#top">
              <BookOpen />
              {tr('About Padel Riot')}
            </a>
            {cloud && (
              <a href="/about.html" target="_blank" rel="noopener noreferrer">
                <Info aria-hidden="true" />
                {tr('About the beta')}
              </a>
            )}
            {sourceUrl && (
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                <Link2 />
                {tr('Source code')}
              </a>
            )}
          </section>
          {!demo && !admin && (
            <details className="card danger-zone">
              <summary>{tr('Delete my profile')}</summary>
              <div className="stack">
                <p>
                  {tr(
                    'This removes your profile, photo, messages and access on every device for this squad. Past results stay under “Former player”.',
                  )}
                </p>
                <label>
                  {phrase('Type “{0}” to confirm', p.name)}
                  <input
                    autoComplete="off"
                    value={confirmName}
                    onChange={(e) => setConfirmName(e.target.value)}
                  />
                </label>
                <button
                  className="btn negative"
                  disabled={busy || confirmName !== p.name}
                  onClick={() => {
                    if (confirm(tr('Permanently delete your profile from {0}?', g.name)))
                      void send({ op: 'eraseProfile', confirm: confirmName })
                  }}
                >
                  {tr('Delete my profile')}
                </button>
              </div>
            </details>
          )}
          {demo ? (
            <section className="card stack">
              <h2>
                <FlaskConical />
                {tr('Demo lab')}
              </h2>
              <p>
                {tr(
                  'Start fresh with a different group size. This resets sample scores, settings and seasons on this browser.',
                )}
              </p>
              <Select
                label={tr('Demo squad size')}
                value={n}
                options={Array.from(
                  { length: 13 },
                  (_, i) => [String(i + 4), tr('{0} players', i + 4)] as const,
                )}
                onChange={size}
              />
              <button
                className="btn soft"
                onClick={() => {
                  if (confirm(tr('Reset the demo with {0} players?', n))) demo('reset', n)
                }}
              >
                {tr('Start fresh demo')}
              </button>
              <Decade />
            </section>
          ) : (
            <a href="#demo" className="btn soft">
              <FlaskConical />
              {tr('Try sample squad')}
            </a>
          )}
        </aside>
      </div>
    </Page>
  )
}
export function Alerts() {
  const { status, demo, board, send, busy, toast, g, me, move } = useClub()
  const { apple, mobile, installed, capable } = alertSupport()
  const [permission, access] = useState(
    typeof Notification === 'undefined' ? 'unavailable' : Notification.permission,
  )
  const [trying, wait] = useState(false)
  const enabled = board.devices.find((d) => d.current)?.push
  async function enable() {
    if (standalone || !board.vapid || !capable) return
    wait(true)
    try {
      const result = await Notification.requestPermission()
      access(result)
      if (result !== 'granted') {
        toast(tr('Allow notifications in your browser to continue.'), true)
        return
      }
      const sub = await browserSubscription(board.vapid)
      await send({ op: 'push', subscription: sub.toJSON() }, tr('Alerts ready'))
    } catch {
      toast(tr('Alerts could not be enabled. Check browser permissions and try again.'), true)
    } finally {
      wait(false)
    }
  }
  const kind = apple
    ? /iPad|Macintosh/.test(navigator.userAgent)
      ? 'iPad'
      : 'iPhone'
    : mobile
      ? tr('Mobile')
      : tr('Desktop')
  return (
    <Page title={tr('Alerts')}>
      <div className="narrow stack">
        <div className="hint">
          <RefreshCw />
          {demo
            ? tr('The demo stays in this browser.')
            : status === 'offline'
              ? tr('Trying to reconnect…')
              : tr('While this page is open, the squad updates automatically.')}
        </div>
        <section className="card stack">
          {g.settings.chat && (
            <Toggle
              on={!!g.players.find((p) => p.id === me)?.muteChat}
              disabled={busy}
              onChange={(muted) => move({ type: 'muteChat', muted })}
            >
              {tr('Mute chat alerts')}
              <small>{tr('Keep team changes and score reviews on all your devices.')}</small>
            </Toggle>
          )}
          <h2>{phrase('{0}{1} alerts', mobile ? <Smartphone /> : <Monitor />, kind)}</h2>
          <p>
            {tr(
              'Get alerts for bookings, team draws and scores to check. Replies stay in your inbox. Alerts may appear on your lock screen.',
            )}
          </p>
          {apple && !installed && (
            <div className="hint">
              <Share2 />
              {tr(
                'In Safari, tap Share, then Add to Home Screen. Open Padel Riot from its icon and link the device if asked. Enable alerts there.',
              )}
            </div>
          )}
          {demo ? (
            <a href={liveEntry} className="btn soft">
              {standalone ? tr('Back to website') : tr('Open live squad')}
            </a>
          ) : !board.vapid ? (
            <p>
              {tr('This host hasn’t configured background notifications. The in-app inbox still works.')}
            </p>
          ) : !capable ? (
            <p>
              {tr(
                'Push is unavailable in this browser. Try an installed browser with notification support.',
              )}
            </p>
          ) : permission === 'denied' ? (
            <p>
              {tr(
                'Notifications are blocked. Allow them in this browser’s site settings, then reopen this page.',
              )}
            </p>
          ) : enabled && permission === 'granted' ? (
            <>
              <div className="hint">
                <Check />
                {tr('Enabled on this device')}
              </div>
              <button
                className="btn primary"
                onClick={async () => {
                  const r = await send({ op: 'testPush' })
                  if (r)
                    toast(
                      r.sent
                        ? tr('Test sent. Check your notifications.')
                        : tr('Couldn’t send a test. Turn alerts off and on again.'),
                      !r.sent,
                    )
                }}
              >
                {tr('Send test alert')}
              </button>
              <button
                className="btn soft"
                onClick={() =>
                  send({ op: 'push', subscription: null }, tr('Alerts disabled for this squad'))
                }
              >
                {tr('Disable for this squad')}
              </button>
            </>
          ) : (
            <button
              disabled={trying || busy || (apple && !installed)}
              className="btn primary"
              onClick={enable}
            >
              <Bell />
              {trying ? tr('Setting up…') : tr('Enable {0} alerts', kind.toLowerCase())}
            </button>
          )}
        </section>
        {!installed && !apple && (
          <section className="card stack">
            <h2>{mobile ? tr('Add to home screen') : tr('Keep Padel Riot handy')}</h2>
            <p>
              {mobile
                ? tr('Open your browser menu and choose Install app or Add to Home screen.')
                : tr('Bookmark this page, or choose Install in your browser menu if available.')}
            </p>
          </section>
        )}
      </div>
    </Page>
  )
}
