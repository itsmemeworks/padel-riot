import test from 'node:test'
import assert from 'node:assert/strict'
import { exampleGroup } from '../shared/demo.js'
import { calendarBooking } from '../shared/import.js'
import {
  booking,
  kickoff,
  localTime,
  possibleStarts,
  clockGap,
  timeLabel,
  utcLabel,
  wallAt,
  validZone,
  HOUR,
  due,
} from '../shared/model.js'
import { exportCSV, parseCSV } from '../shared/csv.js'
import { change } from '../shared/play.js'
import { selectPeriod } from '../shared/stats.js'
import { make, data } from './host.js'

const match = { day: '2027-06-01', time: '19:00', minutes: 90, venue: 'Rally', link: '', court: '1' }
const fold = { ...match, day: '2027-10-31', time: '02:30', timeZone: 'Europe/Madrid' }
const at = Date.parse

test('real local minutes across fractional offsets, midnight and daylight changes', () => {
  for (const timeZone of [
    'UTC',
    'Europe/Lisbon',
    'Asia/Kathmandu',
    'Australia/Lord_Howe',
    'Pacific/Kiritimati',
    'America/St_Johns',
    'Pacific/Pago_Pago',
    'Asia/Kolkata',
  ]) {
    for (const date of ['2027-01-01T00:00Z', '2027-07-01T23:58Z']) {
      const start = at(date)
      assert.equal(kickoff(wallAt(start, timeZone)), start, timeZone)
    }
  }
  assert.equal(utcLabel(at('2027-01-01Z'), 'Asia/Kathmandu'), 'UTC+5:45')
  assert.equal(timeLabel({ ...match, time: '23:45' }), '23:45 – 01:15 (+1)')
  assert.throws(() => kickoff({ ...match, timeZone: 'Europe/Madrid', day: '2027-03-28', time: '02:14' }))
  assert.throws(() => kickoff({ ...match, day: '2027-02-29' }))
  assert.throws(() => kickoff({ ...match, later: true }))
  assert.throws(() => kickoff({ ...match, timeZone: 'GMT+7' }))
  for (const s of ['', '+01:00', 'Europe/Nowhere', '../etc', 'GMT+05:45', 'toString', 'Europe//Madrid'])
    assert.equal(validZone(s), false)
  const first = at('2027-10-31T00:30Z')
  assert.deepEqual(possibleStarts(fold), [first, first + HOUR])
  assert.equal(kickoff(fold), first)
  assert.equal(kickoff({ ...fold, later: true }), first + HOUR)
  assert.equal(timeLabel(fold), '02:30 UTC+2 – 03:00 UTC+1')
  assert.equal(timeLabel({ ...fold, later: true }), '02:30 – 04:00')
  assert.equal(wallAt(first + HOUR, fold.timeZone).later, true)
  assert.equal(timeLabel({ ...match, day: '2027-03-28', time: '00:30' }), '00:30 UTC – 03:00 UTC+1')
  const half = possibleStarts({ day: '2027-04-04', time: '01:45', timeZone: 'Australia/Lord_Howe' })
  assert.equal(half[1] - half[0], HOUR / 2)
  const m = booking('test', fold, 'author')
  m.review = { by: 'author', approved: [], at: m.starts }
  assert.equal(due(m) - m.starts, 12 * HOUR)
})

test('calendar reads zoned, floating, UTC and repeated starts into the chosen court clock', () => {
  const read = (line: string, header = '') =>
    calendarBooking(
      'BEGIN:VCALENDAR\n' + header + 'BEGIN:VEVENT\n' + line + '\nEND:VEVENT\nEND:VCALENDAR',
      fold.timeZone,
    )
  assert.deepEqual(read('DTSTART:20271031T013000Z\nDTEND:20271031T030000Z'), {
    day: fold.day,
    time: fold.time,
    timeZone: fold.timeZone,
    later: true,
    minutes: 90,
  })
  assert.equal(read('DTSTART;TZID="America/New_York":20270601T233000').day, '2027-06-02')
  assert.equal(read('DTSTART:20270601T190000').time, '19:00')
  assert.equal(read('DTSTART:20270601T190000', 'X-WR-TIMEZONE:Europe/London\n').time, '20:00')
  assert.throws(() => read('DTSTART;TZID=Invalid/City:20271201T120000'), /Unknown time zone/)
  assert.throws(() => read('DTSTART:20270328T020000'), /clock change/)
})

test('CSV round-trips the same wall time twice and legacy rows follow squad defaults', () => {
  const g = exampleGroup(4, 'Europe/Madrid')
  const now = at('2028-01-10Z')
  const games = [false, true].map((later, i) => ({
    ...booking('match-' + i, { ...fold, later }, g.owner),
    slots: g.order,
    score: {
      sets: [
        [6, 4],
        [6, 3],
      ] as [number, number][],
      tiebreak: false,
      timed: false,
    },
  }))
  const text = exportCSV(g, games)
  g.settings.timeZone = 'America/Los_Angeles'
  const imports = parseCSV(text, g, now)
  assert.deepEqual(
    imports.map((i) => kickoff(i.booking)),
    games.map((m) => m.starts),
  )
  const legacy = text
    .split('\r\n')
    .slice(0, 2)
    .map((r) => r.split(',').slice(0, 12).join(','))
    .join('\n')
  assert.equal(parseCSV(legacy, g, now)[0].booking.timeZone, g.settings.timeZone)
  assert.throws(() => parseCSV(text.replace(/,2$/, ',3'), g, now), /Occurrence/)
  change(g, g.owner, { type: 'history', rows: imports }, now)
  assert.throws(() => parseCSV(text, g, now), /Duplicate/)
})

