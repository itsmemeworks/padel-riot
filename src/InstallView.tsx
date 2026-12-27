import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { Check, EllipsisVertical, MonitorDown, Share, SquarePlus, Smartphone, Link2 } from 'lucide-react'
import { useDark } from './Theme'
import { useClub } from './context'
import { tr } from './language'
import { sitePrefix } from './edition'
import { alertSupport } from './browserAlerts'
import { deepUrl } from './api'
import { NightSheet } from './NightSheet'
import { NightCourt } from './NightCourt'
import { PrivateCopy } from './PrivateCopy'
import { alreadyAdded, canInstall, requestInstall, watchInstall } from './installPrompt'
import type { KeyResult } from '../shared/protocol'
import './install-view.css'

type Method = 'iphone' | 'android' | 'desktop' | 'mac' | 'inside'
export function insideChat() {
  return /WhatsApp|FBAN|FBAV|Instagram|Line\/|;\s*wv\)/i.test(navigator.userAgent)
}

// A link inside a chat can be handed to a full browser before joining, but
// neither a recovery nor a session credential should ever take that shortcut.
export function installMethod(): Method | undefined {
  const { installed, apple } = alertSupport()
  if (installed || alreadyAdded() || insideChat()) return
  if (apple) return 'iphone'
  if (/Android/.test(navigator.userAgent)) return 'android'
  if (canInstall() || /Chrome\/|Edg\//.test(navigator.userAgent)) return 'desktop'
  if (/Macintosh.*Safari\//.test(navigator.userAgent)) return 'mac'
}
export function installLabel(method: Method) {
  switch (method) {
    case 'desktop':
      return tr('Give it its own window.')
    case 'mac':
      return tr('Keep it in the Dock.')
    case 'inside':
      return tr('Open this in your browser.')
    default:
      return tr('Put it on your phone.')
  }
}

function Glyph({ children, on, wide }: { children: ReactNode; on?: boolean; wide?: boolean }) {
  return (
    <span className={'install-glyph' + (on ? ' on' : '') + (wide ? ' long' : '')} aria-hidden>
      {children}
    </span>
  )
}

type Step = [string, string?, ReactNode?]
function instructions(method: Method | 'done'): { lead: string; steps: Step[] } {
  switch (method) {
    case 'iphone':
      return {
        lead: tr('It opens like an app, and on an iPhone it’s the only way we can send you alerts.'),
        steps: [
          [
            tr('Press Share'),
            tr('It’s in Safari’s toolbar. You might need the three dots first.'),
            <Glyph>
              <Share />
              {tr('Share')}
            </Glyph>,
          ],
          [
            tr('Choose Add to Home Screen'),
            tr('Scroll down a bit if you can’t see it.'),
            <Glyph wide>
              {tr('Add to Home Screen')}
              <SquarePlus />
            </Glyph>,
          ],
          [
            tr('Press Add, then open it from there'),
            tr('If it asks who you are, paste a device link from this browser.'),
            <Glyph on>
              <Check />
              {tr('Add')}
            </Glyph>,
          ],
        ],
      }
    case 'android':
      return {
        lead: tr('It sits with your other apps and takes up almost no room.'),
        steps: [
          [tr('Press the button below'), tr('Your browser asks you to confirm.')],
          [
            tr('Nothing happened?'),
            tr('Open the browser menu and choose Install app.'),
            <Glyph>
              <EllipsisVertical />
              {tr('Install app')}
            </Glyph>,
          ],
        ],
      }
    case 'desktop':
      return {
        lead: tr('Handy for the table, the chat and anything with a lot of numbers in it.'),
        steps: [
          [tr('Press the button below'), tr('Chrome and Edge ask you to confirm.')],
          [
            tr('Or use the address bar'),
            tr('Look for this at the right-hand end.'),
            <Glyph>
              <MonitorDown />
              {tr('Install')}
            </Glyph>,
          ],
        ],
      }
    case 'mac':
      return {
        lead: tr('Safari can turn a site into an app. This one’s worth it.'),
        steps: [
          [tr('Open the File menu')],
          [
            tr('Choose Add to Dock'),
            '',
            <Glyph>
              <SquarePlus />
              {tr('Add to Dock')}
            </Glyph>,
          ],
          [
            tr('Open it from the Dock'),
            tr('If it asks who you are, paste a device link from this browser.'),
          ],
        ],
      }
    case 'inside':
      return {
        lead: tr(
          'You’re looking at it inside another app, which can’t add it to your phone and might forget you.',
        ),
        steps: [
          [tr('Copy the link')],
          [tr('Paste it into Safari or Chrome'), tr('Your invite will still be there.')],
        ],
      }
    case 'done':
      return { lead: tr('Open it from its icon next time. You can close this tab.'), steps: [] }
  }
}

function DeviceAccess() {
  const { busy, send, g, now, status } = useClub()
  const [link, set] = useState<KeyResult>()
  const [failed, fail] = useState(false)
  const usable = link && link.until && link.until > now
  return (
    <>
      <small id="install-access">
        {tr(
          'Copy a private link first. It replaces your last device link, works once and expires in ten minutes. Never share it.',
        )}
      </small>
      {usable && link ? (
        <PrivateCopy primary text={deepUrl(g.id, link.kind, link.value)} label={tr('Copy link')} />
      ) : (
        <button
          type="button"
          className="btn primary"
          aria-describedby="install-access"
          disabled={busy || status === 'offline'}
          onClick={async () => {
            fail(false)
            const result = await send({ op: 'issue', kind: 'link' })
            if (result?.token) set(result.token)
            else fail(true)
          }}
        >
          <Link2 />
          {tr('Make a device link')}
        </button>
      )}
      {status === 'offline' ? (
        <p role="status">{tr('Trying to reconnect…')}</p>
      ) : failed ? (
        <p role="alert">{tr('Check your connection and try again.')}</p>
      ) : null}
    </>
  )
}

function Picture({ desktop }: { desktop: boolean }) {
  if (desktop)
    return (
      <div className="install-window door-court" aria-hidden>
        <span>
          <i />
          <i />
          <i />
        </span>
        <div>
          <b className="night-shout">{tr('Who’s in Thursday?')}</b>
          <NightCourt
            turf="blue"
            night={false}
            players={[0, 1, 2, 6].map((avatar, i) => ({
              id: 'install-' + i,
              avatar,
              colour: i,
              name: '',
            }))}
            scale={2.1}
            label={() => ''}
          />
        </div>
      </div>
    )
  return (
    <div className="install-home door-court" aria-hidden>
      <div>
        <div>
          {Array.from({ length: 9 }, (_, i) =>
            i === 4 ? (
              <b key={i}>
                <img alt="" src={sitePrefix + '/racket-on-light.svg'} />
                Padel Riot
              </b>
            ) : (
              <i key={i} />
            ),
          )}
        </div>
      </div>
    </div>
  )
}

export function InstallView({
  method,
  invite,
  close,
}: {
  method: Method
  invite?: string
  close: () => void
}) {
  const dark = useDark()
  const done = useSyncExternalStore(watchInstall, alreadyAdded)
  const ready = useSyncExternalStore(watchInstall, canInstall)
  const desktop = method === 'mac' || method === 'desktop'
  const auto = method === 'android' || method === 'desktop'
  const { lead, steps } = instructions(done ? 'done' : method)
  const title = done ? tr('It’s on there.') : installLabel(method)
  // The install event is single-use. A dismissed browser prompt leaves the
  // manual instructions in place. Only appinstalled confirms success.
  const visible = auto && !ready ? steps.slice(1) : steps
  return (
    <NightSheet page key={String(done)} title={title} kind="install-story" close={close}>
      <div data-theme={dark ? 'night' : 'day'} className="door-page">
        <div className="door-flow">
          <div className="door-story">
            <h2 aria-hidden className="night-shout">
              {title}
            </h2>
            <p className="night-lead">{lead}</p>
            <Picture desktop={desktop} />
          </div>
          {visible.length > 0 && (
            <ol className="door-form install-steps">
              {visible.map(([main, hint, glyph], i) => (
                <li key={main}>
                  <span aria-hidden>{i + 1}</span>
                  <div>
                    <b>{main}</b>
                    {hint && <p>{hint}</p>}
                    {glyph}
                  </div>
                </li>
              ))}
            </ol>
          )}
          <div className="door-dock">
            {done ? (
              <button type="button" className="btn primary" onClick={close}>
                {tr('Carry on here')}
              </button>
            ) : (
              <>
                {auto ? (
                  ready && (
                    <button type="button" className="btn primary" onClick={requestInstall}>
                      {desktop ? tr('Install Padel Riot') : tr('Add it to my phone')}
                    </button>
                  )
                ) : method === 'inside' ? (
                  invite && <PrivateCopy primary label={tr('Copy the link')} text={invite} />
                ) : (
                  <DeviceAccess />
                )}
                <button
                  type="button"
                  className={'btn ' + (auto && !ready ? 'primary' : 'soft')}
                  onClick={close}
                >
                  {auto && !ready ? tr('Done') : tr('Not now')}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </NightSheet>
  )
}

export function HandOffInvite({ invite }: { invite: string }) {
  const [open, show] = useState(false)
  if (!insideChat()) return null
  return (
    <>
      <button
        type="button"
        className="btn soft"
        onClick={(event) => {
          // Safari doesn't focus a button when tapped. Give the sheet a return target.
          event.currentTarget.focus({ preventScroll: true })
          show(true)
        }}
      >
        <Smartphone />
        {installLabel('inside')}
      </button>
      {open && <InstallView method="inside" invite={invite} close={() => show(false)} />}
    </>
  )
}
