import { counts, upcoming, available, confirmed, type Game, type Group, type ID } from '../shared/model'
import {
  due,
  hasFour,
  localTime,
  type Board,
  type Poll,
  type AvailabilityPoll,
  type RequestInfo,
} from '../shared/model'
import { homeAvailability } from './first-night'
import { guidesFirstMatch } from './calendar-list'
import { openWindows } from '../shared/windows'
import { openPolls } from '../shared/schedule'
import { currentCup, lineup, needsLineup } from '../shared/rotation'
import { benchWatch, reserveTurn, pendingSwap } from '../shared/standby'
import type { Moment } from './court-layout'

export const needsAgreement = (m: Game, me: ID, now: number) =>
  !!(
    m.score &&
    !m.cancelled &&
    m.review &&
    !confirmed(m, now) &&
    m.slots.includes(me) &&
    !m.review.approved.includes(me) &&
    !m.review.change?.approved.includes(me)
  )

export const needsScore = (g: Group, m: Game, me: ID, now: number) =>
  !m.cancelled &&
  !m.score &&
  m.starts <= now &&
  ((m.paired && hasFour(m) && m.slots.includes(me)) || (me === g.owner && needsLineup(g, m, now)))
export function homeGame(g: Group, me: ID, now: number) {
  const agree = g.games.filter((m) => needsAgreement(m, me, now)).sort((a, b) => due(a) - due(b))[0]
  if (agree) return agree
  const nights = upcoming(g)
  return (
    nights.findLast((m) => needsScore(g, m, me, now)) ??
    nights.find((m) => m.starts + m.minutes * 60000 > now)
  )
}
export function nextGame(g: Group, now: number) {
  return upcoming(g).find((m) => m.starts + m.minutes * 60000 > now)
}
export function turn(m: Game, me: ID, now: number) {
  if (m.cancelled || m.score || m.slots.includes(me)) return
  const sub = pendingSwap(m, now)
  if (sub?.to === me) return { until: sub.at + 10 * 60000, swap: true }
  const offer = m.reserve && reserveTurn(m, now, me).current
  if (offer) return { until: offer.until, swap: false }
}
type Job = { key: string; priority: number; at: number; game?: Game } & (
  | { kind: 'reserve' | 'swap' | 'check' | 'play' | 'answer'; game: Game }
  | { kind: 'poll'; poll: Poll }
  | { kind: 'times'; times: AvailabilityPoll }
  | { kind: 'join'; request: RequestInfo }
  | { kind: 'backup' | 'access' | 'invite' }
)
export function nightJobs(board: Board, hero: Game | undefined, now: number) {
  const { group: g, me } = board
  const jobs: Job[] = []
  const urgent = (m: Game, kind: 'reserve' | 'swap' | 'check' | 'play', deadline: number) =>
    jobs.push({ kind, key: m.id, priority: 0, at: deadline, game: m })
  for (const m of g.games) {
    if (m.cancelled) continue
    const seat = turn(m, me, now)
    if (seat) {
      urgent(m, seat.swap ? 'swap' : 'reserve', seat.until)
      continue
    }
    if (hero === m) continue
    if (needsAgreement(m, me, now)) urgent(m, 'check', m.review?.change ? now : due(m))
    else if (needsScore(g, m, me, now)) urgent(m, 'play', m.starts + m.minutes * 60000)
    else if (!m.score && m.starts > now && m.answers[me] === undefined)
      jobs.push({ kind: 'answer', key: m.id, priority: 2, at: -m.starts, game: m })
  }
  if (g.owner === me)
    for (const request of board.pending)
      jobs.push({ kind: 'join', request, key: request.id, priority: 1, at: request.until })
  for (const poll of openPolls(g, now))
    if (poll.votes[me] === undefined)
      jobs.push({ kind: 'poll', key: poll.id, priority: 2, at: -poll.starts, poll })
  for (const times of openWindows(g, now))
    if (!times.votes[me])
      jobs.push({ kind: 'times', key: times.id, priority: 2, at: -Date.parse(times.from), times })
  if (g.id !== 'sample') {
    if (me === g.owner && board.recoveryReminder)
      jobs.push({ kind: 'backup', key: 'backup', priority: 3, at: 0 })
    if (me !== g.owner && !board.hasBackup)
      jobs.push({ kind: 'access', key: 'access', priority: 3, at: 0 })
  }
  return jobs.sort((a, b) => a.priority - b.priority || a.at - b.at)
}
export type NightJob = Job
export function gameStage(g: Group, m: Game, me: ID, now: number): Moment {
  if (m.score) {
    if (!confirmed(m, now)) return 'agree'
    const winner = counts(m.score).winner
    const lost = m.slots.includes(me) && winner >= 0 && Math.floor(m.slots.indexOf(me) / 2) !== winner
    return lost ? 'loss' : 'agree'
  }
  if (m.starts <= now || m.day === localTime(now, m.timeZone).day) return 'court'
  if (m.paired) return 'teams'
  if (!m.slots.length && available(g, m).length > (m.secondCourt ? 8 : 4)) return 'five'
  return 'replies'
}
export function stageFor(g: Group, path: string, me: ID, now: number): Moment {
  const [section, id] = path.split('/')
  switch (section) {
    case 'edit':
      return g.games.some((m) => m.id === id && m.cup && !m.cancelled) ? 'draw' : 'work'
    case 'rotation':
    case '': {
      const next = homeGame(g, me, now)
      if (next && needsLineup(g, next, now)) return 'find'
      if (!next && !section) {
        const question = homeAvailability(g, me, now)
        if (question) return question.yes.length >= 4 ? 'agree' : 'replies'
      }
      return next ? gameStage(g, next, me, now) : g.games.some((m) => !m.cancelled) ? 'find' : 'replies'
    }
    case 'match':
    case 'chat': {
      if (section === 'chat' && path.split('/')[2] === 'report') return 'work'
      const match = g.games.find((m) => m.id === id && !m.cancelled)
      if (section === 'match' && match) {
        const panel = path.split('/')[2]
        if (!panel && g.owner === me && needsLineup(g, match, now)) return 'find'
        if (panel === 'reserve' && !match.score) {
          if (pendingSwap(match, now)?.to === me) return 'court'
          if (match.swap?.confirmedBy && match.swap.to === me) return 'five'
          const watch = benchWatch(match, now, me, me === g.owner, g.settings.timeZone)
          if (!watch || watch.cutoff <= now) return 'work'
          if (
            watch.clock?.stop &&
            watch.clock.resume &&
            now >= watch.clock.stop &&
            now < watch.clock.resume
          )
            return 'court'
          if (watch.clock) return 'five'
          if (match.slots.includes('') && !match.waiting.length) return 'find'
          return 'teams'
        }
        if (
          panel === 'pick' &&
          !match.slots.length &&
          !match.secondCourt &&
          currentCup(g, now) &&
          available(g, match).length >= 4 &&
          lineup(g, match, false, false, now).reason
        )
          return 'draw'
        if (panel === 'call') return match.score && confirmed(match, now) ? 'agree' : 'teams'
        if (panel === 'ruling' && g.owner === me) return 'work'
        if (panel === 'score') return !match.score ? 'court' : confirmed(match, now) ? 'teams' : 'agree'
        if (panel === 'correct' && match.score && !confirmed(match, now)) return 'court'
      }
      if (
        section === 'match' &&
        ['pick', 'manual'].includes(path.split('/')[2]) &&
        match &&
        hasFour(match) &&
        !match.paired &&
        (match.by === me || g.owner === me || match.slots.includes(me))
      )
        return 'draw'
      return match ? gameStage(g, match, me, now) : 'work'
    }
    case 'squad':
      return ['safety', 'report', 'report-organiser'].includes(id) ? 'work' : 'five'
    case 'rematch':
      return 'replies'
    case 'book':
    case 'ask':
    case 'find':
      return 'find'
    case 'poll':
      return 'agree'
    case 'matches':
      return id !== 'results' && id !== 'review' && guidesFirstMatch(g, now, path) ? 'find' : 'work'
    case 'player':
      return 'draw'
    case 'stats':
      return ['teams', 'rivals'].includes(id)
        ? 'five'
        : ['pair', 'pairs'].includes(id)
          ? 'teams'
          : id === 'carry'
            ? 'find'
            : id === 'records'
              ? 'draw'
              : ['guess', 'picks', 'predictions'].includes(id)
                ? 'agree'
                : 'replies'
    case 'achievements':
      return 'draw'
    case 'wrapped':
      return 'find'
    case 'cups':
      if (path.split('/')[2] === 'share') return 'replies'
      return path.split('/')[2] === 'decisions' ? 'work' : 'draw'
    default:
      return 'work'
  }
}
