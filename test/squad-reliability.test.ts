import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  booking,
  confirmed,
  counts,
  HOUR,
  initial,
  localTime,
  shift,
  type Group,
  type Game,
} from '../shared/model.js'
import { move } from '../shared/schema.js'
import { change, round } from '../shared/play.js'
import { cupLength, cupQuota, rotation } from '../shared/rotation.js'
import Papa from 'papaparse'
import { inspectRows, readSheet, columns, parseScore, parseCSV, exportCSV } from '../shared/csv.js'
import { shareBooking, replaceShare, verifyBookingDate } from '../shared/import.js'
import { record, targets } from '../shared/stats.js'
import { make } from './host.js'

const at = Date.parse('2026-12-22T12:00Z')
function group(n = 5) {
  const settings = {
    capacity: n > 16 ? 0 : n,
    chat: true,
    history: false,
    photos: false,
    venue: '',
    timeZone: 'Europe/London',
  }
  const g = initial('club', 'Thursday Test', { id: 'p0', name: 'Maya' }, settings)
  for (let i = 1; i < n; i++) {
    g.players.push({ id: 'p' + i, name: 'Trial ' + i })
    g.order.push('p' + i)
  }
  return g
}
const details = (day: string) => ({
  day,
  time: '19:00',
  minutes: 90,
  venue: 'Test Club',
  court: '1',
  link: '',
  timeZone: 'Europe/London',
})
function fixture(g: Group, day = 0) {
  const m = booking('game' + day, details(shift('2027-01-01', day)), g.owner)
  for (const id of g.order) m.answers[id] = true
  g.games.push(m)
  return m
}
function select(g: Group, m: Game) {
  change(g, g.owner, { type: 'lock', game: m.id, mode: 'rotation', friendly: false }, at)
  change(g, g.owner, { type: 'pair', game: m.id, partner: m.slots[1] }, at + 1)
}
function addHistory(lines: string[]) {
  const g = group(4)
  const rows = lines.map((line, i) => ({
    slots: [...g.order],
    booking: details(shift('2026-01-01', i)),
    score: parseScore(line),
  }))
  change(g, g.owner, move.parse({ type: 'history', rows }), at)
  return g
}

