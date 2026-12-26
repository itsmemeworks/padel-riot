import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fixtureCalendar } from '../src/fixtureCalendar'

test('a calendar event keeps the real duration over the clock change and includes no private details', () => {
  const start = Date.parse('2027-03-28T00:30Z')
  const place = 'Club; Fünf, Court 7\\East\r\nATTENDEE:never@example.invalid'
  const event = fixtureCalendar(
    { id: 'fixture-7', starts: start, minutes: 90 },
    place,
    'Padel · ' + 'ä🎾'.repeat(28),
    start - 1000,
  )
  assert(event.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'))
  assert(event.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n'))
  assert(event.includes('DTSTART:20270328T003000Z\r\nDTEND:20270328T020000Z\r\n'))
  const lines = event.split('\r\n')
  assert(lines.every((l) => Buffer.byteLength(l) <= 75))
  assert(!lines.some((l) => l.startsWith('ATTENDEE:')))
  const full = event.replaceAll('\r\n ', '')
  assert(full.includes('SUMMARY:Padel · ' + 'ä🎾'.repeat(28) + '\r\n'))
  assert(full.includes('LOCATION:Club\\; Fünf\\, Court 7\\\\East\\nATTENDEE:never@example.invalid\r\n'))
  assert.doesNotMatch(full, /URL:|ORGANIZER:|#(s|join|device)\//)
})
