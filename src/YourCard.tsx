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
import { SaveChanges, SettingTitle, SettingsBlock, SettingsFoot } from './SettingList'
import { Problem } from './api'
import { firstCourt } from '../shared/court-name'
import { personalPhrases } from '../shared/identity'
import type { Action } from '../shared/schema'

export function cardColour(p: Player) {
  return { '--paint': avatarTint(p.colour ?? p.avatar) } as CSSProperties
}
type Your = Extract<Action, { type: 'profile' }>
export function YourCard({ page }: { page?: string }) {
  const { board, g, me, back, go, run, toast, status, busy } = useClub()
  const p = player(g, me)!
  const names = useNames(
    p.name,
    p.courtName,
    g.players.filter((q) => q.id !== me),
  )
  const [posting, wait] = useState(false)
  const [message, report] = useState('')
  const selected = useRef<HTMLFormElement>(null)
  const phrases = personalPhrases(p)
  // A name is its own draft. A profile refresh can update the photo or
  // the rest of the card while this person decides which name to keep.
  const current = { name: p.name, courtName: p.courtName, alias: p.alias ?? '' }
  const [base, rebase] = useState(current)
  const dirty = names.name !== base.name || names.court !== (base.courtName ?? firstCourt(base.name))
  const changed = base.name !== p.name || base.courtName !== p.courtName || base.alias !== current.alias
  const settled = names.name.trim() === p.name && names.clean === (p.courtName ?? firstCourt(p.name))
  const warning = changed && dirty && !settled
  function keep() {
    rebase(current)
    names.setName(p.name)
    names.setCourt(p.courtName ?? firstCourt(p.name))
    report('')
  }
  if (changed && !warning) keep()
  const issue = message
  const offline = status === 'offline'
  const held = posting || busy || offline
  async function save(change: Partial<Your>, returnToCard = false) {
    if (held) return
    wait(true)
    report('')
    try {
      await run({
        op: 'action',
        action: {
          type: 'profile',
          name: p.name,
          alias: p.alias ?? '',
          ...change,
          // Older servers reject unrecognised fields. A competing update
          // between the last read and this write must preserve both drafts.
          ...(board.profileCheck ? { before: warning || returnToCard ? current : base } : {}),
        } satisfies Your,
      })
      // The first phrase also appears on the card. Acknowledge just that
      // field. A concurrent name edit still needs the player's decision.
      if (change.phrases) rebase((before) => ({ ...before, alias: change.alias ?? '' }))
      toast(tr('Profile saved'))
      if (returnToCard) back()
    } catch (err) {
      if (err instanceof Problem && err.code === 'conflict' && change.photo === undefined) return
      if (names.reject(err)) {
        requestAnimationFrame(() =>
          selected.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus(),
        )
      } else {
        const text = problemText((err as Error).message)
        report(text)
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
          p={p}
          busy={held}
          saving={posting}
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
          {!photo && notice}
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
            {warning && (
              <p role="status" className="setting-alert">
                {tr(
                  'Another device saved changes. Your edits are still here. Which version do you want?',
                )}
              </p>
            )}
            <SaveChanges
              label={warning ? tr('Save mine') : tr('Save your card')}
              saving={posting && !photo}
              blocked={held}
              invalid={!names.valid ? tr('Check your name and court name.') : undefined}
            />
            {warning || dirty ? (
              <button
                type="button"
                className={warning ? 'btn soft' : 'plain'}
                onClick={keep}
                disabled={posting}
              >
                {warning ? tr('Keep theirs') : tr('Leave it as it was')}
              </button>
            ) : null}
          </SettingsFoot>
        </div>
      </form>
      {photo && (
        <CropPhoto
          heading={p.photo && !p.chosePhoto ? tr('Is this you?') : tr('Your photo')}
          close={back}
          saveError={message}
          clearError={() => report('')}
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