test('A share supplies booking details without assigning the named players', () => {
  const sample =
    '*PARTIDO EN PÁDEL EJEMPLO*\n📅 miércoles 23 de diciembre de 2026, 15:30 a 17:00\n📍 Madrid\nPista 4\n✅ Trial Person (2.4)'
  const parsed = shareBooking(sample, '2026-12-22')
  assert.deepEqual(
    [parsed.day, parsed.time, parsed.minutes, parsed.court],
    ['2026-12-23', '15:30', 90, 'Pista 4'],
  )
  assert.equal(JSON.stringify(parsed).includes('Trial Person'), false)
})
test('A late reply does not reroll the draw and the first reserve fills one place', () => {
  const g = group(7)
  const m = fixture(g)
  m.answers.p6 = false
  select(g, m)
  const before = [...m.slots],
    first = m.waiting[0]
  change(g, 'p6', { type: 'answer', game: m.id, yes: true }, at + 5)
  assert.deepEqual(m.slots, before)
  change(g, before[2], { type: 'answer', game: m.id, yes: false }, at + 10)
  assert.deepEqual(m.slots, [before[0], before[1], first, before[3]])
  assert.equal(m.paired, true)
  assert(!m.rested.includes(first))
  assert(!m.rested.includes(before[2]))
  assert.throws(() => change(g, g.owner, { type: 'pair', game: m.id }, at + 15))
})
test('Five advance bookings rotate the bench when all five reply in time', () => {
  const g = group()
  for (let i = 0; i < 5; i++) select(g, fixture(g, i))
  assert.deepEqual(
    rotation(g).map((p) => [p.played, p.rests]),
    Array.from({ length: 5 }, () => [4, 1]),
  )
})
for (const format of ['mini', 'full'] as const) {
  test(
    'Cup ' +
      format +
      ' has equal appearances with 5, 8, 16, 17, 24 and 32 available players in the shared rules',
    () => {
      for (const n of [5, 8, 16, 17, 24, 32]) {
        const g = group(n)
        change(g, g.owner, { type: 'cup', title: 'Test', format }, at)
        const c = g.cups[0]
        for (let i = 0; i < cupLength(c); i++) {
          const m = fixture(g, i)
          select(g, m)
          assert.equal(m.cup, c.id)
          assert.equal(new Set(m.slots).size, 4)
          m.score = parseScore('6-4 6-3')
        }
        const totals = g.order.map((id) => g.games.filter((m) => m.slots.includes(id)).length)
        assert.deepEqual(totals, Array(n).fill(cupQuota(c)))
      }
    },
  )
}
test('An unchallenged result counts at exactly 12 hours', () => {
  const g = group(),
    m = fixture(g)
  select(g, m)
  change(g, m.slots[0], { type: 'score', game: m.id, score: parseScore('6-3 6-4') }, m.starts)
  assert.equal(confirmed(m, m.starts + 12 * HOUR - 1), false)
  assert.equal(confirmed(m, m.starts + 12 * HOUR), true)
})
test('An open correction never auto-finalises and unanimous approval settles it once', () => {
  const g = group(),
    m = fixture(g)
  select(g, m)
  const original = parseScore('6-3 6-4'),
    alternative = parseScore('6-3 4-6 [8-10]')
  change(g, m.slots[0], { type: 'score', game: m.id, score: original }, m.starts)
  change(
    g,
    m.slots[2],
    { type: 'suggest', game: m.id, score: alternative, round: round(m) },
    m.starts + 1,
  )
  const later = m.starts + 7 * 24 * HOUR
  assert.equal(confirmed(m, later), false)
  for (const id of [m.slots[0], m.slots[1], m.slots[3]]) {
    change(g, id, { type: 'approve', game: m.id, change: true, round: round(m) }, later)
  }
  assert.equal(confirmed(m, later), true)
  assert.deepEqual(m.score, alternative)
})
test('A genuine decider and a match tie-break count once each. Tie-break points do not inflate games', () => {
  const g = addHistory(['6-4 3-6 7-5', '6-3 4-6 [10-8]'])
  assert.equal(record(g.games, 'p0').deciders, 2)
  assert.deepEqual(counts(g.games[1].score!).games, [10, 9])
  assert.equal(record(g.games, 'p2').deciders, 0)
})
test('CSV round trip for a small squad preserves team order, sets, tie-breaks and court times', () => {
  const g = addHistory(['6-4 3-6 7-5', '6-3 4-6 [10-8]', '6-3 6-1'])
  const rows = parseCSV(exportCSV(g, g.games), group(4), at)
  assert.deepEqual(
    rows.map((r) => [r.slots, r.score, r.booking.day, r.booking.time, r.booking.timeZone]),
    g.games.map((m) => [m.slots, m.score, m.day, m.time, m.timeZone]),
  )
})
test('European Excel saves keep the exported order, quoted semicolons, clocks and literal names', () => {
  const g = addHistory(['6-3 4-6 [10-8]'])
  const dest = group(4)
  const players = ['=First', '+Deux', '-Drei', '@Cuatro']
  for (const [i, value] of players.entries()) {
    g.players[i].name = value
    dest.players[i].name = value
  }
  g.games[0].venue = 'Court; "A", Brighton'
  const out = exportCSV(g, g.games)
  const data = Papa.parse<string[]>(out).data
  assert.deepEqual(
    data[1].slice(5, 9),
    players.map((n) => "'" + n),
  )
  assert.deepEqual(parseCSV(out, dest, at)[0].slots, g.games[0].slots)
  for (const [label, clock, day, expected] of [
    ['1/2/2026', '9:05:00', '2026-02-01', '09:05'],
    ['20.02.26', '19.30', '2026-02-20', '19:30'],
    ['09-11-2026', '7:15 PM', '2026-11-09', '19:15'],
    ['40729', '0,8125', '2011-07-05', '19:30'],
    ['2026-5-2', '0.79166666666667', '2026-05-02', '19:00'],
  ]) {
    data[1][0] = label
    data[1][1] = clock
    const text = Papa.unparse(data, { delimiter: ';' })
    for (const prefix of ['', '\ufeff', '\ufeffsep=;\r\n']) {
      const [back] = parseCSV(prefix + text, dest, at)
      assert.deepEqual(back.slots, g.games[0].slots)
      assert.deepEqual(back.score, g.games[0].score)
      assert.deepEqual(
        [back.booking.day, back.booking.time, back.booking.venue],
        [day, expected, g.games[0].venue],
      )
    }
  }
})

test('a day-first Excel date does not silently roll over or move a match into another minute', () => {
  const g = addHistory(['6-3 6-3'])
  for (const [day, time] of [
    ['31/04/2026', '19:00'],
    ['31.12.2025', '24:18'],
    ['02/04/2026', '19:00:55'],
    ['12/11/26', '0,99999'],
  ]) {
    const csv = Papa.parse<string[]>(exportCSV(g, g.games)).data
    csv[1][0] = day
    csv[1][1] = time
    assert.throws(() => parseCSV(Papa.unparse(csv, { delimiter: ';' }), group(4), at), /Row 2/)
  }
})

