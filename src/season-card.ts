import { type Cup, type Group, player } from './display'
import { language, tr } from './language'
import { type SeasonDesk } from '../shared/cup-desk'
import { type Honour } from '../shared/cup-race'
import { face, type Face } from './cards'
export function cupAnnouncement(title: string) {
  if (/^Season \d+$/i.test(title)) return tr('{0} goes to…', title)
  return tr('The {0} goes to…', language() === 'en' ? title.replace(/^the /i, '') : title)
}

export function seasonCard(
  g: Group,
  c: Cup,
  desk: SeasonDesk,
  personal: boolean,
  tall: boolean,
  award?: Honour,
) {
  const champ = desk.played === desk.total && !c.endedEarly
  const stage = award
    ? tr('Season awards')
    : c.endedEarly
      ? tr('Nobody won this one.')
      : champ
        ? tr('Final')
        : tr('After {0} of {1}', desk.played, desk.total)
  const listed = award ? desk.rows.filter((r) => award.players.includes(r.id)) : desk.rows
  const rows = listed.slice(0, tall ? listed.length : 5).map((r, i) => {
    const person: Face = personal
      ? face(player(g, r.id))
      : { name: tr('Player {0}', i + 1), number: i + 1 }
    return { person, points: r.points, played: r.total, place: r.place ?? '–' }
  })
  const first = rows[0]
  const delta = first?.points - (rows[1]?.points ?? first.points)
  const title = award
    ? tr(award.title)
    : c.endedEarly
      ? tr('The table')
      : champ
        ? desk.rows.filter((r) => r.place === 1).length > 1
          ? tr('Joint champions')
          : tr('{0} takes it.', first.person.name)
        : delta
          ? tr('{0} leads by {1}.', first.person.name, delta)
          : tr('Level at the top.')
  const line = award ? tr(award.metric, award.value, award.extra ?? '') : ''
  // Only the chosen presentation data reaches either export. No group, Cup
  // title, original ID, booking, private note or route is part of this model.
  const text = [
    stage,
    title,
    ...(line ? [line] : []),
    ...rows.map((r) =>
      award ? r.person.name : tr('{0}. {1} · {2} pts', r.place, r.person.name, r.points),
    ),
  ].join('\n')
  return { stage, title, rows, text, line, spoon: award?.kind === 'spoon' }
}
export type SeasonCard = ReturnType<typeof seasonCard>
