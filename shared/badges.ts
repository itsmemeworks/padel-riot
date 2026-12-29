import { counts, type Game, type ID } from './model.js'

// The first 22 slots are stable for existing links. Store pins by metric and
// threshold so titles, translations and presentation order can evolve.
export const catalogue = [
  ['played', 1, 'Court life', 'ball', 'First serve', 'Play your first match'],
  ['won', 1, 'Court life', 'trophy', 'Off the mark', 'Win a match'],
  ['comebacks', 1, 'Under pressure', 'bolt', 'Never say die', 'Win from a set down'],
  ['winsRun', 3, 'Streaks', 'flame', 'Hot hands', 'Win three in a row'],
  ['played', 10, 'Court life', 'ball', 'The regular', 'Play ten matches'],
  ['exact', 1, 'Predictions', 'star', 'Crystal ball', 'Nail the exact set score'],
  ['mateWins', 3, 'Partners', 'group', 'Full house', 'Win with three different partners'],
  ['bagels', 1, 'Scorelines', 'star', 'No crumbs', 'Win a set 6–0'],
  ['weekends', 5, 'Court life', 'bolt', 'Weekend warrior', 'Play five weekend matches'],
  ['ties', 5, 'Under pressure', 'bolt', 'Nerves of steel', 'Win five tie-breaks'],
  ['nights', 10, 'Court life', 'star', 'Night shift', 'Play ten matches from 8pm'],
  ['duo', 10, 'Partners', 'group', 'Power pair', 'Win ten times with one partner'],
  ['sweeps', 10, 'Scorelines', 'bolt', 'Quick work', 'Win ten in straight sets'],
  ['exact', 3, 'Predictions', 'star', 'Hat trick', 'Predict three exact scores'],
  ['cups', 1, 'Court life', 'trophy', 'Cup royalty', 'Win a Cup'],
  ['winsRun', 6, 'Streaks', 'flame', 'Unstoppable', 'Win six in a row'],
  ['nemesis', 15, 'Rivalries', 'trophy', 'Rent free', 'Beat one rival 15 times'],
  ['deciders', 10, 'Under pressure', 'bolt', 'Pressure player', 'Win ten deciding sets'],
  ['sets', 100, 'Scorelines', 'trophy', 'Century club', 'Win 100 sets'],
  ['played', 50, 'Court life', 'ball', 'Frequent flyer', 'Play 50 matches'],
  ['hours', 100, 'Court life', 'ball', 'Court resident', 'Spend 100 hours on court'],
  ['won', 100, 'Court life', 'trophy', 'Legend', 'Win 100 matches'],
  ['mornings', 3, 'Court life', 'ball', 'Breakfast club', 'Play 3 matches starting before noon'],
  ['won', 25, 'Court life', 'ball', 'Quarter century', 'Win 25 matches'],
  ['played', 100, 'Court life', 'ball', 'Club furniture', 'Play 100 matches'],
  ['sevens', 1, 'Scorelines', 'star', 'Extra time', 'Win a set 7–5'],
  ['sweeps', 5, 'Scorelines', 'star', 'Clean sweep', 'Win 5 matches in straight sets'],
  ['games', 250, 'Scorelines', 'star', 'Game collector', 'Win 250 games'],
  ['mirror', 1, 'Scorelines', 'star', 'Déjà vu', 'Win two sets by the same score in one match'],
  ['bagels', 10, 'Scorelines', 'star', 'Head baker', 'Win 10 sets 6–0'],
  ['marathon', 34, 'Scorelines', 'star', 'Last ones out', 'Play 34 games in a match'],
  ['double', 1, 'Scorelines', 'star', 'Double glazing', 'Win a match 6–0, 6–0'],
  ['games', 1000, 'Scorelines', 'star', 'The grand', 'Win 1,000 games'],
  ['setsRun', 6, 'Streaks', 'flame', 'Six appeal', 'Win 6 sets in a row'],
  [
    'openersRun',
    5,
    'Streaks',
    'flame',
    'Straight out the blocks',
    'Win the opening set in 5 matches running',
  ],
  ['winsRun', 5, 'Streaks', 'flame', 'High five', 'Win 5 matches in a row'],
  ['sweepsRun', 3, 'Streaks', 'flame', 'No messing', 'Win 3 straight-set matches in a row'],
  ['tiesRun', 3, 'Streaks', 'flame', 'Ice cold', 'Win 3 consecutive tie-breaks'],
  ['decidersRun', 4, 'Streaks', 'flame', 'Last word', 'Win 4 consecutive deciding sets'],
  [
    'partnersRun',
    3,
    'Streaks',
    'flame',
    'Pass it on',
    'Win 3 matches in a row with 3 different partners',
  ],
  ['setsRun', 12, 'Streaks', 'flame', 'On another planet', 'Win 12 sets in a row'],
  ['winsRun', 10, 'Streaks', 'flame', 'Untouchable', 'Win 10 matches in a row'],
  ['ties', 3, 'Under pressure', 'bolt', 'Hold your nerve', 'Win 3 tie-breaks'],
  ['super', 1, 'Under pressure', 'bolt', 'First to ten', 'Win a match tie-break'],
  [
    'stolen',
    1,
    'Under pressure',
    'bolt',
    'Daylight robbery',
    'Win a match with fewer games than the other team',
  ],
  ['finalTie', 1, 'Under pressure', 'bolt', 'Right to the wire', 'Win a deciding third set 7–6'],
  ['twoTies', 1, 'Under pressure', 'bolt', 'Double or nothing', 'Win 2 tie-breaks in one match'],
  ['comebacks', 10, 'Under pressure', 'bolt', 'The comeback kid', 'Win 10 matches from a set down'],
  [
    'extended',
    1,
    'Under pressure',
    'bolt',
    'Sudden drama',
    'Win a match tie-break with 11 or more points',
  ],
  [
    'bakeryReturn',
    1,
    'Under pressure',
    'bolt',
    'Return to sender',
    'Lose the first set 0–6 and still win',
  ],
  ['mates', 4, 'Partners', 'group', 'Social butterfly', 'Play with {0} different partners'],
  [
    'mateRepeat',
    4,
    'Partners',
    'group',
    'Everyone’s favourite',
    'Win twice with {0} different partners',
  ],
  ['duo', 5, 'Partners', 'group', 'Double act', 'Win 5 matches with the same partner'],
  ['duoRun', 5, 'Partners', 'group', 'Telepathy', 'Win 5 in a row as a pair'],
  ['mateSweeps', 4, 'Partners', 'group', 'Clean team', 'Win in straight sets with {0} partners'],
  ['mateDeciders', 4, 'Partners', 'group', 'All aboard', 'Win deciding sets with {0} partners'],
  ['mateBacks', 4, 'Partners', 'group', 'Against the odds', 'Win from a set down with {0} partners'],
  ['mateBagels', 4, 'Partners', 'group', 'Breakfast for five', 'Win a 6–0 set with {0} partners'],
  ['mateFive', 4, 'Partners', 'group', 'Five a side', 'Win five times each with {0} partners'],
  ['duo', 20, 'Partners', 'group', 'Joined at the grip', 'Win 20 matches with one partner'],
  ['rivals', 4, 'Rivalries', 'trophy', 'The hit list', 'Beat {0} different opponents'],
  ['bounce', 1, 'Rivalries', 'trophy', 'Back with a bang', 'Win on your return from a sit-out'],
  ['turncoat', 1, 'Rivalries', 'trophy', 'Switch sides', 'Beat your last partner in your next match'],
  ['revenge', 1, 'Rivalries', 'trophy', 'Run it back', 'Lose to a pair, then beat them next time'],
  ['rivalPairs', 6, 'Rivalries', 'trophy', 'Six of the best', 'Beat {0} different pairs'],
  ['rivalSweeps', 4, 'Rivalries', 'trophy', 'No passengers', 'Beat {0} opponents in straight sets'],
  ['rivalBacks', 4, 'Rivalries', 'trophy', 'Plot twist', 'Beat {0} opponents from a set down'],
  ['rivalTies', 4, 'Rivalries', 'trophy', 'Cool as you like', 'Win tie-breaks against {0} opponents'],
  ['nemesis', 25, 'Rivalries', 'trophy', 'Still rent free', 'Beat one rival 25 times'],
  ['everyDraw', 12, 'Rivalries', 'trophy', 'Final boss', 'Win {0} different team matchups'],
] as const

