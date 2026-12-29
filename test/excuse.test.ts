import assert from 'node:assert/strict'
import { test } from 'node:test'
import { make } from './host.js'
import { HOUR, localTime, type Board } from '../shared/model.js'
import { bestExcuses, recapExcuses } from '../shared/excuses.js'
import { localAPI, view } from '../server/mobile.js'

async function night(h: ReturnType<typeof make>, draw = false) {
  const { group, members, admin } = await h.squad(5)
  const game = (
    await admin.act({
      type: 'book',
      booking: { ...localTime(h.rt.now!() + HOUR), minutes: 90, venue: 'Harbour', court: '1', link: '' },
    })
  ).game!
  for (const p of members) await p.act({ type: 'answer', game, yes: true })
  await admin.act({ type: 'lock', game, mode: 'lottery', friendly: true })
  const { players, games } = (await admin.act({ type: 'pair', game })).board!.group
  const four = games[0].slots.map((id) => members[players.findIndex((p) => p.id === id)])
  const reserve = members.find((p) => !four.includes(p))!
  h.advance(HOUR)
  await four[0].act({
    type: 'score',
    game,
    score: {
      sets: draw
        ? [
            [6, 3],
            [3, 6],
          ]
        : [
            [6, 4],
            [6, 3],
          ],
      timed: draw,
      tiebreak: false,
    },
  })
  const excuse = { type: 'post' as const, game, text: 'The sun was indoors', excuse: true as const }
  const snapshot = async (person = admin, focus = 'wrapped') =>
    (await person.hit(undefined, '?group=' + group + '&sync=2&focus=' + focus)).board!
  return { admin, group, members, four, reserve, game, excuse, snapshot }
}

test('only the losing pair can leave one short excuse after confirmation, and it stays optional', async () => {
  const h = make()
  try {
    const { four, reserve, game, excuse, admin } = await night(h)
    const [, winner, loser, partner] = four
    await loser.act(excuse, 400)
    h.advance(13 * HOUR)
    for (const p of [winner, reserve]) await p.act(excuse, 400)
    for (const text of [
      'I always play better on different courts',
      'x'.repeat(49),
      'kill yourself',
      'https://example.com/#device/abcd/secret',
    ]) {
      await loser.act({ ...excuse, text }, 400)
    }
    await winner.act({ type: 'post', game, text: 'Nice lob' })
    const chat = (await admin.get()).board!.group.games[0].messages!
    await loser.act({ ...excuse, replyTo: chat[0].id }, 400)
    await loser.act(excuse)
    await partner.act(excuse, 400)
    const message = (await admin.get()).board!.group.games[0].messages!.find((p) => p.excuse)!
    assert.equal(message.text, excuse.text)
    const other = [winner, reserve, partner].find((v) => v !== admin)!
    await other.act({ type: 'erase', game, message: message.id }, 400)
    await loser.act({ type: 'erase', game, message: message.id })
    await partner.act(excuse)
    const last = (await admin.get()).board!.group.games[0].messages!.at(-1)!
    await admin.act({ type: 'erase', game, message: last.id })
    assert.deepEqual(
      (await admin.get()).board!.group.games[0].messages!.map((p) => p.text),
      ['Nice lob'],
    )
  } finally {
    h.db.close()
  }
})

test('a drawn match has no losers', async () => {
  const h = make()
  try {
    const { four, excuse } = await night(h, true)
    h.advance(13 * HOUR)
    for (const p of four) await p.act(excuse, 400)
  } finally {
    h.db.close()
  }
})

