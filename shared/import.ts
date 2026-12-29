import { BookingText, type BookingHighlight } from './booking-text.js'
import {
  type Booking,
  linkIsPlaytomic,
  localTime,
  shift,
  zone,
  validZone,
  kickoff,
  wallAt,
} from './model.js'
type ImportResult = Partial<Booking>
const pad = (s: number | string) => String(s).padStart(2, '0')
const checkedDay = (y: string | number, m: string | number, d: string | number) => {
  const day = y + '-' + pad(m) + '-' + pad(d)
  if (day < '2000-01-01' || day > '2100-12-31' || !Number.isFinite(Date.parse(day + 'T12:00Z'))) return
  return shift(day, 0) === day ? day : undefined
}
const validMinutes = (n: number) => Number.isInteger(n) && n >= 15 && n <= 300
const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
// A booking can be forwarded by someone whose phone uses a different
// language. Parse month words only next to a day, never in club names.
const calendarMonths = [
  'jan january janeiro enero ene gennaio gen janvier janv januari januar tammikuu tammikuuta tammi',
  'feb february fev fevereiro febrero febbraio fevrier fevr februari februar helmikuu helmikuuta helmi',
  'mar march mars marco marzo maart mrt marz maerz mrz maaliskuu maaliskuuta maalis',
  'apr april avril avr abril abr aprile huhtikuu huhtikuuta huhti',
  'may mai mei maj mayo maggio mag maio toukokuu toukokuuta touko',
  'jun june junio junho giugno giu juin juni kesakuu kesakuuta kesa',
  'jul july julio julho luglio lug juillet juil juill juli heinakuu heinakuuta heina',
  'aug ago agosto aout augustus august elokuu elokuuta elo',
  'sep sept septiembre setiembre set setembro settembre sett septembre september syyskuu syyskuuta syys',
  'oct october octubre outubro out ottobre ott octobre oktober okt lokakuu lokakuuta loka',
  'nov noviembre novembro novembre november marraskuu marraskuuta marras',
  'dec dic diciembre dezembro dez dicembre decembre december dezember joulukuu joulukuuta joulu',
]
const calendarTokens = new Map(
  calendarMonths.flatMap((names, i) => names.split(' ').map((m) => [m, i + 1] as const)),
)
const dayNames = [
  'sunday domingo domenica dimanche zondag sonntag sondag sunnuntai',
  'monday lunes lunedi lundi segunda segunda-feira maandag montag mandag maanantai',
  'tuesday martes martedi mardi terca terca-feira dinsdag dienstag tisdag tirsdag tiistai',
  'wednesday miercoles mercoledi mercredi quarta quarta-feira woensdag mittwoch onsdag keskiviikko',
  'thursday jueves giovedi jeudi quinta quinta-feira donderdag donnerstag torsdag torstai',
  'friday viernes venerdi vendredi sexta sexta-feira vrijdag freitag fredag perjantai',
  'saturday sabado sabato samedi zaterdag samstag lordag lauantai',
]
const names = new Map(dayNames.flatMap((line, i) => line.split(' ').map((word) => [word, i] as const)))
const beforeDay = new RegExp(
  '(?:^|[^a-z])(' + [...names.keys()].sort((a, b) => b.length - a.length).join('|') + ')[, .–-]*$',
  'i',
)

