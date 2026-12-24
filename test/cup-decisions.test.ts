import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseScore } from '../shared/csv.js'
import { type Game, HOUR, confirmed } from '../shared/model.js'
import { change, round } from '../shared/play.js'
import { currentCup, cupGames } from '../shared/rotation.js'
import { cupRows, selectPeriod, outcome } from '../shared/stats.js'
import { make } from './host.js'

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
