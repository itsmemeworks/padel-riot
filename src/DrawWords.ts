import { locale, tr } from './language'
import type { RecordOfDraw, Group } from './display'
import { name, names, history } from './display'
import { record } from '../shared/stats'
import { rotation } from '../shared/rotation'
import { teamAt, restAt, beatAt, type Roles } from './draw-clock'
export const word = (n: number) =>
  !locale().startsWith('en')
    ? String(n)
    : ([
        tr('No'),
        tr('One'),
        tr('Two'),
        tr('Three'),
        tr('Four'),
        tr('Five'),
        tr('Six'),
        tr('Seven'),
        tr('Eight'),
        tr('Nine'),
      ][n] ?? String(n))

// Read labels once per saved draw. Replays always use the saved order. Past
// rotation counts weren't signed, so never label today's streak as historic.
export function commentary(g: Group, r: RecordOfDraw, me: string, roles: Roles, live: boolean) {
  const m = g.games.find((x) => r.game === x.id)
  const who = (id: string) => name(g, id)
  const { ready, out, teams, bench } = roles
  const runs = new Map(
    (r.kind === 'rotation' && live && m ? rotation(g, m.starts) : []).map((x) => [x.id, x.run]),
  )
  const draw = r.kind === 'rotation'
  const headCount = teams
    ? tr('Four of you. Two sides.')
    : tr('{0} of you. {1} places.', word(roles.all.length), word(ready.length))
  const run = out.length === 1 ? runs.get(out[0]) : undefined
  const shared =
    teams && !bench
      ? record(
          history(g, r.at).filter((x) => x.id !== r.game),
          me,
          ready[1],
        )
      : undefined
  const finished = teams
    ? {
        title: bench
          ? tr('{0} and {1}. {2} and {3}.', who(ready[0]), who(ready[1]), who(ready[2]), who(ready[3]))
          : tr('You’re with {0}.', who(ready[1])),
        detail: bench
          ? out[0] === me
            ? tr('You’re first in reserve.')
            : tr('Four locked')
          : r.basis?.variety
            ? tr('The pairs who’ve played together least.')
            : r.kind === 'closer'
              ? tr('The closest game on form.')
              : shared?.total
                ? shared.wins === 1
                  ? tr('{0} win from {1} together.', 1, shared.total)
                  : tr('{0} wins from {1} together.', word(shared.wins), shared.total)
                : tr('Your first match together.'),
      }
    : {
        title: !out.length
          ? tr('Everyone’s in.')
          : out.length > 1
            ? out.length <= 3
              ? tr('{0} are up first next time.', names(g, out))
              : tr('{0} in reserve', out.length)
            : out[0] === me
              ? tr('You’re resting. Feet up.')
              : tr('{0}. Feet up.', who(out[0])),
        detail: !out.length
          ? ''
          : m?.cup
            ? tr('Cup places prioritise anyone who still needs a turn.')
            : !draw
              ? tr('Picked at random. Nobody chose it.')
              : run && run === Math.max(...roles.all.map((x) => runs.get(x) ?? 0))
                ? tr('{0} since a rest. That’s the most.', word(run))
                : tr('Fair turns'),
      }
  function line(t: number) {
    if (t >= roles.end) return finished
    if (beatAt(t))
      return {
        title: headCount,
        detail: teams
          ? ''
          : runs.size
            ? tr('The number is matches since a rest.')
            : m?.cup
              ? tr('Cup places prioritise anyone who still needs a turn.')
              : draw
                ? tr('Fair turns')
                : tr('Everyone has the same chance.'),
      }
    if (teams) {
      switch (teamAt(t)) {
        case 'row':
          return { title: tr('Who’s with who?'), detail: '' }
        case 'near':
          return {
            title: bench ? tr('{0}’s in.', who(ready[0])) : tr('You’re in.'),
            detail: tr('Now somebody for the other side'),
          }
        default:
          return {
            title: t >= 6280 ? tr('Wait for it.') : tr('{0} or {1}?', who(ready[1]), who(ready[3])),
            detail: bench ? tr('Who’s with {0}?', who(ready[0])) : tr('One of them’s yours'),
          }
      }
    }
    const safe = restAt(t, ready.length)
    const landed = ready[safe - 1],
      left = ready.length - safe
    if (t >= 5460) {
      const leftIn = roles.all
        .filter((id) => !ready.slice(0, safe).includes(id))
        .map((id) => (id === me ? tr('You') : who(id)))
      return {
        title: leftIn.length === 2 ? tr('{0} or {1}?', leftIn[0], leftIn[1]) : tr('One place left.'),
        detail: leftIn.length === 2 ? tr('One place left') : '',
      }
    }
    if (!safe)
      return {
        title: m?.cup
          ? tr('Cup places')
          : draw
            ? tr('Most since a rest sits down.')
            : tr('Pure luck, this one.'),
        detail: tr('{0} places', word(ready.length)),
      }
    const tally = runs.get(landed)
    return {
      title:
        ready.length > 4
          ? left === 1
            ? tr('One place left.')
            : tr('{0} places left.', word(left))
          : me === landed
            ? tr('You’re safe.')
            : tr('{0}’s safe.', who(landed)),
      detail:
        ready.length > 4
          ? tr('Two courts tonight')
          : tally !== undefined
            ? tr('{0} since a rest', word(tally))
            : left === 1
              ? tr('One place left')
              : tr('{0} places left', word(left)),
    }
  }
  return { runs, line }
}
