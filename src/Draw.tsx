import { useLayoutEffect, useMemo, useRef, useState, memo } from 'react'
import { X, Pause, Play, Volume2, VolumeX, RotateCcw, Shuffle, MessageCircle } from 'lucide-react'
import { tr, phrase } from './language'
import { AdminMark } from './PlayerLink'
import { type RecordOfDraw, name, names, clockLabel, player, hasFour } from './display.js'
import { useClub } from './context'
import { Avatar } from './ui'
import { NightCourt } from './NightCourt'
import { cast, beatAt, drawHeight, position, settledAt, type Roles, type View } from './draw-clock'
import { commentary } from './DrawWords'
import { useDrawClock } from './useDrawClock'
import './match-draw.css'
export { enableSound, ping } from './sound'

const translate = (x: number, y: number) => 'translate3d(' + x + 'px,' + y + 'px,0)'
const Court = memo(function Court({
  camera,
  style,
}: {
  camera: View['floors'][number]['camera']
  style: View['floors'][number]['style']
}) {
  return (
    <NightCourt
      layout="empty"
      camera={camera}
      night={style !== 'clay'}
      turf={style}
      moment={style === 'violet' ? 'draw' : 'court'}
      motion={false}
    />
  )
})
const Head = memo(function Head({ id }: { id: string }) {
  const { g } = useClub()
  return <Avatar p={player(g, id)} size={100} decorative />
})
function DrawField({
  roles,
  time,
  runs,
  open,
}: {
  roles: Roles
  time: number
  runs: Map<string, number>
  open: (id: string) => void
}) {
  const { g } = useClub()
  const container = useRef<HTMLDivElement>(null)
  const [area, size] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([box]) =>
      size({ w: box.contentRect.width, h: box.contentRect.height }),
    )
    observer.observe(container.current!)
    return () => observer.disconnect()
  }, [])
  const { w, h } = area
  const { people, gaps, floors, bench, left } = position(roles, w || 280, h || 300, time)
  const count = beatAt(time)
  const end = time >= settledAt(roles)
  return (
    <div
      ref={container}
      className="draw-field"
      aria-hidden={!end}
      style={{ minHeight: w ? drawHeight(roles, w) : undefined }}
    >
      {w > 0 && h > 0 && (
        <>
          {floors.map(({ x, y, w: width, camera, style }, i) => (
            <div
              key={i}
              className="draw-floor"
              style={{
                transform: translate(x, y) + ' translate(-50%,-50%) scale(' + width / 400 + ')',
                opacity: count ? [0.7, 0.45, 0.2][count - 1] : 1,
              }}
            >
              <Court camera={camera} style={style} />
            </div>
          ))}
          {gaps.map(({ x, y, size }, i) => (
            <i
              key={i}
              className="draw-vacancy"
              style={{ transform: translate(x, y) + ' scale(' + size / 80 + ')' }}
            >
              ?
            </i>
          ))}
          {bench && (
            <svg
              aria-hidden
              className="draw-seat"
              viewBox="0 0 120 40"
              style={{ transform: translate(bench.x, bench.y) + ' scale(' + bench.size / 120 + ')' }}
            >
              <path d="M16 12h10v27H16zM94 12h10v27H94z" fill="var(--pr-c-edge-night)" />
              <rect x="3" y="3" width="114" height="11" fill="currentColor" />
            </svg>
          )}
          {left !== undefined && (
            <span
              className="draw-places"
              style={{
                transform: translate(0, floors[0].w * 0.36) + ' scale(' + floors[0].w / 200 + ')',
              }}
            >
              {left}
            </span>
          )}
          {people.map(({ id, x, y, size, light, quiet, tag, opacity, safe, captionWidth }) => {
            const label = name(g, id)
            const alias = end ? player(g, id)?.alias : undefined
            const proportion = tag ? Math.max(0.68, Math.min(1, size / 52)) : 1
            const textLimit = Math.max(
              26,
              Math.min(
                124,
                w - 2 * Math.abs(x) - 6,
                end ? (captionWidth ?? size * 1.14) : Math.max(61, size * 1.2),
              ),
            )
            const canOpen = end && size >= 32 && !!player(g, id)
            const body = (
              <>
                <span className="draw-disc" style={{ transform: 'scale(' + size / 100 + ')' }}>
                  <Head id={id} />
                </span>
                {alias && (
                  <small
                    className="draw-call"
                    dir="auto"
                    style={{
                      transform: translate(0, size / 2 + 13) + ' translate(-50%,-50%)',
                      maxWidth: textLimit,
                    }}
                  >
                    {alias}
                  </small>
                )}
                {tag && textLimit > 24 && (
                  <b
                    className="draw-name"
                    style={{
                      transform:
                        translate(0, (tag === 'up' ? -1 : 1) * (size / 2 + 14)) +
                        ' translate(-50%,-50%) scale(' +
                        proportion +
                        ')',
                      maxWidth: Math.round(textLimit / proportion),
                    }}
                  >
                    <span>{label}</span>
                    {runs.has(id) && !end && <strong>{runs.get(id)}</strong>}
                  </b>
                )}
              </>
            )
            return (
              <div
                className={'draw-face' + (light ? ' lit' : '') + (safe ? ' safe' : '')}
                key={id}
                style={{
                  transform: translate(x, y),
                  zIndex: light ? 60 : safe ? 12 : 30,
                  opacity: quiet ? 0.43 : opacity,
                }}
              >
                {canOpen ? (
                  <button
                    aria-label={alias ? label + ' · ' + alias : label}
                    type="button"
                    style={{ width: Math.max(44, size), height: Math.max(44, size) }}
                    onClick={() => open('player/' + id)}
                  >
                    {body}
                  </button>
                ) : (
                  <span aria-hidden>{body}</span>
                )}
              </div>
            )
          })}
          {count > 0 && (
            <span key={count} style={{ fontSize: Math.min(w * 0.62, h * 0.56) }} className="draw-count">
              {count}
            </span>
          )}
        </>
      )}
    </div>
  )
}

