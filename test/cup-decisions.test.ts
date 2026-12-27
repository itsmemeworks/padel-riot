import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseScore } from '../shared/csv.js'
import { type Game, HOUR, confirmed, name } from '../shared/model.js'
import { change, round } from '../shared/play.js'
import { currentCup, cupGames } from '../shared/rotation.js'
import { cupRows, selectPeriod, outcome, podium } from '../shared/stats.js'
import { make } from './host.js'
import * as finish from '../shared/finish.js'
import { view } from '../server/mobile-view.js'

async function season(h: ReturnType<typeof make>) {
  const { admin, members, group } = await h.squad(4)
  const cup = (await admin.act({ type: 'cup', title: 'Midwinter', format: 'mini' })).board!.group.cups[0]
    .id
  const read = async () => (await admin.get()).board!
  const find = async (game: string) => (await read()).group.games.find((m) => m.id === game)!
  let time = 10
  async function play(friendly = false) {
    const booking = {
      day: '2026-11-05',
      time: ++time + ':00',
      minutes: 60,
      venue: 'The club',
      court: '1',
      link: '',
      timeZone: 'Europe/London',
    }
    const game = (await admin.act({ type: 'book', booking })).game!
    for (const p of members) await p.act({ type: 'answer', game, yes: true })
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly })
    await admin.act({ type: 'pair', game })
    h.advance(HOUR)
    await members[1].act({ type: 'score', game, score: parseScore('6-2 6-3') })
    return find(game)
  }
  const agree = async (m: Game) => {
    for (const p of members.filter((x) => x !== members[1]))
      await p.act({ type: 'approve', game: m.id, round: round(m), change: false })
  }
  return { admin, members, cup, group, read, find, play, agree }
}
const ruling = (m: Game, score: string | null) => ({
  type: 'resolveCup' as const,
  game: m.id,
  round: round(m),
  score: score === null ? null : parseScore(score),
})

test('a disputed Cup score can be settled by its organiser, never a player or stale edit', async () => {
  const h = make()
  try {
    const { admin, members, cup, read, find, play } = await season(h)
    const m = await play()
    await members[2].act({ type: 'suggest', game: m.id, score: parseScore('1-6 2-6'), round: round(m) })
    const disputed = await find(m.id)
    const decision = ruling(disputed, '1-6 2-6')
    await members[1].act(decision, 400)
    await admin.act(ruling(m, '6-4 6-4'), 400)
    await admin.act({ ...decision, score: { sets: [[1, 1]], tiebreak: false, timed: false } }, 400)
    const before = await read()
    await admin.act(decision)
    await admin.act(decision, 409, before.revision)
    await admin.act(decision, 400)
    const board = await read()
    const changed = await find(m.id)
    assert(confirmed(changed, board.now))
    assert.equal(changed.review?.change, undefined)
    assert.equal(cupRows(board.group, board.group.cups[0], board.now)[0].id === m.slots[0], false)
    const notes = board.group.cups[0].decisions!
    assert.equal(notes.length, 1)
    assert.equal(notes[0].by, board.me)
    assert.equal(notes[0].game, m.id)
    assert.equal(notes[0].before, '6–2  6–3')
    assert.equal(notes[0].after, '1–6  2–6')
    assert.equal(notes[0].challenge, '1–6  2–6')
    assert.equal(changed.cup, cup)
    await admin.act(ruling(changed, null))
    const fresh = await read()
    assert.equal(currentCup(fresh.group, fresh.now)?.id, cup)
    assert.equal(cupGames(fresh.group, fresh.group.cups[0]).length, 0)
    assert(cupRows(fresh.group, fresh.group.cups[0], fresh.now).every((p) => p.wins === 0))
    assert.equal(fresh.group.cups[0].decisions!.length, 2)
    assert.equal(fresh.group.cups[0].decisions![1].after, undefined)
  } finally {
    h.db.close()
  }
})

