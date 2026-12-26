import { useRef, useLayoutEffect, type ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useTheme } from './Theme'
import { useWidth } from './useWidth'
import { tr } from './language'
import { NightCourt } from './NightCourt'
import ball from '../design/assets/ball.webp'
import './empty-court.css'

type Props = {
  title: string
  reason: string
  kind: 'cancelled' | 'missing' | 'server' | 'host'
  back?: () => void
  children: ReactNode
}

export function EmptyCourt({ title, reason, kind, back, children }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const dark = useTheme()
  const phone = !useWidth(600)
  const cancelled = kind === 'cancelled'
  useLayoutEffect(() => {
    if (!document.querySelector('dialog[open]')) heading.current?.focus({ preventScroll: true })
  }, [kind])
  return (
    <section className="missing-night" data-reason={kind}>
      {back && (
        <button className="icon-btn return" type="button" aria-label={tr('Back')} onClick={back}>
          <ChevronLeft />
        </button>
      )}
      <div className="empty-reason">
        <h1 tabIndex={-1} className="night-title" ref={heading}>
          {title}
        </h1>
        <p>{reason}</p>
      </div>
      <div className="empty-art" aria-hidden="true">
        <NightCourt
          camera={phone && !cancelled ? 'tall' : 'corner'}
          night={dark}
          moment={cancelled ? 'find' : 'work'}
          turf={cancelled ? 'clay' : 'blue'}
          layout="empty"
          motion={false}
        >
          <img className="empty-ball" alt="" src={ball} />
        </NightCourt>
      </div>
      <div className="empty-next">{children}</div>
    </section>
  )
}
