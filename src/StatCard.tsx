import { paint, social } from './design'
import { createContext, useContext, useId, useRef, useState } from 'react'
import { ChevronDown, Share2 } from 'lucide-react'
import { cardInk, face, fit, png, portraits, cardWordmark, section, type Face } from './cards'
import { useArt } from './useCardArt'
import { useClub } from './context'
import { tr, locale } from './language'
import { player } from './display'
import { ImageActions } from './ScoreCard'
import { Share, useReducedMotion } from './ui'
import { CardStyle, useCardStyle } from './CardStyle'

export const StatsScope = createContext('')

type Card = {
  ids: string[]
  subject: string
  figure: string
  detail: string
  action?: string
  duel?: boolean
  text?: string
} & (
  | { scores: string[]; places: (number | undefined)[] }
  | { scores?: never; places?: never }
)

// Render a 4:5 card locally, only after opening the preview. Player identity
// comes exclusively from the selected faces, never from the chart or page.
async function render(
  faces: Face[],
  subject: string,
  figure: string,
  detail: string,
  scope: string,
  scores?: string[],
  duel = false,
  accent?: string,
  night = false,
  line = '',
  places?: (number | undefined)[],
) {
  const draw = await portraits(faces)
  const c = document.createElement('canvas')
  c.width = 1080
  c.height = 1350
  const pen = c.getContext('2d')!
  const { deep, bright } = cardInk(accent, night)
  const ink = paint.shareInk
  pen.fillStyle = deep
  pen.fillRect(0, 0, c.width, c.height)
  pen.strokeStyle = social.rule
  pen.lineWidth = 4
  for (let i = 0; i < 10; i++) {
    pen.beginPath()
    pen.arc(838, 461, 92 + i * 104, 0, Math.PI * 2)
    pen.stroke()
  }
  pen.fillStyle = social.shadow
  pen.beginPath()
  pen.moveTo(0, 0)
  pen.lineTo(508, 0)
  pen.lineTo(0, 720)
  pen.fill()
  await cardWordmark(pen, 68, 39, 232)
  if (scope) fit(pen, scope, 1010, line ? 74 : 101, 33, 510, bright, 'right')
  if (line) fit(pen, line, 1010, scope ? 131 : 101, 43, 511, paint.white, 'right')
  fit(pen, subject.toLocaleUpperCase(locale()), 540, 246, 53, 946, bright, 'center')
  const count = faces.length
  if (scores || count > 5) {
    const split = count > 8,
      height = figure ? 654 : 774,
      lines = split ? Math.ceil(count / 2) : count
    const row = Math.min(148, height / lines),
      width = split ? 476 : 948
    const first = (figure ? 641 : 693) - ((lines - 1) * row) / 2
    const faceSize = Math.min(split ? 32 : 44, row * 0.35)
    faces.forEach((p, i) => {
      const y = first + (i % lines) * row,
        left = split ? 54 + 496 * Math.floor(i / lines) : 66
      const place = places?.[i]
      const leading = scores && place === 1
      const color = leading ? ink : paint.white
      const photo = left + (scores ? (split ? 88 : 165) : split ? 56 : 82)
      const start = photo + (split ? 48 : 83)
      section(
        pen,
        left,
        y - row * 0.44,
        width,
        row * 0.88,
        Math.min(row * 0.19, 28),
        leading ? bright : social.plaque,
      )
      if (scores)
        fit(
          pen,
          place ? String(place) : '–',
          left + (split ? 30 : 57),
          y,
          split ? 32 : 49,
          split ? 42 : 76,
          color,
          'center',
          true,
        )
      draw[i](pen, photo, y, faceSize, leading ? deep : social.edge)
      const pointsLabel = split ? 125 : 239
      fit(
        pen,
        p.name,
        start,
        y,
        split ? 35 : 49,
        left + width - start - (scores ? pointsLabel : 32),
        color,
      )
      if (scores)
        fit(
          pen,
          scores[i],
          left + width - (split ? 17 : 50),
          y,
          split ? 35 : 53,
          split ? 99 : 179,
          color,
          'right',
          true,
        )
    })
    if (figure)
      fit(pen, figure.toLocaleUpperCase(locale()), 540, 1048, 76, 950, paint.white, 'center', true)
  } else {
    const radius = count === 1 ? 165 : count === 2 ? 144 : count === 3 ? 124 : count === 5 ? 78 : 91
    const x =
      count === 1
        ? [540]
        : count === 2
          ? [292, 788]
          : duel && count === 4
            ? [159, 379, 701, 921]
            : faces.map((_, i) => 52 + (976 * (i + 0.5)) / count)
    if (duel || count === 2) {
      const label = duel ? tr('vs').toUpperCase() : '&'
      section(pen, 479, 474, 122, 122, 61, bright)
      fit(pen, label, 540, 535, 61, 90, ink, 'center', true)
    }
    faces.forEach((p, i) => {
      draw[i](pen, x[i], 535, radius, !duel || i < count / 2 ? bright : paint.white)
      fit(
        pen,
        p.name,
        x[i],
        535 + radius + 70,
        count >= 4 ? 38 : 62,
        count === 1 ? 960 : count === 2 ? 435 : duel ? 200 : 976 / count - 15,
        paint.white,
        'center',
      )
    })
    fit(pen, figure.toLocaleUpperCase(locale()), 540, 969, 174, 956, paint.white, 'center', true)
  }
  pen.fillStyle = bright
  pen.fillRect(0, 1130, 1080, 220)
  const notes = detail.split(' · ')
  if (notes.length > 1) {
    fit(pen, notes[0], 540, 1206, 53, 941, ink, 'center')
    fit(pen, notes.slice(1).join(' · '), 540, 1282, 40, 952, ink, 'center')
  } else fit(pen, detail, 540, 1240, 54, 944, ink, 'center')
  return png(c, 'Padel-Riot')
}

