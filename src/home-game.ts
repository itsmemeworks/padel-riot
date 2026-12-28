import { confirmed, due, hasFour, upcoming, type Game, type Group, type ID } from '../shared/model'
import { needsLineup, side } from '../shared/rotation'
import { unopened } from './matchReveal'

// Use the same stage of the draw as the court above the comparison.
export function homeOpponents(m: Game, me: ID, now: number) {
  if (m.cancelled || unopened(m, me, now)) return new Set<ID>()
  if (!m.slots.length) {
    return new Set(Object.keys(m.answers).filter((id) => id !== me && m.answers[id]))
  }
  if (!m.slots.includes(me)) return new Set<ID>()
  return new Set(
    m.slots.filter((id) => id && id !== me && (!m.paired || side(m, id) !== side(m, me))),
  )
}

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

export const onCourt = (m: Game, now: number) =>
  !m.cancelled &&
  !m.score &&
  m.paired &&
  hasFour(m) &&
  m.starts <= now &&
  now < m.starts + m.minutes * 60000

// The first Home and the regular Home must agree about a pending vote.
// Leave other people's votes behind actions we can take ourselves.
export function homeGame(g: Group, me: ID, now: number) {
  const reviews = g.games
    .filter((m) => m.score && m.review && !m.cancelled && !confirmed(m, now) && m.slots.includes(me))
    .sort((a, b) => due(a) - due(b))
  const vote = reviews.find((m) => needsAgreement(m, me, now))
  if (vote) return vote
  const nights = upcoming(g)
  return (
    nights.findLast((m) => m.starts + m.minutes * 60000 <= now && needsScore(g, m, me, now)) ??
    nights.find((m) => onCourt(m, now) && m.slots.includes(me)) ??
    nights.find((m) => m.starts <= now && m.starts + m.minutes * 60000 > now) ??
    reviews.find((m) => m.review!.approved.length < m.slots.length || m.review!.change) ??
    nights.find((m) => m.starts > now)
  )
}
