import { useEffect, useState, type FormEvent } from 'react'
import { LockFace } from './LockFace'
import { InstallLines } from './AlertSettings'
import { Bell, Check } from 'lucide-react'
import type { Reply } from '../shared/protocol'
import type { Run } from './context'
import { alertSupport, browserSubscription } from './browserAlerts'
import { CropPhoto } from './CropPhoto'
import { avatarTint } from './design'
import { Avatar } from './ui'
import { ClubCourt, Door, DoorTop } from './Door'
import { GateRow, NumberCheck } from './Gate'
import { NightSheet } from './NightSheet'
import { goto } from './navigation'
import { Pretend, chalkPlayer } from './PlayAlong'
import { firstCourt } from '../shared/court-name'
import { locale, phrase, problemText, tr } from './language'
import { standalone } from './edition'
import { tidyPhrase } from '../shared/identity'

type Pending = NonNullable<Reply['waiting']>

function ApprovalAlert({ waiting, run, returnTip }: { waiting: Pending; run: Run; returnTip: boolean }) {
  const [busy, setBusy] = useState(false),
    [error, fail] = useState('')
  const [show, ask] = useState(false)
  const { capable } = alertSupport()
  const denied = capable && Notification.permission === 'denied'
  if (returnTip)
    return (
      <div className="waiting-alert waiting-return">
        <strong>
          {tr(
            'Keep this link. Once you’re approved, open it again in the same browser to go straight in.',
          )}
        </strong>
        <button type="button" className="btn soft" onClick={() => ask(true)}>
          {tr('Add to Home Screen')}
        </button>
        {show && (
          <NightSheet
            title={tr('Put it on your Home Screen first.')}
            close={() => ask(false)}
            foot={
              <button className="btn tall primary" onClick={() => ask(false)}>
                {tr('I’ve added it')}
              </button>
            }
          >
            <InstallLines />
          </NightSheet>
        )}
      </div>
    )
  if (standalone || (!waiting.alert && (!waiting.vapid || !capable))) return null
  if (denied && !waiting.alert && !error)
    return (
      <small>
        {tr(
          'Notifications are blocked. Allow them in this browser’s site settings, then reopen this page.',
        )}
      </small>
    )
  async function toggle() {
    if (busy) return
    setBusy(true)
    fail('')
    try {
      if (waiting.alert) {
        await run({ op: 'approvalAlert', delivery: null })
        return
      }
      if (!waiting.vapid || (await Notification.requestPermission()) !== 'granted') {
        fail(tr('No alerts, then. Open the app to see whether you’re in.'))
        return
      }
      const sub = await browserSubscription(waiting.vapid)
      await run({ op: 'approvalAlert', delivery: { subscription: sub.toJSON() } })
    } catch {
      fail(tr('Alerts could not be enabled. Check browser permissions and try again.'))
    } finally {
      ask(false)
      setBusy(false)
    }
  }
  return (
    <div className="waiting-alert">
      <button
        type="button"
        className={'btn ' + (waiting.alert ? 'soft' : 'primary')}
        aria-pressed={!!waiting.alert}
        disabled={busy}
        onClick={waiting.alert ? toggle : () => ask(true)}
      >
        {waiting.alert ? <Check /> : <Bell />}
        {busy
          ? tr('One moment…')
          : waiting.alert
            ? tr('Approval alert on · Turn off')
            : tr('Tell me when I’m in')}
      </button>
      {show && !waiting.alert && (
        <NightSheet
          kind="alerts-option"
          title={tr('Want to know when you’re in?')}
          close={() => ask(false)}
          foot={
            <>
              <button type="button" className="btn primary tall" onClick={toggle} disabled={busy}>
                {tr('Tell me')}
              </button>
              <button type="button" className="btn soft" onClick={() => ask(false)} disabled={busy}>
                {tr('Not now')}
              </button>
            </>
          }
        >
          <p>
            {tr(
              '{0} has to let you in. We can tell this browser the moment it happens.',
              waiting.organiser || tr('The organiser'),
            )}
          </p>
          <LockFace type="approval" />
          <small>{tr('One alert, for this. Say no and you can still open the app to check.')}</small>
        </NightSheet>
      )}
      {error ? (
        <small role="alert">{error}</small>
      ) : (
        <small>{tr('One alert on this device. Match alerts stay off.')}</small>
      )}
    </div>
  )
}
function WaitingProfile({
  waiting: w,
  run,
  exit,
  preview,
  remember,
}: {
  waiting: Pending
  run: Run
  exit: string
  preview?: string
  remember: (picture?: string) => void
}) {
  const [alias, setAlias] = useState(w.alias || '')
  const [photo, setPhoto] = useState<string | undefined>()
  const [busy, setBusy] = useState(false)
  const [cropping, crop] = useState(false)
  useEffect(() => {
    if (!w.photos) {
      crop(false)
      setPhoto(undefined)
    }
  }, [w.photos])
  const portrait = w.photos ? (photo ?? preview) : undefined
  const coin = { id: 'me', name: w.name, courtName: w.courtName, colour: w.colour, photo: portrait }
  const [error, fail] = useState(''),
    [saved, success] = useState(false)
  const value = tidyPhrase(alias)
  const valid = value.length <= 10 && value.split(/\s+/).length <= 2
  const changed = value !== (w.alias || '') || (w.photos && photo !== undefined && !saved)
  const restored = w.hasPhoto && photo === undefined
  async function save(e: FormEvent) {
    e.preventDefault()
    if (!changed || !valid || busy || cropping) return
    setBusy(true)
    fail('')
    success(false)
    try {
      await run({
        op: 'waitingProfile',
        alias: value,
        ...(w.photos && photo !== undefined ? { photo: photo || null } : {}),
      })
      if (w.photos && photo !== undefined) remember(photo || undefined)
      setAlias(value)
      success(true)
      goto(exit)
    } catch (e) {
      fail(problemText((e as Error).message))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <form className="door-flow" onSubmit={save}>
        <div className="door-story waiting-coin">
          <Avatar p={coin} size={150} />
          {value && <q>{value}</q>}
          <div className="night-panel side-by">
            <strong>{tr('How they’ll see you')}</strong>
            {[25, 38, 54].map((size) => (
              <Avatar key={size} p={coin} size={size} decorative />
            ))}
          </div>
        </div>
        <section className="door-form">
          <div className="waiting-profile">
            <h1 className="night-title">{tr('Your coin')}</h1>
            {!w.photos && <p>{tr('This squad doesn’t use photos, so everybody’s an initial.')}</p>}
            {w.photos && (
              <>
                <div className="button-row">
                  <button
                    className="btn soft compact"
                    type="button"
                    disabled={busy}
                    onClick={() => crop(true)}
                  >
                    {tr('Choose photo')}
                  </button>
                  {(portrait || restored) && (
                    <button
                      type="button"
                      className="plain"
                      disabled={busy}
                      onClick={() => {
                        setPhoto('')
                        success(false)
                      }}
                    >
                      {tr('Remove photo')}
                    </button>
                  )}
                </div>
                {restored && !portrait && <small>{tr('Player photo ready')}</small>}
                <small>{tr('Anyone with a valid squad invite can see player photos.')}</small>
              </>
            )}
            <label>
              {tr('Your catchphrase')}
              <input
                autoComplete="off"
                aria-label={tr('Catchphrase')}
                maxLength={10}
                value={alias}
                disabled={busy}
                onChange={(e) => {
                  setAlias(e.target.value)
                  success(false)
                  fail('')
                }}
                aria-invalid={!valid}
              />
            </label>
            <small className={valid ? '' : 'error'}>
              {tr('Up to two words and ten characters. They can throw it back at you in the chat.')}
            </small>
            <div className="button-row">
              {[tr('My shout.'), tr('Unlucky.'), tr('Long!')]
                .filter((t) => tidyPhrase(t).length <= 10 && tidyPhrase(t).split(/\s+/).length <= 2)
                .map((t) => (
                  <button
                    key={t}
                    type="button"
                    className="btn soft compact"
                    disabled={busy}
                    onClick={() => {
                      setAlias(t)
                      success(false)
                    }}
                  >
                    {t}
                  </button>
                ))}
            </div>
            {error && <small role="alert">{error}</small>}
            {saved && <small role="status">{tr('Profile saved')}</small>}
          </div>
        </section>
        <footer className="door-dock">
          <button
            type="submit"
            className="btn primary"
            disabled={busy || cropping || !valid}
            onClick={(e) => {
              if (!changed) {
                e.preventDefault()
                goto(exit)
              }
            }}
          >
            {busy ? tr('One moment…') : tr('That’s me')}
          </button>
        </footer>
      </form>
      {cropping && w.photos && (
        <CropPhoto
          heading={tr('Choose photo')}
          close={() => crop(false)}
          apply={(data) => {
            setPhoto(data)
            success(false)
            fail('')
            crop(false)
          }}
        >
          <small>{tr('Anyone with a valid squad invite can see player photos.')}</small>
        </CropPhoto>
      )}
    </>
  )
}
export function WaitingNight({ waiting: w, close }: { waiting: Pending; close: () => void }) {
  const organiser = w.organiser ? firstCourt(w.organiser) : ''
  return (
    <Pretend
      you={{ id: 'you', name: w.courtName || firstCourt(w.name) }}
      others={[
        { id: 'organiser', name: organiser || tr('Host') },
        chalkPlayer('Finn', 1),
        chalkPlayer('Jay', 2),
      ]}
      organiser={organiser || tr('Organiser')}
      close={close}
    />
  )
}
export function Waiting({
  waiting: w,
  run,
  returning,
  play,
  retry,
  id,
  coin,
}: {
  play: () => void
  retry?: () => void
  waiting: Pending
  run: Run
  returning: boolean
  id: string
  coin: boolean
}) {
  const [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [taking, withdraw] = useState(false)
  // A waiting session receives only a photo flag. Reuse the image the player
  // just made while they remain here, without putting it in browser storage.
  const [image, remember] = useState<string>()
  const preview = w.photos && w.hasPhoto ? image : undefined
  useEffect(() => {
    if (!w.photos || !w.hasPhoto) remember(undefined)
  }, [w.photos, w.hasPhoto])
  const player = {
    id: 'waiting',
    name: w.name,
    courtName: w.courtName,
    colour: w.colour,
    photo: preview,
  }
  const { apple, installed } = alertSupport()
  const returnTip = apple && !installed && !standalone && !w.alert
  const host = w.organiser || tr('The organiser')
  const base = 's/' + id + '/start'
  async function leave() {
    setBusy(true)
    try {
      await run({ op: 'leave' })
    } catch (e) {
      fail(problemText((e as Error).message))
      setBusy(false)
    }
  }
  if (coin && w.squad)
    return (
      <Door
        moment="agree"
        keep
        backdrop={avatarTint(w.colour)}
        kind="gate-page gate-coin"
        top={<DoorTop exit={'#' + base} label={tr('Your coin')} prefs={false} />}
      >
        <WaitingProfile waiting={w} run={run} exit={base} preview={preview} remember={remember} />
      </Door>
    )
  return (
    <Door kind="gate-page" moment="replies" top={<DoorTop />}>
      <section className="door-flow">
        <div className="door-story">
          <h1 className="night-shout">{tr('Nearly in.')}</h1>
          <span className="sr-only">{w.squad}</span>
          <p className="night-lead waiting-for">
            {tr('{0}’s been asked. The second they say yes, you’re on this court.', host)}
          </p>
          {returning && <p role="status">{tr('Your request’s in. No second serve needed.')}</p>}
          {w.squad && <strong className="wide-note">{w.squad}</strong>}
        </div>
        <ClubCourt squad={w.squad || ''} me={player} join moment="replies" />
        <div className="door-form">
          <div className="night-panel flush gate-box">
            {w.squad && (
              <GateRow
                icon={<Avatar p={player} decorative />}
                title={w.alias ? '“' + w.alias + '”' : tr('Make your coin while you wait')}
                note={
                  w.hasPhoto
                    ? tr('Player photo ready')
                    : w.photos
                      ? tr('A photo or your initial, and a catchphrase')
                      : tr('Your catchphrase')
                }
                open={() => goto(base + '/coin')}
              />
            )}
            <NumberCheck guest person={host} code={w.code} />
          </div>
          <div className="gate-time">
            <small>
              {phrase(
                'Open until {0}',
                new Date(w.until).toLocaleString(locale(), {
                  weekday: 'long',
                  hour: '2-digit',
                  minute: '2-digit',
                }),
              )}
            </small>
            <button type="button" onClick={() => withdraw(true)}>
              {tr('Take it back')}
            </button>
          </div>
          <button className="btn soft" onClick={play}>
            {tr('Try a pretend night')}
          </button>
        </div>
        <footer className="door-dock">
          {retry ? (
            <button className="btn primary" onClick={retry}>
              {tr('Offline · Retry')}
            </button>
          ) : (
            <ApprovalAlert waiting={w} run={run} returnTip={returnTip} />
          )}
          {!returnTip && !w.alert && (
            <small>{tr('The squad opens automatically once you’re approved.')}</small>
          )}
        </footer>
      </section>
      {taking && (
        <NightSheet title={tr('Take back your request?')} close={() => withdraw(false)}>
          <p>
            {tr(
              '{0} won’t see it any more, and your coin goes too. You can ask again while the invite works.',
              host,
            )}
          </p>
          <button className="btn primary" disabled={busy} onClick={leave}>
            {tr('Take it back')}
          </button>
          <button className="btn soft" disabled={busy} onClick={() => withdraw(false)}>
            {tr('Keep waiting')}
          </button>
          {error && <p role="alert">{error}</p>}
        </NightSheet>
      )}
    </Door>
  )
}