test('the safety prefix remains reversible even when a second player uses a real apostrophe', () => {
  const g = addHistory(['6-3 6-3'])
  const target = group(4)
  for (const [i, n] of ['=Jules', "'=Jules", "O'Neil", "'Finn"].entries()) {
    g.players[i].name = n
    target.players[i].name = n
  }
  const [back] = parseCSV(exportCSV(g, g.games), target, at)
  assert.deepEqual(back.slots, g.games[0].slots)
})

test('A late receipt cannot move someone back to an older message', () => {
  const g = group(),
    m = fixture(g)
  change(g, 'p0', { type: 'post', game: m.id, text: 'One' }, at + 1)
  change(g, 'p2', { type: 'post', game: m.id, text: 'Two' }, at + 2)
  const [old, newer] = m.messages!
  change(g, 'p1', { type: 'seen', game: m.id, message: newer.id }, at + 3)
  change(g, 'p1', { type: 'seen', game: m.id, message: old.id }, at + 4)
  assert.equal(m.seen!.p1 === newer.id, true, 'A delayed acknowledgement replaced the newer receipt')
})
test('Reading the chat while a player submits a score must not reject a valid result', async () => {
  const host = make(':memory:', 4)
  try {
    const { admin, members } = await host.squad(4)
    const slot = localTime(host.rt.now!() + HOUR)
    const game = (await admin.act({ type: 'book', booking: { ...details(slot.day), ...slot } })).game!
    for (const p of members) await p.act({ type: 'answer', game, yes: true })
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await admin.act({ type: 'pair', game })
    const board = (await admin.act({ type: 'post', game, text: 'Ready?' })).board!
    const message = board.group.games.find((m) => m.id === game)!.messages!.at(-1)!.id
    host.advance(HOUR)
    const revision = (await admin.get()).board!.revision
    const viewed = await members[1].act({ type: 'seen', game, message })
    const repeat = await members[1].act({ type: 'seen', game, message })
    assert.equal(viewed.board!.revision, repeat.board!.revision)
    await members[2].act({ type: 'react', game, emoji: '🔥' })
    await admin.act({ type: 'score', game, score: parseScore('6-4 6-4') }, 200, revision)
    const savedBoard = (await admin.get()).board!
    const saved = savedBoard.group.games.find((m) => m.id === game)!
    assert.deepEqual(saved.score, parseScore('6-4 6-4'))
    const replay = await admin.act(
      { type: 'score', game, slots: saved.slots, score: parseScore('6-4 6-4') },
      200,
      revision,
    )
    assert.equal(replay.board!.revision, savedBoard.revision)
    await members[2].act(
      { type: 'score', game, slots: saved.slots, score: parseScore('4-6 4-6') },
      409,
      revision,
    )
    await admin.act(
      { type: 'score', game, slots: saved.slots.slice().reverse(), score: parseScore('6-4 6-4') },
      409,
      revision,
    )
    await members[2].act({ type: 'score', game, score: parseScore('4-6 4-6') }, 409, revision)
    assert.equal(
      (await members[1].get()).board!.group.notices.filter(
        (n) => n.game === game && n.title === 'Score posted',
      ).length,
      1,
    )
  } finally {
    host.db.close()
  }
})
test('A pair winning 6–3 6–4 and then losing a spare set 1–6 has won no decider', () => {
  const g = addHistory(['6-3 6-4 1-6'])
  const data = record(g.games, 'p0')
  assert.equal(data.wins, 1)
  assert.equal(data.deciders, 0)
})
test('A pair losing every spare set cannot earn Pressure player from those sets', () => {
  const g = addHistory(Array(10).fill('6-3 6-4 1-6'))
  const badge = targets(g, 'p0', at).find((b) => b.title === 'Pressure player')
  assert.ok(badge)
  assert.equal(badge.earned, false)
})

