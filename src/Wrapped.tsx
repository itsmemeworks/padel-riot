import { paint, stat } from './design'
import { NightWordmark } from './BrandArt'
import { highlights } from '../shared/highlights.js'
import { PlayerNames } from './PlayerLink'
import { locale, tr, phrase } from './language'
import { useEffect, useRef, useMemo, useState, type ReactNode } from 'react'
import { cardInk, face, fit, png, portraits, cardWordmark, type Face } from './cards'
import { ImageActions } from './ScoreCard'
import { CardStyle, useCardStyle } from './CardStyle'
import { useArt } from './useCardArt'
import { Play, Pause, X, ChevronLeft, RotateCcw, ChevronRight } from 'lucide-react'
import { localTime, name, player, type ID } from './display.js'
import { Page } from './Club'
import { WrappedExcuses } from './Excuses'
import { useClub } from './context'
import { useReducedMotion, Stack, Tabs, Select, Share } from './ui.js'

type Highlight = {
  displayNote?: () => ReactNode
  masked?: (who: (id: ID) => string) => string
  label: string
  figure: string
  note: string
  people: ID[]
  color: string
}
function RecapFaces({ people, mask }: { people: ID[]; mask?: (id: ID) => string }) {
  const { g } = useClub()
  // Five players fit in one row. Keep the last place for a count on larger squads.
  const limit = people.length === 5 ? 5 : 4
  if (!mask)
    return <Stack profiles g={g} list={people} size={people.length >= 5 ? 46 : 60} limit={limit} />
  return (
    <div className="anonymous-faces">
      {people.slice(0, limit).map((id) => (
        <i key={id}>{mask(id).match(/\d+/)?.[0]}</i>
      ))}
      {people.length > limit && <i>+{people.length - limit}</i>}
    </div>
  )
}
async function cardImage(
  slide: Highlight,
  subtitle: string,
  squad: string,
  faces: Face[],
  line: string,
  bright: string,
) {
  const draw = await portraits(faces)
  const c = document.createElement('canvas')
  c.width = 1080
  c.height = 1600
  const pen = c.getContext('2d')!
  pen.fillStyle = slide.color
  pen.fillRect(0, 0, 1080, 1600)
  pen.strokeStyle = stat.rule
  pen.lineWidth = 5
  for (let i = 0; i < 9; i++) {
    pen.beginPath()
    pen.arc(800, 800, 235 + i * 110, 0, Math.PI * 2)
    pen.stroke()
  }
  pen.fillStyle = paint.white
  pen.textAlign = 'center'
  function label(s: string, y: number, size: number, font = 'DM', bold = true) {
    const fitted = (px: number) => {
      pen.font = (bold ? '700 ' : '400 ') + px + 'px ' + font
      return pen.measureText(s).width
    }
    while (fitted(size) > 950 && size > 21) size -= 2
    pen.fillText(s, 540, y)
  }
  await cardWordmark(pen, 406, 52, 268)
  label(subtitle, 267, 48)
  pen.fillStyle = bright
  const xgap = Math.min(190, 860 / Math.max(1, draw.length - 1))
  const size = Math.min(75, xgap * 0.42)
  draw.forEach((portrait, j) => portrait(pen, 540 + (j - (draw.length - 1) / 2) * xgap, 420, size))
  const names =
    faces.map((f) => f.name).join(' · ') +
    (slide.people.length > draw.length ? '  +' + (slide.people.length - draw.length) : '')
  fit(pen, names, 540, 554, 42, 940, paint.white, 'center')
  pen.textBaseline = 'alphabetic'
  pen.fillStyle = bright
  label(slide.label.toUpperCase(), 703, 74, 'Anton', false)
  pen.fillStyle = paint.white
  label(slide.figure.toUpperCase(), 1080, 330, 'Anton', false)
  label(slide.note, 1220, 62)
  if (line) {
    pen.fillStyle = bright
    label(line, 1336, 51)
    pen.fillStyle = paint.white
  }
  label(squad, 1450, 55)
  label(tr('WRAPPED'), 1520, 36)
  return png(c, 'Padel-Riot-Wrapped')
}
function RecapShow({
  slides,
  sub,
  page,
  pick,
  close,
  anonymous,
  alias,
}: {
  slides: Highlight[]
  sub: string
  page: number
  pick: (n: number) => void
  close: () => void
  anonymous: boolean
  alias: (id: ID) => string
}) {
  const { g, quiet } = useClub()
  const system = useReducedMotion()
  const reduced = system || quiet
  const dialog = useRef<HTMLDialogElement>(null)
  const fill = useRef<HTMLSpanElement>(null)
  const elapsed = useRef(0)
  const [playing, play] = useState(!reduced)
  const [ended, finish] = useState(false)
  const [hidden, hide] = useState(document.hidden)
  const [round, restart] = useState(0)
  const advance = useRef(pick)
  advance.current = pick
  const slide = slides[page]
  const steps = slides.length
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector<HTMLElement>('.cinema-frame')?.focus({ preventScroll: true })
    const changed = () => hide(document.hidden)
    document.addEventListener('visibilitychange', changed)
    return () => {
      document.removeEventListener('visibilitychange', changed)
      el.close()
    }
  }, [])
  useEffect(() => {
    if (reduced) play(false)
  }, [reduced])
  useEffect(() => {
    elapsed.current = 0
    if (fill.current) fill.current.style.transform = 'scaleX(0)'
    dialog.current?.querySelector('.cinema-centre')?.scrollTo(0, 0)
  }, [page, round])
  useEffect(() => {
    if (!playing || hidden) return
    let last = performance.now(),
      frame = 0
    function tick(now: number) {
      elapsed.current += Math.max(0, Math.min(125, now - last))
      last = now
      const pct = Math.min(1, elapsed.current / 6000)
      if (fill.current) fill.current.style.transform = 'scaleX(' + pct + ')'
      if (pct < 1) frame = requestAnimationFrame(tick)
      else if (page + 1 < steps) advance.current(page + 1)
      else {
        finish(true)
        play(false)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, hidden, steps, page, round])
  const move = (next: number) => {
    if (next < 0 || next >= steps) return
    if (ended) play(false)
    finish(false)
    pick(next)
  }
  const toggle = () => {
    if (ended) {
      move(0)
      restart((k) => k + 1)
      play(true)
    } else play((p) => !p)
  }
  const controls = ended ? tr('Replay') : playing ? tr('Pause') : tr('Play')
  return (
    <dialog
      className={'wrap-cinema' + (reduced ? ' still' : '')}
      ref={dialog}
      aria-label={tr('Play Wrapped')}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault()
          move(page + (e.key === 'ArrowRight' ? 1 : -1))
        }
      }}
      style={{ backgroundColor: slide.color }}
    >
      <svg
        viewBox="0 0 400 780"
        preserveAspectRatio="xMidYMid slice"
        className="cinema-orbits"
        aria-hidden="true"
      >
        {Array.from({ length: 10 }, (_, idx) => (
          <circle key={idx} cx="288" cy="335" r={72 + idx * 50} />
        ))}
      </svg>
      <div className="cinema-frame" tabIndex={-1}>
        <div className="cinema-bars" aria-hidden="true">
          {slides.map((_, j) => (
            <i key={j} className={j < page ? 'was' : ''}>
              {page === j && <span ref={fill} />}
            </i>
          ))}
        </div>
        <div className="cinema-top">
          <div>
            <NightWordmark />
            <span>{tr('WRAPPED')}</span>
          </div>
          <button type="button" onClick={close} aria-label={tr('Close')}>
            <X />
          </button>
        </div>
        <div className="cinema-centre" aria-live={playing ? 'off' : 'polite'}>
          <article key={page + '-' + round}>
            <small>{sub}</small>
            <h2>{slide.label}</h2>
            <strong>{slide.figure}</strong>
            <RecapFaces people={slide.people} mask={anonymous ? alias : undefined} />
            <div className="cinema-note">
              {anonymous ? (slide.masked?.(alias) ?? slide.note) : (slide.displayNote?.() ?? slide.note)}
            </div>
          </article>
        </div>
        <div className="cinema-controls">
          <button
            type="button"
            aria-label={tr('Previous')}
            disabled={!page}
            onClick={() => move(page - 1)}
          >
            <ChevronLeft />
          </button>
          <button type="button" aria-label={controls} className="cinema-play" onClick={toggle}>
            {ended ? <RotateCcw /> : playing ? <Pause /> : <Play />}
          </button>
          <button
            type="button"
            aria-label={tr('Next')}
            disabled={page === steps - 1}
            onClick={() => move(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
        <small>
          {anonymous ? tr('Wrapped') : g.name} · {page + 1} / {steps}
        </small>
      </div>
    </dialog>
  )
}
export function Wrapped() {
  const { me, g, now, games } = useClub()
  const [show, screen] = useState(false)
  const style = useCardStyle()
  const { personal, night, caption } = style
  const [scope, setScope] = useState('group'),
    [frequency, change] = useState('month'),
    [n, set] = useState(0),
    [period, choose] = useState('')
  const intervals = Array.from(
    new Set(
      [localTime(now, g.settings.timeZone).day, ...games.map((m) => m.day)].map((day) =>
        day.slice(0, frequency === 'month' ? 7 : 4),
      ),
    ),
  )
  const key = intervals.includes(period)
    ? period
    : intervals.find((v) =>
        games.some((m) => m.day.startsWith(v) && (scope === 'group' || m.slots.includes(me))),
      ) || intervals[0]
  const reel = useMemo(
    () => highlights(g, key, scope === 'group' ? undefined : me, now),
    [g, key, scope, me, now],
  )
  const sub =
    key.length === 4
      ? key
      : new Date(key + '-01T12:00Z').toLocaleDateString(locale(), {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        })
  const slides: Highlight[] = reel.map((frame) => {
    const people = frame.people
    const caption = frame.awards?.map((b) => tr(b)).join(' · ') ?? tr(frame.note, ...frame.values)
    const named = people.length <= 2
    const note = (who: (id: ID) => string) =>
      [named ? people.map(who).join(' & ') : '', caption].filter(Boolean).join(' · ')
    return {
      label: tr(frame.title),
      figure: frame.figure,
      people,
      note: caption,
      masked: note,
      displayNote: () => (
        <>
          {named && (
            <>
              <PlayerNames ids={people} /> ·{' '}
            </>
          )}
          {caption}
        </>
      ),
      color: '#' + frame.color.toString(16).padStart(6, '0'),
    }
  })
  const i = n % Math.max(1, slides.length),
    slide = slides[i] ?? ({ label: '', figure: '', note: '', people: [], color: '' } as Highlight)
  const order = Array.from(new Set(slides.flatMap((s) => s.people)))
  const number = (id: ID) => order.indexOf(id) + 1
  const alias = (id: ID) => tr('Player {0}', number(id))
  const safe = (s: Highlight) => s.masked?.(personal ? (id) => name(g, id) : alias) ?? s.note
  const squad = personal ? g.name : 'Padel Riot'
  const faces = slide.people
    .slice(0, 6)
    .map((id) => (personal ? face(player(g, id)) : { name: alias(id), number: number(id) }))
  const { deep, bright } = cardInk(g.style?.palette, night)
  const card = night || (g.style && g.style.palette !== 'riot') ? { ...slide, color: deep } : slide
  const art = useArt(
    slides.length ? JSON.stringify([locale(), card, sub, squad, faces, personal, caption, bright]) : '',
    () => cardImage(card, sub, squad, faces, caption, bright),
  )
  return (
    <Page title={tr('Wrapped')}>
      <div className="wrapped-layout">
        <div className="card stack">
          <h2>{tr('Choose your highlights')}</h2>
          <Tabs
            label={tr('Highlights for')}
            value={scope}
            options={[
              ['group', tr('Squad')],
              ['me', tr('Just me')],
            ]}
            onChange={(v) => {
              setScope(v)
              set(0)
            }}
          />
          <Tabs
            label={tr('Wrapped period')}
            value={frequency}
            options={[
              ['month', tr('Monthly')],
              ['year', tr('Yearly')],
            ]}
            onChange={(v) => {
              change(v)
              choose('')
              set(0)
            }}
          />
          <Select
            label={tr('Month or year')}
            value={key}
            onChange={(v) => {
              choose(v)
              set(0)
            }}
            options={intervals.map((t) => [
              t,
              t.length === 4
                ? t
                : new Date(t + '-01T12:00Z').toLocaleDateString(locale(), {
                    timeZone: 'UTC',
                    month: 'long',
                    year: 'numeric',
                  }),
            ])}
          />
          {!!slides.length && (
            <>
              <button
                type="button"
                className="btn primary"
                onClick={() => {
                  set(0)
                  screen(true)
                }}
              >
                <Play size={18} />
                {tr('Play Wrapped')}
              </button>
              <CardStyle style={style} />
              <div className="wrapped-list">
                {slides.map((s, k) => (
                  <button className="side-by" aria-pressed={i === k} key={k} onClick={() => set(k)}>
                    <b>{s.label}</b>
                    <span>{s.figure}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        {!slides.length ? (
          <p>{tr('No confirmed matches for this period.')}</p>
        ) : (
          <div className="wrapped-stage">
            <div className="wrapped-picker">
              <Select
                label={tr('Choose your highlights')}
                value={String(i)}
                options={slides.map((s, k) => [String(k), s.label + ' · ' + s.figure])}
                onChange={(v) => set(Number(v))}
              />
            </div>
            {show && (
              <RecapShow
                slides={slides}
                sub={sub}
                page={i}
                pick={set}
                close={() => screen(false)}
                anonymous={!personal}
                alias={alias}
              />
            )}

            <article
              key={i + key}
              className="story-sheet"
              style={{ backgroundColor: card.color }}
              aria-live="polite"
            >
              <div className="progress-pips">
                {slides.map((_, k) => (
                  <i className={i >= k ? 'filled' : ''} key={k} />
                ))}
              </div>
              <small>{phrase('PADEL RIOT · {0}', sub.toUpperCase())}</small>
              <RecapFaces people={slide.people} mask={personal ? undefined : alias} />
              <b>{slide.label}</b>
              <strong>{slide.figure}</strong>
              <span>{personal && slide.displayNote ? slide.displayNote() : safe(slide)}</span>
              {caption && <small style={{ color: bright }}>{caption}</small>}
              <small>{phrase('{0} · WRAPPED', squad)}</small>
            </article>
            <div className="side-by">
              <button
                className="btn soft compact"
                onClick={() => set((i + slides.length - 1) % slides.length)}
              >
                {tr('Previous')}
              </button>
              <small>
                {i + 1} / {slides.length}
              </small>
              <button className="btn soft compact" onClick={() => set((i + 1) % slides.length)}>
                {tr('Next')}
              </button>
            </div>
            <div className="button-row wrapped-sharing">
              <Share
                key={String(personal) + caption}
                credit
                label={tr('Share recap')}
                text={
                  squad +
                  ' · ' +
                  sub +
                  '\n' +
                  [...slides.map((s) => s.label + ' · ' + s.figure + ' · ' + safe(s)), caption]
                    .filter(Boolean)
                    .join('\n')
                }
              />
              <ImageActions compact art={art} filename={'Wrapped-' + key + '-' + (i + 1) + '.png'} />
            </div>
            <WrappedExcuses
              games={games.filter(
                (m) => m.day.startsWith(key) && (scope === 'group' || m.slots.includes(me)),
              )}
            />
          </div>
        )}
      </div>
    </Page>
  )
}
