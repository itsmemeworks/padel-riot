import { useEffect, useState } from 'react'
import { Check, KeyRound, Lock, MapPin, Palette, Users, Copy, Download, X } from 'lucide-react'
import { Door, DoorTop } from './Door'
import { useClub } from './context'
import { active, name, player, type Preferences } from './display'
import { tr } from './language'
import { NightCourt } from './NightCourt'
import { NightSheet } from './NightSheet'
import { Row } from './FirstHome'
import { readSlate, writeSlate } from './pencil'
import { useSaveSettings } from './useSaveSettings'
import { Toggle, Avatar, download } from './ui'
import { ZoneField } from './TimeZone'
import { cloud } from './edition'
import { settings as rule } from '../shared/schema'
import { ShareUsage } from './Plan'
import './entry.css'

export function Filling() {
  const { board, me, g, go, dark, admin } = useClub()
  const people = active(g),
    self = player(g, me)!
  const four = people.length >= 4
  const message = four
    ? tr('Four. That’s a match.')
    : people.length === 1
      ? tr('One in. Three to go.')
      : people.length === 2
        ? tr('{0}’s in. That’s two.', name(g, people[1].id))
        : tr('Three in. One to go.')
  const detail = four
    ? tr('Find a night that suits, or put in the court you’ve booked. More people can join any time.')
    : people.length === 1
      ? tr('It’s your court, {0}. Everyone who joins gets a coin on it.', name(g, me))
      : people.length === 2
        ? tr('Two more and you can play. The rest will want in once they see it.')
        : tr('One more and you can play.')
  const spots = [self, ...people.filter((p) => p.id !== me)].slice(0, 4)
  const save = !!board.recoveryReminder && !(Number(readSlate(board).remind) > board.now)
  return (
    <Door moment="five" kind="filling" top={<DoorTop prefs={false} />}>
      <div className="door-flow">
        <div className="door-story" aria-live="polite" aria-atomic="true">
          <h1 className="night-title">{message}</h1>
          <p className="night-lead">{detail}</p>
        </div>
        <div className="door-court">
          <NightCourt
            moment="five"
            turf="blue"
            layout="wall"
            inscription={g.name}
            scale={2.3}
            night={dark}
            players={Array.from({ length: 4 }, (_, i) => spots[i] ?? null)}
            select={(p) => go('player/' + p.id)}
          />
        </div>
        <div className="door-form">
          <div className="night-panel flush">
            {save && admin && (
              <Row
                icon={KeyRound}
                title={tr('Save your way back in')}
                detail={tr('There’s no password, so do this today')}
                to="save-link"
              />
            )}
            <Row
              art={<Avatar p={self} decorative />}
              title={tr('Make your coin')}
              detail={
                g.settings.photos
                  ? tr('A photo or your initial, and a catchphrase')
                  : tr('Your initial and a catchphrase')
              }
              to="account/profile"
            />
            <Row
              icon={MapPin}
              title={tr('Where do you play?')}
              detail={tr('Your usual court and the house rules')}
              to="start/finish"
            />
            {board.pending.length > 0 && (
              <Row
                icon={Users}
                title={tr('At the gate')}
                detail={String(board.pending.length)}
                to="requests"
              />
            )}
          </div>
        </div>
        <div className="door-dock">
          <button className="btn primary" onClick={() => go(four ? 'find' : 'invite')}>
            <Users />
            {four ? tr('Find a night') : tr('Put your mates on it')}
          </button>
          <button className="btn soft" onClick={() => go(four ? 'book' : '')}>
            {four ? tr('We’ve got a court') : tr('Later')}
          </button>
        </div>
      </div>
    </Door>
  )
}

