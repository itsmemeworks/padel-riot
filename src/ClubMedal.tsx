import {
  HeartPulse,
  type LucideIcon,
  Activity,
  Armchair,
  ArrowLeftRight,
  Brain,
  ChefHat,
  Copy,
  Croissant,
  Crown,
  Eye,
  Glasses,
  Heart,
  Luggage,
  MailX,
  Moon,
  Mountain,
  Orbit,
  Repeat,
  RotateCcw,
  Route,
  Ship,
  Skull,
  Snowflake,
  Sparkles,
  Sun,
  Target,
  Timer,
  Trophy,
  Undo2,
  Users,
  VenetianMask,
  Volume2,
  Zap,
} from 'lucide-react'
import { useMemo } from 'react'
import { seasonTargets } from '../shared/stats'
import { catalogue, badgeId, type Badge } from '../shared/badges'
import { confirmed, type Group } from './display'
import { useClub } from './context'
import { tr } from './language'
import './club-medal.css'

// Visual assets from the seven family plates. The key, title, rule and target
// come from the shared catalogue so old URLs keep their original meanings.
const plates = {
  'Court life':
    'M22 4h56a16 16 0 0 1 16 16v60a16 16 0 0 1-16 16H22A16 16 0 0 1 6 80V20A16 16 0 0 1 22 4z',
  'Under pressure':
    'M50 2l11 11 15-6 5 15 16 3-3 16 8 13-12 11 2 16-16 3-6 15-15-5-13 9-11-12-16 1-2-16-14-8 7-15-7-14 14-8 2-16 16 1z',
  Streaks:
    'M43.5 6.5a10 10 0 0 1 13 0L92 37a10 10 0 0 1 3 10L83.5 88a10 10 0 0 1-9.6 7.5H26.1A10 10 0 0 1 16.5 88L5 47a10 10 0 0 1 3-10z',
  Predictions: 'M50 3a47 47 0 1 1 0 94a47 47 0 1 1 0-94z',
  Partners:
    'M34 10a40 40 0 0 1 16 3.4A40 40 0 0 1 66 10a32 40 0 0 1 0 80a40 40 0 0 1-16-3.4A40 40 0 0 1 34 90a32 40 0 0 1 0-80z',
  Scorelines:
    'M14 10h72a10 10 0 0 1 10 10v20a10 10 0 0 0 0 20v20a10 10 0 0 1-10 10H14A10 10 0 0 1 4 80V60a10 10 0 0 0 0-20V20a10 10 0 0 1 10-10z',
  Rivalries: 'M50 3 91 15v35c0 25-17 39-41 47C26 89 9 75 9 50V15z',
}
const symbols: Record<string, string | LucideIcon> = {
  'played-1': '1',
  'won-1': Trophy,
  'comebacks-1': Undo2,
  'winsRun-3': '3',
  'played-10': '10',
  'exact-1': Eye,
  'mateWins-3': '3',
  'bagels-1': '6–0',
  'weekends-5': 'SAT',
  'ties-5': '7–6',
  'nights-10': Moon,
  'duo-10': '10',
  'sweeps-10': '2–0',
  'exact-3': '3',
  'cups-1': Crown,
  'winsRun-6': '6',
  'nemesis-15': '15',
  'deciders-10': '10',
  'sets-100': '100',
  'played-50': '50',
  'hours-100': '100h',
  'won-100': '100',
  'mornings-3': Sun,
  'won-25': '25',
  'played-100': Armchair,
  'sevens-1': '7–5',
  'sweeps-5': '5',
  'games-250': '250',
  'mirror-1': Copy,
  'bagels-10': ChefHat,
  'marathon-34': '34',
  'double-1': Croissant,
  'games-1000': '1K',
  'setsRun-6': 'VI',
  'openersRun-5': Timer,
  'winsRun-5': '5',
  'sweepsRun-3': Zap,
  'tiesRun-3': Snowflake,
  'decidersRun-4': '4',
  'partnersRun-3': Repeat,
  'setsRun-12': Orbit,
  'winsRun-10': '10',
  'ties-3': '3',
  'super-1': '10',
  'stolen-1': VenetianMask,
  'finalTie-1': Activity,
  'twoTies-1': 'x2',
  'comebacks-10': '10',
  'extended-1': '11',
  'bakeryReturn-1': MailX,
  'mates-4': Users,
  'mateRepeat-4': Heart,
  'duo-5': '5',
  'duoRun-5': Brain,
  'mateSweeps-4': Sparkles,
  'mateDeciders-4': Ship,
  'mateBacks-4': Mountain,
  'mateBagels-4': '6–0',
  'mateFive-4': '5x5',
  'duo-20': '20',
  'rivals-4': Target,
  'bounce-1': Volume2,
  'turncoat-1': ArrowLeftRight,
  'revenge-1': RotateCcw,
  'rivalPairs-6': '6',
  'rivalSweeps-4': Luggage,
  'rivalBacks-4': Route,
  'rivalTies-4': Glasses,
  'nemesis-25': '25',
  'everyDraw-12': Skull,
}
export const families = Object.keys(plates) as (keyof typeof plates)[]
export const rarity = (holders: number) => (holders === 0 ? 4 : holders <= 2 ? 3 : holders <= 5 ? 2 : 1)
export const rareName = (k: number) =>
  k === 4
    ? tr('Nobody yet')
    : k === 3
      ? tr('One or two of you')
      : k === 2
        ? tr('A few of you')
        : tr('Most of you')