test('Wrapped selects only tagged, visible posts and follows reports, blocks, deletion and disabled chat', async () => {
  const h = make()
  try {
    const { admin, group, four, members, game, excuse, snapshot } = await night(h)
    h.advance(13 * HOUR)
    const loser = four.slice(2).find((p) => p !== admin)!
    const reserve = members.find((p) => p !== admin && p !== loser)!
    const author = (await loser.get()).board!.me
    await admin.act({ type: 'restrict', player: author, limited: true })
    await loser.act(excuse, 400)
    await admin.act({ type: 'restrict', player: author, limited: false })
    await reserve.act({ type: 'post', game, text: 'Ordinary message' })
    await loser.act(excuse)
    const m = (await snapshot(reserve, game)).group.games.find((x) => x.id === game)!
    const message = m.messages!.find((x) => x.excuse)!.id
    await reserve.act({ type: 'react', game, message, emoji: '😂' })
    await loser.act({ type: 'react', game, message, emoji: '😂' })
    const home = await snapshot(reserve, '')
    assert(!JSON.stringify(home).includes(excuse.text))
    const summary = await snapshot(reserve)
    assert.equal(summary.detail, 'wrapped')
    assert(!JSON.stringify(summary).includes('Ordinary message'))
    assert.equal(summary.excuses?.length, 1)
    assert.equal(summary.excuses![0].text, excuse.text)
    assert.equal(summary.excuses![0].reactions, 1)
    const native = (board: Board) => Object.values(view(board, 0, 24, true).stats!.excuses ?? {}).flat()
    assert(native(summary).some((x) => x.text === excuse.text))
    assert(!(await h.rt.store.read(group))!.body.includes(excuse.text))
    assert(!(await h.rt.store.game(group, game))!.body.includes(excuse.text))
    await reserve.act({ type: 'reportPost', game, message })
    await reserve.act({ type: 'block', player: author, blocked: true })
    assert(!JSON.stringify(await snapshot(reserve)).includes(excuse.text))
    assert(!JSON.stringify(await snapshot(reserve, game)).includes(excuse.text))
    await reserve.act({ type: 'block', player: author, blocked: false })
    await loser.act({ type: 'erase', game, message })
    assert(!JSON.stringify(await snapshot(reserve)).includes(excuse.text))
    await loser.act(excuse)
    const { name, settings } = summary.group
    await admin.act({ type: 'prefs', name, settings: { ...settings, chat: false } })
    await loser.act(excuse, 400)
    assert(!JSON.stringify(await snapshot(reserve)).includes(excuse.text))
    await admin.act({ type: 'enableChat' })
    assert(!JSON.stringify(await snapshot(reserve)).includes(excuse.text))
  } finally {
    h.db.close()
  }
})

test('mobile season highlights keep both directions of a block through successive reads', async (t) => {
  const h = make()
  t.after(() => h.db.close())
  const { group, four, reserve, excuse } = await night(h)
  h.advance(13 * HOUR)
  const author = four[2]
  const reader = (await reserve.get()).board!.me
  const writer = (await author.get()).board!.me
  const sees = async (person: typeof author) => {
    const r = await localAPI(
      new Request('https://squad.example/api/mobile?group=' + group + '&stats=1', {
        headers: { 'X-Riot-Native': 'iOS', 'X-Riot-Devices': person.mobileHeader(group) },
      }),
      h.rt,
    )
    assert.equal(r.status, 200)
    return (await r.text()).includes(excuse.text)
  }
  await author.act(excuse)
  assert(await sees(reserve))
  await author.act({ type: 'block', player: reader, blocked: true })
  assert(!(await sees(reserve)))
  assert(await sees(four[1]))
  await reserve.act({ type: 'block', player: writer, blocked: true })
  await author.act({ type: 'block', player: reader, blocked: false })
  assert(!(await sees(reserve)))
  await reserve.act({ type: 'block', player: writer, blocked: false })
  assert(await sees(reserve))
})

test('Wrapped ranks reactions first, breaks ties by recency and filters personal results before ranking', async () => {
  const h = make()
  try {
    const { admin, snapshot } = await night(h)
    const board = await snapshot(admin)
    const m = board.group.games[0]
    const matches = Array.from({ length: 6 }, (_, i) => ({
      ...m,
      day: i === 5 ? '2019-01-04' : '2021-06-01',
      id: String(i),
      slots: i === 1 ? [board.me] : [],
    }))
    board.excuses = matches.map((m, i) => ({
      by: board.me,
      game: m.id,
      text: 'Windy indoors.',
      at: i,
      reactions: i === 0 ? 2 : 1,
    }))
    const mine = recapExcuses(board, matches)!
    assert.deepEqual(
      mine['2021-06'].map((x) => x.game),
      ['0', '4', '3'],
    )
    assert.deepEqual(
      mine['2021-me'].map((x) => x.game),
      ['1'],
    )
    assert.deepEqual(
      mine['2019'].map((x) => x.game),
      ['5'],
    )
    assert.equal(mine['2019-01-me'], undefined)
    assert.deepEqual(
      bestExcuses(board, matches).map((x) => x.game),
      ['0', '5', '4'],
    )
    board.group.settings.chat = false
    assert.deepEqual(bestExcuses(board, matches), [])
    assert.equal(recapExcuses(board, matches), undefined)
  } finally {
    h.db.close()
  }
})
