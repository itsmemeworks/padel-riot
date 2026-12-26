import { Fragment, type CSSProperties, type ReactNode } from 'react'
import { SCENES, type SceneId } from '../scenes'

/** One scene of the page: its sky, and words that pin while the court plays. */
export function Scene({
  id,
  anchor = id,
  label,
  children,
  className = '',
}: {
  id: SceneId
  /** The id in the page, when it isn't the scene's own. */
  anchor?: string
  /** For a scene whose heading belongs to the part inside it. */
  label?: string
  children: ReactNode
  className?: string
}) {
  const scene = SCENES.find((s) => s.id === id)!
  const classes = ['rw-scene']
  if (scene.dark) classes.push('rw-dark')
  if (scene.flow) classes.push('rw-flow')
  if (className) classes.push(className)
  return (
    <section
      id={anchor}
      data-scene={id}
      data-sky={scene.sky}
      className={classes.join(' ')}
      style={scene.panel ? ({ '--panel': scene.panel } as CSSProperties) : undefined}
      aria-label={label}
      aria-labelledby={label ? undefined : id + '-title'}
    >
      <div className="rw-pin">{children}</div>
    </section>
  )
}

/**
 * A heading that breaks between its sentences where it can. `em` is the width
 * it aims for in English; translations get more room.
 */
export function Title({
  id,
  text,
  em = 5,
  level = 2,
}: {
  id: SceneId | 'included' | 'questions'
  text: string
  em?: number
  level?: 1 | 2
}) {
  const Heading = level === 1 ? 'h1' : 'h2'
  const sentences = text.split(/(?<=[.?!][”»“]?)\s+/)
  return (
    <Heading
      id={id + '-title'}
      className="rw-title"
      tabIndex={-1}
      style={{ '--em': em } as CSSProperties}
    >
      {sentences.map((s, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span>{s}</span>
        </Fragment>
      ))}
    </Heading>
  )
}
