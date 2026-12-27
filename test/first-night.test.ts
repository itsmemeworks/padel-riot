import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { stageFor } from '../src/stage.ts'
import {
  matchChalk,
  tidyMate,
  writeSlate,
  readSlate,
  forgetSlate,
  firstNight,
  practiceRace,
} from '../src/first-night.ts'
import { type Group, type Board, type Game } from '../shared/model.ts'
const board = (players: number, games: Game[] = []) =>
  ({
    me: '0',
    pending: [],
    now: 1800000000000,
    group: {
      id: 'ours',
      owner: '0',
      players: Array.from({ length: players }, (_, i) => ({
        id: '' + i,
        name: ['Nova', 'Sam', 'Elise', 'Sky', 'Lee'][i],
      })),
      settings: {},
      games,
    },
  }) as unknown as Board

test('Pencil matches names without accents before filling gaps. A departure never brings one back.', () => {
  const g = board(1).group
  const input = { mates: ['Elisé', 'Sam', 'Nell', 'Lyn'], knew: ['0'] }
  g.players.push(
    { id: '11', name: 'Rory Run' },
    { id: '22', name: 'SaM Brown' },
    { id: '33', name: 'Coco Park', courtName: 'Elise' },
  )
  const next = matchChalk(input, g.players)
  assert.deepEqual(next.mates, ['Lyn'])
  assert.deepEqual(matchChalk(next, g.players.slice(0, 1)).mates, ['Lyn'])
  assert.equal(tidyMate('A\u0301b👨‍👩‍👦cdeF'), 'Áb👨‍👩‍👦cde')
  assert.equal(practiceRace.length, 7)
})
test('Chalk only survives for this squad on this device. Clear on an agreed result or sign-out.', () => {
  const store = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: new Proxy(
      {
        getItem: (k: string) => store.get(k),
        removeItem: (k: string) => store.delete(k),
        setItem: (k: string, v: string) => store.set(k, v),
      },
      {
        ownKeys: () => [...store.keys()],
        getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
      },
    ),
  })
  try {
    const s = board(1)
    writeSlate(s, { mates: ['Kira', 'Skye', 'Liv'], knew: ['0'] })
    assert.equal(store.size, 1)
    assert.equal(readSlate(s).mates[0], 'Kira')
    assert.deepEqual(readSlate({ ...s, group: { ...s.group, id: 'others' } }).mates, [])
    assert.ok(!JSON.stringify(s).includes('Skye'))
    const g = {
      ...s.group,
      games: [
        {
          score: [
            [6, 1],
            [6, 1],
          ],
        },
      ],
    } as unknown as Group
    assert.deepEqual(readSlate({ ...s, group: g }).mates, [])
    writeSlate({ ...s, group: g }, readSlate(s))
    assert.ok(!Array.from(store.values()).join('').includes('Skye'))
    writeSlate(s, { mates: ['May'], knew: ['0'] })
    forgetSlate(s.group.id)
    assert.ok(!Array.from(store.values()).join('').includes('May'))
  } finally {
    Reflect.deleteProperty(globalThis, 'localStorage')
  }
})
test('A player joining a running league has no personal results. Actual matches outrank a request or invitation.', () => {
  const s = board(4)
  assert.equal(firstNight(s).scene, 'four')
  const outsider = {
    ...s,
    me: '9',
    group: {
      ...s.group,
      games: [{ id: 'night', score: [[7, 5]], slots: ['0', '1', '2', '3'], starts: s.now - 100000 }],
    },
  } as unknown as Board
  assert.equal(firstNight(outsider).scene, 'busy')
  assert.equal(firstNight({ ...outsider, me: '2' }).fresh, false)
  const two = board(2)
  assert.equal(firstNight(two).scene, 'two')
  two.pending = [{ id: 'k' } as Board['pending'][number]]
  assert.equal(firstNight(two).scene, 'gate')
  two.group.games.push({
    id: 'match',
    slots: [],
    answers: {},
    starts: s.now + 6 * 86400000,
    minutes: 90,
  } as unknown as Game)
  assert.equal(firstNight(two).scene, 'booked')
})

test('A request can take a place in chalk on the picture, without erasing it before approval', () => {
  const s = board(1)
  writeSlate(s, { knew: ['0'], mates: ['Jay', 'Zoe', 'Cass'] })
  s.pending = [{ name: 'Jay Thursday', courtName: 'Jay', id: 'x' } as Board['pending'][number]]
  assert.deepEqual(firstNight(s).picture, ['Zoe', 'Cass'])
  assert.deepEqual(readSlate(s).mates, ['Jay', 'Zoe', 'Cass'])
  s.pending = []
  assert.deepEqual(firstNight(s).picture, ['Jay', 'Zoe', 'Cass'])
  forgetSlate(s.group.id)
})

test('the first booking uses the orange court, while results have a paper backdrop', () => {
  const { group, me, now } = board(1)
  assert.equal(stageFor(group, 'matches', me, now), 'find')
  assert.equal(stageFor(group, 'matches/results', me, now), 'work')
  assert.equal(stageFor(group, 'matches/review', me, now), 'work')
  const poll = { id: 'next', from: '2027-02-03', to: '2027-02-09', by: me, timeZone: 'UTC', votes: {} }
  group.windows = [poll]
  assert.equal(stageFor(group, 'matches', me, now), 'find')
  assert.equal(stageFor(group, 'matches/all', me, now), 'work')
  group.windows.push({ ...poll, id: 'other' })
  assert.equal(stageFor(group, 'matches', me, now), 'work')
  const busy = board(4, [{ id: 'upcoming' } as Game])
  assert.equal(stageFor(busy.group, 'matches', me, now), 'work')
})

test('reporting and safety always use a quiet backdrop, even mid-match', () => {
  const { group, me, now } = board(4, [{ id: 'tuesday', cancelled: false } as Game])
  assert.equal(stageFor(group, 'squad', me, now), 'five')
  for (const path of [
    'squad/safety/1',
    'squad/report/1',
    'squad/report/1/photo',
    'squad/report-organiser',
    'chat/tuesday/report/message',
  ]) {
    assert.equal(stageFor(group, path, me, now), 'work', path)
  }
})
