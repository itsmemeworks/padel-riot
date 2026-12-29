import assert from 'node:assert/strict'
import { test } from 'node:test'
import { makeDemo } from '../shared/demo.js'
import { booking, due, initial, shift } from '../shared/model.js'
import { change, boardFor, round } from '../shared/play.js'
import { parseScore } from '../shared/csv.js'
import { highlights, storyIndex } from '../shared/highlights.js'
import { targets } from '../shared/stats.js'
import { view, localAPI } from '../server/mobile.js'
import { lastSchedule, rememberDraw, saveSchedule, scheduleKey } from '../src/offline.js'
import { sealedDraw, unopened } from '../src/matchReveal.js'
import { data, make } from './host.js'

const now = Date.parse('2026-12-07T08:25Z')
function prepared() {
  const b = makeDemo(now, 6)
  const g = b.group
  g.id = 'real'
  const m = g.games.find((m) => m.id === 'score')!
  g.games = [m]
  g.notices = []
  const read = (me: string, at = now, rich = true) =>
    view({ ...b, me, group: boardFor(g, me, at), now: at }, 0, 24, false, rich)
  return { g, m, read }
}

test('the start and end of booked time are both wake-ups and scoring stays available during play', () => {
  const { g, m, read } = prepared()
  const first = m.starts
  const last = first + m.minutes * 60_000
  for (const me of g.order) {
    for (const stamp of [first - 1, first, first + 1, last - 1, last, last + 1]) {
      const b = read(me, stamp)
      const row = b.matches[0]
      assert.equal(b.wake, stamp < first ? first : stamp < last ? last : undefined)
      assert.deepEqual([row.starts, row.minutes], [first, m.minutes])
      assert.equal(row.canScore, m.slots.includes(me) && stamp >= first)
      assert.equal(row.canPredict, stamp < first)
      assert.equal(row.score, '')
    }
  }
})

test('every open vote has a short waiting list for the four, without the full review sheet', () => {
  const { g, m, read } = prepared()
  const [a, b, c, d] = m.slots
  const game = m.id
  const act = (player: string, other = false) =>
    change(g, player, { type: 'approve', game, round: round(m), change: other }, now)
  const waiting = (me: string, at = now, rich = true) => {
    const row = read(me, at, rich).matches[0]
    assert.equal(row.scoreCheck, undefined)
    return 'reviewWaiting' in row ? row.reviewWaiting : undefined
  }
  change(g, a, { type: 'score', game, score: parseScore('6-4 6-3') }, now)
  assert.deepEqual(waiting(a), [b, c, d])
  const spectator = g.order.find((id) => !m.slots.includes(id))!
  assert.ok(spectator)
  assert.equal(waiting(spectator), undefined)
  assert.equal(waiting(a, due(m)), undefined)
  const retiring = g.players.find((p) => p.id === d)!
  retiring.retired = true
  assert.deepEqual(waiting(a), [b, c])
  delete retiring.retired
  assert.equal(waiting(a, now, false), undefined)
  act(b)
  assert.equal(read(b).matches[0].approved, true)
  assert.deepEqual(waiting(b), [c, d])
  change(g, c, { type: 'suggest', game, score: parseScore('6-4 6-1'), round: round(m) }, now)
  assert.equal(read(c).matches[0].agreed, true)
  assert.deepEqual(waiting(c), [d])
  act(d, true)
  assert.deepEqual(waiting(a), [])
  act(c)
  act(d)
  assert.equal(read(a).matches[0].confirmed, true)
  assert.equal(waiting(a), undefined)
})

test('the end of a one-set timed match carries singular-safe copy in both season formats', () => {
  const { g, m } = prepared()
  for (const score of ['1-0', '4-3']) {
    m.score = parseScore(score, 'yes')
    const key = m.day.slice(0, 7)
    const person = m.slots[0]
    const index = new Map(g.order.map((id, i) => [id, i]))
    const stories = storyIndex(g, now, person, targets(g, person, now), index)
    for (const who of [person, undefined]) {
      const intro = highlights(g, key, who, now)[0]
      assert.equal(intro.note, 'Sets {0} · Games {1}')
      assert.deepEqual(intro.values, [1, score === '1-0' ? 1 : 7])
      const first = stories.pages[key + (who ? '-me' : '')][0]
      assert.equal(stories.vocabulary[first.note], intro.note)
      assert.deepEqual(first.args, intro.values)
    }
  }
})

test('open discovery stays open after another squad starts, while a single occupied installation is claimed', async (t) => {
  const h = make()
  t.after(() => h.db.close())
  const config = async () => {
    const r = await localAPI(new Request('https://squad.example/api/config'), h.rt)
    assert.equal(r.status, 200)
    const config = (await r.json()) as {
      registration: string
      billing: string
      purchaseEnabled: boolean
    }
    assert.equal(config.billing, 'none')
    assert.equal(config.purchaseEnabled, false)
    return config.registration
  }
  assert.equal(await config(), 'open')
  const first = await h.squad(1)
  assert.equal(await config(), 'open')
  const second = await h.squad(1)
  assert.notEqual(second.group, first.group)
  h.rt.singleInstall = true
  assert.equal(await config(), 'claimed')
  assert.equal((await first.admin.get()).board!.group.id, first.group)
})

