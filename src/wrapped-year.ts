import { quantity, wordsFor } from './quantities'
export { wordsFor } from './quantities'
import { highlights, type Chapter } from '../shared/highlights'
import { type Game, type Group, type ID, counts, history, pretty, player } from './display'
import { type Badge } from '../shared/badges'
import { record, outcome, tips } from '../shared/stats'
import { avatarTint } from './design'
import { locale, tr } from './language'

export type Who = (id: ID) => string
export type Fact = Chapter & {
  key:
    | 'matches'
    | 'rate'
    | 'wins'
    | 'streak'
    | 'pair'
    | 'back'
    | 'rivals'
    | 'long'
    | 'guess'
    | 'hours'
    | 'badges'
    | 'cup'
  amount: string
  sky: string
  inverse?: boolean
  heading: string
  detail: string
  short: string
  credit?: string
  total: number
  game?: Game
  tiles?: string[]
  medals?: Badge[]
  ticks?: number[]
}
export function periodLabel(period: string, full = true) {
  return period.length === 4
    ? period
    : new Date(period + '-01T12:00Z').toLocaleDateString(locale(), {
        timeZone: 'UTC',
        month: 'long',
        ...(full ? { year: 'numeric' } : {}),
      })
}
function count(n: number) {
  return n.toLocaleString(locale())
}
const tokens = (name: string) => 'var(--pr-c-' + name + ')'
const teams = (x: string[]) => x.join(' & ')
export function edition(g: Group, period: string, now: number, me?: ID) {
  const chapters = highlights(g, period, me, now)
  const pool = history(g, now).filter((m) => m.starts <= now && m.day.startsWith(period + '-'))
  const games = me ? pool.filter((m) => m.slots.includes(me)) : pool
  const people = [...new Set(chapters.flatMap((c) => c.people))]
  return { chapters, games, pool, period, me, people }
}
export type Book = ReturnType<typeof edition>

