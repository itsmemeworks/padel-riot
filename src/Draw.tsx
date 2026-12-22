import { tr, phrase } from './language'
import { AdminMark } from './PlayerLink'
import { type RecordOfDraw, name, clockLabel, city } from './display.js'
import { useClub } from './context'
import { Theatre } from './Theatre'
export { enableSound, ping } from './sound'
export function Draw({
  record: r,
  offset,
  close,
}: {
  record: RecordOfDraw
  offset: number
  close: () => void
}) {
  const { g, quiet, sound, pref, go, voices } = useClub()
  const timeZone = g.games.find((m) => m.id === r.game)?.timeZone
  const teams = ['shuffle', 'manual', 'mix', 'closer'].includes(r.kind)
  return (
    <Theatre
      g={g}
      plan={{ ...r, teams }}
      offset={offset}
      limited={quiet}
      sound={sound}
      voice={(point) => voices.play(point === 'start' ? 'draw' : teams ? 'teams' : 'reserve', r.id)}
      setSound={(v) => pref('sound', v)}
      close={close}
      next={() => {
        close()
        go('match/' + r.game)
      }}
      nextText={tr('View match')}
      byline={
        <span>
          {phrase(
            'Locked by {0} · {1}',
            <button
              className="draw-organiser"
              type="button"
              onClick={() => {
                close()
                go('player/' + r.actor)
              }}
            >
              {name(g, r.actor)}
              <AdminMark id={r.actor} />
            </button>,
            clockLabel(r.at, timeZone) + ' · ' + city(timeZone),
          )}
        </span>
      }
    />
  )
}
