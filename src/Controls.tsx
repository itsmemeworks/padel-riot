import { browserSubscription, alertSupport } from './browserAlerts'
import { tr, phrase } from './language'
import { useState } from 'react'
import { Bell, Check, Monitor, RefreshCw, Share2, Smartphone } from 'lucide-react'
import { useClub } from './context'
import { Toggle } from './ui.js'
import { Page } from './Club'
import { liveEntry, standalone } from './edition'
import { AccountRoot } from './Account'
export function Account() {
  return <AccountRoot />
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
