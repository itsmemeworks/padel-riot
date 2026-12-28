import { type Cup, type Group, player } from './display'
import { language, tr } from './language'
import { quantity } from './quantities'
import { type SeasonDesk } from '../shared/cup-desk'
import { type Honour } from '../shared/cup-race'
import { face, type Face } from './cards'
export function cupAnnouncement(title: string) {
  if (/^Season \d+$/i.test(title)) return tr('{0} goes to…', title)
  return tr('The {0} goes to…', language() === 'en' ? title.replace(/^the /i, '') : title)
}

export function awardWords(a: Honour, desk: SeasonDesk) {
  // Older hosts use the same metric keys for singular and plural scores.
  const exact =
    a.metric === '{0} pts · Game difference {1}' || a.metric === '+{0} pts in the second half'
      ? quantity(a.metric, a.value, a.extra ?? '')
      : a.metric === '{0} pts' && a.value === 1
        ? tr('1 pt')
        : tr(a.metric, a.value, a.extra ?? '')
  const full = desk.quota
  switch (a.kind) {
    case 'champion':
      return [
        tr(a.title),
        a.extra === full ? tr('Every match, a win. Annoying, really.') : tr('Cup champion'),
        exact,
      ]
    case 'second':
      return [tr(a.title), tr('So close.'), exact]
    case 'pair':
      return [
        a.title === 'Joint best pair' ? tr('Joint best pair') : tr('Best pair'),
        tr('Book them again.'),
        exact,
      ]
    case 'calls':
      return [tr(a.title), tr('Saw it coming.'), exact]
    case 'margin':
      return [tr(a.title), tr('Games up over the season.'), exact]
    case 'rise':
      return [tr(a.title), tr('Saved the best for later.'), exact]
    case 'bottle':
      return [tr(a.title), tr('It was looking good. Then it wasn’t.'), exact]
    case 'spoon':
      return [
        tr('The wooden spoon'),
        tr('Turned up for every one of them. That’s the hard part.'),
        tr(
          a.value === 1
            ? full === 1
              ? '{0} point, {1} match'
              : '{0} point, {1} matches'
            : full === 1
              ? '{0} points, {1} match'
              : '{0} points, {1} matches',
          a.value,
          full,
        ),
      ]
  }
}

export function seasonCard(
  g: Group,
  c: Cup,
  desk: SeasonDesk,
  personal: boolean,
  tall: boolean,
  award?: Honour,
) {
  function recipient(id: string, i: number): Face {
    return personal ? face(player(g, id)) : { name: tr('Player {0}', i + 1), number: i + 1 }
  }

  // The one-award card has its own measure and its own set of people.
  // A co-holder's place or points in the separate Cup table don't belong here.
  if (award) {
    const [title, , line] = awardWords(award, desk)
    const stage = tr('Season awards')
    const rows = award.players.map((id, i) => ({ person: recipient(id, i) }))
    const text = [stage, title, ...rows.map((r) => r.person.name), line].join('\n')
    return { kind: 'award' as const, award: award.kind, stage, title, rows, text, line }
  }

  const champ = desk.played === desk.total && !c.endedEarly
  const stage = c.endedEarly
    ? tr('Nobody won this one.')
    : champ
      ? tr('Final')
      : tr('After {0} of {1}', desk.played, desk.total)
  const rows = desk.rows.slice(0, tall ? desk.rows.length : 5).map((r, i) => ({
    person: recipient(r.id, i),
    points: r.points,
    played: r.total,
    place: r.place ?? '–',
  }))
  const first = rows[0]
  const delta = first?.points - (rows[1]?.points ?? first.points)
  const title = c.endedEarly
    ? tr('The table')
    : champ
      ? desk.rows.filter((r) => r.place === 1).length > 1
        ? tr('Joint champions')
        : tr('{0} takes it.', first.person.name)
      : delta
        ? tr('{0} leads by {1}.', first.person.name, delta)
        : tr('Level at the top.')
  // No group, Cup title, original ID, booking, private note or route.
  const text = [
    stage,
    title,
    ...rows.map((r) => quantity('{0}. {1} · {2} pts', r.place, r.person.name, r.points)),
  ].join('\n')
  return { kind: 'table' as const, stage, title, rows, text }
}
export type SeasonCard = ReturnType<typeof seasonCard>
