// Maya's evening: who's in, the draw, the score and everything it changes.
// Pure state, so both phones, the preview and the full-screen app agree.
import type { FeatureId } from '../kit'
import {
  RECORD,
  TABLE,
  VERSUS,
  idOf,
  partners,
  standings,
  type Name,
  type Pair,
  type SetScore,
  type Tally,
  type Teams,
} from '../league'
import type { Line } from '../match'

export const SCORES: SetScore[] = [
  [6, 0],
  [6, 1],
  [6, 2],
  [6, 3],
  [6, 4],
  [7, 5],
  [7, 6],
]
/** Who took the set, and which of the seven scores it was. */
export type SetPick = { side: 0 | 1; i: number }
export const scoreOf = ({ side, i }: SetPick): SetScore =>
  side ? [SCORES[i][1], SCORES[i][0]] : SCORES[i]
/** Sets to each side. */
export const setsWon = (sets: SetScore[]): SetScore => {
  const us = sets.filter(([a, b]) => a > b).length
  return [us, sets.length - us]
}
/** Two sets to the same pair and there's no third. */
export const settled = (sets: SetPick[]) => sets[0].side === sets[1].side
export const scoreLine = (sets: SetScore[]) => sets.map((s) => s.join('–')).join('  ')
/** In a sentence, where a line may break between sets but never inside one. */
export const scoreList = (sets: SetScore[]) => sets.map((s) => s.join('\u2060–\u2060')).join(', ')

export type Tab = 'home' | 'matches' | 'cup' | 'stats' | 'squad'
/** The two sides of Stats: the whole table, or you and one of them. */
export type View = 'table' | 'rivals'
/** Where a feature lives, so the bar shows how you'd get back to it. */
const TAB_OF: Partial<Record<FeatureId, Tab>> = { cup: 'cup', numbers: 'stats', replay: 'stats' }
export type Step = 'home' | 'draw' | 'ready' | 'score' | 'moments' | 'summary'
export type Server = 'cloud' | 'own'
export type Numbers = {
  record: Record<Name, Tally>
  /** Maya against each player: their own wins first. */
  against: Record<Name, [number, number]>
  streak: number
}
export type Result = {
  won: boolean
  sets: SetScore[]
  before: Numbers
  rankBefore: number
  rank: number
  /** The rivalry the big moment is about. */
  rival: Name
}
/** Something Finn's phone buzzes for. */
export type News =
  | { kind: 'three' }
  | { kind: 'in' }
  | { kind: 'shy' }
  | { kind: 'teams'; mate: Name }
  | { kind: 'score'; sets: SetScore[]; answered: boolean }
  | { kind: 'line'; line: Line }
export type Note = { id: number; news: News }
/** What drops down on Maya's. */
export type Banner = { id: number; what: 'agreed' | 'cage' | 'fine' | Line }

export type Evening = {
  tab: Tab
  view: View
  step: Step
  connecting: boolean
  feature: FeatureId | null
  in: boolean
  teams: Teams | null
  sets: SetPick[]
  numbers: Numbers
  /** Pairs that have played tonight: won and played together. */
  pairs: Record<string, Tally>
  done: Result | null
  told: boolean
  /** How much of the chat about it has arrived. */
  said: number
  foe: Name
  together: boolean
  server: Server
  joined: Server
  /** False once somebody has tapped Maya's phone. */
  nudge: boolean
  round: number
  count: number
  room: boolean
  notes: Note[]
  banner: Banner | null
}
export type Action =
  | { type: 'tab'; tab: Tab }
  | { type: 'view'; view: View }
  | { type: 'open'; feature: FeatureId }
  | { type: 'in' }
  | { type: 'shy' }
  | { type: 'draw'; mate: Name }
  | { type: 'drawn' }
  | { type: 'play' }
  | { type: 'set'; set: number; side: 0 | 1 }
  | { type: 'done' }
  | { type: 'seen' }
  | { type: 'tell' }
  | { type: 'said' }
  | { type: 'again' }
  | { type: 'foe'; foe: Name }
  | { type: 'together'; together: boolean }
  | { type: 'connect'; server?: Server }
  | { type: 'joined' }
  | { type: 'touched' }
  | { type: 'line'; line: Line }
  | { type: 'room'; open: boolean }
  | { type: 'answer'; right: boolean }
  | { type: 'fine' }
  | { type: 'heard'; line: Line }
  | { type: 'hush'; id: number }
  | { type: 'drop'; id: number }
  | { type: 'settle' }

export const MATES: Name[] = ['finn', 'jay', 'zoe']
const key = (pair: readonly Name[]) => [...pair].sort().join('-')
export const pairRecord = (e: Evening, pair: Pair): Tally => e.pairs[key(pair)] ?? partners(...pair)
export const rankOf = (n: Numbers) => standings(n.record).indexOf('maya') + 1

const maya = TABLE.find((row) => row.id === idOf('maya'))!
const start: Numbers = { record: RECORD, against: VERSUS.maya, streak: maya.streak }
const first: SetPick[] = [
  { side: 0, i: 3 },
  { side: 1, i: 4 },
  { side: 0, i: 5 },
]

export const fresh = (last?: Evening): Evening => ({
  tab: 'home',
  view: 'table',
  step: 'home',
  connecting: false,
  feature: null,
  in: false,
  teams: null,
  sets: first,
  numbers: start,
  pairs: {},
  done: null,
  told: false,
  said: 0,
  foe: 'finn',
  together: false,
  server: last?.server ?? 'cloud',
  joined: last?.joined ?? 'cloud',
  nudge: !last,
  round: (last?.round ?? 0) + 1,
  count: (last?.count ?? 0) + 1,
  room: false,
  notes: [{ id: last?.count ?? 0, news: { kind: 'three' } }],
  banner: null,
})

