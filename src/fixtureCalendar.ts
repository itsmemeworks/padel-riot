// iCalendar TEXT uses escaped separators and CRLF. Continuation lines include
// the leading space in their 75 octet limit, even for non-Latin venue names.
const quote = (text: string) =>
  text
    .replaceAll('\\', '\\\\')
    .replace(/\r\n?|\n/g, '\\n')
    .replace(/[,;]/g, '\\$&')
const utc = (n: number) =>
  new Date(n)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z')
function fold(line: string) {
  const bytes = new TextEncoder()
  let size = 0,
    out = ''
  for (const char of line) {
    const length = bytes.encode(char).length
    if (size + length > 75) {
      out += '\r\n '
      size = 1
    }
    size += length
    out += char
  }
  return out
}
export function fixtureCalendar(
  { id, starts, minutes }: { id: string; starts: number; minutes: number },
  venue: string,
  label: string,
  now: number,
) {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Padel Riot//Match//EN',
    'BEGIN:VEVENT',
    'UID:' + quote(id) + '@padelriot.app',
    'DTSTAMP:' + utc(now),
    'DTSTART:' + utc(starts),
    'DTEND:' + utc(starts + minutes * 60_000),
    'SUMMARY:' + quote(label),
    'LOCATION:' + quote(venue),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n')
}
