import { useState, useEffect, useRef, type ReactNode } from 'react'
import {
  Bell,
  BellOff,
  BellRing,
  CheckCheck,
  House,
  KeyRound,
  MapPin,
  MessageCircle,
  Moon,
  RefreshCw,
  Settings,
  Share,
  Shuffle,
  SquarePlus,
} from 'lucide-react'
import { alertSupport, browserSubscription, renewLink, systemName } from './browserAlerts'
import { tr } from './language'
import { useClub } from './context'
import { Toggle } from './ui'
import { Page } from './Club'
import { cloud, liveEntry, standalone } from './edition'
import { SettingLine, type SettingItem } from './SettingList'
import { PrivateCopy } from './PrivateCopy'
import { LockFace } from './LockFace'
import './alerts.css'

function observed() {
  return typeof Notification === 'undefined' ? 'unavailable' : Notification.permission
}
function Lines({
  items,
  title,
  children,
}: {
  items: SettingItem[]
  title?: string
  children?: ReactNode
}) {
  return (
    <div className="alert-list">
      {title && <h2>{title}</h2>}
      <div className="settings-box">
        {items.map((item) => (
          <SettingLine key={item.key} item={item} scope="alerts" />
        ))}
        {children}
      </div>
    </div>
  )
}
export function InstallLines() {
  return (
    <Lines
      items={[
        {
          key: 'share',
          Icon: Share,
          label: tr('Press Share in Safari'),
          note: tr('The square with an arrow'),
        },
        {
          key: 'home',
          Icon: SquarePlus,
          label: tr('Choose Add to Home Screen'),
          note: tr('Scroll down if you can’t see it'),
        },
        {
          key: 'open',
          Icon: House,
          label: tr('Open Padel Riot from there'),
          note: tr('Then turn on alerts. You may need to link this phone again'),
        },
      ]}
    />
  )
}
export function InstallAlerts() {
  const { go } = useClub()
  return (
    <Page title={tr('Alerts')}>
      <div className="signal-page signal-alone">
        <div className="signal-intro">
          <h2 className="night-shout">{tr('Put it on your Home Screen first.')}</h2>
          <p>
            {tr('An iPhone only lets a website send alerts once it’s been added. It takes three taps.')}
          </p>
        </div>
        <InstallLines />
        <div className="signal-actions">
          <button className="btn primary tall" onClick={() => go('alerts')}>
            {tr('I’ve added it')}
          </button>
        </div>
      </div>
    </Page>
  )
}
export function Alerts() {
  const { status, board, g, demo, path, me, go, move, send, busy, toast } = useClub()
  const { capable, installed, apple } = alertSupport()
  const [permission, change] = useState(observed)
  const [asking, wait] = useState(false)
  const active = useRef(false)
  const allowed = !!board.vapid && !demo && !standalone
  const install = apple && !installed
  const device = board.devices.find((d) => d.current)
  const on = !!device?.push
  const off = busy || asking || status === 'offline'
  const state = !allowed
    ? 'host'
    : install
      ? 'install'
      : !capable
        ? 'unsupported'
        : permission === 'denied'
          ? 'blocked'
          : on && permission === 'granted'
            ? 'on'
            : 'ask'
  const listen = state === 'on' || state === 'ask'
  useEffect(() => {
    const check = () => change(observed())
    check()
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [path, on])
  const enable = async () => {
    if (standalone) return
    if (active.current || off || !allowed || !capable || !board.vapid || install) return
    active.current = true
    wait(true)
    try {
      const answer = await Notification.requestPermission()
      change(answer)
      if (answer !== 'granted') {
        toast(tr('No alerts, then. It’s all in the inbox.'))
        return
      }
      const sub = await browserSubscription(board.vapid)
      await send({ op: 'push', subscription: sub.toJSON() }, tr('Alerts ready'))
    } catch {
      toast(tr('Alerts could not be enabled. Check browser permissions and try again.'), true)
    } finally {
      active.current = false
      wait(false)
    }
  }
  if (path === 'alerts/install' && allowed && install) return <InstallAlerts />
  if (path === 'alerts/test' && allowed && capable && !install && permission === 'granted')
    return <AlertTest on={on} vapid={board.vapid!} />
  const checkPermission = () => {
    const answer = observed()
    change(answer)
    if (answer === 'denied') toast(tr('Alerts are blocked here.'), true)
  }
  const host = demo ? tr('The demo stays in this browser.') : tr('Your host hasn’t set up alerts.')
  const details = {
    host: {
      h: host,
      p: demo
        ? tr('Bookings, replies and scores land here, one ticket for each night.')
        : cloud
          ? tr('This host hasn’t configured background notifications. The in-app inbox still works.')
          : tr(
              'This squad runs on its own server, and the person who looks after it has to switch alerts on.',
            ),
      action: demo ? (
        <a href={liveEntry} className="btn soft tall">
          {standalone ? tr('Back to website') : tr('Open live squad')}
        </a>
      ) : cloud ? (
        <button className="btn soft tall" onClick={() => go('support')}>
          {tr('Ask support')}
        </button>
      ) : (
        <PrivateCopy
          label={tr('Copy a note for your host')}
          text={tr(
            'Could you turn on browser alerts for our Padel Riot squad? The inbox works, but this server can’t send alerts yet.',
          )}
        />
      ),
    },
    install: {
      h: tr('Put it on your Home Screen first.'),
      p: tr('Open Padel Riot from its icon. You may need to link this device again.'),
      action: (
        <button className="btn primary tall" onClick={() => go('alerts/install')}>
          <SquarePlus />
          {tr('Add to Home Screen')}
        </button>
      ),
    },
    unsupported: {
      h: tr('This app can’t alert you here.'),
      p: tr('Push is unavailable in this browser. Try an installed browser with notification support.'),
      action: null,
    },
    blocked: {
      h: tr('Alerts are blocked here.'),
      p: tr(
        'This browser is set to block them for Padel Riot. Allow notifications in its site settings, then come back.',
      ),
      action: (
        <button className="btn soft tall" onClick={checkPermission}>
          <RefreshCw />
          {tr('I’ve allowed them')}
        </button>
      ),
    },
    ask: {
      h: tr('Know when it’s your night.'),
      p: tr('This browser can tell you about bookings, draws and scores when Padel Riot is closed.'),
      action: (
        <button className="btn primary tall" disabled={off} onClick={enable}>
          <BellRing />
          {asking ? tr('Setting up…') : tr('Turn on alerts')}
        </button>
      ),
    },
    on: {
      h: tr('Alerts are on.'),
      p: tr('For {0}, in this browser. Other squads and devices have their own switch.', g.name),
      action: (
        <button disabled={off} className="btn soft tall" onClick={() => go('alerts/test')}>
          <Bell />
          {tr('Send a test')}
        </button>
      ),
    },
  }[state]
  return (
    <Page title={tr('Alerts')}>
      <div className="signal-page">
        <div className="signal-intro">
          <h2 className="night-shout">{details.h}</h2>
          <p>{details.p}</p>
        </div>
        {details.action && <div className="signal-actions">{details.action}</div>}
        <div className="signal-sample">
          {listen ? (
            <>
              <LockFace />
              <p className="small">
                {tr('No names, scores or places on the lock screen. Those stay in the app.')}
              </p>
            </>
          ) : (
            <div className="alert-fallback">
              <b>{tr('Nothing gets lost')}</b>
              <p>
                {tr('Everything still lands in your inbox, and the app updates itself while it’s open.')}
              </p>
              <button className="btn soft" onClick={() => go('inbox')}>
                {tr('Open the inbox')}
              </button>
            </div>
          )}
        </div>
        <div className="signal-lists">
          <Lines
            title={listen ? tr('What you’ll hear about') : tr('What alerts cover, once they work')}
            items={[
              { key: 'court', Icon: MapPin, label: tr('Bookings'), note: tr('New, moved or cancelled') },
              {
                key: 'draw',
                Icon: Shuffle,
                label: tr('Whether you’re playing'),
                note: tr('And a reserve place, when it’s your turn'),
              },
              {
                key: 'score',
                Icon: CheckCheck,
                label: tr('A score to check'),
                note: tr('Posted or questioned'),
              },
              {
                key: 'key',
                Icon: KeyRound,
                label: tr('Join requests and new devices'),
                note: tr('Requests go to the organiser only'),
              },
            ]}
          />
          <p className="small">
            {tr(
              'Between 22:00 and 08:00, reserve and line-up alerts wait for morning. Unless the match is that night, or before noon.',
            )}
          </p>
          <Lines
            title={tr('What you won’t')}
            items={[
              {
                key: 'chat',
                Icon: MessageCircle,
                label: tr('Chat, reactions and other people’s replies'),
                note: tr('They never send an alert. They wait in the app'),
              },
            ]}
          >
            {g.settings.chat && (
              <Toggle
                on={!!g.players.find((p) => p.id === me)?.muteChat}
                disabled={off}
                onChange={(muted) => move({ type: 'muteChat', muted })}
              >
                <BellOff aria-hidden />
                {tr('Mute chat')}
                <small>{tr('Keeps it out of your inbox too, on all your devices')}</small>
              </Toggle>
            )}
          </Lines>
          {on && !demo && !standalone && (
            <button
              className="plain alarm-off"
              disabled={off}
              onClick={() =>
                send({ op: 'push', subscription: null }, tr('Alerts disabled for this squad'))
              }
            >
              {tr('Turn off alerts for this squad')}
            </button>
          )}
        </div>
      </div>
    </Page>
  )
}
type Step = 'ready' | 'sending' | 'sent' | 'here' | 'repair'
function AlertTest({ on, vapid }: { on: boolean; vapid: string }) {
  const { g, busy, status, go, send, loadSquads, toast } = useClub()
  const [step, show] = useState<Step>(on ? 'ready' : 'repair')
  const inFlight = useRef(false)
  const mounted = useRef(true)
  const [problem, fail] = useState('')
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const disabled = busy || status === 'offline' || step === 'sending'
  const sendOne = async (repair = false) => {
    if (inFlight.current || disabled) return
    inFlight.current = true
    show('sending')
    fail('')
    try {
      if (repair) {
        // Other squads and pending invites can share this browser's
        // PushSubscription. Never revoke theirs to repair this membership.
        const list = await loadSquads?.(new AbortController().signal)
        if (!mounted.current) return
        const exclusive = list?.length === 1 && list[0].id === g.id
        const sub = await renewLink(vapid, exclusive)
        if (!mounted.current) return
        const saved = await send({ op: 'push', subscription: sub.toJSON() })
        if (!mounted.current) return
        if (!saved) {
          show('repair')
          return
        }
      }
      const r = await send({ op: 'testPush' })
      if (!mounted.current) return
      if (!r) {
        show(repair ? 'repair' : 'ready')
        return
      }
      if (!r.sent) {
        fail(tr('Couldn’t send the test.'))
        show('repair')
        return
      }
      show('sent')
    } catch {
      if (mounted.current) {
        show('repair')
        toast(tr('Alerts could not be enabled. Check browser permissions and try again.'), true)
      }
    } finally {
      inFlight.current = false
    }
  }
  const data = {
    ready: { h: tr('Try it now.'), p: tr('We’ll send one alert to this browser. Nobody else gets it.') },
    sending: { h: tr('Sending it.'), p: tr('This takes a few seconds.') },
    sent: {
      h: tr('Sent. Did it turn up?'),
      p: tr('We know it left. Only you can see whether it arrived.'),
    },
    here: {
      h: tr('Good. You’re set.'),
      p: tr('Alerts reach this browser. Any other device needs its own switch.'),
    },
    repair: { h: tr('Let’s find out why.'), p: tr('Start with the first one. It’s usually that.') },
  }[step]
  const support = systemName()
  return (
    <Page title={tr('Test alert')}>
      <div className="signal-page signal-alone">
        <div className="signal-intro" role="status">
          <h2 className="night-shout">{data.h}</h2>
          <p>{data.p}</p>
          {problem && <p role="alert">{problem}</p>}
        </div>
        <div className="signal-sample">
          {step === 'repair' ? (
            <Lines
              items={[
                {
                  key: 'quiet',
                  Icon: Moon,
                  label: tr('Focus or Do Not Disturb'),
                  note: tr('Turn it off for a minute, or let Padel Riot through'),
                },
                {
                  key: 'settings',
                  Icon: Settings,
                  label: support
                    ? tr('Notifications in {0} settings', support)
                    : tr('Your computer’s own settings'),
                  note: tr('It can block a browser even when the browser says yes'),
                },
                {
                  key: 'browser',
                  Icon: BellRing,
                  label: tr('This browser’s link to us'),
                  note: tr('It can go stale. The button below makes a new one'),
                },
              ]}
            />
          ) : (
            <LockFace type={step === 'ready' || step === 'sending' ? 'before' : 'test'} />
          )}
        </div>
        <div className="signal-actions">
          {(step === 'ready' || step === 'sending') && (
            <button
              className="btn tall primary"
              aria-busy={step === 'sending'}
              disabled={disabled || !on}
              onClick={() => sendOne()}
            >
              <Bell />
              {step === 'sending' ? tr('Sending') : tr('Send a test')}
            </button>
          )}
          {step === 'sent' && (
            <>
              <button className="btn tall primary" onClick={() => show('here')}>
                {tr('Yes, it’s here')}
              </button>
              <button className="btn soft" onClick={() => show('repair')}>
                {tr('Nothing came')}
              </button>
            </>
          )}
          {step === 'repair' && (
            <>
              <button disabled={disabled} className="btn tall primary" onClick={() => sendOne(true)}>
                <RefreshCw />
                {tr('Set it up again and test')}
              </button>
              {cloud && (
                <button className="btn soft" onClick={() => go('support')}>
                  {tr('Ask support')}
                </button>
              )}
            </>
          )}
          {step === 'here' && (
            <button className="btn tall primary" onClick={() => go()}>
              {tr('Back to Home')}
            </button>
          )}
        </div>
      </div>
    </Page>
  )
}