test('a correction or void survives early closure without touching the next Cup or a friendly', async () => {
  const h = make()
  try {
    const { admin, cup, play, read, find } = await season(h)
    const m = await play()
    await admin.act({ type: 'closeCup', cup })
    await admin.act({ type: 'cup', title: 'Next up', format: 'full' })
    const friendly = await play(true)
    await admin.act(ruling(friendly, null), 400)
    await admin.act(ruling(m, '2-6 4-6'))
    const corrected = await find(m.id)
    assert.deepEqual(corrected.score, parseScore('2-6 4-6'))
    await admin.act(ruling(corrected, null))
    const board = await read()
    assert.equal(board.group.cups[1].endedEarly, true)
    assert.equal(board.group.cups[1].decisions?.length, 2)
    assert.equal(currentCup(board.group, board.now)?.title, 'Next up')
    assert.equal(board.group.cups[0].decisions, undefined)
  } finally {
    h.db.close()
  }
})

test('finished Cup standings and awards follow corrections and voids without resurrecting a season', async () => {
  const h = make()
  try {
    const { admin, read, find, play, agree } = await season(h)
    const m = await play()
    await agree(m)
    for (let i = 1; i < 4; i++) await agree(await play())
    const closed = await read()
    assert.equal(currentCup(closed.group, closed.now), undefined)
    const byPlayer = (b: typeof closed) =>
      cupRows(b.group, b.group.cups[0], b.now).find((r) => r.id === m.slots[0])!
    await admin.act(ruling(await find(m.id), '3-6 2-6'))
    const updated = await read()
    assert.equal(byPlayer(updated).wins, byPlayer(closed).wins - 1)
    await admin.act(ruling(await find(m.id), null))
    const after = await read()
    assert.equal(currentCup(after.group, after.now), undefined)
    assert.equal(after.group.cups[0].endedEarly, true)
    assert.equal(cupGames(after.group, after.group.cups[0]).length, 3)
    await admin.act({ type: 'cup', title: 'New season', format: 'full' })
  } finally {
    h.db.close()
  }
})

test('a void never leaves an unresolved score blocking a player from leaving the squad', async () => {
  const h = make()
  try {
    const { read, play } = await season(h)
    const m = await play()
    const { group: g, me, now } = await read()
    const id = g.cups[0].id
    change(g, me, ruling(m, null), now)
    change(g, me, { type: 'closeCup', cup: id }, now)
    const player = m.slots.find((p) => p !== me)!
    change(g, me, { type: 'retire', player }, now)
    assert(g.players.find((p) => p.id === player)!.retired)
  } finally {
    h.db.close()
  }
})

test('the organiser may settle only an open friendly dispute and keeps both proposals', async () => {
  const h = make()
  try {
    const { admin, members, read, find, play } = await season(h)
    const m = await play(true)
    const settle = {
      type: 'resolveFriendly' as const,
      game: m.id,
      round: round(m),
      score: parseScore('1-6 2-6'),
    }
    await admin.act(settle, 400)
    await members[2].act({ type: 'suggest', game: m.id, score: settle.score, round: round(m) })
    const disputed = await find(m.id)
    const vote = { ...settle, round: round(disputed) }
    await members[1].act(vote, 400)
    await admin.act(settle, 400)
    await admin.act(ruling(disputed, null), 400)
    const pending = await read()
    assert.equal(selectPeriod(pending.group, 'all', pending.now).length, 0)
    await admin.act(vote)
    const board = await read()
    const [entry] = selectPeriod(board.group, 'all', board.now)
    assert.equal(entry.id, m.id)
    assert.equal(outcome(entry, m.slots[0]), 'L')
    assert.equal(entry.review?.ruling?.by, board.group.owner)
    assert.equal(entry.review?.ruling?.before, '6–2  6–3')
    assert.equal(entry.review?.ruling?.challenge, '1–6  2–6')
    assert.deepEqual(entry.review?.approved, [])
    assert.equal(board.group.cups[0].decisions?.length || 0, 0)
    await admin.act({ ...vote, round: round(entry) }, 400)
    const cup = await play()
    await members[2].act({ type: 'suggest', game: cup.id, score: settle.score, round: round(cup) })
    await admin.act({ ...vote, game: cup.id, round: round(await find(cup.id)) }, 400)
  } finally {
    h.db.close()
  }
})