function finish(e: Evening): Evening {
  const [us, them] = e.teams!
  const sets = settled(e.sets) ? e.sets.slice(0, 2) : e.sets
  const won = sets.filter((s) => s.side === 0).length * 2 > sets.length
  const before = e.numbers
  const record = { ...before.record }
  const against = { ...before.against }
  const pairs = { ...e.pairs }
  for (const [pair, took] of [
    [us, won],
    [them, !won],
  ] as const) {
    const up = took ? 1 : 0
    for (const n of pair) record[n] = [record[n][0] + up, record[n][1] + 1]
    const [w, played] = pairRecord(e, pair)
    pairs[key(pair)] = [w + up, played + 1]
  }
  for (const n of them) {
    const [mine, theirs] = against[n]
    against[n] = won ? [mine + 1, theirs] : [mine, theirs + 1]
  }
  const numbers = { record, against, streak: won ? before.streak + 1 : 0 }
  const rival = them.includes('finn') ? 'finn' : them.includes('jay') ? 'jay' : them[0]
  const done: Result = {
    won,
    sets: sets.map(scoreOf),
    before,
    rankBefore: rankOf(before),
    rank: rankOf(numbers),
    rival,
  }
  return tell(
    { ...e, step: 'moments', numbers, pairs, done, told: false, said: 0 },
    { kind: 'score', sets: done.sets, answered: false },
  )
}

/** One in the open chat, the last three on the lock screen. */
function tell(e: Evening, news: News): Evening {
  const notes = [{ id: e.count, news }, ...e.notes].slice(0, e.room ? 1 : 3)
  return { ...e, notes, count: e.count + 1 }
}
const pop = (e: Evening, what: Banner['what']): Evening => ({
  ...e,
  banner: { id: e.count, what },
  count: e.count + 1,
})
const answered = (notes: Note[]) =>
  notes.map((n) => (n.news.kind === 'score' ? { ...n, news: { ...n.news, answered: true } } : n))
/** Where a sequence ends up if nobody waits for it. */
const calm = (step: Step): Step => (step === 'draw' ? 'ready' : step === 'moments' ? 'summary' : step)

export function reduce(e: Evening, a: Action): Evening {
  switch (a.type) {
    case 'tab':
      return { ...e, tab: a.tab, feature: null, connecting: false, step: calm(e.step) }
    case 'open':
      return {
        ...e,
        tab: TAB_OF[a.feature] ?? 'matches',
        // The Cup is its own tab. Everything else opens on top of one.
        feature: a.feature === 'cup' ? null : a.feature,
        connecting: false,
        step: calm(e.step),
        banner: a.feature === 'chat' ? null : e.banner,
      }
    case 'in':
      return e.in ? e : tell({ ...e, in: true }, { kind: 'in' })
    case 'shy':
      return tell(e, { kind: 'shy' })
    case 'draw':
      return {
        ...e,
        step: 'draw',
        teams: [['maya', a.mate], MATES.filter((n) => n !== a.mate) as Pair],
      }
    case 'drawn': {
      if (e.step !== 'draw') return e
      const team = e.teams!.find((t) => t.includes('finn'))!
      return tell({ ...e, step: 'ready' }, { kind: 'teams', mate: team.find((n) => n !== 'finn')! })
    }
    case 'play':
      return { ...e, step: 'score', sets: first }
    case 'set':
      return {
        ...e,
        sets: e.sets.map((s, k) => {
          if (k !== a.set) return s
          return s.side === a.side ? { ...s, i: (s.i + 1) % SCORES.length } : { side: a.side, i: s.i }
        }),
      }
    case 'done':
      return e.step === 'score' ? finish(e) : e
    case 'seen':
      return { ...e, step: calm(e.step) }
    case 'tell':
      return { ...e, told: true }
    case 'said':
      return { ...e, said: e.said + 1 }
    case 'again':
      return fresh(e)
    case 'view':
      return { ...e, view: a.view }
    case 'foe':
      return { ...e, foe: a.foe, tab: 'stats', view: 'rivals', feature: null, step: calm(e.step) }
    case 'together':
      return { ...e, together: a.together }
    case 'connect':
      return {
        ...e,
        connecting: true,
        feature: null,
        tab: 'home',
        server: a.server ?? e.server,
        nudge: false,
        step: calm(e.step),
      }
    case 'joined':
      return { ...e, joined: e.server }
    case 'touched':
      return e.nudge ? { ...e, nudge: false } : e
    case 'line':
      return a.line.by === 'finn' || e.room ? e : tell(e, { kind: 'line', line: a.line })
    case 'room':
      return { ...e, room: a.open, notes: [] }
    case 'answer':
      return pop({ ...e, notes: answered(e.notes) }, a.right ? 'agreed' : 'cage')
    case 'fine':
      return pop(e, 'fine')
    case 'heard':
      return e.feature === 'chat' ? e : pop(e, a.line)
    case 'hush':
      return e.banner?.id === a.id ? { ...e, banner: null } : e
    case 'drop':
      return { ...e, notes: e.notes.filter((n) => n.id !== a.id) }
    case 'settle':
      return e.step === 'draw' ? reduce(e, { type: 'drawn' }) : { ...e, step: calm(e.step) }
  }
}
