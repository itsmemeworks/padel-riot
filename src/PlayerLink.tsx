import { useContext, type ReactNode } from 'react'
import { type Group, type ID, name, player } from './display'
import { Session } from './context'
import { Avatar } from './ui'
import { record } from '../shared/stats'
import { InPhrase, tr } from './language'
import { ShieldCheck } from 'lucide-react'

// Used inside existing buttons too. Keep the whole name and shield one tap target.
export function AdminMark({ id }: { id: ID }) {
  const session = useContext(Session)
  if (!session || session.g.owner !== id) return null
  return (
    <span className="admin-mark" title={tr('Organiser')} role="img" aria-label={tr('Organiser')}>
      <ShieldCheck size={15} aria-hidden="true" />
    </span>
  )
}

export function PlayerLink({
  id,
  group,
  children,
  caption,
  size = 0,
  faceOnly = false,
  both = false,
  className = '',
  showForm = false,
  onOpen,
  inSentence: inline,
  separator = '',
}: {
  id: ID
  group?: Group
  children?: ReactNode
  caption?: string
  size?: number
  faceOnly?: boolean
  both?: boolean
  className?: string
  showForm?: boolean
  onOpen?: () => void
  /** Keep prose continuous when a language joins the name to the next word. */
  inSentence?: boolean
  separator?: string
}) {
  const session = useContext(Session)
  const prose = useContext(InPhrase)
  const inSentence = inline ?? (prose && !size && !caption && !faceOnly)
  const g = group ?? session?.g
  if (!g)
    return (
      <>
        {children}
        {separator}
      </>
    )
  const p = player(g, id)
  if (!p)
    return (
      <>
        {children ?? name(g, id)}
        {separator}
      </>
    )
  const text =
    both && p.courtName && p.courtName !== p.name
      ? p.name + ' · ' + p.courtName
      : (p.courtName ?? p.name)
  // The public examples have a roster but no real squad session.
  if (!session || session.g.id !== g.id)
    return (
      <>
        {size > 0 && <Avatar size={size} p={p} />}
        {children ?? (!faceOnly && text)}
        {separator}
      </>
    )
  const form = showForm ? record(session.games, id).form : undefined
  const label =
    text + (form?.length ? tr(' · Last {0} · {1}', form.length, form.map((r) => tr(r)).join(' ')) : '')
  return (
    <button
      type="button"
      className={
        'person-link ' + (faceOnly ? 'face-link ' : inSentence ? 'person-word ' : '') + className
      }
      aria-label={faceOnly ? label : undefined}
      data-form-player={id}
      onClick={() => {
        onOpen?.()
        session.go('player/' + id)
      }}
    >
      {size > 0 && <Avatar size={size} p={p} decorative form={form} />}
      {caption ? (
        <span className="player-label">
          <small>{caption}</small>{' '}
          <b>
            {children ?? text}
            {!inSentence && <AdminMark id={id} />}
          </b>
        </span>
      ) : (
        <>
          {children ?? (!faceOnly && <span className="player-label">{text}</span>)}
          {!faceOnly && !inSentence && <AdminMark id={id} />}
        </>
      )}
      {inSentence && <span className="person-hit" aria-hidden="true" />}
      {separator && (
        <span className="person-separator" aria-hidden="true">
          {separator}
        </span>
      )}
    </button>
  )
}

export function PlayerNames({
  ids,
  group,
  separator = ' & ',
  size = 0,
}: {
  ids: ID[]
  group?: Group
  separator?: string
  size?: number
}) {
  return (
    <>
      {ids.map((id, i) => (
        <PlayerLink
          key={id}
          id={id}
          group={group}
          size={size}
          separator={i < ids.length - 1 ? separator : ''}
        />
      ))}
    </>
  )
}
