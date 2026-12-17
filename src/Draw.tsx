import { type RecordOfDraw, name } from '../shared/model.js'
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
  const { g, quiet, sound, pref, go } = useClub()
  const teams = r.kind === 'shuffle' || r.kind === 'manual'
  return (
    <Theatre
      g={g}
      plan={{ ...r, teams }}
      offset={offset}
      limited={quiet}
      sound={sound}
      setSound={(v) => pref('sound', v)}
      close={close}
      next={() => {
        close()
        go('match/' + r.game)
      }}
      nextText="View match"
      byline={
        'Locked by ' +
        name(g, r.actor) +
        ' · ' +
        new Date(r.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
      }
    />
  )
}