test('the fourth agreement puts the Cup in every inbox once, including the final voter', async () => {
  const h = make()
  try {
    const { read, admin, members, play, agree, cup } = await season(h)
    for (let i = 0; i < 3; i++) await agree(await play())
    const m = await play()
    const announcements = async () => (await read()).group.notices.filter((n) => n.cup === cup)
    assert.deepEqual(await announcements(), [])
    await agree(m)
    const ended = await read()
    const c = ended.group.cups[0]
    const winners = podium(cupRows(ended.group, c, ended.now)).map((p) => p.id)
    for (const member of members) {
      const b = (await member.get()).board!
      const notices = b.group.notices.filter((n) => n.cup === cup)
      assert.equal(notices.length, 1)
      assert.equal(notices[0].game, undefined)
      assert.ok(notices[0].body.includes(c.title))
      for (const id of winners) assert.ok(notices[0].body.includes(name(b.group, id)))
      assert.equal(notices[0].read.includes(b.me), false)
      const mobile = view(b, 0, 24, false, true)
      assert.equal(mobile.finish?.championCup, cup)
      assert.equal(mobile.notices.filter((n) => n.cup === cup).length, 1)
      assert.deepEqual(mobile.champion, { cup, title: c.title, game: m.id, at: ended.now, winners })
    }
    const [one] = await announcements()
    await admin.act({ type: 'read' })
    assert.deepEqual((await announcements())[0].read, [ended.me])
    assert.equal((await announcements())[0].id, one.id)
    const edited = await read()
    await admin.act(ruling(edited.group.games.find((g) => g.id === m.id)!, '2-6 3-6'))
    const after = await read()
    assert.equal((await announcements()).length, 1)
    assert.equal((await announcements())[0].id, one.id)
    assert.equal(finish.homeChampion(after.group, after.now)?.at, ended.now)
    assert.equal(finish.homeChampion(after.group, ended.now + 7 * 24 * HOUR), undefined)
    await admin.act({
      type: 'book',
      booking: {
        day: '2026-11-09',
        time: '12:30',
        minutes: 90,
        venue: 'Harbour',
        court: 'Three',
        link: '',
      },
    })
    const booked = await read()
    assert.equal(finish.homeChampion(booked.group, booked.now), undefined)
    assert.equal((await announcements()).length, 1)
  } finally {
    h.db.close()
  }
})

test('a timed Cup finish arrives on the deadline with no write and respects read receipts', async () => {
  const h = make()
  try {
    const { admin, members, read, play, agree, cup } = await season(h)
    for (let i = 0; i < 3; i++) await agree(await play())
    const last = await play()
    h.advance(12 * HOUR - 1)
    await admin.act({ type: 'read' })
    const before = await read()
    assert.equal(
      before.group.notices.some((n) => n.cup === cup),
      false,
    )
    assert.equal(before.group.cups[0].finale, undefined)
    h.advance(1)
    const after = await read()
    const notices = after.group.notices.filter((n) => n.cup === cup)
    assert.equal(notices.length, 1)
    assert.equal(notices[0].read.length, 0)
    assert.equal(finish.homeChampion(after.group, after.now)?.game, last.id)
    assert.equal((await read()).group.notices.find((n) => n.cup === cup)?.id, notices[0].id)
    await members[3].act({ type: 'read' })
    const next = (await members[3].get()).board!
    assert.ok(next.group.notices.find((n) => n.cup === cup)?.read.includes(next.me))
    assert.ok(!(await read()).group.notices.find((n) => n.cup === cup)?.read.includes(after.me))
    await admin.act(ruling(last, null))
    const voided = await read()
    assert.equal(!!finish.homeChampion(voided.group, voided.now), false)
    assert.equal(
      voided.group.notices.some((n) => n.cup === cup),
      false,
    )
  } finally {
    h.db.close()
  }
})