test('squad calendar controls the new year while away games retain their own date', () => {
  const g = exampleGroup(4, 'America/Los_Angeles')
  const now = at('2027-01-01T01:00Z')
  const m = booking('home', { ...match, ...wallAt(now - 2 * HOUR, g.settings.timeZone) }, g.owner)
  const away = booking('away', { ...match, ...wallAt(now - HOUR, 'Asia/Tokyo') }, g.owner)
  m.score = away.score = {
    sets: [
      [6, 3],
      [6, 4],
    ],
    timed: false,
    tiebreak: false,
  }
  g.games.push(m, away)
  assert.deepEqual(selectPeriod(g, 'year', now), [m])
  assert.deepEqual(selectPeriod(g, 'year', now + 8 * HOUR), [away])
  assert.equal(selectPeriod(g, 'all', now).length, 2)
  assert.equal(localTime(now, g.settings.timeZone).day, '2026-12-31')
})

test('organiser changes defaults without moving matches and the archive deduplicates by instant and court', async () => {
  const { squad, db } = make()
  try {
    const {
      members: [admin, mate],
    } = await squad(2)
    const prefs = {
      type: 'prefs' as const,
      name: data.name,
      settings: { ...data.settings, timeZone: 'Europe/Madrid' },
    }
    await mate.act(prefs, 400)
    await admin.act({ ...prefs, settings: { ...data.settings, timeZone: 'UTC+1' } }, 400)
    const original = await admin.act({ type: 'book', booking: match })
    const id = original.game!
    await admin.act(prefs)
    await admin.act({ type: 'prefs', name: data.name, settings: data.settings })
    const changed = await admin.act({ type: 'edit', game: id, booking: { ...match, court: '3' } })
    assert.equal(changed.board!.group.settings.timeZone, 'Europe/Madrid')
    assert.equal(changed.board!.group.games[0].timeZone, 'Europe/London')
    assert.equal(changed.board!.group.games[0].starts, at('2027-06-01T18:00Z'))
    const second = await mate.act({ type: 'book', booking: match })
    const m = second.board!.group.games.find((x) => x.id === second.game)!
    assert.equal(m.timeZone, 'Europe/Madrid')
    assert.equal(m.starts, at('2027-06-01T17:00Z'))
    assert.ok(!second.board!.group.notices.some((n) => n.game === second.game))
    assert.match((await admin.get()).board!.group.notices[0].title, /19:00 · Madrid/)
    // At 20:00 in Madrid, court 3 is occupied by the 19:00 UK match.
    await admin.act({ type: 'book', booking: { ...match, time: '20:00', court: '3' } }, 400)
    const parallel = await admin.act({ type: 'book', booking: { ...match, time: '20:00' } })
    assert.equal(
      parallel.board!.group.games.filter((x) => x.starts === at('2027-06-01T18:00Z')).length,
      2,
    )
    await admin.act({ type: 'edit', game: id, booking: { ...match, time: '18:00' } }, 400)
    await mate.act({ type: 'book', booking: { ...match, time: '17:00', timeZone: 'UTC' } }, 400)
    const late = await admin.act({ type: 'book', booking: { ...fold, later: true } })
    await admin.act({ type: 'answer', game: late.game!, yes: true })
    const earlier = await admin.act({ type: 'edit', game: late.game!, booking: fold })
    const updated = earlier.board!.group.games.find((x) => x.id === late.game)!
    assert.equal(updated.later, false)
    assert.deepEqual(updated.answers, {})
    assert.equal(updated.starts, at('2027-10-31T00:30Z'))
  } finally {
    db.close()
  }
})

test('a missing minute offers two real starts even when the clock only jumps half an hour', () => {
  const spring = { day: '2038-03-28', time: '01:30', timeZone: 'Europe/London' }
  assert.deepEqual(clockGap(spring), { from: '01:00', until: '02:00', before: '00:30' })
  assert.deepEqual(clockGap({ day: '2038-10-03', time: '02:10', timeZone: 'Australia/Lord_Howe' }), {
    from: '02:00',
    until: '02:30',
    before: '01:30',
  })
  assert.equal(clockGap({ ...spring, time: '02:00' }), undefined)
  assert.equal(clockGap({ ...spring, time: '99:00' }), undefined)
  assert.equal(clockGap({ ...spring, timeZone: 'No/Such' }), undefined)
  assert.equal(clockGap({ ...spring, day: '2038-10-31' }), undefined)
  assert.equal(clockGap({ ...spring, day: '2011-12-30', timeZone: 'Pacific/Apia' }), undefined)
})
