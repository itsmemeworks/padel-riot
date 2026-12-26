import { useRef, useState, type CSSProperties } from 'react'
import { ChevronRight, Trash, User } from 'lucide-react'
import { useClub } from './context'
import { tr, problemText } from './language'
import { Avatar } from './ui'
import { NightCourt } from './NightCourt'
import { avatarTint } from './design'
import { CropPhoto } from './CropPhoto'
import { Catchphrases } from './Catchphrases'
import { useNames, Names } from './Names'
import { player, type Player } from './display'
import { SettingTitle, SettingsBlock, SettingsFoot } from './SettingList'
import { personalPhrases } from '../shared/identity'
import type { Action } from '../shared/schema'

export function cardColour(p: Player) {
  return { '--paint': avatarTint(p.colour ?? p.avatar) } as CSSProperties
}
type Your = Extract<Action, { type: 'profile' }>
export function YourCard({ page }: { page?: string }) {
  const { g, me, back, go, run, toast, status, busy } = useClub()
  const p = player(g, me)!
  const names = useNames(
    p.name,
    p.courtName,
    g.players.filter((q) => q.id !== me),
  )
  const [posting, wait] = useState(false)
  const [message, report] = useState('')
  const base = useRef({ name: p.name, court: p.courtName })
  const expected = useRef<{ name: string; court?: string } | null>(null)
  const [warning, warn] = useState(false)
  const selected = useRef<HTMLFormElement>(null)
  const phrases = personalPhrases(p)
  const issue =
    message || (warning ? tr('Your card changed on another device. Here’s the latest one.') : '')
  // A photo or a set of phrases can be saved while a name is still a draft.
  // Only a change to the actual names should replace the two name inputs.
  if (base.current.name !== p.name || base.current.court !== p.courtName) {
    if (!expected.current || expected.current.name !== p.name || expected.current.court !== p.courtName)
      warn(true)
    expected.current = null
    base.current = { name: p.name, court: p.courtName }
    names.setName(p.name)
    names.setCourt(p.courtName ?? '')
  }
  const offline = status === 'offline'
  const held = posting || busy || offline
  async function save(change: Partial<Your>, returnToCard = false) {
    if (held) return
    wait(true)
    report('')
    warn(false)
    if (change.courtName) expected.current = { name: change.name!, court: change.courtName }
    try {
      await run({
        op: 'action',
        action: { type: 'profile', name: p.name, alias: p.alias ?? '', ...change } satisfies Your,
      })
      toast(tr('Profile saved'))
      if (returnToCard) back()
    } catch (err) {
      expected.current = null
      if (names.reject(err)) {
        requestAnimationFrame(() =>
          selected.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus(),
        )
      } else {
        const text = problemText((err as Error).message)
        report(text)
        if (returnToCard) toast(text, true)
      }
    } finally {
      wait(false)
    }
  }
  const preview = { ...p, id: 'preview', courtName: names.issue ? p.courtName : names.clean }
  const photo = page === 'photo' && g.settings.photos
  const notice = issue && (
    <p role="status" className="setting-alert">
      {issue}
    </p>
  )
  if (page === 'phrases')
    return (
      <>
        {notice}
        <Catchphrases
          key={JSON.stringify([p.alias, p.phrases])}
          p={p}
          busy={held}
          save={(alias, before, values) => void save({ alias, phrases: { before, values } }, true)}
        />
      </>
    )
  return (
    <>
      <form
        className="card-editor"
        ref={selected}
        onSubmit={(event) => {
          event.preventDefault()
          if (names.valid) void save({ name: names.name.trim(), courtName: names.clean })
        }}
      >
        <SettingTitle label={page ? tr('Your card') : tr('This is you.')}>
          {tr('On court, in chat and on the table.')}
        </SettingTitle>
        <aside className="card-rehearsal" style={cardColour(p)}>
          {p.alias && <b>{p.alias}</b>}
          <NightCourt
            camera="low"
            layout="centre"
            turf="blue"
            night={false}
            scale={4.2}
            players={[preview]}
            motion={false}
          />
          <small>{tr('How everybody sees you')}</small>
        </aside>
        <div className="setting-series">
          {notice}
          <SettingsBlock
            group={{
              items: [
                {
                  key: 'photo',
                  face: <Avatar p={p} size={44} decorative />,
                  label: tr('Photo'),
                  note: g.settings.photos
                    ? tr('Anyone with a live invite sees it')
                    : tr(
                        'Photos are off for this squad. You’re an {0}.',
                        Array.from(preview.courtName ?? p.name)[0],
                      ),
                  to: g.settings.photos ? 'account/photo' : undefined,
                },
              ],
            }}
          />
          <Names
            mine
            value={names}
            onEdit={() => {
              report('')
              warn(false)
            }}
          />
          <div className="phrase-summary">
            <div className="phrase-actions">
              <h2 className="row-label">{tr('Phrases')}</h2>
              <button type="button" className="plain" onClick={() => go('account/phrases')}>
                {tr('Change them')}
                <ChevronRight aria-hidden="true" size={17} />
              </button>
            </div>
            {phrases.length > 0 && (
              <div>
                {phrases.map((q, i) => (
                  <span key={i}>{q}</span>
                ))}
              </div>
            )}
            <small>
              {tr('The first one goes on your card. Your mates can use the rest as reactions.')}
            </small>
          </div>
          <SettingsFoot>
            <button type="submit" className="btn primary" disabled={held || !names.valid}>
              {tr('Save your card')}
            </button>
            {names.name.trim() !== p.name || names.clean !== p.courtName ? (
              <button
                type="button"
                className="plain"
                onClick={() => {
                  names.setName(p.name)
                  names.setCourt(p.courtName ?? '')
                  report('')
                  warn(false)
                }}
              >
                {tr('Leave it as it was')}
              </button>
            ) : null}
          </SettingsFoot>
        </div>
      </form>
      {photo && (
        <CropPhoto
          heading={p.photo && !p.chosePhoto ? tr('Is this you?') : tr('Your photo')}
          close={back}
          apply={(value) => void save({ photo: value }, true)}
          busy={held}
        >
          <div className="photo-note">
            <Avatar p={p} size={86} decorative />
            <span>
              {tr(
                'Your face, small and round. Anyone with a live invite to the squad can see it before they join.',
              )}
            </span>
          </div>
          {issue && (
            <p role="alert" className="setting-alert">
              {issue}
            </p>
          )}
          {p.photo && !p.chosePhoto && (
            <button
              className="btn primary"
              disabled={held}
              type="button"
              onClick={() => void save({ photo: p.photo }, true)}
            >
              {tr('Keep it')}
            </button>
          )}
          <SettingsBlock
            group={{
              items: [
                {
                  key: 'initial',
                  Icon: User,
                  label: tr('Go by your initial'),
                  note: tr('A big {0} in your colour', Array.from(preview.courtName ?? p.name)[0]),
                  tap: () => {
                    if (p.photo) void save({ photo: '' }, true)
                    else back()
                  },
                },
                !!p.photo && {
                  key: 'remove',
                  Icon: Trash,
                  label: tr('Remove this photo'),
                  note: tr('It goes for everyone, straight away'),
                  tap: () => void save({ photo: '' }, true),
                  risk: true,
                },
              ],
            }}
          />
        </CropPhoto>
      )}
    </>
  )
}