test('an unresolved Cup never previews a champion and an organiser ruling can decide it', async () => {
  const h = make()
  try {
    const { admin, members, read, play, agree, find, cup } = await season(h)
    for (let i = 0; i < 3; i++) await agree(await play())
    const last = await play()
    await members[2].act({
      type: 'suggest',
      game: last.id,
      round: round(last),
      score: parseScore('1-6 1-6'),
    })
    h.advance(3 * 24 * HOUR)
    const paused = await read()
    assert.equal(
      paused.group.notices.some((n) => n.cup === cup),
      false,
    )
    assert.equal(paused.group.cups[0].finale, undefined)
    await admin.act(ruling(await find(last.id), '1-6 1-6'))
    const after = await read()
    assert.equal(after.group.notices.filter((n) => n.cup === cup).length, 1)
    assert.equal(finish.homeChampion(after.group, after.now)?.game, last.id)
  } finally {
    h.db.close()
  }
})

test('the last unresolved fixture decides the Cup even if two others were played later', async () => {
  const h = make()
  try {
    const { admin, members, read, find, play, agree, cup } = await season(h)
    await agree(await play())
    const held = await play()
    await members[2].act({
      type: 'suggest',
      game: held.id,
      score: parseScore('4-6 4-6'),
      round: round(held),
    })
    await agree(await play())
    await agree(await play())
    h.advance(13 * HOUR)
    const before = await read()
    assert.equal(finish.homeChampion(before.group, before.now), undefined)
    const resolved = await admin.act(ruling(await find(held.id), '4-6 4-6'))
    const b = resolved.board!
    assert.equal(finish.homeChampion(b.group, b.now)?.game, held.id)
    assert.equal(view(b, 0, 24, false, true).finish?.championCup, cup)
    await admin.act({ type: 'cup', format: 'full', title: 'Second season' })
    const next = await read()
    assert.equal(finish.homeChampion(next.group, next.now)?.cup, cup)
    await admin.act(ruling(await find(held.id), '6-4 6-4'))
    const corrected = await read()
    const expected = podium(cupRows(corrected.group, corrected.group.cups[1], corrected.now)).map(
      (r) => r.id,
    )
    assert.deepEqual(finish.homeChampion(corrected.group, corrected.now)?.winners, expected)
    assert.equal(corrected.group.notices.filter((n) => n.cup === cup).length, 1)
    await admin.act({
      type: 'book',
      booking: {
        day: '2026-11-11',
        time: '12:30',
        minutes: 90,
        venue: 'Harbour',
        court: 'Three',
        link: '',
      },
    })
    const after = await read()
    assert.equal(finish.homeChampion(after.group, after.now), undefined)
  } finally {
    h.db.close()
  }
})

test('joint winners share one notice with a new member who did not play', async () => {
  const h = make()
  try {
    const { admin, read, play, cup, group } = await season(h)
    const audience = h.client()
    const token = (await admin.post({ op: 'issue', kind: 'invite' })).token!.value
    await audience.post({ op: 'join', group, token, name: 'Ari' })
    const pending = (await read()).pending.at(-1)!
    await admin.post({ op: 'decide', id: pending.id, accept: true })
    for (let i = 0; i < 4; i++) {
      const m = await play()
      await admin.act(ruling(m, '6-4 4-6'))
    }
    const b = (await audience.get(group)).board!
    const joint = b.group.notices.filter((n) => n.cup === cup)
    assert.equal(joint.length, 1)
    assert.equal(joint[0].title, 'Joint champions')
    assert.equal(joint[0].read.length, 0)
    for (const id of b.group.cups[0].roster) assert.ok(joint[0].body.includes(name(b.group, id)))
    assert.equal(view(b, 0, 24, false, true).finish, undefined)
    assert.equal(view(b, 0, 24, false, true).champion?.winners.length, 4)
    assert.equal(view(b, 0, 24, false, true).wake, b.now + 7 * 24 * HOUR)
  } finally {
    h.db.close()
  }
})
