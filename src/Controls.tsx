import { useEffect, useState, type FormEvent } from 'react'
import {
  Award,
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
  KeyRound,
  Link2,
  LogOut,
  MailPlus,
  Monitor,
  Pause,
  Play,
  RefreshCw,
  Settings2,
  Share2,
  ShieldCheck,
  Shuffle,
  Smartphone,
  Sun,
  Trophy,
  Upload,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react'
import { active, player, name, ids, archiveSize } from '../shared/model.js'
import { currentCup } from '../shared/rotation.js'
import { record } from '../shared/stats.js'
import { exportCSV } from '../shared/csv.js'
import { useClub } from './context'
import { deepUrl } from './api'
import { Avatar, FormDots, Select, Share, Toggle, download, isReduced } from './ui.js'
import { Page } from './Club'
import { InvitesStep } from './Setup'
import { SettingsFields } from './SettingsFields'
import { liveEntry, standalone, sourceUrl } from './edition'
import { RotationBox } from './Home'
import { CupForm } from './Cups'
import { ping, enableSound } from './Draw'
import type { KeyResult } from '../shared/protocol.js'

const when = (at: number) =>
  new Date(at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
export function Squad() {
  const { g, go, admin, me, games } = useClub()
  const list = active(g)
  return (
    <Page
      title={g.name}
      subtitle={list.length + ' of ' + g.settings.capacity + ' · Organised by ' + name(g, g.owner)}
      back={false}
      action={
        admin ? (
          <button className="btn primary" onClick={() => go('admin')}>
            <Settings2 />
            Admin
          </button>
        ) : (
          <button className="btn soft" onClick={() => go('settings')}>
            My account
          </button>
        )
      }
    >
      <div className="split">
        <section className="card">
          <div className="card-head">
            <h2>
              <Users />
              Your squad
            </h2>
            {admin && (
              <button className="plain" onClick={() => go('invite')}>
                <UserPlus />
                Invite
              </button>
            )}
          </div>
          {list.map((p) => (
            <button className="person-row touch" key={p.id} onClick={() => go('player/' + p.id)}>
              <Avatar p={p} size={41} />
              <b>
                {p.name}
                {p.id === me ? ' · You' : ''}
                <small>{p.id === g.owner ? 'Organiser' : p.alias || 'Player'}</small>
              </b>
              <FormDots values={record(games, p.id).form} />
            </button>
          ))}
        </section>
        <RotationBox full />
        <button className="card poster-link touch" onClick={() => go('wrapped')}>
          <Zap />
          <div>
            <b>Squad Wrapped</b>
            <p>Share the month or the year</p>
          </div>
        </button>
        <button className="card poster-link lilac touch" onClick={() => go('achievements/' + me)}>
          <Award />
          <div>
            <b>Achievements</b>
            <p>Track your personal goals</p>
          </div>
        </button>
      </div>
    </Page>
  )
}
function ConfirmRequests() {
  const { board, send, busy } = useClub()
  if (!board.pending.length) return null
  return (
    <section className="card stack">
      <h2>
        <UserPlus />
        Join requests
      </h2>
      <p>
        Ask the player to tell you their four digits on a channel you trust. Check they match before
        approving.
      </p>
      {board.pending.map((p) => (
        <div key={p.id} className="choice-block stack">
          <div className="side-by">
            <b>{p.name}</b>
            <strong className="confirm-code">{p.code}</strong>
          </div>
          <small>Expires {when(p.until)}</small>
          <div className="button-row">
            <button
              disabled={busy}
              className="btn primary"
              onClick={() => send({ op: 'decide', id: p.id, accept: true }, 'Approved ' + p.name)}
            >
              <Check />
              Approve
            </button>
            <button
              className="btn ghost"
              disabled={busy}
              onClick={() => send({ op: 'decide', id: p.id, accept: false }, 'Request declined')}
            >
              Decline
            </button>
          </div>
        </div>
      ))}
    </section>
  )
}
function LinkBox({ invite }: { invite: boolean }) {
  const { board, g, demo, busy, send, now } = useClub()
  const [key, show] = useState<KeyResult>()
  const until = key?.until || (invite ? board.inviteUntil : undefined)
  const available = !!until && until > now
  const url = key ? deepUrl(g.id, key.kind, key.value) : ''
  const kind = invite ? 'invite' : 'link'
  const full = active(g).length >= g.settings.capacity
  const message = invite
    ? '🎾 You’re invited to ' +
      g.name +
      ' on Padel Riot.\n\nOpen the link on the device you’ll play from. Pick your nickname, then send me your four-digit code privately so I can let you in.\n\n' +
      url
    : url
  return (
    <section className="card stack">
      <h2>
        {invite ? <UserPlus /> : <Smartphone />}
        {invite ? 'Private squad invite' : 'Add a device'}
      </h2>
      <p>
        {invite
          ? 'Create a link for the squad chat. It lasts 48 hours. Every player still needs your approval.'
          : 'Open the link in the new browser within ten minutes. It works once. Anyone holding it can use your profile.'}
      </p>
      {demo ? (
        <div className="hint">
          <FlaskConical />
          In demo mode, switch players using the demo bar. {invite ? 'Real invites' : 'Device links'} are
          only available inside a live squad.
        </div>
      ) : (
        <>
          {invite && full && (
            <div className="hint warn">The roster is full. Increase the size in Admin first.</div>
          )}
          {key && available && (
            <>
              <label>
                {invite ? 'Invite link' : 'Keep private'}
                <input type="text" readOnly value={url} onFocus={(e) => e.target.select()} />
              </label>
              <div className="button-row">
                <Share copy text={message} label={invite ? 'Copy for WhatsApp' : 'Copy link'} />
                {invite && <Share text={message} label="Share invite" />}
              </div>
            </>
          )}
          {available && <small>Expires {when(until!)}. A new link replaces this one.</small>}
          <button
            className="btn primary"
            disabled={busy || (invite && full)}
            onClick={async () => {
              if (available && !confirm('Replace the current link? The previous one will stop working.'))
                return
              const r = await send({ op: 'issue', kind })
              if (r?.token) show(r.token)
            }}
          >
            <Link2 />
            {available ? 'Replace link' : invite ? 'Create invite' : 'Create device link'}
          </button>
          {available && (
            <button
              className="plain danger"
              onClick={async () => {
                if (invite && !confirm('Stop new requests and remove all unapproved requests?')) return
                if (await send({ op: 'cancel', kind }, 'Link cancelled')) show(undefined)
              }}
            >
              Cancel link
            </button>
          )}
        </>
      )}
    </section>
  )
}
export function Kickoff() {
  const { g, me, base, status } = useClub()
  return (
    <InvitesStep club={{ name: g.name, admin: name(g, me), settings: g.settings }} base={'#' + base}>
      {status === 'offline' && (
        <div role="status" className="hint warn">
          Reconnecting. New requests may take a moment.
        </div>
      )}
      <LinkBox invite />
      <ConfirmRequests />
    </InvitesStep>
  )
}
export function Invite() {
  const { go } = useClub()
  return (
    <Page title="Invite players">
      <div className="split">
        <div className="stack">
          <LinkBox invite />
          <ConfirmRequests />
        </div>
        <aside className="card stack">
          <h2>
            <ShieldCheck />
            How it works
          </h2>
          <p>
            If the host restricts access, each player needs permission to open the site before they can
            use your invite.
          </p>
          <p>
            New players confirm their nickname. You check the four-digit code here or in Admin, then
            they’re in. The code is for checking the request, never for signing in.
          </p>
          <p>Already joined on another phone or laptop? Create your own one-use sign-in link instead.</p>
          <button className="btn soft" onClick={() => go('devices')}>
            My devices
          </button>
        </aside>
      </div>
    </Page>
  )
}
export function Devices() {
  const { board, send, demo, busy } = useClub()
  return (
    <Page title="My devices">
      <div className="split">
        <LinkBox invite={false} />
        <section className="card stack">
          <h2>
            <Monitor />
            Signed in here
          </h2>
          {board.devices.map((d) => (
            <div className="choice-block stack" key={d.id}>
              <b>
                {d.label}
                {d.current ? ' · This device' : ''}
              </b>
              <small>
                Connected {when(d.created)} · Alerts {d.push ? 'on' : 'off'}
              </small>
              {!d.current && (
                <button
                  className="plain danger"
                  onClick={() => {
                    if (confirm('Sign this other device out?'))
                      void send({ op: 'revoke', id: d.id }, 'Device signed out')
                  }}
                >
                  Sign out this device
                </button>
              )}
            </div>
          ))}
          {!demo ? (
            <button
              className="btn soft"
              disabled={busy}
              onClick={() => {
                if (
                  confirm(
                    'Sign out here? Make sure you have access on another device or a recovery link.',
                  )
                )
                  void send({ op: 'leave' })
              }}
            >
              <LogOut />
              Sign out here
            </button>
          ) : (
            <a className="btn soft" href={liveEntry}>
              {standalone ? 'Back to website' : 'Open a live squad'}
            </a>
          )}
        </section>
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
        Starting order
      </h2>
      <p>
        The first person rests first when availability and match history are tied. Real turns always take
        priority.
      </p>
      <div>
        {order.map((id, i) => (
          <div key={id} className="person-row sort-row">
            <small>{i + 1}</small>
            <Avatar p={player(g, id)} size={30} />
            <b>{name(g, id)}</b>
            <button
              className="icon-btn"
              disabled={i === 0}
              aria-label={'Move ' + name(g, id) + ' up'}
              onClick={() => shift(i, i - 1)}
            >
              <ChevronUp />
            </button>
            <button
              className="icon-btn"
              disabled={i === order.length - 1}
              aria-label={'Move ' + name(g, id) + ' down'}
              onClick={() => shift(i, i + 1)}
            >
              <ChevronDown />
            </button>
          </div>
        ))}
      </div>
      <div className="button-row">
        <button className="btn soft" onClick={() => arrange(ids(g))}>
          Reset
        </button>
        <button
          className="btn primary"
          disabled={busy || order.join() === g.order.join()}
          onClick={() => move({ type: 'order', order }, 'Starting order saved')}
        >
          Save order
        </button>
      </div>
    </section>
  )
}
function fileSize(amount: number) {
  if (!amount) return '0 KB'
  if (amount < 1000) return '<1 KB'
  return amount < 1000000
    ? Math.round(amount / 1000).toLocaleString() + ' KB'
    : (amount / 1000000).toLocaleString('en-GB', { maximumFractionDigits: 1 }) + ' MB'
}
function Storage() {
  const { board } = useClub()
  const cost = board.space
  if (!cost) return null
  const parts = [
    ['Matches', cost.gameBytes],
    ['Draw records', cost.receiptBytes],
    ['Match chat', cost.chatBytes],
    ['Photos', cost.photoBytes],
  ] as const
  const total = archiveSize(cost)
  const budget = board.archiveBudget
  const near = budget && total >= budget * 0.8
  return (
    <section className="card stack archive-storage">
      <div className="card-head">
        <h2>
          <Database /> Squad storage
        </h2>
        <strong>{fileSize(total)}</strong>
      </div>
      {budget && (
        <div className={near ? 'hint warn budget-warn' : 'side-by'}>
          <b>
            {Math.floor((100 * total) / budget)}% of {fileSize(budget)} allocated
          </b>
          {near ? (
            <span>
              {total >= budget * 0.9
                ? 'Photo, chat and import space is limited.'
                : 'Getting close to the space reserved for matches.'}{' '}
              Ask the host for more room. Scores and reviews can still be saved while the database has
              space.
            </span>
          ) : (
            <small>10% reserved for matches</small>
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
        Sizes show saved data across every season. Your host’s database also stores account details and
        indexes. A CSV or backup leaves storage unchanged.
      </small>
      <details>
        <summary>How can I make more room?</summary>
        <p>
          Ask your host to increase storage first. Players can remove their own photos. Turning off chat
          or photos in Squad settings permanently clears that content for everyone. Results and draw
          records stay put.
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
        <CalendarRange /> {added ? 'Ten years on court' : 'Try a decade'}
      </h2>
      <p>
        {added
          ? 'Ten years of evidence. Pick the year you remember being good.'
          : 'Add 944 earlier matches to the demo. Plenty of time to settle a rivalry. Or keep it going.'}
      </p>
      <button className="btn soft" onClick={() => (added ? go('matches/results') : demo('decade'))}>
        {added ? 'Browse by year' : 'Add ten years of results'}
      </button>
    </section>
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
      !confirm('Turning off photos or chat permanently removes that content for the squad. Continue?')
    )
      return
    await move({ type: 'prefs', name: title, settings: s }, 'Squad settings saved')
  }
  return (
    <Page
      title="Organiser panel"
      subtitle={g.name}
      action={
        <button className="btn primary" onClick={() => go('invite')}>
          <UserPlus />
          Invite
        </button>
      }
    >
      <div className="split">
        <div className="stack">
          <ConfirmRequests />
          {demo && (
            <a href="#demo/setup" className="btn soft">
              <FlaskConical /> Try organiser setup
            </a>
          )}
          <form className="card stack" onSubmit={submit}>
            <h2>
              <Settings2 />
              Squad settings
            </h2>
            <label>
              Squad name
              <input required maxLength={42} value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <SettingsFields settings={s} update={update} />
            <Toggle on={s.history} onChange={(history) => update({ ...s, history })}>
              Let everyone add past results
              <small>
                {s.history
                  ? 'All players can add and import history.'
                  : 'Only you can add or import past results.'}
              </small>
            </Toggle>
            <button className="btn primary" disabled={busy}>
              Save settings
            </button>
          </form>
          <section className="card stack">
            <h2>
              <Download />
              Match history
            </h2>
            <div className="archive-count">
              <strong>{games.length.toLocaleString()}</strong>
              <span>
                {games.length === 1 ? 'confirmed match' : 'confirmed matches'}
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
                Browse results
              </button>
            )}
            <div className="button-row">
              <button className="btn soft" onClick={() => go('history')}>
                Add results
              </button>
              <button
                className="btn ghost"
                disabled={!games.length}
                onClick={() => download(exportCSV(g, games), 'confirmed-results.csv', 'text/csv')}
              >
                Export CSV
              </button>
            </div>
          </section>
          {demo ? <Decade /> : <Storage />}
          <Order key={g.order.join()} />
        </div>
        <aside className="stack">
          {c ? (
            <button className="card poster-link touch" onClick={() => go('cups')}>
              <Trophy />
              <div>
                <b>{c.title}</b>
                <p>View or manage season</p>
              </div>
            </button>
          ) : (
            <CupForm />
          )}
          <section className="card stack">
            <h2>
              <Users />
              Manage members
            </h2>
            {current ? (
              <>
                <Select
                  label="Manage member"
                  value={current.id}
                  onChange={pick}
                  options={others.map((p) => [p.id, p.name])}
                />
                {!demo &&
                  (board.handover ? (
                    <div className="stack">
                      <p>
                        {name(g, board.handover.to)} can accept the organiser role until{' '}
                        {when(board.handover.until)}.
                      </p>
                      <button
                        className="btn soft"
                        onClick={() => send({ op: 'cancel', kind: 'handover' }, 'Offer cancelled')}
                      >
                        Cancel handover
                      </button>
                    </div>
                  ) : (
                    <button
                      className="btn soft"
                      disabled={busy}
                      onClick={() => {
                        if (
                          confirm(
                            'Offer the organiser role to ' +
                              current.name +
                              '? If accepted, they control this squad and receive a fresh recovery link.',
                          )
                        )
                          void send({ op: 'transfer', player: current.id }, 'Handover offered')
                      }}
                    >
                      Offer organiser role
                    </button>
                  ))}
                <p>
                  Removing a player signs them out and frees a place. Their past scores stay in the
                  squad.
                </p>
                <button
                  className="plain danger"
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        'Remove ' + current.name + ' from the squad? Their past results will remain.',
                      )
                    )
                      void move({ type: 'retire', player: current.id }, 'Member removed')
                  }}
                >
                  Remove {current.name}
                </button>
              </>
            ) : (
              <p>Invite your first teammate to manage members.</p>
            )}
          </section>
          {!demo && (
            <>
              <section className="card stack">
                <h2>
                  <KeyRound />
                  Recovery
                </h2>
                <p>
                  Keep your organiser recovery link in a password manager. You can replace a lost link
                  here.
                </p>
                <button
                  className="btn soft"
                  onClick={() => {
                    if (confirm('Replace the old recovery link? This cannot be undone.'))
                      void send({ op: 'issue', kind: 'recovery' })
                  }}
                >
                  New recovery link
                </button>
              </section>
              <details className="card danger-zone">
                <summary>Delete squad</summary>
                <div className="stack">
                  <p>
                    This permanently removes the squad and all its live results, messages, device
                    sessions and photos. Save any results you need first.
                  </p>
                  <label>
                    Type “{g.name}” to confirm
                    <input value={check} autoComplete="off" onChange={(e) => type(e.target.value)} />
                  </label>
                  <button
                    className="btn negative"
                    disabled={busy || check !== g.name}
                    onClick={() => {
                      if (confirm('Permanently delete ' + g.name + ' for everyone?'))
                        void send({ op: 'delete', confirm: check })
                    }}
                  >
                    Delete this squad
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
// Re-encoding drops EXIF coordinates and keeps uploaded profiles small.
async function thumbnail(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10000000)
    throw Error('Use a JPEG, PNG or WebP under 10 MB.')
  const img = await createImageBitmap(file)
  if (img.width * img.height > 50e6) {
    img.close()
    throw Error('Choose a smaller image.')
  }
  const side = Math.min(img.width, img.height),
    c = document.createElement('canvas')
  c.width = 180
  c.height = 180
  c.getContext('2d')!.drawImage(
    img,
    (img.width - side) / 2,
    (img.height - side) / 2,
    side,
    side,
    0,
    0,
    c.width,
    c.height,
  )
  img.close()
  for (const q of [0.84, 0.66, 0.44]) {
    const s = c.toDataURL('image/jpeg', q)
    if (s.length < 41000) return s
  }
  throw Error('Choose a smaller image.')
}
export function Account() {
  const { g, admin, go, me, demo, move, pref, dark, quiet, sound, busy, toast } = useClub()
  const p = player(g, me)!
  const [nick, nameIt] = useState(p.name),
    [alias, phrase] = useState(p.alias || ''),
    [photo, pic] = useState<string>()
  const [n, size] = useState(String(Math.max(4, active(g).length)))
  return (
    <Page title="My account">
      <div className="split">
        <div className="stack">
          <form
            className="card stack"
            onSubmit={(e) => {
              e.preventDefault()
              void move({ type: 'profile', name: nick, alias, photo }, 'Profile saved')
            }}
          >
            <div className="player-title">
              <Avatar p={{ ...p, photo: photo ?? p.photo }} size={72} />
              <div>
                <h2>{p.name}</h2>
                <p>
                  {admin ? 'Organiser' : 'Player'} · {g.name}
                </p>
              </div>
            </div>
            {g.settings.photos && (
              <div className="button-row">
                <label className="btn soft file">
                  <Upload />
                  Choose photo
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
                          toast((e as Error).message, true)
                        }
                    }}
                  />
                </label>
                {(photo ?? p.photo) && (
                  <button className="plain" type="button" onClick={() => pic('')}>
                    Remove photo
                  </button>
                )}
              </div>
            )}
            <label>
              Nickname
              <input value={nick} required maxLength={22} onChange={(e) => nameIt(e.target.value)} />
            </label>
            <label>
              Catchphrase <small>Optional · Two words, ten characters</small>
              <input
                value={alias}
                maxLength={10}
                placeholder="Game on"
                onChange={(e) => phrase(e.target.value)}
              />
            </label>
            <button
              className="btn primary"
              disabled={busy || alias.trim().split(/\s+/).length > 2 || alias.length > 10}
            >
              Save profile
            </button>
          </form>
          <section className="card stack">
            <h2>
              <Sun />
              On this device
            </h2>
            <Toggle on={dark} onChange={(v) => pref('dark', v)}>
              Dark mode
            </Toggle>
            <Toggle on={quiet || isReduced()} disabled={isReduced()} onChange={(v) => pref('quiet', v)}>
              Reduce motion{isReduced() && <small>Your system preference is on.</small>}
            </Toggle>
            <Toggle on={sound} onChange={(v) => pref('sound', v)}>
              Sound effects<small>Short tones during draws and saves.</small>
            </Toggle>
            {sound && (
              <button
                className="plain"
                onClick={() => {
                  enableSound()
                  setTimeout(() => ping(true), 190)
                }}
                type="button"
              >
                Test sound
              </button>
            )}
          </section>
        </div>
        <aside className="stack">
          <section className="card options">
            {admin && (
              <button onClick={() => go('admin')}>
                <Settings2 />
                Organiser panel
              </button>
            )}
            <button onClick={() => go('player/' + me)}>
              <CircleUserRound />
              My stats
            </button>
            <button onClick={() => go('alerts')}>
              <Bell />
              Alerts
            </button>
            {admin && (
              <button onClick={() => go('invite')}>
                <MailPlus />
                Invite players
              </button>
            )}
            <button onClick={() => go('devices')}>
              <Monitor />
              My devices
            </button>
            <button onClick={() => go('start')}>
              <Play />
              How to play
            </button>
            {!standalone && (
              <a href={liveEntry}>
                <Users />
                Switch squad or link a device
              </a>
            )}
            <a href="#top">
              <BookOpen />
              About Padel Riot
            </a>
            {sourceUrl && (
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                <Link2 />
                Source code
              </a>
            )}
          </section>
          {demo ? (
            <section className="card stack">
              <h2>
                <FlaskConical />
                Demo lab
              </h2>
              <p>
                Start fresh with a different group size. This resets sample scores, settings and seasons
                on this browser.
              </p>
              <Select
                label="Demo squad size"
                value={n}
                options={Array.from(
                  { length: 13 },
                  (_, i) => [String(i + 4), i + 4 + ' players'] as const,
                )}
                onChange={size}
              />
              <button
                className="btn soft"
                onClick={() => {
                  if (confirm('Reset the demo with ' + n + ' players?')) demo('reset', n)
                }}
              >
                Start fresh demo
              </button>
              <Decade />
            </section>
          ) : (
            <a href="#demo" className="btn soft">
              <FlaskConical />
              Try sample squad
            </a>
          )}
        </aside>
      </div>
    </Page>
  )
}
export function Alerts() {
  const { status, demo, board, send, busy, toast } = useClub()
  const apple =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const mobile = apple || /Android|Mobile/.test(navigator.userAgent)
  const installed =
    matchMedia('(display-mode: standalone)').matches ||
    !!(navigator as Navigator & { standalone?: boolean }).standalone
  const [permission, access] = useState(
    typeof Notification === 'undefined' ? 'unavailable' : Notification.permission,
  )
  const [trying, wait] = useState(false)
  const enabled = board.devices.find((d) => d.current)?.push
  const capable = 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window
  async function enable() {
    if (standalone || !board.vapid || !capable) return
    wait(true)
    try {
      const result = await Notification.requestPermission()
      access(result)
      if (result !== 'granted') {
        toast('Allow notifications in your browser to continue.', true)
        return
      }
      await navigator.serviceWorker.register('/alerts.js')
      const sw = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<never>((_, r) => setTimeout(() => r(Error('Notification setup timed out.')), 9000)),
      ])
      const sub =
        (await sw.pushManager.getSubscription()) ||
        (await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: board.vapid }))
      await send({ op: 'push', subscription: sub.toJSON() }, 'Alerts ready')
    } catch {
      toast('Alerts could not be enabled. Check browser permissions and try again.', true)
    } finally {
      wait(false)
    }
  }
  const kind = apple
    ? /iPad|Macintosh/.test(navigator.userAgent)
      ? 'iPad'
      : 'iPhone'
    : mobile
      ? 'Mobile'
      : 'Desktop'
  return (
    <Page title="Alerts">
      <div className="narrow stack">
        <div className="hint">
          <RefreshCw />
          {demo
            ? 'The demo stays in this browser.'
            : status === 'offline'
              ? 'Trying to reconnect…'
              : 'While this page is open, the squad updates automatically.'}
        </div>
        <section className="card stack">
          <h2>
            {mobile ? <Smartphone /> : <Monitor />}
            {kind} alerts
          </h2>
          <p>
            Get notified of bookings, replies, draws and scores on this device. Notifications may show
            match details on your lock screen.
          </p>
          {apple && !installed && (
            <div className="hint">
              <Share2 />
              In Safari, tap Share, then Add to Home Screen. Open Padel Riot from its icon and link the
              device if asked. Enable alerts there.
            </div>
          )}
          {demo ? (
            <a href={liveEntry} className="btn soft">
              {standalone ? 'Back to website' : 'Open live squad'}
            </a>
          ) : !board.vapid ? (
            <p>This host hasn’t configured background notifications. The in-app inbox still works.</p>
          ) : !capable ? (
            <p>
              Push is unavailable in this browser. Try an installed browser with notification support.
            </p>
          ) : permission === 'denied' ? (
            <p>
              Notifications are blocked. Allow them in this browser’s site settings, then reopen this
              page.
            </p>
          ) : enabled && permission === 'granted' ? (
            <>
              <div className="hint">
                <Check />
                Enabled on this device
              </div>
              <button
                className="btn primary"
                onClick={async () => {
                  const r = await send({ op: 'testPush' })
                  if (r)
                    toast(
                      r.sent
                        ? 'Test sent. Check your notifications.'
                        : 'Couldn’t send a test. Turn alerts off and on again.',
                      !r.sent,
                    )
                }}
              >
                Send test alert
              </button>
              <button
                className="btn soft"
                onClick={() =>
                  send({ op: 'push', subscription: null }, 'Alerts disabled for this squad')
                }
              >
                Disable for this squad
              </button>
            </>
          ) : (
            <button
              disabled={trying || busy || (apple && !installed)}
              className="btn primary"
              onClick={enable}
            >
              <Bell />
              {trying ? 'Setting up…' : 'Enable ' + kind.toLowerCase() + ' alerts'}
            </button>
          )}
        </section>
        {!installed && !apple && (
          <section className="card stack">
            <h2>{mobile ? 'Add to home screen' : 'Keep Padel Riot handy'}</h2>
            <p>
              {mobile
                ? 'Open your browser menu and choose Install app or Add to Home screen.'
                : 'Bookmark this page, or choose Install in your browser menu if available.'}
            </p>
          </section>
        )}
      </div>
    </Page>
  )
}
export function Welcome() {
  const { g, go, me, quiet } = useClub()
  const [at, set] = useState(0),
    [pause, toggle] = useState(quiet || isReduced())
  const scenes = [
    [
      Users,
      'You’re in, ' + name(g, me) + '!',
      'Open a match and reply. You’re in the running once you confirm you can play.',
    ],
    [
      Shuffle,
      'The draw is final',
      'See the four take shape live. Miss it? Replay it. If a player drops out, the next reserve steps up.',
    ],
    [
      Zap,
      'Call the score',
      'Lock your prediction before kick-off. A perfect call earns five points, even if you’re on the bench.',
    ],
    [
      Trophy,
      'Play for the Cup',
      'Check your form, chase badges and help your squad finish a full season.',
    ],
    [
      Bell,
      'Stay in the loop',
      'Choose alerts for bookings, draws and score reviews on this device. You can change this in My account.',
    ],
  ] as const
  const [Icon, title, body] = scenes[at]
  useEffect(() => {
    if (pause || at === scenes.length - 1) return
    const t = setTimeout(() => set((v) => v + 1), 6800)
    return () => clearTimeout(t)
  }, [at, pause])
  return (
    <section className="onboard narrow stack">
      <div className="side-by">
        <div className="label">{g.name}</div>
        <button
          className="icon-btn"
          aria-label={pause ? 'Play stories' : 'Pause stories'}
          onClick={() => toggle(!pause)}
        >
          {pause ? <Play /> : <Pause />}
        </button>
      </div>
      <div className="progress-pips">
        {scenes.map((_, i) => (
          <i key={i} className={i <= at ? 'filled' : ''} />
        ))}
      </div>
      <div key={at} className="welcome-story" aria-live="polite">
        <Icon />
        <h1>{title}</h1>
        <p>{body}</p>
      </div>
      <div className="button-row">
        {at > 0 && (
          <button className="btn ghost" onClick={() => set(at - 1)}>
            Previous
          </button>
        )}
        <button
          className="btn primary"
          onClick={() => (at === scenes.length - 1 ? go('alerts') : set(at + 1))}
        >
          {at === scenes.length - 1 ? 'Alert settings' : 'Next'}
        </button>
      </div>
      <button className="plain" onClick={() => go()}>
        Go home
      </button>
    </section>
  )
}
