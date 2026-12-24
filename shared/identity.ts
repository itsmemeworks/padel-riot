import { z } from 'zod'
import type { Group, Player } from './model.js'

// A kit is content. It cannot set permissions, grant membership, carry
// credentials or fetch media from another site.
export const clean = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    // oxlint-disable-next-line no-control-regex -- Exclude invisible control characters in names.
    .refine((v) => !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(v))
export const nickname = clean(22)
export const groupName = clean(42)
export const call = clean(10).refine((s) => s.split(/\s+/).length <= 2)
export const jpeg = z
  .string()
  .max(41000)
  .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/)
// The browser creates 180 px thumbnails. Treat a file imported from
// elsewhere as untrusted. A short JPEG may still declare an enormous frame.
// Check the SOF before allowing a browser to render an imported badge/photo.
export function smallFrame(uri: string) {
  let data: string
  try {
    data = atob(uri.slice('data:image/jpeg;base64,'.length))
  } catch {
    return false
  }
  if (!data.startsWith('\xff\xd8') || !data.endsWith('\xff\xd9')) return false
  const word = (at: number) => (data.charCodeAt(at) << 8) | data.charCodeAt(at + 1)
  let framed = false
  for (let cursor = 2; cursor + 4 < data.length; ) {
    if (data.charCodeAt(cursor++) !== 0xff) return false
    while (data.charCodeAt(cursor) === 0xff) cursor++
    const marker = data.charCodeAt(cursor++)
    const length = word(cursor)
    if (length < 2 || cursor + length > data.length - 2) return false
    if (marker === 0xda) return framed
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      const height = word(cursor + 3),
        width = word(cursor + 5)
      if (framed || length < 11 || !height || !width || height > 512 || width > 512) return false
      framed = true
    } else if ((marker & 0xf0) === 0xc0 && marker !== 0xc4) return false
    cursor += length
  }
  return false
}
const kitPhoto = jpeg.refine(smallFrame)
export const palettes = ['riot', 'electric', 'clay', 'mint', 'violet'] as const
export const cues = [
  'booking',
  'in',
  'out',
  'draw',
  'teams',
  'reserve',
  'score',
  'approve',
  'reaction',
  'chat',
  'win',
] as const
export type Cue = (typeof cues)[number]
export const sampleRate = 16_000
export const maxClips = 16
export const maxSeconds = 24
export const maxKitBytes = 1_350_000
export const clipLimit = 3
// Little-endian, signed, mono PCM. No decoders, URLs or container metadata
// on recipients' devices. Validate the decoded sample count as well as bytes.
export function samples(data: string) {
  return ((data.length / 4) * 3 - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0)) / 2
}
const pcm = z
  .string()
  .max((clipLimit * sampleRate * 8) / 3)
  .regex(/^[A-Za-z0-9+/]+={0,2}$/)
  .refine(
    (s) =>
      s.length % 4 === 0 &&
      Number.isInteger(samples(s)) &&
      samples(s) >= sampleRate / 20 &&
      samples(s) <= sampleRate * clipLimit,
  )
const clip = z
  .object({
    label: clean(26),
    events: z.array(z.enum(cues)).min(1).max(cues.length),
  })
  .strict()
export type Clip = z.infer<typeof clip>
const unique = (xs: string[]) =>
  new Set(xs.map((x) => x.normalize('NFKC').toLowerCase())).size === xs.length
const styleRule = z
  .object({
    palette: z.enum(palettes),
    badge: kitPhoto.or(z.literal('')),
    greetings: z.array(clean(50)).max(48),
    lines: z.array(clean(110)).max(100),
    calls: z.array(call).max(8).refine(unique),
    soundName: clean(28).or(z.literal('')),
    clips: z.array(clip).max(maxClips),
    starters: z
      .array(z.object({ name: nickname, photo: kitPhoto }).strict())
      .max(16)
      .refine((xs) => unique(xs.map((x) => x.name))),
  })
  .strict()
export type Style = z.infer<typeof styleRule>
export const kitRule = z
  .object({
    format: z.literal('padel-riot-squad'),
    version: z.literal(1),
    name: groupName,
    style: styleRule,
    audio: z.array(pcm).max(maxClips),
  })
  .strict()
  .refine(
    (k) =>
      k.audio.length === k.style.clips.length &&
      k.audio.reduce((sum, x) => sum + samples(x), 0) <= maxSeconds * sampleRate &&
      new TextEncoder().encode(JSON.stringify(k)).length <= maxKitBytes,
  )
export type SquadKit = z.infer<typeof kitRule>
export function blankStyle(): Style {
  return {
    palette: 'riot',
    badge: '',
    greetings: [],
    lines: [],
    calls: [],
    soundName: '',
    clips: [],
    starters: [],
  }
}
export function squadKit(name: string, style: Style, audio: string[]): SquadKit {
  return { format: 'padel-riot-squad', version: 1, name, style, audio }
}
export const sameName = (a: string, b: string) =>
  a.normalize('NFKC').toLowerCase() === b.normalize('NFKC').toLowerCase()
// An optional starter portrait is consumed once, on a matching approved
// nickname. From then on it is an ordinary player-controlled profile photo.
export function assignStarters(g: Group, approvedId?: string) {
  if (!g.style?.starters.length) return
  if (!g.settings.photos) {
    g.style.starters = []
    return
  }
  g.style.starters = g.style.starters.filter(({ name, photo }) => {
    const p = g.players.find(
      (x) => !x.retired && (!approvedId || approvedId === x.id) && sameName(x.name, name),
    )
    if (!p) return true
    if (!p.photo && !p.chosePhoto) p.photo = photo
    return false
  })
}
// Match reactions store the chosen text. Renaming a favourite should never
// change what somebody said on an earlier match.
export const extraPhrases = 7
export const tidyPhrase = (text: string) => text.normalize('NFC').trim().replace(/\s+/gu, ' ')
export const phraseKey = (text: string) => tidyPhrase(text).toLowerCase().replace(/[‘’]/gu, "'")
export const personalPhrases = (p: Pick<Player, 'alias' | 'phrases'>) =>
  [p.alias ?? '', ...(p.phrases ?? [])].filter(Boolean)
export const distinctPhrases = (choices: string[]) =>
  new Set(choices.map(phraseKey)).size === choices.length

export function callOptions(g: Group, viewer?: Player) {
  return [
    ...new Set([
      ...(g.style?.calls ?? []),
      ...g.players
        .filter(
          (p) =>
            !p.retired &&
            !p.limited &&
            !(viewer && (viewer.blocked?.includes(p.id) || p.blocked?.includes(viewer.id))),
        )
        .flatMap(personalPhrases),
    ]),
  ]
}
export function greeting(line: string, name: string) {
  return line.replaceAll('{name}', () => name)
}
