import { quantity } from './quantities'
import { Scale, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { SeasonDesk } from '../shared/cup-desk'
import type { CupProjection } from '../shared/cup-race'
import { type ID, type Cup, type Game, name } from './display'
import { useClub } from './context'
import { tr, phrase, locale } from './language'
import { word } from './DrawWords'
import { weekday } from './When'
import { Stack } from './ui'
import { PlayerLink, PlayerNames } from './PlayerLink'
import { outLabel } from './SeasonBoard'

export function outlookTitle(
  c: Cup,
  desk: SeasonDesk,
  me: ID,
  forecast?: CupProjection,
  index?: number,
  next?: Game,
  standalone = false,
): [ReactNode, ReactNode] {
  const { rows, total, played, out, quota } = desk
  const mine = rows.find((r) => r.id === me),
    top = rows[0],
    left = quota - (mine?.total ?? 0)
  const field = rows.filter((r) => !out.includes(r.id))
  const winners = rows.filter((r) => r.place === 1).map((r) => r.id)
  const count = field.length
  const pts = mine && (mine.points === 1 ? tr('1 pt') : tr('{0} pts', mine.points))
  const leader = <PlayerLink id={top.id} />
  const chasing = mine ? top.points - mine.points : 0
  const tomorrow = next ? weekday(next.day) : undefined
  if (c.endedEarly)
    return [
      tr('Nobody won this one.'),
      [
        c.closed &&
          tr(
            'Closed on {0}.',
            new Date(c.closed).toLocaleDateString(locale(), {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            }),
          ),
        tr('Confirmed results still count in your stats.'),
      ]
        .filter(Boolean)
        .join(' '),
    ]
  if (forecast && index !== undefined) {
    const scene = forecast.scenarios[index]
    const target = forecast.teams.indexOf(me)
    const won = (target < 2 ? 0 : 2) === index
    const opponent = mine && field.filter((r) => r.id !== me && r.max >= mine.points)
    const head =
      target < 0
        ? tr('If it finished {0}', scene.score)
        : index === 1
          ? tr('A draw.')
          : won
            ? count === 2
              ? tr('Win, and it’s two left.')
              : tr('You win.')
            : tr('They win.')
    const words =
      scene.leaders.length > 1
        ? phrase('{0} share the lead.', <PlayerNames ids={scene.leaders} separator=", " />)
        : phrase('{0} leads on {1}.', leader, scene.points)
    if (forecast.final)
      return [
        head,
        <>
          {pts && <>{pts} · </>}
          {scene.leaders.length === 1
            ? phrase('{0} takes it.', leader)
            : phrase('{0} share the Cup!', <PlayerNames ids={scene.leaders} separator=", " />)}
        </>,
      ]
    if (target >= 0 && mine && opponent && !chasing && opponent.length === 2)
      return [
        head,
        phrase(
          'You finish on {0}. Only {1} and {2} can still reach that.',
          mine.points,
          <PlayerLink id={opponent[0].id} />,
          <PlayerLink id={opponent[1].id} />,
        ),
      ]
    return [
      head,
      <>
        {pts && <>{pts} · </>}
        {words}
        {scene.knocked.length > 0 && (
          <>
            {' '}
            · {tr('Out')} <PlayerNames ids={scene.knocked} separator=", " />
          </>
        )}
      </>,
    ]
  }
  if (standalone && forecast)
    return [
      forecast.teams.includes(me) ? tr('So what if you win?') : tr('What if?'),
      tr('Pick a result and watch the table move.'),
    ]
  if (!played)
    return [tr('Nought all round.'), tr('Whichever four lock next play the first match. Get in early.')]
  if (played === total) {
    const second = rows[1]
    if (winners.length > 1)
      return [
        phrase('{0} share the Cup!', <PlayerNames ids={winners} separator=", " />),
        tr('Level on points, sets and games, so they share it.'),
      ]
    return [
      second && top.points === second.points && top.setDiff - second.setDiff === 1
        ? phrase('{0}. By one set.', leader)
        : phrase('{0} takes it.', leader),
      <>
        {tr('{0} pts', top.points)} · {tr('Wins {0}', top.wins)}
      </>,
    ]
  }
  if (!mine) return [tr('The Cup'), tr('Anyone who joins later plays friendlies until the next Cup.')]
  if (!mine.total) return [tr('Your first Cup match.'), tr('Three points for a win, one for a draw.')]
  if (out.includes(me))
    return [
      tr('Out of the race'),
      mine.max < top.points
        ? tr('Out means it can’t be done, even winning every match left. We never guess.')
        : tr('Out with these teams'),
    ]
  if (left === 0)
    return [
      tr(
        mine.points === 1 ? '{0} point. Now you wait.' : '{0} points. Now you wait.',
        word(mine.points),
      ),
      tr('You’ve played all your matches.'),
    ]
  const headline =
    mine.place === 1
      ? winners.length > 1
        ? tr('Level at the top.')
        : left === 1
          ? tr('You’re top. One left.')
          : tr('You’re top.')
      : chasing
        ? tr(chasing === 1 ? '{0} point to catch up.' : '{0} points to catch up.', word(chasing))
        : mine.setDiff < top.setDiff
          ? tr('It comes down to sets.')
          : tr('It comes down to games.')
  if (mine.place === 1 && forecast && tomorrow && !forecast.sample && forecast.teams.includes(me)) {
    const win = forecast.scenarios[forecast.teams.indexOf(me) < 2 ? 0 : 2]
    const contenders = field.filter((r) => r.id !== me && !win.knocked.includes(r.id))
    if (contenders.length === 2)
      return [
        headline,
        phrase(
          'Win on {0} and only {1} and {2} can catch you.',
          tomorrow,
          <PlayerLink id={contenders[0].id} />,
          <PlayerLink id={contenders[1].id} />,
        ),
      ]
  }
  return [
    headline,
    <>
      {pts} · {left === 1 ? tr('One left.') : tr('{0} matches left', left)}
    </>,
  ]
}

export function OutcomePick({
  preview,
  current,
  pick,
}: {
  preview: CupProjection
  current?: number
  pick: (i?: number) => void
}) {
  const { me, g } = useClub()
  const { teams } = preview,
    side = teams.indexOf(me)
  return (
    <div className="season-if" role="group" aria-label={tr('What if?')}>
      {[0, 1, 2].map((i) => {
        const draw = i === 1
        const pair = draw ? [] : teams.slice(i, i + 2)
        const caption = draw
          ? tr('Draw')
          : side < 0
            ? i
              ? tr('B wins')
              : tr('A wins')
            : pair.includes(me)
              ? tr('You win')
              : tr('They win')
        return (
          <button
            type="button"
            key={i}
            aria-label={caption}
            title={draw ? caption : pair.map((p) => name(g, p)).join(' & ')}
            aria-pressed={current === i}
            onClick={() => pick(current === i ? undefined : i)}
          >
            {draw ? <Scale aria-hidden size={30} /> : <Stack g={g} list={pair} size={32} />}
            <b>{caption}</b>
          </button>
        )
      })}
    </div>
  )
}
export function ForecastLink({ root, next, example }: { root: string; next?: Game; example: boolean }) {
  const { go } = useClub()
  return (
    <button
      type="button"
      className="btn primary season-play"
      data-cup="whatif"
      onClick={() => go(root + '/whatif')}
    >
      {next && !example ? tr('See what {0} does', weekday(next.day)) : tr('What if?')}
      <ChevronRight size={18} aria-hidden />
    </button>
  )
}

export function CupRace({ desk, root }: { desk: SeasonDesk; root?: string }) {
  const { go, g } = useClub()
  const goal = desk.rows[0].points
  const max = Math.max(goal, 1, ...desk.rows.map((r) => r.max))
  return (
    <section className="night-panel season-race">
      {root && (
        <div className="season-board-label">
          <b>{tr('Who can still win it')}</b>
          <button className="season-line" onClick={() => go(root + '/race')}>
            {tr('More')}
          </button>
        </div>
      )}
      <div className="season-tracks">
        <span />
        <div className="season-goal">
          <small
            style={{
              [goal / max > 0.5 ? 'right' : 'left']:
                goal / max > 0.5 ? 100 - (100 * goal) / max + '%' : (100 * goal) / max + '%',
            }}
          >
            {tr('{0} to catch', goal)}
          </small>
        </div>
        <span />
        {desk.rows.map((r) => {
          const out = outLabel(r, desk)
          return (
            <div key={r.id} className="season-track" data-out={out ? true : undefined}>
              <PlayerLink id={r.id} showForm={false} />
              <div className="season-lane">
                <i
                  aria-hidden
                  style={{
                    left: (100 * r.points) / max + '%',
                    width: (100 * (r.max - r.points)) / max + '%',
                  }}
                />
                <i className="season-post" aria-hidden style={{ left: (100 * goal) / max + '%' }} />
                <div style={{ left: (100 * r.points) / max + '%' }}>
                  <PlayerLink id={r.id} size={32} faceOnly showForm={false} />
                </div>
                <span className="sr-only">
                  {quantity('{0}, {1} points, maximum {2}', name(g, r.id), r.points, r.max)}
                </span>
              </div>
              <b>{out || r.max}</b>
            </div>
          )
        })}
      </div>
    </section>
  )
}