test('an empty league has only its own organiser and a separate practice roster cannot replace it', async (t) => {
  const h = make()
  t.after(() => h.db.close())
  const { admin } = await h.squad(1)
  const b = (await admin.get()).board!
  const list = () => view(b, 0, 24, true, true)
  const before = list()
  assert.equal(before.standings.length, 1)
  assert.equal(before.standings[0].id, b.me)
  assert.equal(before.standings[0].total, 0)
  assert.deepEqual(before.stats?.rivals, [])
  assert.deepEqual(before.season?.results, [])
  assert.equal(view(makeDemo(now, 4)).standings.length, 4)
  assert.deepEqual(list(), before)
  assert.deepEqual(
    (await admin.get()).board!.group.players.map((p) => p.id),
    [b.me],
  )
})

test('watching the selection belongs to one player and one draw, never to the squad record', (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const cache = new Map<string, string>()
  let deny = false
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => cache.get(key),
      setItem: (key: string, v: string) => {
        if (deny) throw Error('Storage disabled')
        cache.set(key, v)
      },
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })
  const g = initial('squad', 'Friday', { id: 'host', name: 'Ari' }, data.settings)
  for (const id of ['bb', 'cc', 'dd', 'ee']) {
    g.players.push({ id, name: 'Member ' + id })
    g.order.push(id)
  }
  const m = booking(
    'game',
    {
      day: shift('2026-12-07', 1),
      time: '19:00',
      minutes: 90,
      venue: 'Harbour',
      court: 'One',
      link: '',
    },
    g.owner,
  )
  g.games = [m]
  m.answers = Object.fromEntries(g.order.map((id) => [id, true]))
  const selection = change(
    g,
    g.owner,
    { type: 'lock', game: m.id, mode: 'rotation', friendly: true },
    now,
  ).draw!
  const clean = structuredClone(selection)
  const a = m.slots[0],
    b = m.slots[1]
  assert.equal(sealedDraw(m, a, now)?.id, selection.id)
  const compact = { ...m, records: [], drawPreview: selection }
  const legacy = { ...m, records: [] }
  assert.equal(unopened(compact, a, now), true)
  assert.equal(unopened(legacy, a, now), true)
  assert.equal(unopened({ ...compact, drawPreview: null }, a, now), false)
  assert.equal(unopened({ ...compact, cancelled: true }, a, now), false)
  assert.equal(unopened({ ...compact, score: parseScore('6-2 6-2') }, a, now), false)
  const board = { group: g, me: a, now, revision: 1, devices: [], pending: [] }
  saveSchedule(board)
  const initialCard = cache.get(scheduleKey)!
  assert.deepEqual(lastSchedule(g.id)?.games[0].players, [])
  assert.equal(lastSchedule(g.id)?.games[0].sealedDraw, true)
  assert(!initialCard.includes(selection.id))
  deny = true
  rememberDraw(selection, board, now)
  deny = false
  assert.equal(unopened(compact, a, now), true)
  assert.equal(cache.get(scheduleKey), initialCard)
  rememberDraw(selection, { ...board, now: now + 1000 }, now)
  const fresh = lastSchedule(g.id)!
  assert.equal(fresh.updated, now)
  assert.equal(fresh.games[0].sealedDraw, false)
  assert.equal(fresh.games[0].players.length, 4)
  assert(!cache.get(scheduleKey)!.includes(selection.id))
  assert.equal(unopened(compact, a, now), false)
  assert.equal(unopened(compact, b, now), true)
  assert.equal(unopened(compact, b, m.starts), false)
  assert.equal(sealedDraw(m, a, now), undefined)
  assert.equal(sealedDraw(m, b, now)?.id, selection.id)
  saveSchedule({ ...board, me: b, now: now + 1 })
  const next = cache.get(scheduleKey)!
  assert.deepEqual(lastSchedule(g.id)?.games[0].players, [])
  rememberDraw(selection, board, now)
  assert.equal(cache.get(scheduleKey), next)
  cache.set(scheduleKey, JSON.stringify({ ...JSON.parse(initialCard), id: 'other' }))
  rememberDraw(selection, board, now)
  assert(lastSchedule('other')?.games[0].sealedDraw)
  cache.delete(scheduleKey)
  rememberDraw(selection, board, now)
  assert.equal(lastSchedule(), undefined)
  assert.deepEqual(selection, clean)
  const teams = change(g, g.owner, { type: 'pair', game: m.id }, now + 1).draw!
  assert.equal(unopened({ ...m, records: [], drawPreview: teams }, a, now + 1), true)
  assert.equal(sealedDraw(m, a, now + 1)?.id, teams.id)
  assert.equal(sealedDraw(m, b, now + 1)?.id, teams.id)
  assert.equal(sealedDraw(m, a, m.starts), undefined)
})
