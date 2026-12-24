import { PlayerLink, PlayerNames } from './PlayerLink'
import { locale, tr, phrase } from './language'
import { useEffect, useState } from 'react'
import { Play, ShieldCheck } from 'lucide-react'
import { pretty, city, utcLabel, type Game, type RecordOfDraw, zone } from './display.js'
import { verifyRecords } from '../shared/rotation.js'
import { Page } from './Club'
import { useClub } from './context'
import { Stack, download } from './ui.js'
import { SwapLabel } from './Reserve'
import { roundOf } from '../shared/draw-options.js'

export const matchDate = (at: number, timeZone = zone) =>
  new Date(at).toLocaleString(locale(), { timeZone, dateStyle: 'medium', timeStyle: 'medium' }) +
  ' · ' +
  city(timeZone) +
  ' (' +
  utcLabel(at, timeZone) +
  ')'
type Kind = RecordOfDraw['kind']
const verbs = (): Record<Kind, string> => ({
  mix: tr('Social eight'),
  closer: tr('Close game'),
  manual: tr('Set the pairs'),
  shuffle: tr('Random team draw'),
  rotation: tr('Rotation'),
  lottery: tr('Random line-up'),
  replacement: tr('Replacement'),
  import: tr('Past result'),
})
export function DrawReason({ r }: { r?: RecordOfDraw }) {
  if (r?.mix) return <b className="hint">{phrase('Social eight · Game {0} of 14', roundOf(r.mix))}</b>
  if (!r?.basis) return null
  const { variety, samples, together } = r.basis
  return (
    <div className="stack hint draw-why">
      <strong>{variety ? tr('New partners first') : tr('Recent form and partner variety')}</strong>
      <small>
        {tr('Recent games')}
        {r.four.map((id, i) => (
          <span key={id}>
            {' '}
            · <PlayerLink id={id} /> {samples[i]}
          </span>
        ))}
      </small>
      <small>{phrase('Previous games together · A {0} · B {1}', together[0], together[1])}</small>
    </div>
  )
}
export function AuditTrail({ m }: { m: Game }) {
  const { g, demo, replay } = useClub()
  const [valid, set] = useState<boolean>()
  useEffect(() => {
    if (g.publicKey) void verifyRecords(m.records, g.publicKey).then(set)
  }, [m.records.length, g.id])
  return (
    <Page title={tr('Pick records')} subtitle={pretty(m.day) + ' · ' + m.venue}>
      <div className="stack narrow">
        <div className="hint">
          <ShieldCheck />
          {demo
            ? tr('Demo records are stored on this device and have no digital signatures.')
            : valid === undefined
              ? tr('Checking digital signatures…')
              : valid
                ? tr('Signatures match this squad’s key and each record links to the previous one.')
                : tr('Couldn’t verify this record. Check with your organiser.')}
        </div>
        {m.records.map((r) => (
          <section className="card stack" key={r.id}>
            <h2>{verbs()[r.kind]}</h2>
            <b>{phrase('{0} · {1}', <PlayerLink id={r.actor} />, matchDate(r.at, m.timeZone))}</b>
            <p>{phrase('Available · {0}', <PlayerNames ids={r.eligible} separator=", " />)}</p>
            <div className="flex">
              <Stack profiles g={g} list={r.four} />
              <b>
                {['manual', 'shuffle', 'import', 'mix', 'closer'].includes(r.kind) ? (
                  phrase(
                    '{0} vs {1}',
                    <PlayerNames ids={r.four.slice(0, 2)} />,
                    <PlayerNames ids={r.four.slice(2)} />,
                  )
                ) : (
                  <PlayerNames ids={r.four} separator=", " />
                )}
              </b>
            </div>
            {r.companion && (
              <small>
                {tr('Second court')} · <PlayerNames ids={r.companion.four} separator=", " />
              </small>
            )}
            {r.swap && <SwapLabel change={r.swap} />}
            <DrawReason r={r} />
            {r.queue.length > 0 && (
              <p>{phrase('Reserve order · {0}', <PlayerNames ids={r.queue} separator=", " />)}</p>
            )}
            {['lottery', 'shuffle', 'mix', 'closer'].includes(r.kind) && (
              <button className="btn soft" onClick={() => replay(r)}>
                <Play />
                {tr('Replay draw')}
              </button>
            )}
          </section>
        ))}
        <button
          className="btn soft"
          onClick={() =>
            download(
              JSON.stringify({ publicKey: g.publicKey, records: m.records }, null, 2),
              'pick-records.json',
              'application/json',
            )
          }
        >
          {tr('Download records')}
        </button>
        <small>
          {tr(
            'Signatures help detect changes to the saved picks. They don’t certify the server’s random number generator.',
          )}
        </small>
      </div>
    </Page>
  )
}