test('Replacement shares drop the old reference. Ambiguous imports require confirmation', () => {
  const base = details('2026-12-23')
  const first = shareBooking(
    '*MATCH IN TEST CLUB*\n📅 Wednesday 23 Dec, 15:30 (90min)\nhttps://app.playtomic.com/t/abcd',
    '2026-12-22',
  )
  assert.ok(replaceShare(base, {}, first).link)
  assert.equal(verifyBookingDate('📅 Wednesday 23 Dec, 15:30 (90min)', first), true)
  const raw =
    '*PARTIDO EN PÁDEL EJEMPLO*\n📅 miércoles 23 de diciembre de 2026, 15:30 a 17:00\n📍 Madrid'
  const next = shareBooking(raw, base.day)
  assert.equal(verifyBookingDate(raw, next), false)
  assert.equal(verifyBookingDate(raw.replace('miércoles', 'jueves'), next), true)
  assert.equal(replaceShare(base, {}, next).link, '')
  assert.equal(replaceShare(base, { court: 'indoor' }, next).court, 'indoor')
  assert.equal(replaceShare(base, {}, next).court, '')
  assert.equal(verifyBookingDate('https://app.playtomic.com/t/abcd', { link: first.link }), true)
  const nye = '*MATCH IN CLUB*\n📅 Friday 1 Jan, 19:00 (90min)'
  const year = shareBooking(nye, '2026-12-31')
  assert.equal(year.day, '2027-01-01')
  assert.equal(verifyBookingDate(nye, year), true)
})
test('A removed read marker does not reappear on an earlier post or move to a later one', () => {
  const g = group(),
    m = fixture(g)
  function post() {
    change(g, 'p0', { type: 'post', game: m.id, text: 'Next' }, at)
    return m.messages!.at(-1)!.id
  }
  const a = post(),
    b = post(),
    c = post()
  const read = (message: string) => change(g, 'p1', { type: 'seen', game: m.id, message }, at)
  read(b)
  change(g, 'p0', { type: 'erase', game: m.id, message: b }, at)
  assert.equal(read(a).unchanged, true)
  assert.equal(m.seen?.p1, undefined)
  read(c)
  assert.equal(m.seen?.p1, c)
  for (let i = 0; i < 61; i++) post()
  assert.equal(m.messages!.length, 60)
  assert.equal(read(c).unchanged, true)
  assert.equal(m.seen?.p1, undefined)
  read(m.messages![0].id)
  assert.equal(m.seen?.p1, m.messages![0].id)
})
test('Personal recovery keeps the same member. Only the newest link works once and invalidates old devices', async () => {
  const h = make()
  try {
    const { admin, members, group, token } = await h.squad(4)
    const m = members[1],
      me = (await m.get()).board!.me
    const issue = async () => (await m.post({ op: 'issue', kind: 'backup' })).token!.value
    const first = await issue(),
      second = await issue()
    assert.ok((await m.get()).board!.hasBackup)
    assert.ok(!(await h.rt.store.read(group))!.body.includes(second))
    assert.ok(!JSON.stringify(await admin.get()).includes(second))
    const device = (await m.post({ op: 'issue', kind: 'link' })).token!.value
    const phone = h.client()
    const recover = (token: string) => ({ op: 'recover', group, token })
    await phone.post(recover(token), 403)
    await phone.post(recover(first), 403)
    await members[2].post(recover(second), 403)
    const out = await phone.post(recover(second))
    assert.equal(out.board!.me, me)
    assert.equal(out.board!.group.players.length, 4)
    assert.ok(out.token!.value !== second)
    await m.get(group, 403)
    await h.client().post(recover(second), 403)
    await h.client().post({ op: 'device', token: device, group }, 403)
    await members[2].get()
    await admin.post({ op: 'transfer', player: me })
    await phone.post({ op: 'accept' })
    await h.client().post(recover(out.token!.value), 403)
  } finally {
    h.db.close()
  }
})