export function StatCard(props: Card) {
  const { ids, subject, figure, detail, scores, duel, places } = props
  const { g, quiet } = useClub()
  const systemQuiet = useReducedMotion()
  const preview = useRef<HTMLDivElement>(null)
  function toggleCard() {
    set(!open)
    // Only reveal on the opening tap. Rendering a new palette, hiding names or
    // receiving a score update should leave the controls under the user's finger.
    if (!open)
      requestAnimationFrame(() => {
        preview.current?.scrollIntoView({
          block: 'nearest',
          inline: 'nearest',
          behavior: quiet || systemQuiet ? 'instant' : 'smooth',
        })
      })
  }
  const scope = useContext(StatsScope)
  const [open, set] = useState(false)
  const style = useCardStyle()
  const { personal, caption, night } = style
  const id = useId()
  const palette = g.style?.palette
  const faces = open
    ? ids
        .slice(0, 16)
        .map((key, i) =>
          personal ? face(player(g, key)) : { number: i + 1, name: tr('Player {0}', i + 1) },
        )
    : []
  const key = open
    ? JSON.stringify([
        locale(),
        subject,
        figure,
        detail,
        scores,
        places,
        scope,
        duel,
        faces,
        palette,
        personal,
        night,
        caption,
      ])
    : ''
  const art = useArt(key, () =>
    render(faces, subject, figure, detail, scope, scores, duel, palette, night, caption, places),
  )
  if (!ids.length) return null
  const title = [subject, scope].filter(Boolean).join(' · ')
  const group = faces.map((p, i) => {
    const place = places?.[i]
    const prefix = place ? '#' + place + ' ' : scores ? '– ' : ''
    return prefix + p.name + (scores ? ' · ' + scores[i] : '')
  })
  const text = [
    title,
    duel
      ? tr(
          '{0} vs {1}',
          group.slice(0, group.length / 2).join(' & '),
          group.slice(group.length / 2).join(' & '),
        )
      : group.join(scores ? '\n' : ' & '),
    figure,
    detail,
    caption,
  ]
    .filter(Boolean)
    .join('\n')
  return (
    <div className="stat-share">
      <button
        className="plain"
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={toggleCard}
      >
        <Share2 size={17} />
        {props.action ?? tr('Share card')}
        <ChevronDown size={16} />
      </button>
      <div id={id} hidden={!open}>
        {open && (
          <div className="poster-tools">
            <div
              ref={preview}
              className="poster-image"
              aria-busy={!art}
              aria-label={tr('WhatsApp preview')}
            >
              {art?.url ? (
                <img alt={text} width={1080} height={1350} src={art.url} />
              ) : (
                <span role="status">{art?.failed ? text : tr('Preparing card…')}</span>
              )}
            </div>
            <div className="stack">
              <CardStyle style={style} />
              <small>
                {tr(
                  'Only the card is shared. The court, time, chat and private links stay in your squad.',
                )}
              </small>
              <ImageActions art={art} compact />
              <Share
                key={text}
                text={
                  personal && props.text ? [props.text, scope, caption].filter(Boolean).join('\n') : text
                }
                credit
                copy
                label={tr('Copy for WhatsApp')}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