export function HouseRules() {
  const { board, g, base, busy, status, go, send, back } = useClub()
  const [draft, set] = useState(g.settings)
  const [error, fail] = useState('')
  const [pending, ask] = useState<'photos' | 'chat'>()
  const save = useSaveSettings()
  const offline = status === 'offline'
  const changed = (data: Partial<Preferences>) => {
    set((p) => ({ ...p, ...data }))
    fail('')
  }
  async function apply() {
    if (busy || offline) return
    const data = rule.safeParse({ ...draft, venue: draft.venue.trim() })
    if (!data.success) {
      fail(tr('Check the venue and squad size.'))
      return
    }
    if (await save(g.name, data.data, tr('Settings saved'))) go()
    else fail(tr('Couldn’t save. Your changes are still here.'))
  }
  const confirm = pending === 'photos'
  const least = Math.max(4, active(g).length)
  return (
    <Door
      moment="work"
      top={<DoorTop exit={'#' + base} label={tr('House rules')} prefs={false} />}
      kind="house"
    >
      <form
        className="door-flow"
        onSubmit={(e) => {
          e.preventDefault()
          void apply()
        }}
      >
        <header className="door-story">
          <h1 className="night-title">{tr('The boring bit. It’s short.')}</h1>
          <p className="night-lead">
            {tr('You can change all of this later, and none of it stops you playing.')}
          </p>
        </header>
        <fieldset className="door-form" disabled={busy}>
          <label>
            {tr('Where do you usually play?')}
            <input
              value={draft.venue}
              maxLength={80}
              onChange={(e) => changed({ venue: e.target.value })}
            />
            <small>{tr('We’ll fill it in when somebody adds a match.')}</small>
          </label>
          <ZoneField
            label={tr('Your time zone')}
            value={draft.timeZone}
            onChange={(timeZone) => changed({ timeZone })}
          />
          {!cloud && draft.capacity > 0 && (
            <label>
              {tr('Player limit')}
              <select
                value={draft.capacity}
                onChange={(e) => changed({ capacity: Number(e.target.value) })}
              >
                {Array.from({ length: 17 - least }, (_, i) => (
                  <option key={i}>{least + i}</option>
                ))}
              </select>
            </label>
          )}
          <div className="house-toggles night-panel flush">
            <Toggle
              on={draft.chat}
              onChange={(v) => {
                if (!v && g.settings.chat) ask('chat')
                else changed({ chat: v })
              }}
            >
              {tr('Match chat')}
              <small>{tr('Every match gets its own')}</small>
            </Toggle>
            <Toggle
              on={draft.photos}
              onChange={(v) => {
                if (!v && g.settings.photos) ask('photos')
                else changed({ photos: v })
              }}
            >
              {tr('Photos on coins')}
              <small>{tr('Anyone with a working invite can see them')}</small>
            </Toggle>
            <Toggle on={draft.history} onChange={(history) => changed({ history })}>
              {tr('Anyone can add past results')}
              <small>{tr('Otherwise it’s just you')}</small>
            </Toggle>
          </div>
          {((!draft.photos && g.settings.photos) || (!draft.chat && g.settings.chat)) && (
            <p role="status">{tr('This takes effect when you save.')}</p>
          )}
          <div className="night-panel flush">
            <Row
              icon={Palette}
              title={tr('Squad colours and badge')}
              detail={tr('Make it look like yours')}
              to="style/kickoff"
            />
          </div>
          {!cloud && board.usageSharing !== undefined && (
            <ShareUsage
              enabled={board.usageSharing}
              disabled={busy}
              change={(enabled) => {
                void send({ op: 'reporting', enabled }, tr('Usage preference saved'))
              }}
            />
          )}
        </fieldset>
        <div className="door-dock">
          {offline || error ? (
            <p role="alert">
              {offline ? tr('You’re offline. Try again when you’re connected.') : error}
            </p>
          ) : null}
          <button type="submit" disabled={busy || offline} className="btn primary">
            {tr('Save the house rules')}
          </button>
          <button type="button" className="plain" disabled={busy} onClick={back}>
            {tr('Cancel')}
          </button>
        </div>
      </form>
      {pending && (
        <NightSheet
          title={confirm ? tr('Turn photos off for everyone?') : tr('Turn match chat off?')}
          close={() => ask(undefined)}
        >
          <p>
            {confirm
              ? tr(
                  'Everybody’s photo is deleted from the squad, and coins go back to initials. You can’t get the photos back.',
                )
              : tr('All match messages will be deleted. You can’t get them back.')}
          </p>
          <div className="entry-options">
            <button className="btn soft" onClick={() => ask(undefined)}>
              {confirm ? tr('Keep photos') : tr('Keep chat')}
            </button>
            <button
              className="btn entry-danger"
              onClick={() => {
                changed({ [pending]: false })
                ask(undefined)
              }}
            >
              {confirm ? tr('Delete all photos') : tr('Delete all messages')}
            </button>
          </div>
        </NightSheet>
      )}
    </Door>
  )
}

