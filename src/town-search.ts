import { courtTowns } from '../shared/court-towns'
import { localTime, ukZone, validZone } from '../shared/time'

const columns = ['en', 'es', 'it', 'fr', 'pt', 'nl', 'de', 'sv', 'da', 'fi']
const book = new Map(
  courtTowns.split('\n').map((line) => {
    const [key, ...fields] = line.split('\t')
    return [key, fields] as const
  }),
)
const familiar = [
  'Europe/Madrid',
  'Europe/Rome',
  'Europe/Paris',
  'Europe/Lisbon',
  'Europe/London',
  'Europe/Amsterdam',
  'Europe/Berlin',
  'Europe/Stockholm',
  'Europe/Copenhagen',
  'Europe/Helsinki',
  'Europe/Brussels',
  'America/Argentina/Buenos_Aires',
  'America/Sao_Paulo',
  'America/Mexico_City',
]
const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase()
    .replaceAll('ø', 'o')
    .replaceAll('ł', 'l')
    .replaceAll('ß', 'ss')
    .replaceAll('_', ' ')
    .replace(/\s+/g, ' ')
    .trim()
export type TownChoice = {
  id: string
  town: string
  region: string
  keys: string
  nearby: { town: string; keys: string }[]
}
function regionNames(tag: string) {
  try {
    return new Intl.DisplayNames([tag], { type: 'region' })
  } catch {
    return undefined
  }
}
export function zoneBook(
  tag: string,
  current: string,
  device: string,
  uk: string,
  available?: string[],
) {
  const country = regionNames(tag),
    english = regionNames('en')
  const offset = Math.max(0, columns.indexOf(tag.slice(0, 2).toLowerCase()))
  const places = available ?? Intl.supportedValuesOf?.('timeZone')
  const known = places ? new Set(places) : undefined
  const choices: TownChoice[] = []
  const ids = new Set([current, device, ...familiar, 'UTC', ...(places ?? book.keys())])
  const resolve = (name: string) => name.split('|')[offset] || name.split('|')[0]
  for (const id of ids) {
    if (!known?.has(id) && !validZone(id)) continue
    const key = id === 'America/Buenos_Aires' ? 'America/Argentina/Buenos_Aires' : id
    const [cc, base, ...aliases] = book.get(key) ?? []
    const region = (cc && country?.of(cc)) || ''
    const town = ukZone(id) ? uk : base ? resolve(base) : id.split('/').at(-1)!.replaceAll('_', ' ')
    const keys = fold(
      [id, town, cc ?? '', region, cc ? english?.of(cc) : '', base, ukZone(id) ? 'UK GMT BST' : ''].join(
        ' ',
      ),
    )
    const nearby = aliases.map((v) => ({ town: resolve(v), keys: fold(v) }))
    choices.push({ id, town, region, keys, nearby })
  }
  return choices
}
export function findTowns(choices: TownChoice[], query: string) {
  const q = fold(query)
  if (!q) return choices
  const rows: TownChoice[] = []
  for (const option of choices) {
    if (option.keys.includes(q)) rows.push(option)
    else {
      const alias = option.nearby.find((v) => v.keys.includes(q))
      if (alias) rows.push({ ...option, town: alias.town })
    }
  }
  if (!rows.length && validZone(query))
    rows.push({ id: query, town: query, region: '', keys: q, nearby: [] })
  return rows.sort((a, b) => Number(fold(b.town) === q) - Number(fold(a.town) === q))
}
// Compare complete wall dates, not just displayed hours. 23:30 here can be tomorrow elsewhere.
export function courtClock(at: number, there: string, here: string) {
  const wall = (id: string) => {
    const local = localTime(at, id)
    return { clock: local.time, utc: Date.parse(local.day + 'T' + local.time + ':00Z') }
  }
  const remote = wall(there),
    minutes = (remote.utc - wall(here).utc) / 60000
  return {
    clock: remote.clock,
    minutes,
    difference:
      (minutes < 0 ? '−' : '+') +
      Math.floor(Math.abs(minutes) / 60) +
      ':' +
      String(Math.abs(minutes) % 60).padStart(2, '0'),
  }
}