export type Metric = (typeof catalogue)[number][0]
export const badgeId = ([metric, goal]: (typeof catalogue)[number]) => metric + '-' + goal
export const validPin = (id: string) => catalogue.some((b) => badgeId(b) === id)

const milestones = new Map<Metric, number[]>()
for (const [metric, goal] of catalogue) milestones.set(metric, [...(milestones.get(metric) ?? []), goal])
// The catalogue is in display order, which can put the hundredth win before the 25th.
for (const goals of milestones.values()) goals.sort((a, b) => a - b)
const sharedGoals = new Set<Metric>([
  'mates',
  'mateRepeat',
  'mateSweeps',
  'mateDeciders',
  'mateBacks',
  'mateBagels',
  'mateFive',
  'rivals',
  'rivalSweeps',
  'rivalBacks',
  'rivalTies',
  'rivalPairs',
  'everyDraw',
])

// Replay in court order so deleting an old score, inserting an import or
// correcting a result also moves (or revokes) its unlock. No badge ledger.
export function badgeProgress(
  player: ID,
  roster: ID[],
  games: Game[],
  exact: (game: Game, summary?: ReturnType<typeof counts>) => boolean,
  cups: Set<ID>,
  facts?: { summary: ReturnType<typeof counts>; weekend: boolean }[],
) {
  const marks = new Map<Metric, { value: number; best: number; next: number; goals: number[] }>()
  const reached = new Map<string, Game>()
  const partners = new Map<ID, number>(),
    runs = new Map<ID, number>(),
    rivals = new Map<ID, number>()
  const previous = new Map<string, boolean>()
  const people = new Map<Metric, Set<ID>>()
  const combos = new Set<string>(),
    opponentPairs = new Set<string>()
  const relay: ID[] = []
  const others = roster.filter((id) => id !== player)
  // No impossible four-partner goal for a four-person group. Bigger
  // squads need the same number of distinct opponents as a five.
  const threshold = (metric: Metric, n: number) =>
    !sharedGoals.has(metric) || others.length >= 4 ? n : 3
  let minutes = 0,
    lastPartner = '',
    rested = false
  // Reuse the milestone helpers for the entire replay, including matches
  // the player missed but predicted.
  let m: Game
  // Each record belongs to this replay. Counts can fall, but only a new
  // personal best can reach another goal, including several in one match.
  const set = (key: Metric, value: number, increment = false) => {
    let progress = marks.get(key)
    if (!progress) {
      progress = { value: 0, best: 0, next: 0, goals: milestones.get(key)! }
      marks.set(key, progress)
    }
    progress.value = increment ? progress.value + value : value
    if (progress.value <= progress.best) return
    progress.best = progress.value
    while (progress.next < progress.goals.length) {
      const n = progress.goals[progress.next]
      if (progress.best < threshold(key, n)) break
      reached.set(key + '-' + n, m)
      progress.next++
    }
  }
  const add = (key: Metric, n = 1) => set(key, n, true)
  const streak = (key: Metric, win: boolean) => (win ? add(key) : set(key, 0))
  const mark = (key: Metric, ...ids: ID[]) => {
    let unique = people.get(key)
    if (!unique) {
      unique = new Set<ID>()
      people.set(key, unique)
    }
    const before = unique.size
    for (const id of ids) unique.add(id)
    if (unique.size !== before) set(key, unique.size)
  }
  for (let i = 0; i < games.length; i++) {
    m = games[i]
    const prepared = facts?.[i]
    // A player can predict a match they sat out.
    if (exact(m, prepared?.summary)) add('exact')
    if (cups.has(m.id)) add('cups')
    const slot = m.slots.indexOf(player)
    if (slot < 0) {
      if (m.rested.includes(player)) rested = true
      continue
    }
    const score = m.score!,
      summary = prepared?.summary ?? counts(score)
    const a = slot < 2 ? 0 : 1,
      b = 1 - a
    const mate = m.slots[slot ^ 1],
      them = m.slots.slice(b * 2, b * 2 + 2).sort()
    const pair = them.join('|'),
      win = summary.winner === a
    const first = score.sets[0][a] - score.sets[0][b]
    const clean = win && score.sets.length > 1 && summary.sets[b] === 0
    const decider = score.sets.length === 3 && first * (score.sets[1][a] - score.sets[1][b]) < 0
    add('played')
    set('hours', Math.floor((minutes += m.minutes) / 60))
    if (m.time < '12:00') add('mornings')
    if (m.time >= '20:00') add('nights')
    if (prepared?.weekend ?? [0, 6].includes(new Date(m.day).getUTCDay())) add('weekends')
    add('sets', summary.sets[a])
    add('games', summary.games[a])
    set('marathon', summary.games[0] + summary.games[1])
    streak('winsRun', win)
    streak('openersRun', first > 0)
    streak('sweepsRun', clean)
    mark('mates', mate)
    const previousRun = runs.get(mate) ?? 0
    const run = win ? previousRun + 1 : 0
    runs.set(mate, run)
    // A streak can fall. Only rescan the partner list when one of the
    // longest active runs actually ends.
    const longest = marks.get('duoRun')?.value ?? 0
    if (run > longest) set('duoRun', run)
    else if (!win && previousRun > 0 && previousRun === longest) {
      let next = 0
      for (const n of runs.values()) next = Math.max(n, next)
      set('duoRun', next)
    }
    if (decider) {
      streak('decidersRun', win)
      if (win) {
        add('deciders')
        mark('mateDeciders', mate)
      }
    }
    let ties = 0,
      bagels = 0
    const scores = new Set<string>()
    for (const [i, points] of score.sets.entries()) {
      const x = points[a],
        y = points[b],
        mt = i === 2 && score.tiebreak
      const tie = mt || (x + y === 13 && Math.max(x, y) === 7)
      streak('setsRun', x > y)
      if (tie) streak('tiesRun', x > y)
      if (x <= y) continue
      if (tie) {
        add('ties')
        ties++
        mark('rivalTies', ...them)
        if (mt) {
          add('super')
          if (x >= 11) add('extended')
        } else if (i === 2 && decider) add('finalTie')
      }
      if (mt) continue
      if (x === 6 && y === 0) {
        add('bagels')
        bagels++
        mark('mateBagels', mate)
      }
      if (x === 7 && y === 5) add('sevens')
      const label = x + '-' + y
      if (scores.has(label)) add('mirror')
      scores.add(label)
    }
    if (ties >= 2) add('twoTies')
    if (bagels === 2 && score.sets.length === 2) add('double')
    if (win) {
      add('won')
      if (rested) add('bounce')
      if (them.includes(lastPartner)) add('turncoat')
      if (previous.get(pair)) add('revenge')
      if (summary.games[a] < summary.games[b]) add('stolen')
      if (clean) {
        add('sweeps')
        mark('mateSweeps', mate)
        mark('rivalSweeps', ...them)
      }
      if (first < 0) {
        add('comebacks')
        if (first === -6) add('bakeryReturn')
        mark('mateBacks', mate)
        mark('rivalBacks', ...them)
      }
      mark('mateWins', mate)
      mark('rivals', ...them)
      const wins = (partners.get(mate) ?? 0) + 1
      partners.set(mate, wins)
      if (wins >= 2) mark('mateRepeat', mate)
      if (wins >= 5) mark('mateFive', mate)
      set('duo', Math.max(marks.get('duo')?.value ?? 0, wins))
      let most = marks.get('nemesis')?.value ?? 0
      for (const id of them) {
        const count = (rivals.get(id) ?? 0) + 1
        rivals.set(id, count)
        most = Math.max(most, count)
      }
      set('nemesis', most)
      opponentPairs.add(pair)
      combos.add(mate + '|' + pair)
      set('rivalPairs', opponentPairs.size)
      set('everyDraw', combos.size)
      if (relay.includes(mate)) relay.splice(0, relay.indexOf(mate) + 1)
      relay.push(mate)
    } else relay.length = 0
    set('partnersRun', relay.length)
    previous.set(pair, summary.winner === b)
    rested = false
    lastPartner = mate
  }
  return catalogue.map(([metric, n, family, icon, title, desc], art) => {
    const key = metric + '-' + n,
      target = threshold(metric, n)
    const unlocked = reached.get(key)
    const progress = marks.get(metric)
    const best = progress?.best ?? 0
    const value = metric === 'marathon' ? best : (progress?.value ?? 0)
    const count = unlocked ? Math.max(target, value) : value
    const track =
      metric === 'duo'
        ? partners
        : metric === 'duoRun'
          ? runs
          : metric === 'nemesis'
            ? rivals
            : undefined
    const partner = track && value > 0 ? [...track].find(([, v]) => v === value)?.[0] : undefined
    const individual =
      metric.startsWith('mate') || ['rivals', 'rivalBacks', 'rivalSweeps', 'rivalTies'].includes(metric)
    const remaining =
      individual && !unlocked ? others.filter((id) => !people.get(metric)?.has(id)) : undefined
    return {
      art,
      key,
      family,
      title,
      desc,
      count,
      best,
      target,
      icon,
      partner,
      remaining,
      game: unlocked?.id,
      day: unlocked?.day,
      earned: !!unlocked,
      fraction: Math.min(count / target, 1),
    }
  })
}
export type Badge = ReturnType<typeof badgeProgress>[number]
export function nextTarget(badges: Badge[], pin?: string) {
  const active = badges.filter((b) => !b.earned)
  return active.find((b) => b.key === pin) ?? active.sort((a, b) => b.fraction - a.fraction)[0]
}