export function Draw({
  record: r,
  offset,
  close,
  live = false,
}: {
  record: RecordOfDraw
  offset: number
  close: () => void
  live?: boolean
}) {
  const { g, me, admin, go, now } = useClub()
  const primary = g.games.find((m) => m.id === r.game)
  const roles = useMemo(
    () => cast(r, me, primary?.session?.lead === false),
    [r, me, primary?.session?.lead],
  )
  const m = g.games.find((m) => m.id === roles.game)
  const timeZone = m?.timeZone
  const { dialog, time, sound, done, paused, pause, replay, skip, toggle, still, repeats } =
    useDrawClock(roles, r.id, offset)
  const { runs, line } = useMemo(() => commentary(g, r, me, roles, live), [g, r, me, roles, live])
  const { title, detail } = line(time)
  const path = 'match/' + roles.game
  const open = (url: string) => {
    close()
    go(url)
  }
  const next = m && !m.cancelled && !m.score && m.starts > now
  const pair = next && hasFour(m) && !m.paired && (admin || m.slots.includes(me) || m.by === me)
  const chat = g.settings.chat && m && !m.cancelled
  const predict = next && m.paired && hasFour(m) && !m.imported
  const spoiler = roles.teams
    ? tr('{0} vs {1}', names(g, roles.ready.slice(0, 2)), names(g, roles.ready.slice(2)))
    : tr('On court {0}. Reserves {1}', names(g, roles.ready, ', '), names(g, roles.out, ', '))
  const later = !live || !!repeats
  const cue = roles.teams ? tr('Team draw') : tr('Line-up draw')
  const main = pair ? (
    <button className="btn tall primary" onClick={() => open(path + '/pick')}>
      <Shuffle />
      {tr('Sort the teams')}
    </button>
  ) : roles.teams && chat && !roles.bench && next ? (
    <button className="btn tall primary" onClick={() => open(path + '/chat')}>
      <MessageCircle />
      {tr('Say something to {0}', name(g, roles.ready[2]))}
    </button>
  ) : predict ? (
    <button className="btn tall primary" onClick={() => open(path + '/call')}>
      {tr('Call the score')}
    </button>
  ) : null
  const secondary =
    roles.teams && predict && chat && !roles.bench ? (
      <button className="btn soft" onClick={() => open(path + '/call')}>
        {tr('Call the score')}
      </button>
    ) : roles.teams && chat && roles.bench && next ? (
      <button className="btn soft" onClick={() => open(path + '/chat')}>
        {tr('Say something')}
      </button>
    ) : (
      <button className={'btn ' + (main ? 'soft' : 'primary')} onClick={() => open(path)}>
        {tr('Back to the match')}
      </button>
    )
  return (
    <dialog
      className={'arena-overlay stage-draw' + (still ? ' still' : '')}
      aria-label={cue}
      ref={dialog}
      data-moment={roles.teams ? 'draw' : 'work'}
      data-keep=""
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="draw-inner">
        <header>
          <button className="door-round" aria-label={tr('Close draw')} onClick={close}>
            <X />
          </button>
          <button
            className="door-round"
            aria-label={sound ? tr('Sound on') : tr('Sound off')}
            aria-pressed={sound}
            onClick={toggle}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          {done ? (
            !still && (
              <button className="door-round" aria-label={tr('Watch it again')} onClick={replay}>
                <RotateCcw />
              </button>
            )
          ) : (
            <button
              className="door-round"
              aria-label={paused ? tr('Resume draw') : tr('Pause draw')}
              onClick={() => pause(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          )}
        </header>
        <div className="draw-hook" aria-hidden>
          <h1 key={title} className="night-title">
            {title}
          </h1>
          <p>{detail}</p>
        </div>
        <DrawField roles={roles} time={time} runs={runs} open={open} />
        <div className="sr" role="status" aria-atomic="true">
          {done ? spoiler : tr('Draw in progress')}
        </div>
        <footer>
          {done ? (
            <>
              <small>
                {phrase(
                  later
                    ? 'Same draw. {0} drew this at {1}.'
                    : '{0} drew this at {1}. It can’t be drawn again.',
                  <button onClick={() => open('player/' + r.actor)}>
                    {name(g, r.actor)}
                    <AdminMark id={r.actor} />
                  </button>,
                  clockLabel(r.at, timeZone),
                )}
              </small>
              {roles.all.length > 9 && <p className="draw-summary">{spoiler}</p>}
              <div className="draw-decide">
                {main}
                {secondary}
              </div>
            </>
          ) : (
            <>
              <div
                className="draw-loader"
                role="progressbar"
                aria-label={cue}
                aria-valuenow={Math.round((100 * time) / roles.end)}
              >
                <i style={{ transform: 'scaleX(' + time / roles.end + ')' }} />
              </div>
              <button className="btn soft" onClick={skip}>
                {tr('Skip to the end')}
              </button>
            </>
          )}
        </footer>
      </div>
    </dialog>
  )
}