// Read the same ordered chapters as the private clients. Only the stage,
// units and captions vary. Re-render with aliases before making an image.
export function facts(g: Group, book: Book, who: Who, badges: Badge[], owners: number[]): Fact[] {
  const { games, chapters, me, pool, period } = book
  const person = (id: ID) => {
    const p = player(g, id)
    return avatarTint(p?.colour ?? p?.avatar)
  }
  return chapters.map<Fact>((c) => {
    const ids = c.people,
      [a, b] = ids,
      n = Number(c.figure),
      k = Number.isFinite(n) ? n : 0
    const [x, y, z] = c.values
    const f = { ...c, amount: k ? count(k) : c.figure, total: k }
    switch (c.title) {
      case 'Squad matches':
      case 'Your matches':
        return {
          ...f,
          key: 'matches',
          sky: tokens('court'),
          inverse: true,
          heading: k === 1 ? tr('match.') : tr('matches.'),
          detail: tr(
            x === 1
              ? y === 1
                ? '{0} set and {1} game. Everybody remembers them differently.'
                : '{0} set and {1} games. Everybody remembers them differently.'
              : y === 1
                ? '{0} sets and {1} game. Everybody remembers them differently.'
                : '{0} sets and {1} games. Everybody remembers them differently.',
            count(x),
            count(y),
          ),
          short: k === 1 ? tr('1 match') : quantity('{0} matches', k),
        }
      case 'Win rate': {
        const pct = parseInt(c.figure)
        const tiles = games.map((m) => outcome(m, a)).reverse()
        return {
          ...f,
          key: 'rate',
          sky: person(a),
          total: pct,
          tiles,
          heading:
            x > 0 && y === 0 && z === 0
              ? tr('Every single one.')
              : x > y + z
                ? tr('You won most of them.')
                : x
                  ? tr('You won some of them.')
                  : tr('Win rate'),
          detail:
            z || x === 1 || y === 1
              ? tr('Wins {0} · Losses {1} · Draws {2}', x, y, z)
              : tr('{0} won, {1} lost, in order.', x, y),
          short: tr('Won {0}%', pct),
        }
      }
      case 'Most wins': {
        const list = teams(ids.map(who))
        const total = ids.length === 1 ? record(games, a).total : 0
        return {
          ...f,
          key: 'wins',
          sky: person(a),
          heading: tr(k === 1 ? 'win for {0}.' : 'wins for {0}.', list),
          detail:
            ids.length > 2
              ? tr('Joint leaders · {0} players', ids.length)
              : ids.length === 2
                ? tr('Level at the top. Neither will let it go.')
                : total === 1
                  ? tr('More than anybody, from one match. They know.')
                  : tr('More than anybody, from {0} matches. They know.', total),
          short: quantity('{0}, {1} wins', list, k),
        }
      }
      case 'Longest hot streak': {
        const live = ids.some((id) => record(games, id).streak === n)
        return {
          ...f,
          key: 'streak',
          sky: tokens('sky-orange'),
          heading: tr('in a row.'),
          detail: me
            ? live
              ? tr('Your longest run, and it isn’t over.')
              : tr('Your longest run. It felt longer.')
            : live
              ? tr('{0} in a row', k) + ' · ' + teams(ids.map(who))
              : tr('{0}’s run. Nobody mentioned it until it ended.', teams(ids.map(who))),
          short: quantity('{0} wins in a row', k),
        }
      }
      case 'Power pair': {
        const pair = record(games, a, b)
        const tie = ids.length > 2 || c.note === '{0} pairs tied on wins'
        return {
          ...f,
          key: 'pair',
          sky: tokens('pair-green'),
          heading: tr(k === 1 ? 'win as a pair.' : 'wins as a pair.'),
          ticks: tie ? [] : [k, pair.losses],
          detail: tie
            ? tr('{0} pairs tied on wins', x)
            : me
              ? tr(
                  'You and {0}, from {1} together. Don’t tell the others.',
                  who(a === me ? b : a),
                  pair.total,
                )
              : tr('{0} and {1}, from {2} together. The most of any pair.', who(a), who(b), pair.total),
          short: tie
            ? tr('{0} pairs tied on wins', x)
            : quantity('{0} & {1}, {2} wins', who(a), who(b), k),
        }
      }
      case 'Comeback wins': {
        const turns = games.flatMap((m, i) => {
          const result = counts(m.score!),
            [u, v] = m.score!.sets[0]
          if (
            result.winner < 0 ||
            u === v ||
            (u > v ? 0 : 1) === result.winner ||
            (me && outcome(m, me) !== 'W')
          )
            return []
          return [me ?? m.slots[2 * result.winner + (i % 2)]]
        })
        const best = me ? [] : ids.filter((id) => record(games, id).comebacks === x)
        return {
          ...f,
          key: 'back',
          sky: tokens('night'),
          inverse: true,
          heading: k === 1 ? tr('comeback.') : tr('comebacks.'),
          tiles: turns,
          detail: me
            ? tr('A set down, and you won anyway.')
            : best.length === 1
              ? tr('A set down, and won. {0} was in {1} of them.', who(best[0]), x)
              : tr('A set down, and won anyway.'),
          short: quantity('{0} comebacks', k),
        }
      }
      case 'Frequent opponents': {
        const scores = c.figure.split('–').map(Number)
        return {
          ...f,
          key: 'rivals',
          sky: tokens('pink'),
          heading: me ? tr('You and {0}.', who(b)) : tr('{0} v {1}.', who(a), who(b)),
          ticks: scores,
          detail:
            z > 1
              ? tr('Meetings {0} · Draws {1}', x, y) + ' · ' + tr('{0} pairs share the lead.', z)
              : y || z !== 1
                ? tr('Meetings {0} · Draws {1}', x, y)
                : me
                  ? tr('Nobody was across the net more. {0} times.', x)
                  : tr('They met {0} times. More than anybody.', x),
          short: who(a) + ' ' + c.figure + ' ' + who(b),
        }
      }
      case 'Most games in a match': {
        const last = games.find((m) => {
          const [a, b] = counts(m.score!).games
          return a + b === k
        })
        return {
          ...f,
          key: 'long',
          game: last,
          sky: tokens('violet'),
          inverse: true,
          heading: tr(k === 1 ? 'game. One match.' : 'games. One match.'),
          detail: !last
            ? tr(c.note, ...c.values)
            : x > 1
              ? tr(
                  '{0} of them went that long. This was the last, on {1}.',
                  wordsFor(x),
                  pretty(last.day),
                )
              : tr('{0}. Nobody left early.', pretty(last.day)),
          short: quantity('{0} games in a match', k),
        }
      }
      case 'Prediction points': {
        if (ids.length > 1) {
          const credit = teams(ids.map(who))
          const group = ids.length > 3 ? tr('Joint leaders · {0} players', ids.length) : credit
          return {
            ...f,
            key: 'guess',
            sky: tokens('lime'),
            heading: tr('points for guessing.'),
            detail: tr('{0} shared the lead.', ids.length),
            credit,
            short: quantity('{0}, {1} prediction points', group, k),
          }
        }
        const total =
          tips(
            g.players.filter((p) => p.id === a),
            pool,
          )[0]?.total ?? 0
        return {
          ...f,
          key: 'guess',
          sky: tokens('lime'),
          heading: me
            ? tr(k === 1 ? 'point for guessing.' : 'points for guessing.')
            : tr(k === 1 ? 'point. {0} knew.' : 'points. {0} knew.', teams(ids.map(who))),
          ticks: [total, x, y],
          detail: quantity('{0} right from {1} calls, and {2} of them exact.', x, total, y),
          short: quantity('{0}, {1} prediction points', teams(ids.map(who)), k),
        }
      }
      case 'Time on court': {
        const minutes = games.reduce((s, m) => s + m.minutes, 0),
          hours = minutes / 60
        const amount =
          minutes % 60 === 30
            ? (minutes > 30 ? count(Math.floor(hours)) : '') + '½'
            : Number.isInteger(hours)
              ? count(hours)
              : c.figure
        return {
          ...f,
          total: hours,
          amount,
          key: 'hours',
          sky: tokens('booked-amber'),
          heading:
            minutes % 30 === 0
              ? tr(hours === 1 ? 'hour booked.' : 'hours booked.')
              : tr('Time on court'),
          detail:
            hours === 144
              ? tr('Six whole days. You could have learnt the piano.')
              : tr('Booked, not measured. Nobody timed the chatting.'),
          short:
            minutes % 30 === 0
              ? quantity('{0} hours booked', amount)
              : c.figure + ' · ' + tr('Time on court'),
        }
      }
      case 'New badges': {
        const medals = badges
          .filter((t) => t.day?.startsWith(period + '-'))
          .sort((a, b) => owners[a.art] - owners[b.art])
        const list = medals.slice(0, 3).map((b) => tr(b.title))
        return {
          ...f,
          key: 'badges',
          medals,
          sky: tokens('lilac'),
          heading: k === 1 ? tr('new badge.') : tr('new badges.'),
          detail:
            list.length === 3 && k > 3
              ? tr('{0}, {1}, {2} and the rest.', ...list)
              : list.join(', ') + '.',
          short: quantity('{0} new badges', k),
        }
      }
      default:
        return {
          ...f,
          key: 'cup',
          sky: tokens('night'),
          inverse: true,
          heading: k === 1 ? (me ? tr('Cup. Yours.') : tr('Cup finished.')) : tr('Cups finished.'),
          detail: [!me && k === 1 ? teams(ids.map(who)) : '', tr(c.note, ...c.values)]
            .filter(Boolean)
            .join(' · '),
          short: k === 1 ? tr('One Cup') : tr('{0} Cups', k),
        }
    }
  })
}
