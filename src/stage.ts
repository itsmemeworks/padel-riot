import { counts, upcoming, available, confirmed, type Game, type Group, type ID } from '../shared/model'
import type { Moment } from './court-layout'

export function nextGame(g: Group, now: number) {
  const nights = upcoming(g)
  return nights.find((m) => m.starts + m.minutes * 60000 >= now) ?? nights.at(-1)
}
export function gameStage(g: Group, m: Game, me: ID, now: number): Moment {
  if (m.score) {
    if (!confirmed(m, now)) return 'agree'
    const winner = counts(m.score).winner
    const lost = m.slots.includes(me) && winner >= 0 && Math.floor(m.slots.indexOf(me) / 2) !== winner
    return lost ? 'loss' : 'agree'
  }
  if (m.starts <= now) return 'court'
  if (m.paired) return 'teams'
  if (!m.slots.length && available(g, m).length > (m.secondCourt ? 8 : 4)) return 'five'
  return 'replies'
}
export function stageFor(g: Group, path: string, me: ID, now: number): Moment {
  const [section, id] = path.split('/')
  switch (section) {
    case '': {
      const next = nextGame(g, now)
      return next ? gameStage(g, next, me, now) : 'replies'
    }
    case 'match':
    case 'chat': {
      const match = g.games.find((m) => m.id === id && !m.cancelled)
      return match ? gameStage(g, match, me, now) : 'work'
    }
    case 'squad':
      return 'five'
    case 'ask':
    case 'find':
    case 'poll':
    case 'matches':
      return 'find'
    case 'stats':
      return id === 'predictions' ? 'teams' : 'replies'
    case 'achievements':
    case 'wrapped':
      return 'agree'
    case 'cups':
      return 'draw'
    default:
      return 'work'
  }
}
