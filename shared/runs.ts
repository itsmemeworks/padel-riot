import { hasFour, type Game, type ID } from './model.js'
import { outcome, type Result } from './stats.js'

interface Line {
  ids: ID[]
  run: number
  high: number
  low: number
  wins: number
  form: Result[]
}
type Scope = 'player' | 'pair'
// Players and pairs have separate maps. Only a pair needs an order-independent key.
const key = (ids: ID[]) => (ids.length === 1 ? ids[0] : JSON.stringify([...ids].sort()))
function fresh(ids: ID[]): Line {
  return { ids, run: 0, high: 0, low: 0, wins: 0, form: [] }
}
function update(line: Line, result: Result) {
  const run = result === 'W' ? Math.max(0, line.run) + 1 : result === 'L' ? Math.min(0, line.run) - 1 : 0
  return {
    ...line,
    run,
    high: Math.max(line.high, run),
    low: Math.min(line.low, run),
    wins: line.wins + Number(result === 'W'),
    form: [...line.form.slice(-4), result],
  }
}
function explain(line: Line, record: Line, played?: Result) {
  const { ids, run, form } = line
  const value = Math.abs(run)
  const high = run > 0 ? record.high : -record.low
  const own = run > 0 ? line.high : -line.low
  const pair = ids.length === 2
  const side: Scope = pair ? 'pair' : 'player'
  const next = value + 1
  const text = (label: string, n = 0, after = line) => ({
    ids,
    form: after.form,
    run: after.run,
    scope: side,
    label,
    n,
  })
  if (played) {
    const after = update(line, played)
    if (value >= 2 && Math.abs(after.run) <= 1) {
      return text(run > 0 ? 'Winning run ended at {0}' : 'Losing run ended at {0}', value, after)
    }
    if (Math.abs(after.run) < 2) return
    if (next > high)
      return text(
        run > 0 ? 'New squad record · {0} wins in a row' : 'New squad low · {0} defeats in a row',
        next,
        after,
      )
    if (next === high)
      return text(
        run > 0 ? 'Squad record matched · {0} wins' : 'Squad low matched · {0} defeats',
        next,
        after,
      )
    if (next > own)
      return text(
        run > 0 ? 'New best · {0} wins in a row' : 'New low · {0} defeats in a row',
        next,
        after,
      )
    return text(run > 0 ? '{0} wins in a row' : '{0} defeats in a row', next, after)
  }
  if (value >= 2) {
    if (next > high)
      return text(
        run > 0
          ? 'One more win sets a squad record of {0}.'
          : 'One more defeat sets a squad low of {0}.',
        next,
      )
    if (next === high)
      return text(
        run > 0
          ? 'A win matches the squad record of {0}.'
          : 'A loss matches the worst squad run of {0}.',
        next,
      )
    if (next > own)
      return text(
        run > 0 ? 'A win sets a new best of {0} in a row' : 'A win breaks a {0}-match losing streak',
        run > 0 ? next : value,
      )
    if (next === own)
      return text(
        run > 0 ? 'A win equals a best of {0} in a row.' : 'A loss matches a worst run of {0}.',
        next,
      )
    return text(run > 0 ? 'Best run · {0}' : 'Longest skid · {0}', own)
  }
  if (!pair && !value) return
  if (!pair) return text(run > 0 ? 'Best run · {0}' : 'Longest skid · {0}', own)
  if (!form.length) return text('First win together?')
  if (!line.wins) return text('Playing for a first win')
  if (run === 1) return text('Can they make it two in a row?')
  return text('Chasing win number {0}', line.wins + 1)
}
type PairGoal = { label: string; n: number; other: number; hit?: boolean }
export type FormStory = NonNullable<ReturnType<typeof explain>> & { goal?: PairGoal }