export function honours(g: Group, now: number, extra?: string) {
  const badges = seasonTargets(g, now)
  const byPlayer = new Map(
    g.players.filter((q) => !q.retired || q.id === extra).map((p) => [p.id, badges(p.id)]),
  )
  const byMatch = new Map(g.games.map((m) => [m.id, m.starts]))
  const owners = catalogue.map((_, i) =>
    [...byPlayer]
      .flatMap(([id, line]) =>
        line[i].earned ? [{ id, t: byMatch.get(line[i].game ?? '') ?? Infinity, day: line[i].day }] : [],
      )
      .filter((x) => !g.players.find((p) => p.id === x.id)?.retired)
      .sort((a, b) => a.t - b.t),
  )
  return { byPlayer, owners }
}
// Several views use the same immutable board. Keep at most one result per
// snapshot and let it go with that board on switch, correction or sign-out.
const shelves = new WeakMap<
  Group,
  { revision: number; reviews: number; extra?: string; data: ReturnType<typeof honours> }
>()
export function useHonours(id: string) {
  const { g, now, board } = useClub()
  // Refresh at the nearest automatic agreement, not every clock tick.
  const reviews = g.games.filter((m) => m.starts <= now && confirmed(m, now)).length
  const extra = g.players.some((p) => p.id === id && p.retired) ? id : undefined
  const revision = board.revision
  const shelf = useMemo(() => {
    const cached = shelves.get(g)
    if (cached && cached.revision === revision && cached.reviews === reviews && cached.extra === extra)
      return cached.data
    const data = honours(g, now, extra)
    shelves.set(g, { revision, reviews, extra, data })
    return data
  }, [g, revision, extra, reviews])
  return { ...shelf, badges: shelf.byPlayer.get(id) ?? [] }
}
function medalSymbol(index: number) {
  const spec = catalogue[index]
  return symbols[badgeId(spec)] ?? String(spec[1])
}
export function medalNumber(index: number) {
  const symbol = medalSymbol(index)
  return typeof symbol === 'string' ? symbol : ''
}
export function ClubMedal({
  index,
  progress,
  holders = 0,
  size = 62,
  pips = false,
}: {
  index: number
  progress?: number
  holders?: number
  size?: number
  pips?: boolean
}) {
  const spec = catalogue[index]
  if (!spec) return null
  const plate = plates[spec[2]]
  const Icon = medalSymbol(index)
  const loose = progress !== undefined
  const dots = rarity(holders)
  return (
    <span
      className="club-medal"
      aria-hidden="true"
      data-dots={dots}
      data-want={loose}
      style={{ width: size, height: size }}
    >
      <svg viewBox="-3 -3 106 106" className="medal-plate">
        {loose ? (
          <>
            <path
              d={plate}
              fill="var(--pr-raise)"
              stroke="var(--pr-on-panel-quiet)"
              strokeWidth="3"
              strokeDasharray="1 7"
              strokeLinecap="round"
            />
            {!!progress && (
              <path
                d={plate}
                stroke="var(--pr-c-lime)"
                strokeWidth="6"
                strokeLinecap="round"
                pathLength="100"
                fill="none"
                strokeDasharray={Math.max(0, Math.min(1, progress)) * 100 + ' 100'}
              />
            )}
          </>
        ) : (
          <>
            <path d={plate} fill="var(--metal)" stroke="currentColor" strokeWidth="5" />
            <path
              d={plate}
              transform="translate(11 11) scale(.78)"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              d={plate}
              transform="translate(12.5 12.5) scale(.75)"
              fill="var(--pr-c-white)"
              fillOpacity=".3"
            />
          </>
        )}
      </svg>
      {typeof Icon === 'string' ? (
        <b style={{ fontSize: size * (Icon.length > 3 ? 0.25 : Icon.length > 2 ? 0.3 : 0.4) }}>{Icon}</b>
      ) : (
        <Icon
          size={size * (['Partners', 'Scorelines'].includes(spec[2]) ? 0.36 : 0.4)}
          strokeWidth={2.5}
        />
      )}
      {pips && (
        <i className="medal-dots">
          {Array.from({ length: dots }, (_, i) => (
            <i key={i} />
          ))}
        </i>
      )}
    </span>
  )
}
export function Medal({
  goal,
  holders,
  size,
  pips,
}: {
  goal: Badge
  holders: number
  size?: number
  pips?: boolean
}) {
  return (
    <ClubMedal
      index={goal.art}
      holders={holders}
      progress={goal.earned ? undefined : goal.fraction}
      size={size}
      pips={pips}
    />
  )
}

/** A preview is separate from the earned and progress marks in the real gallery. */
export function FirstMedal({ pick }: { pick: number }) {
  const Mark = [Zap, Trophy, HeartPulse, Target][pick]
  const edge = pick % 2 ? plates.Rivalries : plates.Predictions
  return (
    <span className="first-medal" aria-hidden="true">
      <svg viewBox="0 0 100 100" className="first-rim">
        <path d={edge} fill="currentColor" />
        <path d={edge} transform="translate(5.5 5.5) scale(.89)" fill="var(--pr-c-lime)" />
        <path
          d={edge}
          transform="translate(12 12) scale(.76)"
          stroke="currentColor"
          strokeWidth="2.6"
          fill="none"
        />
      </svg>
      <Mark strokeWidth={2.4} />
    </span>
  )
}
