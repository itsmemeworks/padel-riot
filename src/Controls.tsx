import { Names, useNames } from './Names'
import { useCatchphrases } from './Catchphrases'
import { browserSubscription, alertSupport } from './browserAlerts'
import { playerCount, problemText, LanguagePicker, tr, phrase } from './language'
import { useState } from 'react'
import {
  Bell,
  BookOpen,
  Check,
  CircleUserRound,
  FlaskConical,
  Info,
  Link2,
  MailPlus,
  Monitor,
  Play,
  RefreshCw,
  Settings2,
  Share2,
  Smartphone,
  Sun,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react'
import { active, player } from './display.js'
import { MomentLink } from './MomentLink'
import { record, targets } from '../shared/stats.js'
import { useClub } from './context'
import { Avatar, FormDots, Select, Toggle, isReduced } from './ui.js'
import { Page } from './Club'
import { AdminMark, PlayerLink } from './PlayerLink'
import { cloud, liveEntry, standalone, sourceUrl } from './edition'
import { RotationLink } from './Nights'
import { thumbnail } from './thumbnail'
import { VoiceSettings } from './VoiceEditor'
import { ping, enableSound } from './Draw'
import { Decade } from './Hosting'

export function Squad() {
  const { g, go, admin, me, games, now } = useClub()
  const list = active(g)
  const badges = targets(g, me, now)
  const hasMatch = g.games.some((m) => !m.cancelled)
  return (
    <Page
      title={g.name}
      subtitle={
        !g.settings.capacity ? (
          <>
            {playerCount(list.length)} · {phrase('{0} · Organiser', <PlayerLink id={g.owner} />)}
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
        <section className={hasMatch ? 'card' : 'card span-all'}>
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
        {hasMatch && (
          <div className="night-panel flush">
            <RotationLink />
          </div>
        )}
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
export function Account() {
  const { decide, g, admin, go, me, demo, move, pref, dark, quiet, sound, busy, toast, send } = useClub()
  const [confirmName, setConfirmName] = useState('')
  const p = player(g, me)!
  const names = useNames(
      p.name,
      p.courtName,
      g.players.filter((row) => row.id !== me),
    ),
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
              if (favourites.valid && names.valid)
                void move(
                  {
                    type: 'profile',
                    name: names.name.trim(),
                    courtName: names.clean,
                    ...favourites.payload,
                    photo,
                  },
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
                  <PlayerLink id={p.id} both />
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
            <Names value={names} mine />
            {favourites.fields}
            <button className="btn primary" disabled={busy || !names.valid || !favourites.valid}>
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
                {tr('About Cloud')}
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
                  onClick={async () => {
                    if (
                      await decide(
                        tr('Delete my profile'),
                        tr('Permanently delete your profile from {0}?', g.name),
                        true,
                      )
                    )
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
                onClick={async () => {
                  if (await decide(tr('Start fresh demo'), tr('Reset the demo with {0} players?', n)))
                    demo('reset', n)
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