function readDate(value: BookingText, today: string) {
  function part(source: BookingText, match: RegExpMatchArray, day: string | undefined) {
    if (!day) return
    let start = match.index!
    const left = source.text.slice(Math.max(0, start - 23), start)
    const word = new BookingText(left).folded().text.match(beforeDay)
    let otherDay: string | undefined
    if (word) {
      const actual = new Date(day + 'T12:00:00Z').getUTCDay()
      const delta = ((names.get(word[1])! - actual + 10) % 7) - 3
      if (delta) otherDay = shift(day, delta)
      const before = left.match(/[\p{L}\p{M}]+(?:-feira)?[, .–-]*$/iu)
      if (before) start -= before[0].length
    }
    return { day, otherDay, mark: source.span('day', start, match.index! + match[0].length) }
  }
  function date(month: number | string, day: string, year?: string) {
    if (year) return checkedDay(year.length === 2 ? '20' + year : year, month, day)
    // The next occurrence of 29 February can be more than one year away.
    const current = +today.slice(0, 4)
    for (let y = current; y <= Math.min(current + 8, 2099); y++) {
      const d = checkedDay(y, month, day)
      if (d && d >= today) return d
    }
  }
  const iso = value.text.match(/\b(20\d\d)-(\d\d?)-(\d\d?)(?=T|\b)/)
  if (iso) return part(value, iso, checkedDay(iso[1], iso[2], iso[3]))
  const uk = value.text.match(/\b(\d\d?)[/.-](\d\d?)[/.-](20\d\d|\d\d)\b/)
  if (uk) return part(value, uk, date(uk[2], uk[1], uk[3]))
  const short = value.text.match(/\b(\d\d?)\/(\d\d?)(?![/-])\b/)
  if (short) {
    const result = part(value, short, date(short[2], short[1]))
    if (result) return result
  }
  const s = value.folded()
  for (const m of s.text.matchAll(
    /\b(\d{1,2})(?:st|nd|rd|th)?\.?\s+(?:de\s+)?([a-z]+)\.?(?:,?\s+(?:de\s+)?(20\d\d))?\b/g,
  )) {
    const month = calendarTokens.get(m[2])
    if (month) return part(s, m, date(month, m[1], m[3]))
  }
  const us = s.text.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(20\d\d))?\b(?![:.]\d|h\d)/,
  )
  if (us) return part(s, us, date(monthNames.indexOf(us[1].slice(0, 3)) + 1, us[2], us[3]))
  const now = s.text.match(/\b(?:today|hoy|oggi|aujourd.hui|hoje|vandaag|heute|i ?dag|tanaan)\b/)
  if (now) return part(s, now, today)
  const next = s.text.match(
    /\b(?:tomorrow|manana|domani|demain|amanha|morgen|i ?morgon|i morgen|huomenna)\b/,
  )
  if (next) return part(s, next, shift(today, 1))
}
function dateIn(s: string, today: string) {
  return readDate(new BookingText(s), today)?.day
}

function minuteOfDay(h: string, m: string, ampm?: string) {
  let hour = Number(h)
  if (ampm) {
    if (hour < 1 || hour > 12) return NaN
    hour = (hour % 12) + (/p/i.test(ampm) ? 12 : 0)
  }
  if (hour > 23 || Number(m) > 59) return NaN
  return hour * 60 + Number(m)
}
export function shareBooking(raw: string, today = localTime().day): ImportResult {
  return bookingReceipt(raw, today).preview
}

