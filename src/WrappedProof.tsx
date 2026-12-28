import { useState, useLayoutEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import { useClub } from './context'
import { tr } from './language'
import { type Book, facts, periodLabel, type Fact } from './wrapped-year'
import { type Identity, yearPeople, storyArt, inkToken } from './story-art'
import { grain, big, load, fit, lines } from './draw-proof'
import { sitePrefix } from './edition'
import { png, section } from './cards'
import { PictureProof, CardCaption, type Skin } from './StatProof'
import { type Badge } from '../shared/badges'
import { useCardStyle } from './CardStyle'

type Spec = {
  page: Fact | undefined
  frames: Fact[]
  sky: string
  ink: string
  dark: boolean
  title: string
  caption: string
  squad: string
  period: string
  people: ReturnType<typeof yearPeople>
}

async function poster({ page, frames, sky, ink, dark, title, caption, squad, period, people }: Spec) {
  const [draw, noise, logo] = await Promise.all([
    page ? storyArt(page, people) : null,
    load(grain),
    load(sitePrefix + (dark ? '/wordmark-line-on-dark.svg' : '/wordmark-line-on-light.svg')),
    document.fonts.load('400 44px Anton'),
    document.fonts.load('800 20px DM'),
  ])
  const el = document.createElement('canvas')
  el.width = 1080
  el.height = 1350
  const p = el.getContext('2d')!
  p.scale(3, 3)
  p.imageSmoothingQuality = 'high'
  p.fillStyle = sky
  p.fillRect(0, 0, 360, 450)
  for (let x = 0; x < 360; x += 220)
    for (let y = 0; y < 450; y += 220) p.drawImage(noise, x, y, 220, 220)
  const bottom = caption ? 378 : 398
  if (page && draw) {
    const r = inkToken(dark ? 'lime' : 'night')
    fit(p, big(page.amount), 20, 67, 322, 113, r, 'left', true)
    const height = lines(p, big(page.heading), 20, 131, 320, 65, 38, ink, true)
    const captionY = 138 + height
    lines(p, page.detail, 20, captionY, 320, 46, 16, ink)
    const ratio = Math.min(320 / 420, (bottom - captionY - 54) / 300)
    p.save()
    p.translate(180 - 210 * ratio, bottom - 300 * ratio)
    p.scale(ratio, ratio)
    draw(p, 1)
    p.restore()
  } else {
    const height = lines(p, big(title), 18, 16, 324, 58, 42, ink, true)
    const top = 30 + height,
      step = Math.min(46, (bottom - top) / frames.length)
    frames.forEach((f, i) => {
      const y = top + step * (i + 0.5),
        w = Math.min(step * 0.65, 22)
      section(p, 18, y - w / 2, w, w, 5, inkToken(f.sky) === sky ? ink : inkToken(f.sky))
      fit(p, f.short, 50, y, 290, Math.min(18, step * 0.63), ink, 'left')
    })
  }
  if (caption) fit(p, caption, 20, 395, 320, 16, ink, 'left')
  p.drawImage(logo, 18, 416, 90, (90 * logo.height) / logo.width)
  if (squad) fit(p, squad, 118, 425, 134, 13, ink, 'left')
  fit(p, period, 342, 425, squad ? 84 : 216, 14, ink, 'right')
  return png(el, 'Padel-Riot-Wrapped')
}

export function WrappedProof({
  book,
  initial,
  close,
  identity,
  change,
  badges,
  owners,
}: {
  book: Book
  initial: number
  close: () => void
  identity: Identity
  change: Dispatch<SetStateAction<Identity>>
  badges: Badge[]
  owners: number[]
}) {
  const { g } = useClub()
  const [skin, set] = useState<Skin>('club'),
    [index, pick] = useState(initial)
  const choices = useCardStyle(identity.names)
  const people = yearPeople(g, book, identity)
  const { names, faces } = identity
  const frames = facts(g, book, (id) => people(id).name, badges, owners)
  const page = frames[index]
  const caption = names ? choices.caption : ''
  const period = periodLabel(book.period)
  const title = tr('That was {0}.', period)
  const squad = names ? g.name : ''
  const dark = skin === 'night' || (skin === 'club' && !!page?.inverse)
  const sky = inkToken(skin === 'club' ? (page?.sky ?? 'lilac') : skin),
    ink = inkToken(dark ? 'chalk' : 'night')
  const lines = page
    ? [page.amount + ' ' + page.heading, page.detail, page.credit]
    : [
        title,
        ...frames.map((f) =>
          f.credit && !f.short.includes(f.credit) ? f.short + ' · ' + f.credit : f.short,
        ),
      ]
  const text = [...lines, caption, [squad, period].filter(Boolean).join(' · ')]
    .filter(Boolean)
    .join('\n')
  const options = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const list = options.current
    const pick = list?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (list && pick) {
      // Reveal only the required chip. Moving the whole sheet also pushes
      // the picture out of view at larger text settings.
      list.scrollLeft += pick.getBoundingClientRect().left - list.getBoundingClientRect().left
    }
  }, [index])
  // Never copy the original caption, squad name, nicknames or portraits
  // through a hidden setting. Skins and privacy are part of the image key.
  const signature = JSON.stringify([
    text,
    page?.key,
    frames.map((f) => [f.sky, f.ticks, f.tiles, f.medals?.map((b) => b.art), f.game?.score?.sets]),
    book.people.map(people),
  ])
  return (
    <PictureProof
      skin={skin}
      set={set}
      names={names}
      N={(on) => {
        choices.toggle(on)
        change((old) => ({ names: on, faces: on && old.faces }))
      }}
      faces={faces}
      F={(on) => change((old) => ({ ...old, faces: on }))}
      model={{ text, alt: text }}
      close={close}
      signature={signature}
      colour={page ? tr('Frame colour') : tr('Lilac')}
      render={() => poster({ page, frames, sky, ink, dark, title, caption, squad, period, people })}
      extra={names && <CardCaption style={choices} />}
    >
      <div ref={options} className="wrap-options" role="group" aria-label={tr('Choose your highlights')}>
        {[tr('All of it'), ...frames.map((f) => f.short)].map((label, i) => (
          <button
            className="q-chip"
            type="button"
            key={i}
            aria-pressed={page ? i === index + 1 : i === 0}
            onClick={() => {
              pick(i - 1)
              set('club')
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </PictureProof>
  )
}
