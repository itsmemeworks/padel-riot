import { useContext, Fragment, type ReactNode } from 'react'
import { type Group, type ID, name, player } from './display'
import { Session } from './context'
import { Avatar } from './ui'
import { record } from '../shared/stats'
import { tr } from './language'

export function PlayerLink({
  id,
  group,
  children,
  size = 0,
  faceOnly = false,
  className = '',
  showForm = false,
}: {
  id: ID
  group?: Group
  children?: ReactNode
  size?: number
  faceOnly?: boolean
  className?: string
  showForm?: boolean
}) {
  const session = useContext(Session)
  const g = group ?? session?.g
  if (!g) return <>{children}</>
  const p = player(g, id)
  if (!p) return <>{children ?? name(g, id)}</>
  // The public examples have a roster but no real squad session.
  if (!session || session.g.id !== g.id)
    return (
      <>
        {size > 0 && <Avatar size={size} p={p} />}
        {children ?? (!faceOnly && p.name)}
      </>
    )
  const form = showForm ? record(session.games, id).form : undefined
  const label =
    p.name + (form?.length ? tr(' · Last {0} · {1}', form.length, form.map((r) => tr(r)).join(' ')) : '')
  return (
    <button
      type="button"
      className={'person-link ' + (faceOnly ? 'face-link ' : '') + className}
      aria-label={faceOnly ? label : undefined}
      title={label}
      onClick={() => session.go('player/' + id)}
    >
      {size > 0 && <Avatar size={size} p={p} decorative form={form} />}
      {children ?? (!faceOnly && p.name)}
    </button>
  )
}

export function PlayerNames({
  ids,
  group,
  separator = ' & ',
}: {
  ids: ID[]
  group?: Group
  separator?: string
}) {
  return (
    <>
      {ids.map((id, i) => (
        <Fragment key={id}>
          {i > 0 && separator}
          <PlayerLink id={id} group={group} />
        </Fragment>
      ))}
    </>
  )
}
