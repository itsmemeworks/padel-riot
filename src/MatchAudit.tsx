import { PlayerLink, PlayerNames } from './PlayerLink'
import { locale, tr, phrase } from './language'
import { Fragment, useEffect, useState } from 'react'
import { Play, ShieldCheck, Download, ArrowLeft } from 'lucide-react'
import { courtName, name, city, utcLabel, type Game, type RecordOfDraw, zone } from './display.js'
import { pairs, verifyRecords } from '../shared/rotation.js'
import { useWidth } from './useWidth'
import './ledger.css'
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
function canWatch(r: RecordOfDraw) {
  return (
    ['shuffle', 'closer', 'lottery', 'mix'].includes(r.kind) ||
    (r.kind === 'rotation' && r.queue.length > 0)
  )
}
function Signature({ records }: { records: RecordOfDraw[] }) {
  const { g, demo } = useClub()
  const [result, save] = useState<{ records: RecordOfDraw[]; valid: boolean }>()
  const key = g.publicKey
  useEffect(() => {
    if (!key || demo) return
    let on = true
    void verifyRecords(records, key).then((valid) => {
      if (on) save({ records, valid })
    })
    return () => {
      on = false
    }
  }, [key, demo, records])
  const valid = !key ? false : result?.records === records ? result.valid : undefined
  return (
    <div className={'pick-sign' + (!demo && valid === false ? ' uncertain' : '')} role="status">
      <ShieldCheck />
      <span>
        {demo ? (
          tr('This is a sample squad. Its records stay on this device and aren’t signed.')
        ) : valid === undefined ? (
          tr('Checking the signature')
        ) : valid ? (
          <>
            <b>{tr('Nothing’s been changed since.')}</b>{' '}
            {tr(
              'The signature matches your squad’s key, and this record follows on from the one before.',
            )}
          </>
        ) : (
          <>
            <b>{tr('We couldn’t check this one.')}</b>{' '}
            {tr('Couldn’t verify this record. Check with your organiser.')}
          </>
        )}
      </span>
    </div>
  )
}
const paired = (r: RecordOfDraw) => ['manual', 'shuffle', 'import', 'mix', 'closer'].includes(r.kind)
function actionLine(r: RecordOfDraw) {
  const actor = <PlayerLink id={r.actor} />
  if (r.kind === 'shuffle') return phrase('{0} drew the teams', actor)
  if (r.kind === 'rotation' && r.queue.length === 1 && r.queue[0] === r.actor)
    return phrase('{0} rested', actor)
  if (r.kind === 'rotation' && r.queue.length === 1)
    return phrase('{0} rested {1}', actor, <PlayerLink id={r.queue[0]} />)
  return (
    <>
      {actor} · {verbs()[r.kind]}
    </>
  )
}
function RecordPanel({ m, r }: { m: Game; r: RecordOfDraw }) {
  const { g, replay } = useClub()
  const two = !!r.companion
  const four = r.four.filter(Boolean)
  const teams = paired(r) && four.length === 4
  const rest = r.kind === 'rotation' && r.queue.length === 1
  const title = rest
    ? tr('{0} rested', name(g, r.queue[0]))
    : r.kind === 'shuffle' && teams
      ? tr('{0} and {1}', name(g, four[0]), name(g, four[1]))
      : verbs()[r.kind]
  return (
    <div className="pick-entry">
      <h2 className="night-title">{title}</h2>
      {r.kind === 'shuffle' && teams && (
        <p>
          {tr('There are three ways to split four people. Each was as likely, and this one came out.')}
        </p>
      )}
      {r.kind === 'rotation' && <p>{tr('Fair turns')}</p>}
      {r.kind === 'shuffle' && teams ? (
        <div className="pair-options">
          {pairs(four).map((v, i) => (
            <div className="pair-item" data-picked={!i} key={v[1]}>
              <Stack g={g} list={v.slice(0, 2)} />
              <span className="pair-ids">
                <b>
                  <PlayerNames ids={v.slice(0, 2)} />
                </b>
                <span>
                  <PlayerNames ids={v.slice(2)} />
                </span>
              </span>
              <Stack g={g} list={v.slice(2)} />
            </div>
          ))}
        </div>
      ) : (
        <div className="pick-saved">
          {teams ? (
            [four.slice(0, 2), four.slice(2)].map((ids) => (
              <div className="night-panel" key={ids[0]}>
                <Stack profiles g={g} list={ids} /> <PlayerNames ids={ids} />
              </div>
            ))
          ) : (
            <>
              {r.queue.map((id) => (
                <div className="pick-run off" key={id}>
                  <PlayerLink id={id} size={40} />
                  <b>{tr('Sits out')}</b>
                </div>
              ))}
              {four.map((id) => (
                <div className="pick-run" key={id}>
                  <PlayerLink id={id} size={40} />
                  <b>{two ? courtName(m.court) : tr('Playing')}</b>
                </div>
              ))}
              {r.companion?.four.map((id) => (
                <div className="pick-run" key={id}>
                  <PlayerLink id={id} size={40} />
                  <b>{tr('Second court')}</b>
                </div>
              ))}
            </>
          )}
        </div>
      )}
      {r.swap && (
        <div className="night-panel">
          <SwapLabel change={r.swap} />
        </div>
      )}
      {(r.mix || r.basis) && (
        <div className="night-panel">
          <DrawReason r={r} />
        </div>
      )}
      <dl className="night-panel pick-facts">
        <div>
          <dt>{tr('How')}</dt>
          <dd>
            {r.kind === 'rotation'
              ? tr('Fair turns')
              : r.kind === 'shuffle'
                ? tr('Drawn at random')
                : verbs()[r.kind]}
          </dd>
        </div>
        <div>
          <dt>{tr('Who pressed it')}</dt>
          <dd>
            <PlayerLink id={r.actor} />
          </dd>
        </div>
        <div>
          <dt>{tr('When')}</dt>
          <dd>{matchDate(r.at, m.timeZone)}</dd>
        </div>
        {r.eligible.length > 0 && (
          <div>
            <dt>{tr('In at the time')}</dt>
            <dd>
              <PlayerNames ids={r.eligible} separator=", " />
            </dd>
          </div>
        )}
        {!!r.queue.length && (
          <div>
            <dt>{tr('Reserves')}</dt>
            <dd>
              <PlayerNames ids={r.queue} separator=", " />
            </dd>
          </div>
        )}
      </dl>
      <Signature records={m.records} />
      {canWatch(r) && (
        <button className="btn primary" onClick={() => replay(r)}>
          <Play />
          {tr('Watch it back')}
        </button>
      )}
    </div>
  )
}
export function AuditTrail({ m, detail }: { m: Game; detail?: string }) {
  const { g, go, back, demo, replay } = useClub()
  const large = useWidth(980)
  const picked = m.records.find((r) => r.id === detail) ?? m.records[0]
  const single = !large && !!detail && !!picked
  const base = 'receipts/' + m.id
  const date = (t: number, options: Intl.DateTimeFormatOptions) =>
    new Date(t).toLocaleString(locale(), {
      timeZone: m.timeZone ?? g.settings.timeZone ?? zone,
      ...options,
    })
  const dayName = (t: number) => date(t, { weekday: 'long', day: 'numeric', month: 'long' })
  const empty = !m.records.length
  return (
    <div className="match-hub audit-body">
      <div className="match-topbar">
        <button
          className="icon-btn"
          type="button"
          onClick={() => (single ? go(base) : back())}
          aria-label={tr('Back')}
        >
          <ArrowLeft />
        </button>
        <b>{single ? tr('Pick record') : tr('Pick history')}</b>
      </div>
      <div className="pick-ledger">
        {!single && (
          <div className="pick-log">
            <h1 className="night-title">
              {empty ? tr('Nothing picked yet.') : tr('No funny business.')}
            </h1>
            <p>
              {empty
                ? tr('Once somebody locks the four, how it was done shows up here for good.')
                : demo
                  ? tr('This is a sample squad. Its records stay on this device and aren’t signed.')
                  : tr('Every pick is kept, signed and in order. None of them can be done twice.')}
            </p>
            {m.records.map((r, i) => {
              const day = dayName(r.at)
              return (
                <Fragment key={r.id}>
                  {(!i || dayName(m.records[i - 1].at) !== day) && <h2>{day}</h2>}
                  <section className="night-panel pick-line">
                    <PlayerLink id={r.actor} size={46} faceOnly />
                    <div>
                      <b>{actionLine(r)}</b>
                      <small>
                        {r.kind === 'shuffle'
                          ? tr('At random. One in three.')
                          : r.kind === 'rotation'
                            ? tr('Fair turns')
                            : verbs()[r.kind]}
                      </small>
                    </div>
                    <time dateTime={new Date(r.at).toISOString()} className="night-number">
                      {date(r.at, { hour: '2-digit', minute: '2-digit', hour12: false })}
                    </time>
                    <div className="pick-line-actions">
                      <Stack g={g} list={r.four.filter(Boolean)} size={38} />
                      <div>
                        {canWatch(r) && (
                          <button className="btn primary compact" onClick={() => replay(r)}>
                            <Play />
                            {tr('Watch')}
                          </button>
                        )}
                        <button
                          className="btn soft compact"
                          aria-current={large && picked === r ? 'true' : undefined}
                          onClick={() => go(base + '/' + r.id)}
                        >
                          {tr('Record')}
                        </button>
                      </div>
                    </div>
                  </section>
                </Fragment>
              )
            })}
            {!empty && (
              <div className="save-picks">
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
                  <Download />
                  {tr('Download the records')}
                </button>
                <small>
                  {tr(
                    'A signature shows if a record was edited later. It doesn’t prove the shuffle was lucky or unlucky.',
                  )}
                </small>
              </div>
            )}
          </div>
        )}
        {picked && (single || large) && <RecordPanel key={picked.id} r={picked} m={m} />}
      </div>
    </div>
  )
}
