import { useRef, useState } from 'react'
import { Camera, Check } from 'lucide-react'
import { Avatar } from './ui'
import { type Player } from './display'
import { thumbnail } from './thumbnail'
import { tr, problemText } from './language'
import { useClub } from './context'

export function PhotoChoice({
  person,
  photo,
  change,
  loading,
  starter = false,
  disabled = false,
}: {
  person: Player
  photo?: string
  change: (value: string) => void
  loading?: (v: boolean) => void
  starter?: boolean
  disabled?: boolean
}) {
  const [error, warn] = useState('')
  const [working, wait] = useState(false)
  const seq = useRef(0)
  return (
    <div className="photo-choice">
      <Avatar p={{ ...person, photo }} size={52} />
      <div>
        <label className="btn soft compact file">
          <Camera aria-hidden="true" />
          {working ? tr('Reading on this device…') : starter ? tr('Starter photo') : tr('Choose photo')}
          <input
            type="file"
            accept="image/jpeg,image/webp,image/png"
            disabled={disabled || working}
            onChange={async (e) => {
              const f = e.currentTarget.files?.[0]
              e.currentTarget.value = ''
              if (!f) return
              const ticket = ++seq.current
              warn('')
              wait(true)
              loading?.(true)
              try {
                const data = await thumbnail(f)
                if (seq.current === ticket) change(data)
              } catch (err) {
                warn(problemText((err as Error).message))
              } finally {
                wait(false)
                loading?.(false)
              }
            }}
          />
        </label>
        {photo && (
          <button
            className="plain"
            type="button"
            disabled={disabled || working}
            onClick={() => change('')}
          >
            {tr('Remove photo')}
          </button>
        )}
      </div>
      <small>{tr('Anyone with a valid squad invite can see player photos.')}</small>
      {starter && (
        <small>{tr('Use a photo they’re happy to share. They can change it or use initials.')}</small>
      )}
      {error && (
        <small className="error" role="alert">
          {error}
        </small>
      )}
    </div>
  )
}

export function IntroPhoto({ p }: { p: Player }) {
  const { g, admin, me, move, busy } = useClub()
  const [current, choose] = useState<string>()
  const [working, read] = useState(false)
  const mine = p.id === me
  if (!g.settings.photos || (!mine && (!admin || p.photo || p.chosePhoto || p.retired))) return null
  return (
    <div className="intro-photo">
      {mine && p.photo && !p.chosePhoto && (
        <small>{tr('Your organiser added this photo. You can change it or use initials.')}</small>
      )}
      <PhotoChoice
        person={p}
        photo={current ?? p.photo}
        starter={!mine}
        change={choose}
        loading={read}
        disabled={busy}
      />
      {current !== undefined && (mine || current) && (
        <button
          type="button"
          disabled={busy || working}
          className="btn primary compact"
          onClick={async () => {
            const saved = await move(
              mine
                ? { type: 'profile', name: p.name, alias: p.alias || '', photo: current }
                : { type: 'starter', player: p.id, photo: current },
              tr('Profile saved'),
            )
            if (saved) choose(undefined)
          }}
        >
          <Check />
          {current ? tr('Save photo') : tr('Use initials')}
        </button>
      )}
    </div>
  )
}
