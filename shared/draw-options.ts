import {
  counts,
  hasFour,
  requireOK,
  type Game,
  type ID,
  type SocialRound,
  type DrawBasis,
} from './model.js'

// Four places per row. In a complete cycle each pair of people shares a
// side once and plays on opposite sides twice. The last and first rows
// work back to back, so the same eight can start a second cycle.
const rounds = [
  'EFGH',
  'ABCD',
  'CGDH',
  'AEBF',
  'CEDF',
  'AGBH',
  'BDFH',
  'ACEG',
  'BCEH',
  'ADFG',
  'BEDG',
  'AFCH',
  'BGCF',
  'AHDE',
]
export const roundOf = (mix: SocialRound) => (mix.serial % rounds.length) + 1
export function socialRound(priority: ID[], turns: Pick<Game, 'mix' | 'cancelled'>[]) {
  requireOK(
    priority.length === 8 && new Set(priority).size === 8,
    'Eight players need to be in for the social rotation.',
  )
  const taken = new Set<number>()
  let last: SocialRound | undefined
  for (const t of turns) {
    const mix = t.mix
    if (t.cancelled || !mix || mix.roster.length !== 8 || !priority.every((p) => mix.roster.includes(p)))
      continue
    taken.add(mix.serial)
    if (!last || mix.serial > last.serial) last = mix
  }
  // A change to the initial sit-out order must not shuffle a cycle.
  // Fill an abandoned fixture in the current cycle without touching
  // draws that were already made, including draws booked out of order.
  let serial = last ? last.serial - (last.serial % rounds.length) : 0
  while (taken.has(serial)) serial++
  const roster = last ? [...last.roster] : [...priority.slice(4), ...priority.slice(0, 4)]
  const four = Array.from(rounds[serial % rounds.length], (x) => roster[x.charCodeAt(0) - 65])
  return { mix: { roster, serial }, four, queue: priority.filter((p) => !four.includes(p)) }
}

export type PastGame = Pick<Game, 'slots' | 'score' | 'starts' | 'cancelled'>
// Only take confirmed prior matches. With fewer than five outings for
// anyone, don't infer form. Instead, choose the least repeated set of pairs.
export function closerTeams(options: ID[][], history: PastGame[]) {
  return pairEvidence(options, history).chosen
}
// Let the preview use exactly the same samples, variety rule and tie break.
// No rating (or extra match data) is stored in the signed record.
export function pairEvidence(options: ID[][], history: PastGame[]) {
  const players = options[0]
  const form = new Map(players.map((id) => [id, { n: 0, points: 0, wins: 0 }]))
  const games = history
    .filter((g) => g.score && !g.cancelled && hasFour(g))
    .sort((x, y) => y.starts - x.starts)
    .slice(0, 120)
  for (const m of games) {
    const winner = counts(m.score!).winner
    for (const [i, id] of m.slots.entries()) {
      const sample = form.get(id)
      if (!sample || sample.n >= 10) continue
      sample.n++
      if (winner === Math.floor(i / 2)) sample.wins++
      sample.points += winner < 0 ? 0.5 : winner === Math.floor(i / 2) ? 1 : 0
    }
  }
  const variety = Array.from(form.values()).some((s) => s.n < 5)
  const value = (id: ID) => {
    const s = form.get(id)!
    return (s.points + 2) / (s.n + 4)
  }
  const together = (a: ID, b: ID) =>
    games.filter((g) => {
      const index = g.slots.indexOf(a)
      return index >= 0 && g.slots[index ^ 1] === b
    }).length
  const ranked = options.map((four) => {
    const [a, b, c, d] = four
    const basis: DrawBasis = {
      samples: four.map((p) => form.get(p)!.n),
      together: [together(a, b), together(c, d)],
      variety,
    }
    const gap = variety ? 0 : Math.abs(value(a) + value(b) - value(c) - value(d))
    return { four, basis, gap, repeats: basis.together[0] + basis.together[1] }
  })
  // Prefer variety when the combined win estimates are within 5 points.
  const best = Math.min(...ranked.map((o) => o.gap))
  const chosen = ranked
    .filter((o) => o.gap <= best + 0.05)
    .sort((a, b) => a.repeats - b.repeats || a.gap - b.gap)[0]
  return {
    chosen,
    options: ranked,
    sample: players.map((id) => ({ id, n: form.get(id)!.n, wins: form.get(id)!.wins })),
  }
}