type SavePicker = (opts: { suggestedName: string }) => Promise<{
  createWritable: () => Promise<{ write: (text: string) => Promise<void>; close: () => Promise<void> }>
}>
export function WayBack() {
  const { board, g, me, go, admin, back, send, busy, path, recovery, forgetKey, dark } = useClub()
  const [saved, done] = useState(false)
  const [verify, setVerify] = useState<'copy' | 'file' | false>(false)
  const [pending, setPending] = useState(false)
  const [error, fail] = useState('')
  const [gone, replace] = useState(!recovery)
  const [returning] = useState(!!recovery?.restored)
  const [sheet, show] = useState(!returning)
  const live =
    recovery && (!admin || recovery.reminder === board.recoveryReminder) ? recovery : undefined
  const invalid = gone || (!saved && !live)
  const reminder = board.recoveryReminder
  const first = admin && !!reminder && readSlate(board).seenReminder !== reminder
  useEffect(() => {
    if (sheet && !invalid && first && live?.reminder === reminder)
      writeSlate(board, { ...readSlate(board), seenReminder: reminder })
  }, [sheet, invalid, first, live?.reminder, reminder, board])
  const label = name(g, me)
  const leave = () => {
    forgetKey?.()
    if (path === 'account/recovery') return
    if (path === 'save-link') back()
    else if (path === 'welcome') go('kickoff')
    else go()
  }
  const close = () => {
    if (pending) return
    if (returning) {
      show(false)
      forgetKey?.()
      replace(true)
    } else leave()
  }
  async function renew() {
    const r = await send({ op: 'issue', kind: admin ? 'recovery' : 'backup' })
    if (r?.token) {
      replace(false)
      done(false)
      fail('')
      setVerify(false)
    } else fail(tr('Couldn’t make a new link. Try again.'))
  }
  async function keep(method: 'copy' | 'file' | 'confirm') {
    if (!live || busy || pending) return
    fail('')
    setPending(true)
    if (method !== 'confirm') setVerify(false)
    try {
      if (method === 'copy') await navigator.clipboard.writeText(live.url)
      if (method === 'file') {
        const picker = (window as Window & { showSaveFilePicker?: SavePicker }).showSaveFilePicker
        if (picker) {
          const handle = await picker.call(window, { suggestedName: 'padel-riot.txt' })
          const stream = await handle.createWritable()
          await stream.write(live.url + '\n')
          await stream.close()
        } else {
          download(live.url + '\n', 'padel-riot.txt')
          setVerify('file')
          return
        }
      }
      if (method === 'copy') {
        setVerify('copy')
        return
      }
      if (live.reminder && !(await send({ op: 'savedRecovery', stamp: live.reminder }))) {
        fail(tr('Check your connection and try again.'))
        return
      }
      writeSlate(board, { ...readSlate(board), remind: undefined })
      done(true)
      setVerify(false)
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        fail(tr('Couldn’t save it. Try the other way.'))
    } finally {
      setPending(false)
    }
  }
  const info = (
    <div className="night-panel flush">
      <Row
        icon={Lock}
        title={tr('A password manager is ideal')}
        detail={tr('A locked note works too')}
      />
      <Row
        icon={X}
        title={tr('Never the group chat')}
        detail={
          admin
            ? tr('Anyone who has it can take over the squad')
            : tr('Anyone who has it can sign in as you')
        }
      />
    </div>
  )
  const people = active(g)
  return (
    <Door moment={returning ? 'agree' : 'five'} top={<DoorTop prefs={false} />}>
      <div className="door-flow">
        <div className="door-story">
          <h1 className="night-title">
            {returning ? tr('Welcome back, {0}.', label) : tr('Save your way back in')}
          </h1>
          <p>
            {returning
              ? tr(
                  'Everything’s where you left it. Your old link has stopped working, so save the new one now.',
                )
              : g.name}
          </p>
        </div>
        <div className="door-court">
          <NightCourt
            night={dark}
            moment="five"
            layout="wall"
            turf="blue"
            players={people.slice(0, 4)}
            inscription={g.name}
          />
        </div>
        <div className="door-form">
          {returning ? (
            <>
              <strong>{g.name}</strong>
              <p>{tr('Signed in here. Signed out everywhere else.')}</p>
            </>
          ) : (
            info
          )}
        </div>
        <div className="door-dock">
          {!saved && (
            <button className="btn primary" onClick={() => show(true)}>
              {tr('Save my new link')}
            </button>
          )}
          <button className="btn soft" onClick={leave}>
            {tr('Go to the squad')}
          </button>
        </div>
      </div>
      {sheet && (
        <NightSheet
          title={
            invalid
              ? first
                ? tr('Make a private link')
                : tr('That link only shows once')
              : tr('Save your way back in')
          }
          close={close}
        >
          <div className="entry-stack">
            {invalid ? (
              <>
                <p>
                  {first
                    ? tr(
                        'Create a private link and save it somewhere safe. Any earlier link stops working. You stay signed in here.',
                      )
                    : tr(
                        'For privacy we can’t show it again. A new link works straight away and the old one stops working. You stay signed in here.',
                      )}
                </p>
                <button disabled={pending || busy} className="btn primary" onClick={renew}>
                  {first ? tr('Make my private link') : tr('Make a new link')}
                </button>
                <button className="btn soft" onClick={close}>
                  {tr('Not now')}
                </button>
              </>
            ) : (
              <>
                <p>
                  {admin
                    ? tr(
                        'There’s no password and no email here. If you lose every device, this private link brings your profile and your squad back.',
                      )
                    : tr(
                        'There’s no password and no email here. If you lose every device, this private link brings your profile back.',
                      )}
                </p>
                <div className="entry-key" aria-live="polite">
                  <span role="status" className="sheet-copied">
                    {verify === 'copy' && (
                      <>
                        <Check aria-hidden />
                        {tr('Copied')}
                      </>
                    )}
                  </span>
                  {saved ? (
                    <Row icon={Check} title={tr('Saved')} detail={tr('We’ll stop reminding you.')} />
                  ) : (
                    <Row
                      icon={KeyRound}
                      title={tr('Private link for {0}', label)}
                      detail={tr('Hidden, in case somebody’s looking over your shoulder')}
                      end={<Copy />}
                      tap={() => keep('copy')}
                    />
                  )}
                </div>
                {info}
                {saved ? (
                  <button className="btn primary" onClick={close}>
                    {tr('Done')}
                  </button>
                ) : (
                  <>
                    {verify && (
                      <button className="btn primary" disabled={pending} onClick={() => keep('confirm')}>
                        <Check />
                        {tr('I’ve saved it')}
                      </button>
                    )}
                    <button
                      className={verify ? 'btn soft' : 'btn primary'}
                      disabled={pending || busy}
                      onClick={() => keep('file')}
                    >
                      <Download />
                      {tr('Download the file')}
                    </button>
                    <button
                      className="btn soft"
                      disabled={pending}
                      onClick={() => {
                        writeSlate(board, { ...readSlate(board), remind: board.now + 86400000 })
                        close()
                      }}
                    >
                      {tr('Remind me tomorrow')}
                    </button>
                  </>
                )}
              </>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
        </NightSheet>
      )}
    </Door>
  )
}