// Use the head-to-head as it stood before this match. Reversing the scorecard,
// changing sides, or playing a later fixture leaves this target unchanged.
function challenge(
  line: Line,
  meetings: Line | undefined,
  opponents: Line | undefined,
  result?: Result,
): PairGoal {
  const w = meetings?.wins ?? 0
  const l = opponents?.wins ?? 0
  const goal = (label: string, n = 0, other = 0) => ({
    label,
    n,
    other,
    hit: result ? result === 'W' : undefined,
  })
  if (meetings && w === l) return goal('Take the lead, {0}–{1}', w + 1, l)
  if (w + 1 === l) return goal('Level the series at {0}–{1}', l, l)
  if (!w && l >= 2) return goal('Beat this pair after {0} defeats', l)
  if (!line.wins) return goal('Get your first win together')
  if (line.run >= 2 && line.run + 1 >= line.high) return goal('Win {0} in a row together', line.run + 1)
  const next = line.wins + 1
  if ([5, 10, 20].includes(next) || next % 25 === 0) return goal('Reach {0} wins together', next)
  if (!meetings) return goal('Win the first meeting')
  if (w < l) return goal('Close the gap to {0}–{1}', w + 1, l)
  return goal('Stretch the lead to {0}–{1}', w + 1, l)
}
const encounter = (a: ID[], b: ID[]) => JSON.stringify([key(a), key(b)])

// One pass in court order. Simultaneous bookings see the same pre-match
// snapshot. A different partner or a sit-out cannot reset a pair's run.
// Only the caller's confirmed results may change a record.
export function runBook(history: Game[], fixtures: Game[], active: ID[]) {
  const people = new Map<string, Line>(),
    pairs = new Map<string, Line>(),
    rivals = new Map<string, Line>()
  const solos = fresh([]),
    duos = fresh([])
  function advance(map: Map<string, Line>, record: Line, ids: ID[], result: Result) {
    const k = key(ids)
    const line = update(map.get(k) ?? fresh(ids), result)
    map.set(k, line)
    record.high = Math.max(record.high, line.high)
    record.low = Math.min(record.low, line.low)
  }
  function apply(m: Game) {
    if (!m.score || m.cancelled || !hasFour(m)) return
    for (const i of [0, 2]) {
      const ids = m.slots.slice(i, i + 2)
      const r = outcome(m, ids[0])
      // Head-to-head challenges appear only beside a fixture.
      if (fixtures.length) {
        const duel = encounter(ids, m.slots.slice(2 - i, 4 - i))
        rivals.set(duel, update(rivals.get(duel) ?? fresh(ids), r))
      }
      advance(pairs, duos, ids, r)
      for (const id of ids) advance(people, solos, [id], r)
    }
  }
  const byGame = new Map<ID, FormStory[]>()
  const done = history.filter((m) => m.score && !m.cancelled).sort((a, b) => a.starts - b.starts)
  const official = new Set(fixtures.length ? done.map((m) => m.id) : [])
  let cursor = 0
  for (const game of [...fixtures].sort((a, b) => a.starts - b.starts)) {
    if (game.cancelled || !game.paired || !hasFour(game)) continue
    while (cursor < done.length && done[cursor].starts < game.starts) apply(done[cursor++])
    const stories: FormStory[] = []
    function add(ids: ID[], pair = false) {
      const line = (pair ? pairs : people).get(key(ids)) ?? fresh(ids)
      const result = official.has(game.id) ? outcome(game, ids[0]) : undefined
      const story = explain({ ...line, ids }, pair ? duos : solos, result)
      if (pair) {
        const other = game.slots.filter((p) => !ids.includes(p))
        const goal = challenge(
          line,
          rivals.get(encounter(ids, other)),
          rivals.get(encounter(other, ids)),
          result,
        )
        const after = result ? update(line, result) : line
        stories.push(
          story
            ? { ...story, goal }
            : { ids, scope: 'pair', label: '', n: 0, form: after.form, run: after.run, goal },
        )
      } else if (story && (Math.abs(line.run) >= 2 || Math.abs(story.run) >= 2)) stories.push(story)
    }
    add(game.slots.slice(0, 2), true)
    add(game.slots.slice(2), true)
    for (const id of game.slots) add([id])
    byGame.set(game.id, stories)
  }
  for (; cursor < done.length; cursor++) apply(done[cursor])
  function visible(map: Map<ID, Line>) {
    return [...map.values()]
      .filter((r) => r.run && r.ids.every((id) => active.includes(id)))
      .sort((a, b) => Math.abs(b.run) - Math.abs(a.run) || b.high - a.high)
  }
  const rows = visible(people)
  const bestPair = visible(pairs).find((p) => Math.abs(p.run) >= 2)
  const home = [rows.find((p) => p.run > 0), rows.find((p) => p.run < 0), bestPair]
    .map((line) => line && explain(line, line === bestPair ? duos : solos))
    .filter((s): s is FormStory => !!s)
  return { home, byGame }
}
