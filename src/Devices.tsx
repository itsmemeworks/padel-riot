import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Check,
  KeyRound,
  LogOut,
  Monitor,
  Plus,
  ShieldCheck,
  Smartphone,
  Tablet,
  TriangleAlert,
} from 'lucide-react'
import { PhoneInstall } from './AfterReply'
import { PrivateCopy } from './PrivateCopy'
import { locale, tr, phrase } from './language'
import { useClub } from './context'
import { deepUrl, Problem } from './api'
import { liveEntry } from './edition'
import { SettingsBlock, SettingsFoot, SettingTitle, useTwinSettings } from './SettingList'
import type { KeyResult, Lobby } from '../shared/protocol'
import type { DeviceInfo } from '../shared/model'
import { player } from './display'
import './devices.css'

export const when = (at: number) =>
  new Date(at).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' })

function deviceIcon(label: string) {
  return /tablet|ipad/i.test(label) ? Tablet : /phone|mobile|android/i.test(label) ? Smartphone : Monitor
}
function describe(d: DeviceInfo) {
  return phrase('Connected {0} · Alerts {1}', when(d.created), d.push ? tr('on') : tr('off'))
}

export function Devices() {
  const wide = useTwinSettings()
  const { demo, board, g, send, decide, go, status, busy } = useClub()
  const here = board.devices.find((d) => d.current),
    others = board.devices.filter((d) => !d.current)
  const [failed, set] = useState('')
  async function revoke(d: DeviceInfo) {
    if (
      !(await decide(
        tr('Sign it out'),
        tr('Sign out {0}? You stay signed in here, and nothing’s deleted.', d.label),
        true,
      ))
    )
      return
    set('')
    if (!(await send({ op: 'revoke', id: d.id }, tr('{0} is signed out', d.label)))) set(d.id)
  }
  return (
    <section className="setting-series">
      <SettingTitle label={tr('Where you’re signed in')}>
        {demo
          ? tr('The demo only lives here, so there’s nothing to list.')
          : phrase('Everywhere that can open {0} as you. Up to eight.', g.name)}
      </SettingTitle>
      <SettingsBlock
        group={{
          title: tr('This one'),
          items: [
            {
              key: 'here',
              label: demo || !here ? tr('This device') : here.label,
              note: demo ? tr('Playing the demo') : here && describe(here),
              Icon: deviceIcon(here?.label ?? ''),
              value: <span className="here-chip">{tr('Here')}</span>,
            },
          ],
        }}
      />
      {!demo && (
        <>
          {others.length > 0 ? (
            <section className="settings-block">
              <h2>{tr('Your others')}</h2>
              <div className="settings-box">
                {others.map((d) => {
                  const Icon = deviceIcon(d.label)
                  return (
                    <div className="checked-device" key={d.id} data-other-device>
                      <Icon aria-hidden="true" />
                      <div>
                        <b>{d.label}</b>
                        <small>{describe(d)}</small>
                      </div>
                      <button
                        className="btn soft compact"
                        disabled={busy || status === 'offline'}
                        aria-label={tr('Sign out {0}?', d.label)}
                        onClick={() => revoke(d)}
                      >
                        {tr('Sign out')}
                      </button>
                      {failed === d.id && (
                        <p role="alert">
                          {phrase(
                            '{0} is still signed in. That didn’t go through. Check your signal and try again.',
                            d.label,
                          )}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
              <small>{tr('Don’t recognise one? Sign it out, then save a new way back in.')}</small>
            </section>
          ) : (
            <p>
              {tr(
                'If you lose this one, you’ll need a way back in. Add a second device, or save a private link.',
              )}
            </p>
          )}
          <button className="plain" onClick={() => go('account/recovery')}>
            <KeyRound />
            {tr('Save a way back in')}
          </button>
          <PhoneInstall />
          {!wide && (
            <button className="plain" onClick={() => go('account/sign-out')}>
              <LogOut />
              {tr('Sign out here')}
            </button>
          )}
        </>
      )}
      <SettingsFoot>
        {demo ? (
          <a className="btn primary" href={liveEntry}>
            {tr('Start a real squad')}
          </a>
        ) : (
          <button className="btn primary" onClick={() => go('account/device-add')}>
            <Plus />
            {tr('Add another device')}
          </button>
        )}
      </SettingsFoot>
    </section>
  )
}

type PrivateLink = { token: KeyResult; ids: string[] }
function LinkTimer({ left }: { left: number }) {
  const s = Math.ceil(left / 1000)
  return (
    <div className="settings-box device-time">
      <strong role="timer" className="night-title">
        {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}
      </strong>
      <b>{tr('left to use it')}</b>
      <small>{tr('Works once. A new one replaces it.')}</small>
    </div>
  )
}

export function AddDevice() {
  const { board, now, send, busy, go, g, admin, status } = useClub()
  const [issued, set] = useState<PrivateLink>()
  const [left, tick] = useState(0)
  const devices = board.devices
  const full = devices.length >= 8
  const used = issued && devices.some((d) => !issued.ids.includes(d.id))
  const token = issued?.token
  const ready = token && left > 0
  useEffect(() => {
    if (!issued?.token.until || used || full) return
    const skew = now - Date.now()
    const expires = issued.token.until
    const refresh = () => tick(Math.min(600_000, Math.max(0, expires - Date.now() - skew)))
    refresh()
    const t = setInterval(refresh, 1000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [issued, now, used, full])
  async function create() {
    const r = await send({ op: 'issue', kind: 'link' })
    if (r?.token?.kind === 'link' && r.token.until) {
      tick(Math.min(600_000, r.token.until - now))
      set({ token: r.token, ids: devices.map((d) => d.id) })
    }
  }
  if (used || full)
    return (
      <section className="setting-series">
        <SettingTitle label={used ? tr('Device linked') : tr('That’s all eight.')}>
          {used
            ? tr('Check your signed-in devices.')
            : tr(
                'You’re signed in on eight devices already. Sign out one you don’t use, then add this one.',
              )}
        </SettingTitle>
        <SettingsFoot>
          <button className="btn primary" onClick={() => go('account/devices')}>
            {used ? tr('Signed-in devices') : tr('See all eight')}
          </button>
        </SettingsFoot>
      </section>
    )
  return (
    <section className="setting-series">
      <SettingTitle
        label={
          ready
            ? tr('Now open it over there.')
            : issued
              ? tr('That link’s run out.')
              : tr('Add another device')
        }
      >
        {ready
          ? tr('Send it to yourself, open it on the other device, and say yes when it asks.')
          : issued
            ? tr('They last ten minutes. Make another when you’ve got the other device in your hand.')
            : tr('Same you, same numbers, another screen.')}
      </SettingTitle>
      {ready ? (
        <LinkTimer left={left} />
      ) : (
        <ol className="settings-box device-steps">
          {[
            tr('Make a private link here'),
            tr('Open it on the other device within ten minutes'),
            tr('Say yes when it asks if it’s you'),
          ].map((text, i) => (
            <li key={i}>
              <b aria-hidden="true" className="night-title">
                {i + 1}
              </b>
              {text}
            </li>
          ))}
        </ol>
      )}
      <div className="access-tip">
        <ShieldCheck aria-hidden="true" />
        <div>
          {tr(
            'Whoever opens this link becomes you. It isn’t an invite, so don’t send it to anybody else.',
          )}
          {admin && (
            <button className="plain" onClick={() => go('invite')}>
              {tr('Invite somebody instead')}
              <ArrowRight />
            </button>
          )}
        </div>
      </div>
      <SettingsFoot>
        {ready ? (
          <>
            <PrivateCopy
              primary
              text={deepUrl(g.id, 'link', token.value)}
              label={tr('Copy the private link')}
            />
            <button
              className="btn soft"
              disabled={busy || status === 'offline'}
              onClick={async () => {
                if (await send({ op: 'cancel', kind: 'link' }, tr('Link cancelled'))) set(undefined)
              }}
            >
              {tr('Cancel this link')}
            </button>
          </>
        ) : (
          <button className="btn primary" disabled={busy || status === 'offline'} onClick={create}>
            {issued ? tr('Make another link') : tr('Make a private link')}
          </button>
        )}
      </SettingsFoot>
    </section>
  )
}
export function Recovery() {
  const { board, admin, g, me, send, busy, status, decide } = useClub()
  const saved = admin ? !board.recoveryReminder : board.hasBackup
  const [failed, set] = useState(false)
  const rules = [
    tr('It signs you out everywhere else.'),
    tr('It works once, then gives you a new one to save.'),
    tr('Your matches, photo and numbers come back with you.'),
  ]
  if (admin) rules.push(tr('You run the squad, so it also cancels open invites and requests.'))
  async function issue() {
    if (
      saved &&
      !(await decide(
        tr('Replace it'),
        tr('Replace the old recovery link? This cannot be undone.'),
        true,
        tr('Keep the old one'),
      ))
    )
      return
    set(false)
    const result = await send({ op: 'issue', kind: admin ? 'recovery' : 'backup' })
    if (!result?.token) set(true)
  }
  return (
    <section className="setting-series">
      <SettingTitle label={saved ? tr('Your way back in') : tr('Save a way back in')}>
        {phrase(
          'There’s no password and no email. If you lose every device, this private link is how you become {0} again.',
          player(g, me)!.name,
        )}
      </SettingTitle>
      {saved && (
        <SettingsBlock
          group={{
            items: [
              {
                key: 'kept',
                Icon: Check,
                label: tr('Saved'),
                note: tr('We can’t show it to you. We only know it exists.'),
              },
            ],
          }}
        />
      )}
      <section className="settings-block">
        <h2>{tr('Before you use it')}</h2>
        <ul className="settings-box device-uses">
          {rules.map((rule, i) => (
            <li key={i}>{rule}</li>
          ))}
        </ul>
      </section>
      <div className="access-tip">
        <ShieldCheck />
        {tr('Never send it to anybody, not even your mates. Nobody from Padel Riot will ask for it.')}
      </div>
      {failed && <p role="alert">{tr('No link was made. Check your signal and try again.')}</p>}
      <SettingsFoot>
        <button
          className={saved ? 'btn soft' : 'btn primary'}
          disabled={busy || status === 'offline'}
          onClick={issue}
        >
          <KeyRound />
          {saved ? tr('Replace it') : failed ? tr('Try again') : tr('Make my private link')}
        </button>
      </SettingsFoot>
    </section>
  )
}

export function SignOut() {
  const { board, g, me, admin, send, busy, status, demo, back, go, loadSquads } = useClub()
  const current = board.devices.find((d) => d.current),
    others = board.devices.filter((d) => !d.current)
  const safe = others.length > 0 || (admin ? !board.recoveryReminder : board.hasBackup)
  const [groups, set] = useState<Lobby['groups']>([])
  useEffect(() => {
    if (!loadSquads || demo) return
    const controller = new AbortController()
    void loadSquads(controller.signal)
      .then((list) => {
        if (list && !controller.signal.aborted) set(list.filter((s) => !s.pending && s.id !== g.id))
      })
      .catch(() => {})
    return () => controller.abort()
  }, [g.id, demo, loadSquads])
  const offline = status === 'offline'
  const [failed, fail] = useState(false)
  return (
    <section className="setting-series">
      <SettingTitle label={demo ? tr('End the demo?') : tr('Sign out here?')}>
        {demo
          ? tr('The made-up squad goes from this device. You can start it again any time.')
          : safe
            ? phrase('You’ll be signed out of {0} on this device only.', g.name)
            : tr('This is the only place you’re signed in, and you haven’t saved a way back.')}
      </SettingTitle>
      {!demo && (
        <>
          <SettingsBlock
            group={{
              items: [
                {
                  key: 'here',
                  Icon: deviceIcon(current?.label ?? ''),
                  label: current?.label || tr('This device'),
                  note: phrase('Signed in as {0}', player(g, me)!.name),
                },
                !safe && {
                  key: 'danger',
                  Icon: TriangleAlert,
                  label: tr('You could be locked out'),
                  note: admin
                    ? tr('You run this squad, so there’s nobody who can let you back in.')
                    : undefined,
                },
                !!others.length && {
                  key: 'others',
                  Icon: Check,
                  label: tr('Other signed-in devices · {0}', others.length),
                  note: tr('Use one of them to come back'),
                },
                ...groups.map((s) => ({
                  key: s.id,
                  Icon: Check,
                  label: tr('{0} stays signed in', s.name),
                })),
              ],
            }}
          />
          <p>{tr('Nothing’s deleted. Your matches, photo and numbers stay in the squad.')}</p>
          {failed ? (
            <p role="alert">
              {tr('This device is still signed in on the server. Check your signal and try again.')}
            </p>
          ) : (
            offline && <p role="status">{tr('You’re offline. Try again when you’re connected.')}</p>
          )}
        </>
      )}
      <SettingsFoot>
        {demo ? (
          <a className="btn primary" href={liveEntry}>
            {tr('End the demo')}
          </a>
        ) : (
          <>
            {!safe && (
              <button className="btn primary" onClick={() => go('account/recovery')}>
                {tr('Save a way back first')}
              </button>
            )}
            <button
              className={safe ? 'btn primary' : 'btn soft'}
              disabled={busy || offline}
              onClick={async (event) => {
                const button = event.currentTarget
                // The page already explains a lost connection. Keep the general
                // notice if the player navigated away while waiting.
                const reply = await send(
                  { op: 'leave' },
                  undefined,
                  undefined,
                  (error) => button.isConnected && error instanceof Problem && error.code === 'network',
                )
                if (!reply) fail(true)
              }}
            >
              {safe ? tr('Sign out') : tr('Sign out anyway')}
            </button>
          </>
        )}
        <button className="btn soft" onClick={back}>
          {demo ? tr('Keep playing') : tr('Stay signed in')}
        </button>
      </SettingsFoot>
    </section>
  )
}
