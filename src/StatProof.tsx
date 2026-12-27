import { focusArt, type Focus } from './print-focus'
import { ClubMedal } from './ClubMedal'
import { useRef, useState, type ReactNode } from 'react'
import { Copy, Download, Share2, Image } from 'lucide-react'
import { tr, locale } from './language'
import { useClub } from './context'
import { type Group, player } from './display'
import { Tabs, Toggle, Select } from './ui'
import { useCardStyle } from './CardStyle'
import { NightSheet } from './NightSheet'
import { avatarTint } from './design'
import { useArt } from './useCardArt'
import { canCopyImage, canOffer, copyImage, offer, saveImage as savePNG } from './pictureTransfer'
import { face, type Face, png, portraits, section } from './cards'
import { big, fit, grain, lines, load } from './draw-proof'
import { sitePrefix } from './edition'
import './print-focus.css'

type Who = (id: string) => string
type Words = string | ((person: Who) => string)
export type Skin = 'club' | 'night' | 'lime'
export type Answer = {
  kind:
    | 'table'
    | 'rivals'
    | 'pair'
    | 'carry'
    | 'player'
    | 'badge'
    | 'record'
    | 'guess'
    | 'excuses'
    | 'wrapped'
  title: Words
  words: Words
  focus?: Focus
  fact?: string
  frame?: string
  group?: string[]
  entries?: {
    id: string
    partner?: string
    value: string
    place?: number
    ratio?: number
    detail?: string
  }[]
  review?: boolean
}
type NoSecrets = { name: string; photo?: string; avatar?: number; colour?: number; number?: number }
export function printable(
  g: Group,
  a: Answer,
  names: boolean,
  faces: boolean,
  scope: string,
  line = '',
) {
  // Allocate numbers consistently, including if a name also occurs in a caption.
  // The painter receives no player IDs. Removing faces also removes the sprite index.
  const people = new Map<string, NoSecrets>()
  function take(id: string) {
    if (!people.has(id)) {
      const p = player(g, id)
      const n = people.size + 1
      const person: NoSecrets = {
        name: names ? face(p).name : tr('Player {0}', n),
        colour: p?.colour ?? p?.avatar,
      }
      if (!names) person.number = n
      if (faces) {
        person.photo = p?.photo
        person.avatar = p?.photo ? undefined : p?.avatar
      }
      people.set(id, person)
    }
    return people.get(id)!
  }
  const word = (s: Words) => (typeof s === 'string' ? s : s((id) => take(id).name))
  const group = (a.group ?? []).map(take)
  const entries =
    a.entries?.map((r) => ({
      person: take(r.id),
      partner: r.partner ? take(r.partner) : undefined,
      value: r.value,
      place: r.place,
      ratio: r.ratio,
      detail: r.detail,
    })) ?? []
  const title = word(a.title)
  const note = a.review ? tr('in review') : ''
  const words = names ? word(a.words) : tr('A padel club, in numbers.')
  const stamp = [a.frame, scope, note].filter(Boolean).join(' · ')
  const caption = names ? line : ''
  const saying =
    names && a.kind === 'player' && a.group?.length
      ? player(g, a.group[0])?.alias || player(g, a.group[0])?.phrases?.[0]
      : undefined
  const numbers =
    a.focus?.type === 'player'
      ? [
          ...a.focus.numbers.map((pair) => pair.join(' ')),
          tr('Last results, oldest first. {0}', a.focus.form.map((result) => tr(result)).join(', ')),
        ]
      : []
  const text = [words, ...numbers, caption, stamp].filter(Boolean).join('\n')
  const alt = [
    title,
    a.fact,
    ...numbers,
    saying,
    ...group.map((x) => x.name),
    ...entries.map((r) => {
      const position = r.place ? '#' + r.place : a.kind === 'table' ? '–' : ''
      return [position, r.person.name, r.partner?.name, r.value, r.detail].filter(Boolean).join(' · ')
    }),
    caption,
    stamp,
  ]
    .filter(Boolean)
    .join('\n')
  return {
    kind: a.kind,
    focus: a.focus,
    saying,
    title,
    group,
    entries,
    fact: a.fact,
    alt,
    text,
    stamp,
    caption,
    palette: g.style?.palette,
  }
}
type Picture = ReturnType<typeof printable>
async function paintAnswer(d: Picture, skin: Skin, source: HTMLElement | null) {
  const palette = {
    electric: 'lilac',
    clay: 'sky-orange',
    violet: 'lilac',
    mint: 'mint',
    riot: 'lilac',
  }[d.palette ?? 'riot']
  const css = getComputedStyle(document.documentElement),
    token = (k: string) => css.getPropertyValue('--pr-c-' + k).trim()
  const bg =
      skin === 'club'
        ? d.kind === 'player' && d.group[0]
          ? avatarTint(d.group[0].colour)
          : token(palette)
        : token(skin),
    ink = token(skin === 'night' ? 'chalk' : 'night')
  const all: Face[] = [
    ...d.group,
    ...d.entries.flatMap((r) => (r.partner ? [r.person, r.partner] : [r.person])),
  ]
  const [images, texture, logo] = await Promise.all([
    portraits(all),
    load(grain),
    load(sitePrefix + (skin === 'night' ? '/wordmark-line-on-dark.svg' : '/wordmark-line-on-light.svg')),
    document.fonts.load('400 44px Anton'),
    document.fonts.load('800 20px DM'),
  ])
  const el = document.createElement('canvas')
  el.width = 1080
  el.height = 1350
  const p = el.getContext('2d')!
  p.scale(3, 3)
  p.imageSmoothingQuality = 'high'
  p.fillStyle = bg
  p.fillRect(0, 0, 360, 450)
  for (let i = 0; i < 360; i += 220)
    for (let j = 0; j < 450; j += 220) p.drawImage(texture, i, j, 220, 220)
  if (!(await focusArt(p, d, images, ink, token, source))) {
    const multi = d.entries.length
    lines(p, big(d.title), 19, 16, 322, multi > 8 ? 49 : 73, 44, ink, true)
    let i = 0,
      top = multi > 8 ? 74 : 96
    if (d.group.length) {
      const r = Math.min(48, 142 / d.group.length, multi ? 31 : 48)
      d.group.forEach((person, j) => {
        const spacing = 320 / d.group.length,
          x = 20 + spacing * (j + 0.5)
        p.save()
        p.translate(x, top + r + 1)
        p.scale(0.5, 0.5)
        images[i++](p, 0, 0, r * 2, ink)
        p.restore()
        fit(p, person.name, x, top + 2 * r + 18, spacing - 4, 16, ink, 'center')
      })
      top += 2 * r + 42
    }
    if (d.fact) {
      const height = multi ? 52 : 100
      lines(p, big(d.fact), 20, top, 320, height, multi ? 42 : 78, ink, true)
      top += height + 8
    }
    const step = Math.min(56, ((d.caption ? 379 : 402) - top) / Math.max(1, multi)),
      radius = Math.min(step * 0.39, 20)
    d.entries.forEach((row, j) => {
      const y = top + (j + 0.5) * step,
        colour = avatarTint(row.person.colour)
      if (d.kind === 'table' || row.place) {
        fit(
          p,
          row.place ? String(row.place) : '–',
          24,
          y,
          19,
          Math.min(step * 0.58, 18),
          ink,
          'center',
          true,
        )
      }
      if (d.kind === 'table') {
        const w = Math.min(248, Math.max(134, (248 * (row.ratio ?? 0)) / 0.78))
        section(p, 40, y - radius, w, 2 * radius, radius, colour)
        fit(p, row.person.name, 49, y, w - radius * 2 - 11, Math.min(step * 0.48, 17), token('night'))
        p.save()
        p.translate(40 + w - radius, y)
        p.scale(0.4, 0.4)
        images[i++](p, 0, 0, radius * 2.5, ink)
        p.restore()
      } else {
        let x = (row.place ? 40 : 20) + radius
        const persons = row.partner ? [row.person, row.partner] : [row.person]
        for (const _ of persons) {
          p.save()
          p.translate(x, y)
          p.scale(0.4, 0.4)
          images[i++](p, 0, 0, radius * 2.5, ink)
          p.restore()
          x += radius * 1.62
        }
        const room = 235 - x
        fit(
          p,
          persons.map((w) => w.name).join(' & '),
          x + 5,
          y - (row.detail ? 7 : 0),
          room,
          Math.min(18, step * 0.48),
          ink,
        )
        if (row.detail) fit(p, row.detail, x + 5, y + 10, room, 12, ink)
        if (row.ratio != null) section(p, x + 5, y + radius - 1, room * row.ratio, 3, 1, colour)
      }
      fit(
        p,
        row.value,
        341,
        y,
        d.kind === 'table' ? 49 : 85,
        Math.min(23, step * 0.63),
        ink,
        'right',
        true,
      )
    })
  }
  if (d.caption) fit(p, d.caption, 20, 395, 320, 16, ink)
  p.drawImage(logo, 19, 415, 86, (86 * logo.height) / logo.width)
  fit(p, d.stamp, 340, 425, 220, 14, ink, 'right')
  return png(el, 'padel-riot-' + d.kind)
}
export function StatProof({
  answer,
  scope,
  close,
  children,
}: {
  answer: Answer
  scope: string
  close: () => void
  children?: ReactNode
}) {
  const { g } = useClub()
  const [names, N] = useState(true),
    [faces, F] = useState(true),
    [skin, set] = useState<Skin>(['record', 'guess', 'badge'].includes(answer.kind) ? 'night' : 'club')
  const style = useCardStyle()
  const source = useRef<HTMLSpanElement>(null)
  const model = printable(g, answer, names, faces, scope, style.caption)
  return (
    <PictureProof
      close={close}
      names={names}
      N={(on) => {
        style.toggle(on)
        if (!on) F(false)
        N(on)
      }}
      extra={names && <CardCaption style={style} />}
      faces={faces}
      F={F}
      skin={skin}
      set={set}
      model={model}
      signature={JSON.stringify(model)}
      render={() => paintAnswer(model, skin, source.current)}
    >
      {model.focus?.type === 'medal' && (
        <span ref={source} hidden>
          <ClubMedal index={model.focus.index} holders={model.focus.holders} size={100} />
        </span>
      )}
      {children}
    </PictureProof>
  )
}
export function CardCaption({ style }: { style: ReturnType<typeof useCardStyle> }) {
  return (
    <label className="wrap-caption">
      {tr('Caption')}
      <Select
        label={tr('Caption')}
        value={style.caption}
        options={[['', tr('No caption')], ...style.choices.map((s): [string, string] => [s, s])]}
        onChange={style.choose}
      />
    </label>
  )
}
export function PictureProof({
  model,
  signature,
  skin,
  set,
  names,
  N,
  faces,
  F,
  render,
  close,
  children,
  colour,
  extra,
}: {
  model: { text: string; alt: string }
  signature: string
  skin: Skin
  set: (v: Skin) => void
  names: boolean
  N: (v: boolean) => void
  faces: boolean
  F: (v: boolean) => void
  render: () => Promise<File>
  close: () => void
  children?: ReactNode
  colour?: string
  extra?: ReactNode
}) {
  const [attempt, again] = useState(0)
  const key = JSON.stringify([locale(), skin, signature, attempt, names, faces])
  const art = useArt(key, render)
  const [state, report] = useState({ key: '', message: '', manual: false })
  const file = art?.file
  const link = art?.url
  const [unavailable, setUnavailable] = useState('')
  const share = unavailable !== key && canOffer(file)
  const failed = tr('The picture didn’t save. Try again, or copy the words.')
  function note(message: string, manual = false) {
    report({ key, message, manual })
  }
  async function send() {
    if (!file || !link) return
    if (share) {
      if ((await offer(file)) === 'blocked') {
        setUnavailable(key)
        note(failed)
      } else note(tr('Still here if you want it.'))
    } else {
      note(
        savePNG(link, file.name)
          ? tr('Download started. Look for {0} in your downloads.', file.name)
          : failed,
      )
    }
  }
  async function picture() {
    if (!file) return
    try {
      await copyImage(file)
      note(tr('Copied. Paste it anywhere.'))
    } catch {
      note(tr('Save the card and attach it in WhatsApp.'))
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(model.text)
      note(tr('Copied. Paste it anywhere.'))
    } catch {
      note(tr('Select and copy the text.'), true)
    }
  }
  return (
    <NightSheet
      title={tr('Share')}
      close={close}
      kind={colour ? 'q-picture wrap-proof' : 'q-picture'}
      foot={
        <>
          <div role="status" className="q-transfer">
            {state.key === key && state.message}
          </div>
          <div className="q-share-foot">
            <button type="button" onClick={send} className="btn primary" disabled={!link}>
              {share ? <Share2 size={19} /> : <Download size={19} />}
              {share ? tr('Share it') : tr('Download it')}
            </button>
            <button type="button" onClick={copy} className="btn soft">
              <Copy size={19} />
              {tr('Words')}
            </button>
          </div>
        </>
      }
    >
      <div className="q-col">
        {art?.failed ? (
          <div role="alert">
            {failed}
            <button type="button" className="btn soft" onClick={() => again((n) => n + 1)}>
              {tr('Try again')}
            </button>
          </div>
        ) : (
          <div className="q-print" aria-busy={!art}>
            {link ? (
              <img src={link} alt={model.alt} width="1080" height="1350" />
            ) : (
              <span role="status">{tr('Loading…')}</span>
            )}
          </div>
        )}
        {children}
        <Tabs
          label={tr('Colour')}
          value={skin}
          onChange={set}
          options={[
            ['club', colour ?? tr('Club colours')],
            ['night', tr('Night')],
            ['lime', tr('Lime')],
          ]}
        />
        <Toggle on={names} onChange={N}>
          <b>{tr('Names')}</b>
          <small>{names ? tr('Court names, as in the app') : tr('Everybody’s a number')}</small>
        </Toggle>
        <Toggle on={faces} onChange={F}>
          <b>{tr('Faces')}</b>
          <small>{faces ? tr('The photos they chose') : tr('Just their colours')}</small>
        </Toggle>
        {extra}
        {!share && file && canCopyImage() && (
          <button type="button" className="btn soft" onClick={picture}>
            <Image size={19} />
            {tr('Copy image')}
          </button>
        )}
        <p className="q-note">
          {tr('“{0}”', model.text)}{' '}
          {tr('Only the picture or these words go. No link, no chat, no other results.')}
        </p>
        {state.key === key && state.manual && (
          <textarea
            aria-label={tr('Words')}
            readOnly
            value={model.text}
            onFocus={(e) => e.currentTarget.select()}
          />
        )}
      </div>
    </NightSheet>
  )
}
