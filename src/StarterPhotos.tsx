import { useState } from 'react'
import { ShieldCheck, X } from 'lucide-react'
import { sameName, nickname, type Style } from '../shared/identity'
import { useClub } from './context'
import { tr } from './language'
import { thumbnail } from './thumbnail'
import { Avatar } from './ui'
import { useSaveSettings } from './useSaveSettings'
import { SettingsFoot, SettingTitle } from './SettingList'

export function StarterPhotos({
  style,
  patch,
  close,
}: {
  style: Style
  patch: (patch: Partial<Style>) => void
  close: () => void
}) {
  const { g, board, busy, status, toast } = useClub()
  const [name, write] = useState('')
  const [loading, load] = useState(false)
  const save = useSaveSettings()
  const { starters } = style
  const full = starters.length >= 16
  const unique = (who: string) => !starters.some((a) => sameName(who, a.name))
  const offered = board.pending.filter((p) => !p.hasPhoto && unique(p.name))
  const valid = nickname.safeParse(name)
  const candidate = name.trim()
  function choose(person: string, disabled = false) {
    return (
      <label className="btn soft compact file">
        {tr('Choose')}
        <input
          disabled={disabled || loading || busy || full}
          aria-label={person ? tr('Choose a photo for {0}', person) : tr('Choose photo')}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file || !unique(person) || !nickname.safeParse(person).success) return
            load(true)
            try {
              const photo = await thumbnail(file)
              patch({ starters: [...starters, { name: person, photo }] })
              if (sameName(candidate, person)) write('')
            } catch (error) {
              toast((error as Error).message, true)
            } finally {
              load(false)
            }
          }}
        />
      </label>
    )
  }
  return (
    <>
      <SettingTitle label={tr('Starter photos')}>
        {tr(
          'Pick a face for somebody before they join. If their name matches, they’re offered it, and they can say no.',
        )}
      </SettingTitle>
      {!g.settings.photos ? (
        <div className="setting-callout">
          {tr('Profile photos are off for this squad, so starter photos are too.')}
        </div>
      ) : (
        <>
          {(!!starters.length || !!offered.length) && (
            <div className="settings-box starter-photos">
              {starters.map((person, i) => (
                <div className="setting-line" key={person.name}>
                  <img src={person.photo} alt="" width="52" height="52" />
                  <span className="setting-name">
                    <b>{person.name}</b>
                    <small>{tr('Not used yet')}</small>
                  </span>
                  <button
                    className="icon-btn"
                    disabled={loading}
                    type="button"
                    aria-label={tr('Remove {0}', person.name)}
                    onClick={() => patch({ starters: starters.filter((_, j) => i !== j) })}
                  >
                    <X />
                  </button>
                </div>
              ))}
              {offered.map((p) => (
                <div className="setting-line" key={p.id}>
                  <Avatar p={{ id: p.id, name: p.name, courtName: p.courtName }} size={52} decorative />
                  <span className="setting-name">
                    <b>{p.name}</b>
                    <small>{tr('Join request')}</small>
                  </span>
                  {choose(p.name)}
                </div>
              ))}
            </div>
          )}
          <div className="starter-type">
            <label>
              {tr('Somebody else')}
              <input
                value={name}
                maxLength={22}
                disabled={full || loading}
                autoComplete="off"
                onChange={(e) => write(e.target.value)}
                placeholder={tr('Their name, as they’ll type it')}
              />
            </label>
            {choose(candidate, !valid.success || !unique(candidate))}
            <small role="status">
              {loading
                ? tr('Reading on this device…')
                : candidate && !unique(candidate)
                  ? tr('That name is taken.')
                  : tr('{0} of 16', starters.length)}
            </small>
          </div>
          <div className="setting-callout style-note">
            <ShieldCheck />
            {tr(
              'Use a photo they’d be happy with. Anyone holding a live invite can see it. It doesn’t let anybody in.',
            )}
          </div>
        </>
      )}
      <SettingsFoot>
        {g.settings.photos ? (
          <button className="btn primary" type="button" disabled={loading} onClick={close}>
            {tr('Done')}
          </button>
        ) : (
          <button
            className="btn primary"
            type="button"
            disabled={busy || status === 'offline'}
            onClick={() => save(g.name, { ...g.settings, photos: true }, tr('Squad settings saved'))}
          >
            {tr('Turn photos on')}
          </button>
        )}
      </SettingsFoot>
    </>
  )
}
