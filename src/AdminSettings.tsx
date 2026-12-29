import { quantity } from './quantities'
import { useLayoutEffect, useRef, useState } from 'react'
import { Camera, Clock, Globe2, History, MessageCircle, Minus, Plus, Users } from 'lucide-react'
import { useClub } from './context'
import { tr } from './language'
import { active, zone, localTime } from './display'
import { settings } from '../shared/schema'
import { ruleTotals } from '../shared/run-club'
import { cloud } from './edition'
import { SettingLine, SettingsBlock, SettingsFoot, SettingTitle } from './SettingList'
import { TownPicker, townName, townNote } from './CourtTowns'
import { Problem } from './api'
import type { Preferences } from './display'
import { useDraftExit } from './useDraftExit'
import { Toggle } from './ui'
import { Retention } from './Hosting'

function basics(name: string, { venue, timeZone, capacity }: Preferences) {
  return JSON.stringify([name, venue, timeZone, capacity])
}

export function ClubBasics({ clock }: { clock: boolean }) {
  const { board, g, busy, demo, decide, send, back, status, now, editDraft } = useClub()
  const [form, edit] = useState<{ base: string; name: string; draft: Preferences }>()
  const loaded = basics(g.name, g.settings)
  const name = form?.name ?? g.name
  const draft = form?.draft ?? g.settings
  const dirty = basics(name, draft) !== loaded
  const changed = dirty && form?.base !== loaded
  const [waiting, waitFor] = useState<number>()
  const [checking, review] = useState(false)
  function change(name: string, draft: Preferences) {
    editDraft('prefs')
    edit(
      !checking && basics(name, draft) === loaded
        ? undefined
        : { base: dirty && form ? form.base : loaded, name, draft },
    )
  }
  const title = (next: string) => change(next, draft)
  const update = (next: Preferences) => change(name, next)
  useDraftExit(dirty, {
    title: tr('Your changes to the squad settings will be lost.'),
    leave: tr('Leave without saving?'),
    stay: tr('Keep editing'),
    retains: (path) => ['admin/setup', 'admin/zone', 'organiser/setup', 'organiser/zone'].includes(path),
  })
  const count = active(g).length,
    minimum = Math.max(4, count)
  const limited = !cloud || demo
  const current = draft.timeZone ?? zone
  // Saving this form must never switch off photos, chat or history
  // changed elsewhere, even when the organiser explicitly keeps this draft.
  const valid = settings.safeParse({
    ...g.settings,
    timeZone: draft.timeZone,
    capacity: limited ? draft.capacity : 0,
    venue: draft.venue.trim(),
  })
  const ready =
    valid.success && !!name.trim() && name.trim().length <= 42 && (!limited || draft.capacity >= minimum)
  if (clock) {
    const choose = async (id: string) => {
      if (id !== current) {
        const town = townName(id)
        if (
          !(await decide(
            tr('Use {0} time', town),
            tr('It’s {0} in {1} now. Matches already booked won’t move.', localTime(now, id).time, town),
          ))
        )
          return
        update({ ...draft, timeZone: id })
      }
      back()
    }
    return (
      <section className="setting-series">
        <SettingTitle label={tr('What time is it on court?')}>
          {tr('Type the town you play in. You don’t need to know its time zone.')}
        </SettingTitle>
        <TownPicker full selected={current} at={now} choose={choose} />
      </section>
    )
  }
  return (
    <form
      className="setting-series admin-basic"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!ready || busy || checking || status === 'offline' || waiting === board.revision) return
        review(true)
        const confirm = editDraft('prefs')
        try {
          const ok = await send(
            {
              op: 'action',
              revision: board.revision,
              action: { type: 'prefs', name: name.trim(), settings: valid.data },
            },
            () => confirm(tr('Saved for everyone')),
            undefined,
            (error) => {
              if (!(error instanceof Problem) || error.code !== 'conflict') return false
              waitFor(board.revision)
              return true
            },
          )
          if (ok) {
            // A newer draft is relative to our accepted write, never a later device update.
            const base = basics(name.trim(), valid.data)
            edit((current) => (!current || current === form ? undefined : { ...current, base }))
          }
        } finally {
          review(false)
        }
      }}
    >
      <SettingTitle label={tr('Name, court and time')}>
        {tr('What every new match starts with.')}
      </SettingTitle>
      <label>
        {tr('Squad name')}
        <input required maxLength={42} value={name} onChange={(e) => title(e.target.value)} />
        <small>{tr('{0} of 42 characters', name.length)}</small>
      </label>
      <label>
        {tr('Where you usually play')}
        <input
          maxLength={80}
          value={draft.venue}
          onChange={(e) => update({ ...draft, venue: e.target.value })}
          placeholder={tr('e.g. Riverside Padel')}
        />
        <small>{tr('Filled in for you each time. You can still change it for one match.')}</small>
      </label>
      <div className="settings-box">
        <SettingLine
          item={{
            key: 'zone',
            label: tr('Time where you play'),
            note: townNote(now, current),
            value: townName(current),
            to: 'admin/zone',
            Icon: Globe2,
          }}
          scope="admin"
        />
      </div>
      {limited ? (
        <section className="settings-box capacity-box">
          <div>
            <b>{tr('Places in the squad')}</b>
            <small>{quantity('{0} taken. Four to sixteen.', count)}</small>
          </div>
          <div>
            <button
              type="button"
              aria-label={tr('One fewer')}
              className="icon-btn"
              disabled={draft.capacity <= minimum}
              onClick={() => update({ ...draft, capacity: draft.capacity - 1 })}
            >
              <Minus />
            </button>
            <output>{draft.capacity}</output>
            <button
              type="button"
              aria-label={tr('One more')}
              className="icon-btn"
              disabled={draft.capacity >= 16}
              onClick={() => update({ ...draft, capacity: draft.capacity + 1 })}
            >
              <Plus />
            </button>
          </div>
          {draft.capacity <= count && (
            <small role="status">
              {board.pending.length
                ? tr('It’s full. Add a place before you let {0} in.', board.pending[0].name)
                : tr('There are {0} of you already. You’ll need that many places.', count)}
            </small>
          )}
        </section>
      ) : (
        <SettingsBlock
          group={{
            items: [
              {
                Icon: Users,
                key: 'players',
                label: tr('As many people as you like'),
                note: tr('No limit on Cloud. {0} so far.', count),
              },
            ],
          }}
        />
      )}
      {status === 'offline' && <p role="status">{tr('Reconnecting. Recent changes may be missing.')}</p>}
      <SettingsFoot conflict={changed}>
        {waiting === board.revision && (
          <p role="status">{tr('Reconnecting. Recent changes may be missing.')}</p>
        )}
        <button
          className="btn primary"
          aria-busy={checking}
          disabled={!ready || busy || checking || status === 'offline' || waiting === board.revision}
        >
          {checking ? tr('Saving…') : changed ? tr('Save mine') : tr('Save for everyone')}
        </button>
        {changed && (
          <button type="button" className="btn soft" disabled={checking} onClick={() => edit(undefined)}>
            {tr('Keep theirs')}
          </button>
        )}
      </SettingsFoot>
    </form>
  )
}
export function HouseSettings() {
  const { g, busy, send, board, decide, status, go, demo } = useClub()
  const [stale, warn] = useState(false)
  const changed = useRef(board.revision)
  useLayoutEffect(() => {
    changed.current = board.revision
  }, [board.revision])
  const [pending, lock] = useState(false)
  const [keeping, keep] = useState(false)
  const problem = tr(
    'These changed on another device while you were looking. This is how they are now. Nothing’s been deleted.',
  )
  const locked = busy || pending || status === 'offline'
  async function change(key: 'chat' | 'photos' | 'history', enable: boolean) {
    if (locked) return
    const revision = board.revision
    changed.current = revision
    lock(true)
    warn(false)
    try {
      if (!enable && key !== 'history') {
        const info = ruleTotals(g, board.pending)
        const ok =
          key === 'chat'
            ? await decide(
                tr('Delete all chat'),
                (info.messages === 1 ? tr('One message.') : tr('{0} messages.', info.messages)) +
                  ' ' +
                  tr(
                    'Every message in every match goes, for everyone, and can’t be brought back. Results and draws stay. Turning chat on again starts it empty.',
                  ),
                true,
                tr('Keep chat on'),
              )
            : await decide(
                tr('Delete all photos'),
                tr(
                  'Player photos {0} · Starter photos {1} · On requests {2}.',
                  info.photos,
                  info.starters,
                  info.requests,
                ) +
                  ' ' +
                  tr(
                    'These go for everyone and can’t be brought back. People show as their initial in their colour.',
                  ),
                true,
                tr('Keep photos on'),
              )
        if (!ok) return
        if (changed.current !== revision) {
          warn(true)
          return
        }
      }
      const reply = await send(
        {
          op: 'action',
          revision,
          action: { type: 'prefs', name: g.name, settings: { ...g.settings, [key]: enable } },
        },
        tr('Saved for everyone'),
      )
      if (!reply && changed.current !== revision) warn(true)
    } finally {
      lock(false)
    }
  }
  return (
    <section className="setting-series">
      <SettingTitle label={tr('Chat, photos and old results')}>
        {tr('For the whole squad.')}
      </SettingTitle>
      {stale && (
        <p className="rules-warning" role="alert">
          {problem}
        </p>
      )}
      <div className="settings-box rule-switches">
        <Toggle disabled={locked} on={g.settings.chat} onChange={(on) => change('chat', on)}>
          <MessageCircle />
          <b>{tr('Match chat')}</b>
          <small>{tr('Everyone can read the latest 60 messages in each match')}</small>
        </Toggle>
        <Toggle disabled={locked} on={g.settings.photos} onChange={(on) => change('photos', on)}>
          <Camera />
          <b>{tr('Profile photos')}</b>
          <small>{tr('Anyone holding a live invite can see them')}</small>
        </Toggle>
        <Toggle disabled={locked} on={g.settings.history} onChange={(on) => change('history', on)}>
          <History />
          <b>{tr('Anyone can add old results')}</b>
          <small>
            {tr('If this is off, only you can. Everyone who played can still check their score.')}
          </small>
        </Toggle>
      </div>
      <p>{tr('Turning off chat or photos deletes what’s there. You’ll be asked first.')}</p>
      {status === 'offline' && <p role="status">{tr('Reconnecting. Recent changes may be missing.')}</p>}
      {!demo &&
        g.settings.chat &&
        (!keeping ? (
          <SettingsBlock
            group={{
              items: [
                {
                  Icon: Clock,
                  key: 'keep',
                  label: tr('Just want less old chat?'),
                  note: tr('Choose how long it’s kept instead'),
                  tap: () => (cloud || !board.space ? keep(true) : go('admin/storage/retention')),
                },
              ],
            }}
          />
        ) : (
          <Retention key={g.id + '-' + g.retainDays} />
        ))}
    </section>
  )
}
