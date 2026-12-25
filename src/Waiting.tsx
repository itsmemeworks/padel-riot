import { useState, type FormEvent } from 'react'
import { Bell, Check, Clock3 } from 'lucide-react'
import type { Reply } from '../shared/protocol'
import type { Run } from './context'
import { alertSupport, browserSubscription } from './browserAlerts'
import { PhotoChoice } from './Photo'
import { Share } from './ui'
import { Pretend, chalkPlayer } from './PlayAlong'
import { firstCourt } from '../shared/court-name'
import { locale, phrase, problemText, tr } from './language'
import { standalone } from './edition'
import { tidyPhrase } from '../shared/identity'

type Pending = NonNullable<Reply['waiting']>

function ApprovalAlert({ waiting, run, returnTip }: { waiting: Pending; run: Run; returnTip: boolean }) {
  const [busy, setBusy] = useState(false),
    [error, fail] = useState('')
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
        <small>
          {waiting.vapid
            ? tr(
                'In Safari, tap Share, then Add to Home Screen. Open Padel Riot from its icon and link the device if asked. Enable alerts there.',
              )
            : tr('In Safari, tap Share, then Add to Home Screen. Tap More if needed.')}
        </small>
      </div>
    )
  if (standalone || (!waiting.alert && (!waiting.vapid || !capable))) return null
  if (denied && !waiting.alert)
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
        fail(tr('Allow notifications in your browser to continue.'))
        return
      }
      const sub = await browserSubscription(waiting.vapid)
      await run({ op: 'approvalAlert', delivery: { subscription: sub.toJSON() } })
    } catch {
      fail(tr('Alerts could not be enabled. Check browser permissions and try again.'))
    } finally {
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
        onClick={toggle}
      >
        {waiting.alert ? <Check /> : <Bell />}
        {busy
          ? tr('One moment…')
          : waiting.alert
            ? tr('Approval alert on · Turn off')
            : tr('Tell me when I’m in')}
      </button>
      {error ? (
        <small role="alert">{error}</small>
      ) : (
        <small>{tr('One alert on this device. Match alerts stay off.')}</small>
      )}
    </div>
  )
}
function WaitingProfile({ waiting: w, run }: { waiting: Pending; run: Run }) {
  const [alias, setAlias] = useState(w.alias || '')
  const [photo, setPhoto] = useState<string | undefined>()
  const [busy, setBusy] = useState(false),
    [reading, read] = useState(false)
  const [error, fail] = useState(''),
    [saved, success] = useState(false)
  const value = tidyPhrase(alias)
  const valid = value.length <= 10 && value.split(/\s+/).length <= 2
  const changed = value !== (w.alias || '') || (w.photos && photo !== undefined && !saved)
  const restored = w.hasPhoto && photo === undefined
  async function save(e: FormEvent) {
    e.preventDefault()
    if (!changed || !valid || busy || reading) return
    setBusy(true)
    fail('')
    success(false)
    try {
      await run({
        op: 'waitingProfile',
        alias: value,
        ...(w.photos && photo !== undefined ? { photo: photo || null } : {}),
      })
      setAlias(value)
      success(true)
    } catch (e) {
      fail(problemText((e as Error).message))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="waiting-profile" onSubmit={save}>
      <b>{tr('While you wait')}</b>
      {w.photos && (
        <PhotoChoice
          person={{ id: 'me', name: w.name, courtName: w.courtName }}
          photo={photo}
          change={(v) => {
            setPhoto(v)
            success(false)
            fail('')
          }}
          loading={read}
          disabled={busy}
        />
      )}
      {w.photos && restored && (
        <div className="side-by">
          <small>{tr('Player photo ready')}</small>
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
        </div>
      )}
      <label>
        {tr('Catchphrase')}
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
      <small className={valid ? '' : 'error'}>{tr('Optional · Two words, ten characters')}</small>
      {error && <small role="alert">{error}</small>}
      <button
        type="submit"
        className="btn soft compact"
        disabled={busy || reading || !changed || !valid}
      >
        {busy ? tr('One moment…') : tr('Save profile')}
      </button>
      {saved && <small role="status">{tr('Profile saved')}</small>}
    </form>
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
}: {
  play: () => void
  waiting: Pending
  run: Run
  returning: boolean
}) {
  const [busy, setBusy] = useState(false),
    [error, fail] = useState('')
  const { apple, installed } = alertSupport()
  const returnTip = apple && !installed && !standalone && !w.alert
  async function leave() {
    setBusy(true)
    try {
      await run({ op: 'leave' })
    } catch (e) {
      fail(problemText((e as Error).message))
      setBusy(false)
    }
  }
  return (
    <>
      <div className="label">
        <Clock3 /> {tr('Waiting for approval')}
      </div>
      <h1>{phrase('Almost in, {0}.', w.courtName ?? w.name)}</h1>
      {returning && <p role="status">{tr('Your request’s in. No second serve needed.')}</p>}
      {w.organiser && w.squad && (
        <p className="waiting-for">
          {phrase('One nod from {0} and you’re in {1}.', <b>{w.organiser}</b>, <b>{w.squad}</b>)}
        </p>
      )}
      {!returnTip && <small>{tr('The squad opens automatically once you’re approved.')}</small>}
      <ApprovalAlert waiting={w} run={run} returnTip={returnTip} />
      <details className="join-check-code">
        <summary>{tr('Show my code')}</summary>
        <p>{tr('Send this code privately to the organiser. Never put it in the group chat.')}</p>
        <strong className="big-code">{w.code}</strong>
        <Share copy label={tr('Copy code')} text={w.code} />
      </details>
      {w.squad && <WaitingProfile waiting={w} run={run} />}
      <small>{phrase('Valid until {0}', new Date(w.until).toLocaleString(locale()))}</small>
      <button className="plain withdraw-invite" onClick={leave} disabled={busy}>
        {tr('Withdraw request')}
      </button>
      {error && <small role="alert">{error}</small>}
      <button className="btn soft" onClick={play}>
        {tr('Try a pretend night')}
      </button>
    </>
  )
}
