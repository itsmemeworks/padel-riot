import { createContext, useContext, useId, useState } from 'react'
import { ChevronDown, Share2 } from 'lucide-react'
import { cardInk, face, fit, png, portraits, riotMark, section, type Face } from './cards'
import { useArt } from './useCardArt'
import { useClub } from './context'
import { tr, locale } from './language'
import { player } from './display'
import { ImageActions } from './ScoreCard'
import { Share } from './ui'
import { CardStyle, useCardStyle } from './CardStyle'

export const StatsScope = createContext('')

type Card = {
  ids: string[]
  subject: string
  figure: string
  detail: string
  scores?: string[]
  places?: number[]
  duel?: boolean
  text?: string
}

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
  places?: number[],
) {
  const draw = await portraits(faces)
  const c = document.createElement('canvas')
  c.width = 1080
  c.height = 1350
  const pen = c.getContext('2d')!
  const { deep, bright } = cardInk(accent, night)
  const ink = '#0b1020'
  pen.fillStyle = deep
  pen.fillRect(0, 0, c.width, c.height)
  pen.strokeStyle = '#ffffff23'
  pen.lineWidth = 4
  for (let i = 0; i < 10; i++) {
    pen.beginPath()
    pen.arc(838, 461, 92 + i * 104, 0, Math.PI * 2)
    pen.stroke()
  }
  pen.fillStyle = '#00000013'
  pen.beginPath()
  pen.moveTo(0, 0)
  pen.lineTo(508, 0)
  pen.lineTo(0, 720)
  pen.fill()
  riotMark(pen, 106, 101)
  fit(pen, 'PADEL RIOT', 170, 100, 53, 272, '#fff', 'left', true)
  if (scope) fit(pen, scope, 1010, line ? 74 : 101, 33, 510, bright, 'right')
  if (line) fit(pen, line, 1010, scope ? 131 : 101, 43, 511, '#fff', 'right')
  fit(pen, subject.toLocaleUpperCase(locale()), 540, 246, 53, 946, bright, 'center')
  const count = faces.length
  if (scores) {
    const row = Math.min(148, 768 / count)
    const first = 693 - ((count - 1) * row) / 2
    faces.forEach((p, i) => {
      const y = first + i * row
      const leading = places ? places[i] === 1 : i === 0
      const bg = leading ? bright : '#101536c4',
        color = leading ? ink : '#fff'
      section(pen, 66, y - 65, 948, 130, 28, bg)
      fit(pen, String(places?.[i] ?? i + 1), 123, y, 49, 76, color, 'center', true)
      draw[i](pen, 231, y, 44, leading ? deep : '#ffffff96')
      fit(pen, p.name, 314, y, 49, 439, color)
      fit(pen, scores[i], 964, y, 58, 182, color, 'right', true)
    })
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
      draw[i](pen, x[i], 535, radius, !duel || i < count / 2 ? bright : '#fff')
      fit(
        pen,
        p.name,
        x[i],
        535 + radius + 70,
        count >= 4 ? 38 : 62,
        count === 1 ? 960 : count === 2 ? 435 : duel ? 200 : 976 / count - 15,
        '#fff',
        'center',
      )
    })
    fit(pen, figure.toLocaleUpperCase(locale()), 540, 969, 174, 956, '#fff', 'center', true)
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
  const { g } = useClub()
  const scope = useContext(StatsScope)
  const [open, set] = useState(false)
  const style = useCardStyle()
  const { personal, caption, night } = style
  const id = useId()
  const palette = g.style?.palette
  const faces = open
    ? ids
        .slice(0, 5)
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
  const group = faces.map(
    (p, i) => (places ? '#' + places[i] + ' ' : '') + p.name + (scores ? ' · ' + scores[i] : ''),
  )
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
        onClick={() => set(!open)}
      >
        <Share2 size={17} />
        {tr('Share card')}
        <ChevronDown size={16} />
      </button>
      <div id={id} hidden={!open}>
        {open && (
          <div className="poster-tools">
            <div className="poster-image" aria-busy={!art} aria-label={tr('WhatsApp preview')}>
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
