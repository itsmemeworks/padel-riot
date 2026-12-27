import { booking, ids, localTime, requireOK, shift, type Group } from './model.js'
import { change } from './play.js'

// The quick starts are examples inside the local Thursday Club. They have no
// wire action. Leave the unpicked Thursday match alone so the player can still
// answer it. A second tap always replays the original four and their receipt.
export type DemoStart = 'rest' | 'teams' | 'score'
export function practiceGame(g: Group, me: string, kind: DemoStart, at: number) {
  const roster = ids(g)
  const number = kind === 'rest' ? 5 : 4
  requireOK(
    g.id === 'sample' && roster.includes(me),
    'This is a preview. Start a squad for live changes.',
  )
  requireOK(roster.length >= number, 'Five of you, four places')
  if (kind === 'score') {
    const ready = g.games.find(
      (m) => !m.cancelled && m.starts <= at && m.paired && m.slots.includes(me) && !m.score,
    )
    if (ready) return { game: ready.id, saved: true }
  }
  const id = 'practice-' + kind + (kind === 'score' ? '-' + me : '')
  const old = g.games.find((m) => m.id === id)
  if (old) {
    requireOK(!old.cancelled, 'This match is no longer available.')
    return {
      game: id,
      draw: old.records.find((r) => r.kind === (kind === 'rest' ? 'lottery' : 'shuffle')),
      saved: true,
    }
  }
  const timeZone = g.settings.timeZone
  const today = localTime(at, timeZone).day
  const offset = kind === 'teams' ? 8 : kind === 'rest' ? 9 : -(4 + roster.indexOf(me))
  const m = booking(
    id,
    {
      timeZone,
      day: shift(today, offset),
      time: kind === 'score' ? '15:30' : '19:00',
      minutes: 90,
      link: '',
      venue: g.settings.venue,
      court: 'Court 2',
    },
    me,
  )
  const fourOrFive = [me, ...roster.filter((id) => id !== me)].slice(0, number)
  m.answers = Object.fromEntries(roster.map((id) => [id, fourOrFive.includes(id)]))
  g.games.unshift(m)
  // Use the same permission, eligibility and locked-pick rules as a real game.
  // Callers only retain this new sample after both actions succeed.
  const pickAt = kind === 'score' ? m.starts - 3600000 : at
  const pick = change(
    g,
    me,
    { type: 'lock', game: id, mode: kind === 'rest' ? 'lottery' : 'rotation', friendly: true },
    pickAt,
  )
  const split = kind === 'rest' ? pick : change(g, me, { type: 'pair', game: id }, pickAt)
  return { game: id, draw: kind === 'score' ? undefined : split.draw, saved: false }
}
