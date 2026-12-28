function halves(value: string) {
  const words = value.trim().split(/\s+/u)
  const split = Math.ceil((words.length + Number(words.length > 2 && words[0].length < 4)) / 2)
  return [words.slice(split), words.slice(0, split)]
}
import {
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { useCourtArrival } from './CourtMotion'
import { Session } from './context'
import { Avatar } from './ui'
import {
  courtLayout,
  courtLabels,
  type Layout,
  type Moment,
  type Camera,
  type Turf,
  type Rect,
} from './court-layout'
import { tr } from './language'
import type { Player } from './display'
import './night-court.css'
const art: Record<string, string> = import.meta.env
  ? import.meta.glob<string>('../design/assets/court/*.webp', {
      query: '?url',
      import: 'default',
      eager: true,
    })
  : {}
export function courtPlate(key: string) {
  return art['../design/assets/court/' + key + '.webp']
}
type Options = {
  players?: (Player | undefined | null)[]
  camera?: Camera
  moment?: Moment
  layout?: Layout
  turf?: Turf
  squad?: Turf
  night?: boolean
  scale?: number
  badge?: (who: Player) => ReactNode
  label?: (who: Player) => string
  reserve?: (width: number, height: number) => Rect
  seat?: (who: Player) => {
    'data-seat': string
    'data-over': boolean
    'aria-label': string
    'aria-pressed': boolean
  }
  select?: (who: Player) => void
  open?: () => void
  paint?: (number | undefined)[]
  inscription?: string
  chalk?: string[]
  motion?: boolean
  marker?: (who: Player | undefined | null, i: number) => ReactNode
  children?: ReactNode
}
function sizeCourt(container: HTMLDivElement) {
  return {
    width: container.getBoundingClientRect().width,
    font: getComputedStyle(container).fontFamily,
    zoom: parseFloat(getComputedStyle(container).fontSize) / 16,
  }
}
export function NightCourt({
  camera = 'side',
  moment = 'work',
  layout = 'partners',
  players = [],
  night,
  turf,
  squad,
  scale = 1.7,
  select,
  seat: seatAction,
  open,
  label,
  reserve,
  badge,
  paint,
  inscription,
  chalk,
  motion = true,
  marker,
  children,
}: Options) {
  const app = useContext(Session)
  const [space, setSpace] = useState({ width: 0, font: 'sans-serif', zoom: 1 })
  const ref = useCourtArrival(motion && !app?.quiet, space.width)
  useLayoutEffect(() => {
    const box = ref.current!
    let active = true
    const update = () => {
      if (active) setSpace(sizeCourt(box))
    }
    const observer = new ResizeObserver(update)
    update()
    observer.observe(box)
    observer.observe(box.firstElementChild!)
    void document.fonts.ready.then(update)
    return () => {
      active = false
      observer.disconnect()
    }
  }, [])
  const { key, w, h, height, targets, surface } = courtLayout(
    camera,
    layout,
    moment,
    night ?? app?.dark ?? false,
    space.width,
    players.length,
    scale,
    turf,
    squad,
  )
  const text = targets.map((_, i) => {
    const p = players[i]
    return p ? (label ? label(p) : (p.courtName ?? p.name)) : ''
  })
  const ctx = useMemo(
    () => (typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d')),
    [],
  )
  const decorations = players.map((who) => who && badge?.(who))
  const projectLabels = (detail: boolean) =>
    courtLabels(
      space.width,
      // A single returning player stands just outside the glass. Keep the
      // name under their coin at small screen sizes as well.
      layout === 'outside' ? height + 36 * space.zoom : height,
      targets,
      text,
      (word, size) => {
        if (!ctx) return size * word.length
        ctx.font = '800 ' + size + 'px ' + space.font
        return ctx.measureText(word).width
      },
      space.zoom,
      detail ? decorations.map((b) => (b ? 34 : 0)) : undefined,
      reserve?.(space.width, height),
    )
  const first = projectLabels(!!badge)
  const all = !!badge && !first.some((x, i) => !x && text[i])
  const captions = badge && !all ? projectLabels(false) : first
  const legend = text.some((t, i) => t && !captions[i])
  return (
    <div className="court-wrap">
      <div
        ref={ref}
        className={'court-scene' + (motion && !app?.quiet ? ' arrivals' : '')}
        style={{ aspectRatio: w + '/' + h }}
      >
        <span className="court-measure" aria-hidden />
        <img
          className="court-plate"
          draggable={false}
          alt=""
          width={w}
          height={h}
          src={courtPlate(key)}
        />
        {inscription && (
          <div
            className={'court-print inscription ' + camera}
            aria-hidden
            style={{ transform: 'matrix3d(' + surface.join(',') + ')' }}
          >
            {halves(inscription).map((words, i) => (
              <span key={i}>
                <b
                  style={{
                    fontSize: Math.min(
                      74,
                      296 / Math.max(1, ...words.map((word) => word.length)),
                      172 / Math.max(1, words.length),
                    ),
                  }}
                >
                  {words.map((word, k) => (
                    <i key={k}>{word}</i>
                  ))}
                </b>
              </span>
            ))}
          </div>
        )}
        {paint && (
          <div
            key={paint.join('/')}
            className={'court-print ' + camera}
            aria-hidden="true"
            style={{ transform: 'matrix3d(' + surface.join(',') + ')' }}
          >
            {[1, 0].map((i) => (
              <span key={i} data-side={i}>
                <b>{paint[i]}</b>
              </span>
            ))}
          </div>
        )}
        {children}
        {space.width > 0 &&
          targets.map((seat, i) => {
            const who = players[i]
            const name = text[i]
            const tag = legend ? undefined : captions[i]
            const body = (
              <span className="court-anchor">
                <span className="court-disc">
                  {who ? (
                    <Avatar p={who} size={seat.size} decorative />
                  ) : (
                    <span className="court-gap">?</span>
                  )}
                </span>
                {marker?.(who, i)}
                {tag && (
                  <b
                    className="court-tag"
                    style={{
                      left: tag.left - seat.x,
                      top: tag.top - seat.y,
                      width: tag.w,
                      height: tag.h,
                      fontSize: tag.size,
                    }}
                  >
                    {name}
                    {all && decorations[i]}
                  </b>
                )}
              </span>
            )
            const style: CSSProperties = {
              left: seat.x,
              top: seat.y,
              zIndex: Math.round(seat.y),
              ['--coin' as string]: seat.size + 'px',
              ['--when' as string]: i * (layout === 'photo' ? 0.09 : 0.13) + 's',
            }
            const action = who
              ? select
                ? () => select(who)
                : app && app.g.players.some((p) => p.id === who.id && !p.retired)
                  ? () => app.go('player/' + who.id)
                  : undefined
              : open
            const id = who?.id || 'open' + i
            return (
              <div
                key={id}
                className={'court-spot' + (who ? (chalk?.includes(who.id) ? ' pencil' : '') : ' vacant')}
                style={style}
              >
                {action ? (
                  <button
                    type="button"
                    aria-label={name || tr('Open spot')}
                    className="court-aim"
                    {...(who && seatAction?.(who))}
                    onClick={action}
                  >
                    {body}
                  </button>
                ) : (
                  <span className="court-aim" role="img" aria-label={name || tr('Open spot')}>
                    {body}
                  </span>
                )}
              </div>
            )
          })}
      </div>
      {legend && (
        <div className="court-key" aria-hidden={badge ? undefined : true}>
          {players.slice(0, targets.length).map(
            (p, i) =>
              p &&
              (badge && select ? (
                <button type="button" key={p.id} onClick={() => select(p)}>
                  <Avatar p={p} decorative size={26} />
                  {text[i]}
                  {decorations[i]}
                </button>
              ) : (
                <span key={p.id}>
                  <Avatar p={p} decorative size={24} />
                  {text[i]}
                </span>
              )),
          )}
        </div>
      )}
    </div>
  )
}