// The native preview and local web paste use precisely the same extraction.
// Only offset pairs are returned for roster lines. Pasted names are never
// turned into players, votes, teams or fields of the saved booking.
export function bookingReceipt(raw: string, today = localTime().day) {
  const result: ImportResult = {}
  const highlights: BookingHighlight[] = []
  const entry = new BookingText(raw.slice(0, 12000))

  // oxlint-disable-next-line no-control-regex -- A pasted URL ends before a control character.
  const linkPattern = /https?:\/\/[^\s<>"'\\\u0000-\u001f]+/gi
  const source = entry
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/[\u200b\u200e\u200f\ufeff]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/^\s*\[[^\]\n]{0,55}\d:\d{2}[^\]\n]{0,35}\]\s*[^:\n]{1,55}:\s*/, '')
    .replace(/^\d{1,2}\/\d\d?\/\d{2,4},\s+\d\d?:\d{2}(?:\s*[AP]M)?\s*-\s*[^:\n]{1,55}:\s*/i, '')
  const links = source.text.match(linkPattern)?.map((v) => v.replace(/[)\]},.;!?*]+$/g, ''))
  const link = links?.find((v) => v.length <= 600 && linkIsPlaytomic(v))
  if (link) result.link = link
  // Do not infer dates or a venue from query strings in a booking link.
  const withoutLinks = source.replace(linkPattern, ' ')
  const plain = withoutLinks.replace(
    /(?:✅|☑|✔|🟢|(?:^|(?<!\p{L}))(?:players|jugadores|giocatori|joueurs|jogadores|spelers|spieler|spelare|spillere|pelaajat)\s*:)[^\n]*/giu,
    (m) => {
      const length = m[0].trimEnd().length
      highlights.push(withoutLinks.span('players', m.index, m.index + length))
      return ' '
    },
  )
  // The pin in a Playtomic match share is the city. The club
  // lives in the bold heading above it. A green tick denotes a booked seat.
  // A confirmation can put the club inside a sentence instead of a heading.
  // Stop at the verb, keeping the original UTF-16 span for the preview.
  const heading =
    plain.text.match(
      /(?:^|[.!?\n])\s*(?:your\s+)?(?:p[aá]del\s+)?(?:booking|reservation)\s+at\s+([^\n*]{1,110}?)\s+(?:is|has been)\s+confirmed\b/iu,
    ) ||
    plain.text.match(
      /(?:^|\n|\*+|🎾)\s*(?:p[aá]del\s+)?(?:match|booking|r[eé]servation|partido|reserva|partita|prenotazione|jogo|wedstrijd|boeking|spiel|buchung|kamp|bokning|ottelu|varaus)(?:\s+(?:(?:de|di)\s+)?p[aá]del)?\s+(?:in|at|@|en|no|na|em|a|al|au|à|chez|bij|op|im|bei|i|på|hos)\s+([^\n*]{1,110})/iu,
    )
  const s = plain.replace(/\*/g, '').replace(/\s*\|\s*/g, '\n')
  // A "4/4 players" header and forwarded chat timestamps are not dates.
  // A per-player price can look exactly like a day and month. Strip
  // amounts before both passes, including dates on a calendar-labelled line.
  const dates = s
    .replace(/\p{Sc}[ \t]*\d+(?:[.,]\d+)?(?:[ \t]*\/[ \t]*\d+)?/gu, ' ')
    .replace(/\b\d+(?:[.,]\d+)?(?:[ \t]*\/[ \t]*\d+)?[ \t]*\p{Sc}/gu, ' ')
  const dateLine = dates.match(/(?:📅|📆|🗓️?|(?:date|when|fecha|data|datum|dato|päivä|pvm)\s*:)[^\n]*/iu)
  const filtered = dates.replace(
    /\b[0-5]\s*\/\s*[45]\s*(?:spots?|seats?|players?|joined|confirmed|full|jugador(?:es)?|giocator[ei]|joueurs?|jogador(?:es)?|spelers?|spieler|spelare|spillere|pelaajaa)\b/gi,
    ' ',
  )
  const found = (dateLine && readDate(dateLine, today)) || readDate(filtered, today)
  if (found) {
    result.day = found.day
    highlights.push(found.mark)
  }
  const court = s.text.match(
    /\b(?:p[aá]del\s+)?(court|pista|cancha|campo|terrain|quadra|baan|platz|bana|bane|kenttä)\s*[:#-]?\s*(\d{1,2}[A-Za-z]?|[A-Za-z])\b/iu,
  )
  if (court) {
    highlights.push(s.span('court', court.index!, court.index! + court[0].length))
    result.court =
      court[1][0].toUpperCase() + court[1].slice(1).toLowerCase() + ' ' + court[2].toUpperCase()
  }
  const where =
    s.text.match(
      /(?:^|\n|[•·,]\s*)\s*(?:📍\s*(?:(?:venue|club|location|where|lugar|lieu|centro|luogo|local|locatie|ort|plats|sted|paikka)\s*[:-]\s*)?|(?:venue|club|location|where|lugar|lieu|centro|luogo|local|locatie|ort|plats|sted|paikka)\s*[:-]\s*)([^\n]{1,150})/i,
    ) ||
    s.text.match(/(?:^|\n)\s*(?:padel|padel match|padel booking)\s+(?:at|@)\s+([^\n]{1,150})/i) ||
    s.text.match(
      /(?:^|[.\n])\s*([\p{L}\p{M}][^,\n.]{1,69})\s*,\s*(?=(?:padel\s+)?(?:court|pista|cancha|campo|terrain|quadra|baan|platz|bana|bane|kenttä)\s*[:#-]?\s*\d)/iu,
    )
  if (heading || where) {
    const venue = (heading?.[1] || where![1])
      .split(
        /\s*(?:[•·📅⏰]|[,–-]?\s*\b(?:p[aá]del\s+)?(?:court|pista|cancha|campo|terrain|quadra|baan|platz|bana|bane|kenttä)\s*[:#-]?\s*\d|[,–-]?\s+(?:on |at )?\d{1,2}[:/]\d\d)/iu,
      )[0]
      .trim()
      .replace(/[\s,–-]+$/, '')
    if (venue && venue.length <= 70 && !/^\d{1,2}(?:[:.h]\d\d|\s*[ap]\.?m\.?)\b/i.test(venue)) {
      const capture = heading || where!
      const offset = capture.index! + capture[0].lastIndexOf(capture[1]) + capture[1].indexOf(venue)
      highlights.push((heading ? plain : s).span('venue', offset, offset + venue.length))
      result.venue =
        heading && venue === venue.toUpperCase()
          ? venue.replace(/\p{L}[\p{L}’']*/gu, (word) =>
              /^(UK|USA|LTA|PT|HQ|LTD|NCL)$/i.test(word) ? word : word[0] + word.slice(1).toLowerCase(),
            )
          : venue
    }
  }
  // Dotted clocks are common in booking messages. Remove prices and
  // ratings first, and keep both sides of dotted dates out of the match.
  const clocks = dates
    .replace(/\(\s*\d{1,2}\.\d+\s*\)/g, ' ')
    .replace(/([ap])\.?m\b\.?/gi, ([, p]) => p + 'm')
    .replace(
      /(?<![\p{L}\d.:/])([01]?\d|2[0-3])[.h]([0-5]\d)(?!\d|[.:/]\d)(?=\b|[ap]m\b)/giu,
      ([, h, m]) => h + ':' + m,
    )
  const schedule =
    clocks.match(
      /(?:📅|📆|⏰|🕐|🗓|(?:time|when|hora|heure|ora|tijd|zeit|tid|aika)\s*:)[^\n]*?(?:\d\d?:\d\d|\d\d?\s*(?:am|pm)\b)[^\n]*/iu,
    ) || clocks
  const times = schedule
    .replace(
      /(?<![:/.\d])(\d{1,2})(?=\s*(?:–|—|-|to|until)\s*\d{1,2}(?::\d\d)?\s*[ap]\.?m\b)/gi,
      ([, h]) => h + ':00',
    )
    .replace(/(\d{1,2})\s*([ap])\.?m\.?\b/gi, (v) =>
      v.input[v.index - 1] === ':' ? v[1] + v[2] + 'm' : v[1] + ':00' + v[2] + 'm',
    )
  const time = times.text.match(
    /(?:\b|T)([0-2]?\d):([0-5]\d)\s*(am|pm)?\b(?:\s*(?:–|—|-|to|until|a|às|à|alle|tot|bis|til|till)\s*([0-2]?\d):([0-5]\d)\s*(am|pm)?\b)?/i,
  )
  if (time) {
    const start = minuteOfDay(
      time[1],
      time[2] || '00',
      time[3] ||
        (time[6] && +time[1] % 12 <= +time[4] % 12
          ? time[6]
          : time[6]
            ? /p/i.test(time[6])
              ? 'am'
              : 'pm'
            : undefined),
    )
    if (Number.isFinite(start)) {
      const timeStart = time.index! + (time[0].startsWith('T') ? 1 : 0)
      highlights.push(times.span('time', timeStart, time.index! + time[0].trimEnd().length))
      result.time = pad(Math.floor(start / 60)) + ':' + pad(start % 60)
      if (time[4]) {
        const end = minuteOfDay(time[4], time[5], time[6] || time[3])
        const duration = (end - start + 1440) % 1440
        if (validMinutes(duration)) result.minutes = duration
      }
    }
  }
  const mins = s.text.match(/\b(\d{2,3})\s*min(?:ute|uto|ut|uti|uten|uter|utter|uuttia)?s?\b/i)
  const hrs = s.text.match(
    /\b([1-5](?:[.,]\d+)?)\s*(?:hours?|horas?|heures?|ore|uur|stunden?|timmar|timer|tuntia|hrs?|h)(?:\s*(\d{1,2})\s*(?:minutes?|mins?|m)?)?\b/i,
  )
  if (!result.minutes) {
    const value = hrs ? Number(hrs[1].replace(',', '.')) * 60 + Number(hrs[2] || 0) : Number(mins?.[1])
    const length = hrs || mins
    if (validMinutes(value) && length) {
      result.minutes = value
      highlights.push(s.span('time', length.index!, length.index! + length[0].trimEnd().length))
    }
  }
  const spans = highlights.sort((a, b) => a.start - b.start || b.end - a.end)
  let at = 0
  return {
    preview: result,
    highlights: spans.filter(({ start, end }) => {
      if (start < at || end <= start || end > raw.length) return false
      at = end
      return true
    }),
    otherDay: found?.otherDay,
    checkBooking: !!found?.otherDay || verifyBookingDate(entry.text, result),
  }
}

function timestamp(value: string, tz: string) {
  const m = value.match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)?(Z?)$/i)
  if (!m || !checkedDay(m[1], m[2], m[3]) || Number(m[4]) > 23 || Number(m[5]) > 59)
    throw new Error('Choose a single calendar event with a start time.')
  const time = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
  if (m[7] || /^(UTC|GMT|Etc\/UTC)$/i.test(tz)) return time
  if (!validZone(tz))
    throw new Error('Unknown time zone. Check the calendar or enter the court time manually.')
  return kickoff({ day: m[1] + '-' + m[2] + '-' + m[3], time: m[4] + ':' + m[5], timeZone: tz })
}
export function calendarBooking(raw: string, timeZone = zone): ImportResult {
  if (raw.length > 250000) throw new Error('Use one event under 250 KB.')
  const text = raw.replace(/\r?\n[ \t]/g, '').replace(/\r\n?/g, '\n')
  const events = Array.from(text.matchAll(/^BEGIN:VEVENT\s*$([\s\S]*?)^END:VEVENT\s*$/gim))
  if (events.length !== 1) throw new Error('Choose an .ics file with just one booking.')
  const data = new Map<string, { text: string; tz: string }>()
  for (const line of events[0][1].split('\n')) {
    if (/^BEGIN:/i.test(line)) break
    const colon = line.indexOf(':')
    if (colon < 0) continue
    const head = line.slice(0, colon),
      key = head.split(';')[0].toUpperCase()
    const val = line
      .slice(colon + 1)
      .replace(/\\n/gi, '\n')
      .replace(/\\([\\;,])/g, '$1')
      .trim()
    const tz = head.match(/;TZID="?([^";]+)/i)?.[1] || ''
    if (!data.has(key)) data.set(key, { text: val, tz })
  }
  if (data.get('STATUS')?.text.toUpperCase() === 'CANCELLED')
    throw new Error('This booking was cancelled.')
  if (data.has('RRULE')) throw new Error('Choose a single booking instead of a recurring series.')
  const start = data.get('DTSTART'),
    end = data.get('DTEND')
  if (!start) throw new Error('This event doesn’t have a start time.')
  const eventZone = start.tz || text.match(/^X-WR-TIMEZONE:(.+)$/im)?.[1].trim() || timeZone
  const from = timestamp(start.text, eventZone)
  const location = data.get('LOCATION')?.text.split('\n')[0].trim() || ''
  const summary = data.get('SUMMARY')?.text || ''
  const fields = shareBooking(
    [data.get('URL')?.text, summary, data.get('DESCRIPTION')?.text, location ? 'Venue: ' + location : '']
      .filter(Boolean)
      .join('\n'),
  )
  delete fields.minutes
  if (end) {
    const duration = (timestamp(end.text, end.tz || eventZone) - from) / 60000
    if (!validMinutes(duration)) throw new Error('This event must last between 15 minutes and 5 hours.')
    fields.minutes = duration
  } else {
    const d = data.get('DURATION')?.text.match(/^PT(?:(\d+)H)?(?:(\d+)M)?$/i)
    if (d) {
      const n = Number(d[1] || 0) * 60 + Number(d[2] || 0)
      if (validMinutes(n)) fields.minutes = n
    }
  }
  return { ...fields, ...wallAt(from, timeZone) }
}
// Date inference is useful for forwards, but the sender's weekday can
// indicate last year's match. Never silently certify an inferred date.
export function verifyBookingDate(raw: string, b: Partial<Booking>) {
  if (!b.day || !b.time || !b.venue || !b.minutes) return true
  const calendar = raw.replace(/https?:\/\/\S+/gi, '').split('\n')
  const when =
    calendar.find((line) => line.includes('📅')) ?? calendar.find((line) => line.includes(b.time!))
  return !when?.includes(b.day.slice(0, 4)) || weekdayMismatch(raw, b.day)
}

export function weekdayMismatch(raw: string, day: string) {
  if (!day) return false
  const clean = (s: string) =>
    s
      .normalize('NFD')
      .replace(/\p{M}+/gu, '')
      .toLowerCase()
  const words = clean(raw.replace(/https?:\/\/\S+/gi, '')).split('\n')
  const line = words.find((s) => s.includes('📅')) ?? words.find((s) => dateIn(s, day)) ?? ''
  const date = new Date(day + 'T12:00:00Z')
  const tokens = line.split(/[^\p{L}]+/u)
  return dayNames.some(
    (days, i) => i !== date.getUTCDay() && days.split(' ').some((s) => tokens.includes(s)),
  )
}

// Start each import from the user's edits and the original defaults.
// The previous paste, its date and its reference never become defaults.
export function replaceShare(base: Booking, manual: Partial<Booking>, data: Partial<Booking>): Booking {
  return {
    ...base,
    link: '',
    court: '',
    ...manual,
    ...data,
    later: data.later ?? (data.day || data.time ? false : (manual.later ?? base.later)),
  }
}

export function foundDetails(fields: ImportResult) {
  const labels = {
    day: 'date',
    time: 'time',
    minutes: 'duration',
    venue: 'venue',
    court: 'court',
    link: 'Playtomic link',
  }
  return (Object.keys(labels) as (keyof typeof labels)[])
    .filter((k) => fields[k] !== undefined)
    .map((key) => labels[key])
}

// Phone status bars, chat headers and player levels must never be imported
// as booking details. Only use a full time interval next to a calendar day.
// The reader assumes nothing about the venue or court from other lines.
export function screenSchedule(raw: string, today: string): ImportResult | undefined {
  const lines = raw
    .slice(0, 12000)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[\u00a0\u202f]/g, ' ')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
  const candidates: ImportResult[] = []
  for (const [i, s] of lines.entries()) {
    const range = s.match(
      /\b([012]?\d[:.][0-5]\d)\s*([ap]m)?\s*[-–—−]\s*([012]?\d[:.][0-5]\d)\s*([ap]m)?\b/i,
    )
    if (!range) continue
    const time = range[0].replaceAll('.', ':').replace(/−/g, '-')
    const part = shareBooking(time, today)
    if (!part.time || !part.minutes) continue
    const before = s.slice(0, range.index)
    const dayText = (before.trim() || lines[i - 1] || '').slice(-80)
    let day = dateIn(dayText, today)
    if (!day) {
      const match = dayText.match(/\b([0-3]?\d)\.?\s+(?:de\s+)?([a-z]{5,})\b(?:[,\s]+(20\d\d))?/i)
      if (match) {
        // A partly obscured month is usable only with one possible prefix.
        const token = match[2].toLowerCase().slice(0, 5)
        const options = calendarMonths
          .map((m, j) =>
            [monthNames[j], ...m.split(' ')].some((word) => word.startsWith(token)) ? j + 1 : 0,
          )
          .filter(Boolean)
        if (options.length === 1)
          day = dateIn(
            match[1] + ' ' + monthNames[options[0] - 1] + (match[3] ? ' ' + match[3] : ''),
            today,
          )
      }
    }
    if (day) candidates.push({ day, time: part.time, minutes: part.minutes })
  }
  return candidates.length === 1 ? candidates[0] : undefined
}
