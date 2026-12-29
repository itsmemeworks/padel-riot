import { useClub } from './context'
import { name, startLabel, pretty, type Poll } from './display'
import { homeAvailability } from './first-night'
import { NightCourt } from './NightCourt'
import { slotTitle } from './FindGame'
import { weekday } from './When'
import { YourTime } from './TimeZone'
import { tr } from './language'

export function questionTitle(p: Poll, can: number, me: string) {
  return can === 4
    ? tr('Four for {0}. Get a court.', weekday(p.day))
    : can > 4
      ? tr('{0} available', can)
      : can === 3
        ? tr('Three can. One to go.')
        : can === 2
          ? tr('Two can. Two to go.')
          : can === 1
            ? p.by === me && p.votes[me]
              ? tr('Asked. You make one.')
              : tr('One can. Three to go.')
            : tr('Who’s free?')
}

type Option = NonNullable<ReturnType<typeof homeAvailability>>
export function useQuestionCard(option?: Option) {
  const { g, me, go, admin } = useClub()
  if (!option) return
  const { vote, times, yes } = option
  const p = vote ?? times!.p
  const slot = times?.best[0]
  const detail = vote ? 'ask/detail/' + vote.id : 'find/' + p.id
  const ready = yes.length >= 4
  const canBook = ready && (p.by === me || admin)
  const book = vote ? 'poll/' + vote.id : detail + '/' + slot?.key
  const title = vote
    ? questionTitle(vote, yes.length, me)
    : slot && yes.length === 4
      ? tr('All four can do {0}.', weekday(slot.day))
      : slot
        ? tr('{0} available', yes.length)
        : tr('Which nights can you do?')
  const when = vote
    ? pretty(vote.day, true) + ' · ' + startLabel(vote)
    : slot
      ? slotTitle(slot)
      : name(g, p.by)
  return {
    id: p.id,
    title,
    detail: (
      <>
        {when} ·{' '}
        {title === tr('{0} available', yes.length)
          ? tr('No court booked yet')
          : tr('{0} available', yes.length)}
        {vote && <YourTime b={vote} />}
      </>
    ),
    picture: (
      <NightCourt
        moment={ready ? 'agree' : 'replies'}
        players={Array.from({ length: Math.max(4, yes.length) }, (_, i) => yes[i])}
        layout={yes.length > 4 ? 'net' : 'partners'}
        select={(person) => go('player/' + person.id)}
        turf="blue"
        scale={2.2}
      />
    ),
    actions: (
      <>
        {canBook && (
          <button type="button" className="btn tall primary" onClick={() => go(book)}>
            {tr('Book the court')}
          </button>
        )}
        <button
          type="button"
          className={'btn tall ' + (canBook ? 'soft' : 'primary')}
          onClick={() => go(detail)}
        >
          {p.votes[me] !== undefined
            ? tr('See everyone’s answers')
            : vote
              ? tr('Who’s free?')
              : tr('Pick your nights')}
        </button>
      </>
    ),
  }
}