test('a spreadsheet reports each bad row together and never guesses a player into a match', () => {
  const g = group()
  g.players[1].courtName = 'Finn'
  g.players[2].courtName = 'Ruby'
  g.players[3].courtName = 'Zoe'
  const row = [
    '12/02/2026',
    '19:30',
    '90',
    'Studio',
    '3',
    'Maya',
    'Finn',
    'Ruby',
    'Zoe',
    '6-4 6-2',
    'no',
    '',
    '',
    '',
  ]
  const before = structuredClone(g)
  const raw = Papa.unparse([
    columns,
    row,
    row,
    row.map((x, i) => (i === 8 ? 'Zo' : i === 0 ? '13/02/2026' : x)),
    row.map((x, i) => (i === 9 ? '9-8' : i === 0 ? '14/02/2026' : x)),
    row.slice(0, -2),
    row.map((x, i) => (i === 9 ? '6-1 6-2' : x)),
  ])
  const original = readSheet(raw)
  const results = inspectRows(original, g, at)
  assert.deepEqual(
    results.map((x) => [x.line, x.state]),
    [
      [2, 'valid'],
      [3, 'repeat'],
      [4, 'problem'],
      [5, 'problem'],
      [6, 'problem'],
      [7, 'problem'],
    ],
  )
  assert.equal(results[2].field, 8)
  assert.equal(results[2].suggestion, 'p3')
  assert.equal(results[2].entry, undefined)
  assert.equal(results[3].field, 9)
  assert.equal(results[5].problem, 'Duplicate match.')
  assert.deepEqual(readSheet(raw), original)
  assert.deepEqual(g, before)
  const edits = structuredClone(original)
  edits[0].excluded = true
  edits[2].players = { 8: 'p3' }
  edits[3].fields[9] = '6-3 6-1'
  edits[4].excluded = true
  edits[5].excluded = true
  const revised = inspectRows(edits, g, at)
  assert.deepEqual(
    revised.map((x) => x.state),
    ['skipped', 'valid', 'valid', 'valid', 'skipped', 'skipped'],
  )
  assert.equal(revised[2].entry?.slots[3], 'p3')
  g.players[3].retired = true
  assert.equal(inspectRows(edits, g, at)[2].state, 'problem')
  assert.throws(() => parseCSV(raw, before, at), /Row 3 · Duplicate match/)
})
test('one known repeat cannot hide a conflict or consume another player’s place', () => {
  const g = group()
  g.players[3].courtName = 'Fina'
  g.players[4].courtName = 'Finn'
  const row = [
    '2026-10-04',
    '19:30',
    '90',
    'Studio',
    '3',
    'Maya',
    'Trial 1',
    'Trial 2',
    'Fin',
    '6-4 6-2',
    'no',
    '',
    '',
    '',
  ]
  const sheet = readSheet(Papa.unparse([columns, row]))
  assert.equal(inspectRows(sheet, g, at)[0].suggestion, undefined)
  sheet[0].players = { 8: 'p1' }
  assert.match(inspectRows(sheet, g, at)[0].problem ?? '', /different players/)
  sheet[0].players = { 8: 'p4' }
  const entry = inspectRows(sheet, g, at)[0].entry!
  change(g, 'p0', { type: 'history', rows: [entry] }, at)
  assert.equal(inspectRows(sheet, g, at)[0].state, 'repeat')
  assert.throws(() => readSheet(Papa.unparse([columns, ...Array(101).fill(row)])), /100/)
  assert.throws(() => readSheet('%PDF-1.5'), /template/)
})

test('the short example works as a spreadsheet or pasted cells, and a missing column is named', () => {
  const g = group(4)
  for (const [i, n] of ['Maya', 'Finn', 'Ruby', 'Zoe'].entries()) g.players[i].courtName = n
  const short = ['Date', 'Time', 'Player A1', 'Player A2', 'Player B1', 'Player B2', 'Score']
  const row = ['10/01/2026', '11:00', 'Maya', 'Finn', 'Ruby', 'Zoe', '6–4 6–2']
  for (const delimiter of [',', ';', '\t']) {
    const raw = '\uFEFF' + short.join(delimiter) + '\r\n' + row.join(delimiter)
    const [match] = parseCSV(raw, g, at)
    assert.deepEqual(match.slots, g.order)
    assert.deepEqual(match.score, parseScore('6-4 6-2'))
    assert.equal(match.booking.day, '2026-01-10')
    assert.equal(match.booking.minutes, 90)
    assert.equal(match.booking.timeZone, 'Europe/London')
    assert.equal(match.booking.link, '')
    assert.equal(match.booking.venue, '')
    assert.ok(move.safeParse({ type: 'history', rows: [match] }).success)
    assert.equal(move.safeParse({ type: 'book', booking: match.booking }).success, false)
    const saved = structuredClone(g)
    change(saved, 'p0', { type: 'history', rows: [match] }, at)
    assert.equal(saved.games.length, 1)
    assert.equal(saved.games[0].venue, '')
    assert.equal(saved.games[0].imported, true)
  }
  for (const fields of [short, columns, columns.slice(0, 12)]) {
    for (const [i, field] of fields.entries()) {
      const raw = fields.filter((_, j) => i !== j).join(',') + '\n' + row.join(',')
      assert.throws(
        () => readSheet(raw),
        (e: unknown) => e instanceof Error && e.message.includes(field),
        field,
      )
    }
  }
  const swapped = [...short]
  ;[swapped[2], swapped[3]] = [swapped[3], swapped[2]]
  assert.throws(() => readSheet(swapped.join(',') + '\n' + row.join(',')), /template/)
  const result = inspectRows(readSheet(short.join(',') + '\n' + row.slice(0, -1).join(',')), g, at)
  assert.equal(result[0].state, 'problem')
  assert.equal(result[0].entry, undefined)
})
