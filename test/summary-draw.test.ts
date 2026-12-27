import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { type Board, type Game, type RecordOfDraw } from '../shared/model.js'
import { mobile, type view } from '../server/mobile.js'
import { readClub } from '../src/history.js'
import { viewingKey } from '../src/matchReveal.js'
import { make } from './host.js'

async function setup(t: TestContext, size = 5) {
  const h = make(':memory:', 12)
  t.after(() => h.db.close())
  const { admin, group, members } = await h.squad(size)
  const game = (
    await admin.act({
      type: 'book',
      booking: { day: '2026-11-05', time: '14:00', minutes: 90, venue: 'Club', court: 'A', link: '' },
      secondCourt: size > 8 ? 'B' : undefined,
    })
  ).game!
  for (const p of members) await p.act({ type: 'answer', game, yes: true })
  const player = members[1]
  const paged = async (previous?: Board, focus?: string) =>
    (
      await readClub(group, previous, focus, false, undefined, h.rt.now!(), (q) =>
        player.hit(undefined, q),
      )
    ).board!
  const app = async (lens: boolean, platform: 'iOS' | 'Android' = 'iOS') => {
    const req = new Request(
      'https://squad.example/api/mobile?group=' + group + (lens ? '&lens=1' : ''),
      {
        headers: { 'X-Riot-Native': platform, 'X-Riot-Devices': player.mobileHeader(group) },
      },
    )
    const response = await mobile(req, h.rt)
    assert.equal(response.status, 200)
    const reply = (await response.json()) as { club: ReturnType<typeof view> }
    return reply.club.matches[0]
  }
  const pick = async (mode: 'rotation' | 'lottery' = 'rotation') => {
    const { board } = await admin.act({ type: 'lock', game, mode, friendly: true })
    return board!.group.games.find((m) => m.id === game)!.records.at(-1)!
  }
  return { ...h, player, admin, game, group, paged, app, pick }
}

function reference(r: RecordOfDraw) {
  return {
    id: r.id,
    group: r.group,
    game: r.game,
    kind: r.kind,
    at: r.at,
    actor: r.actor,
    ...(r.companion ? { companion: { id: r.companion.id } } : {}),
  }
}
function compact(m: Game, r: RecordOfDraw) {
  assert.deepEqual(m.records, [])
  assert.deepEqual(m.drawPreview, reference(r))
  assert.equal(m.messages, undefined)
}

test('an unopened match and a demoted thread keep just the current reveal reference', async (t) => {
  const { game, admin, paged, pick, player, db } = await setup(t)
  const draw = await pick()
  const first = await paged()
  compact(first.group.games[0], draw)
  const opened = await paged(first, game)
  assert.deepEqual(opened.group.games[0].records, [draw])
  const closed = await paged(opened)
  compact(closed.group.games[0], draw)
  assert.equal(closed.revision, opened.revision)
  const { board } = await admin.act({ type: 'pair', game, mode: 'closer' })
  const sides = board!.group.games[0].records.at(-1)!
  assert.notEqual(sides.id, draw.id)
  compact((await paged(closed)).group.games[0], sides)
  const full = (await player.get()).board!.group.games[0]
  assert.deepEqual(full.records, [draw, sides])
  assert.equal(full.drawPreview, undefined)
  assert.doesNotMatch(
    (db.prepare('SELECT body FROM riot_matches WHERE game=?').get(game) as { body: string }).body,
    /drawPreview/,
  )
})

test('a two-court lottery identifies the same reveal without either signed record or the companion lineup', async (t) => {
  const { pick, paged, player } = await setup(t, 9)
  await pick('lottery')
  const latest = (await player.get()).board!.group.games.map((m) => m.records.at(-1)!)
  const games = (await paged()).group.games
  assert.equal(games.length, 2)
  for (const m of games) compact(m, latest.find((r) => r.game === m.id)!)
  assert.equal(viewingKey(latest[0]), viewingKey(latest[1]))
})

test('four unopposed volunteers and manually assigned teams have no pending show', async (t) => {
  const { game, admin, paged, pick, app } = await setup(t, 4)
  const draw = await pick()
  const picked = await paged()
  assert.equal(picked.group.games[0].drawPreview, null)
  await admin.act({ type: 'pair', game, partner: draw.four[1] })
  assert.equal((await paged(picked)).group.games[0].drawPreview, null)
  assert.equal((await app(true)).drawPreview, null)
})

test('a reserve replacing a selected player invalidates the earlier reveal', async (t) => {
  const { game, admin, paged, pick, player } = await setup(t)
  const draw = await pick()
  const either = [admin, player]
  const member = draw.four.includes((await admin.get()).board!.me) ? either[0] : either[1]
  const before = await paged()
  await member.act({ type: 'answer', game, yes: false })
  const after = await paged(before)
  assert.equal(after.group.games[0].drawPreview, null)
  assert.notDeepEqual(after.group.games[0].slots, draw.four)
})

test('both mobile platforms can identify an unopened draw without the full record', async (t) => {
  const { app, pick, paged, advance } = await setup(t)
  const draw = await pick()
  for (const platform of ['iOS', 'Android'] as const) {
    const m = await app(true, platform)
    assert.deepEqual(m.draws, [])
    assert.deepEqual(m.drawPreview, { ...reference(draw), by: 'Liv' })
    assert.equal((await app(false, platform)).drawPreview, undefined)
  }
  advance(4 * 3600_000)
  assert.equal((await app(true)).drawPreview, undefined)
  assert.equal((await paged()).group.games[0].drawPreview, undefined)
})

test('the rotation notice cannot disclose an unwatched lineup, including to older clients', async (t) => {
  const { player, pick } = await setup(t)
  await pick()
  const notice = (await player.get()).board!.group.notices.find(
    (n) => n.title === 'The four are locked',
  )!
  assert.equal(notice.body, 'Watch the line-up reveal.')
  assert.equal(notice.copy?.body, undefined)
})
