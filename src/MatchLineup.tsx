import { PlayerLink, PlayerNames } from './PlayerLink'
import { tr, phrase } from './language'
import { type ReactNode, useState } from 'react'
import { Circle, CircleCheck, Lock, PenLine, ShieldCheck, Shuffle, Users } from 'lucide-react'
import { active, available, hasFour, names, responded, type Game } from './display.js'
import { currentCup, lineup, splits } from '../shared/rotation.js'
import { useClub } from './context'
import { Stack, Toggle, Tabs, Select } from './ui.js'

export function Played({ m }: { m: Game }) {
  const { g, move, busy, admin } = useClub()
  const courts = m.secondCourt ? [m.court, m.secondCourt] : [m.court]
  const other = m.session && g.games.find((x) => x.id === m.session?.other && !x.cancelled)
  const players = active(g).filter((p) => !other?.slots.includes(p.id))
  const [picked, setPicked] = useState<string[]>(() => m.slots.slice())
  const slots = Array.from({ length: courts.length * 4 }, (_, i) =>
    players.some((p) => p.id === picked[i]) ? picked[i] : '',
  )
  const complete =
    slots.every(Boolean) &&
    new Set(slots).size === slots.length &&
    m.slots.every((id) => !id || slots.includes(id))
  return (
    <section className="card stack played-teams">
      <h2>
        <PenLine />
        {tr('Who played?')}
      </h2>
      {admin ? (
        <>
          <p>
            {m.slots.length
              ? tr('Fill in who stood in. The original draw and replies stay on record.')
              : tr(
                  'Choose the pairs that played. This locks the teams for a friendly. A player on court can then enter the score.',
                )}
          </p>
          {courts.map((court, num) => (
            <div key={num} className="played-court">
              {courts.length > 1 && <h3>{court}</h3>}
              {['A1', 'A2', 'B1', 'B2'].map((label, side) => {
                const i = num * 4 + side
                const id = slots[i]
                const title = courts.length === 1 ? label : court + ' ' + label
                return (
                  <div className="played-seat" key={label}>
                    <span className={'flag' + (side > 1 ? ' sub' : '')}>{label}</span>
                    {id ? (
                      <PlayerLink faceOnly size={32} id={id} />
                    ) : (
                      <Users aria-hidden="true" size={21} />
                    )}
                    <Select
                      value={id}
                      label={tr('Player {0}', title)}
                      options={[
                        ['', tr('Choose player')],
                        ...players
                          .filter((p) => p.id === id || !slots.includes(p.id))
                          .map((p) => [p.id, p.courtName ?? p.name] as const),
                      ]}
                      disabled={busy || (m.paired && !!m.slots[i])}
                      onChange={(value) => setPicked(slots.map((old, n) => (n === i ? value : old)))}
                    />
                  </div>
                )
              })}
            </div>
          ))}
          <button
            className="btn primary"
            disabled={busy || !complete}
            onClick={() => move({ type: 'played', game: m.id, slots }, tr('Teams are locked'))}
          >
            <ShieldCheck />
            {tr('Lock these pairs')}
          </button>
        </>
      ) : (
        <p>{tr('The organiser can confirm who played. Then one of the players can enter the score.')}</p>
      )}
    </section>
  )
}
function Queue({ ids }: { ids: string[] }) {
  const list = (
    <small>{phrase('Reserves in order · {0}', <PlayerNames ids={ids} separator=", " />)}</small>
  )
  return ids.length <= 2 ? (
    list
  ) : (
    <details className="reserve-rules">
      <summary>
        {tr('Reserve order')} · {ids.length}
      </summary>
      {list}
    </details>
  )
}
export function LockFour({ m, nudge }: { m: Game; nudge: ReactNode }) {
  const { g, me, now, move, busy, admin } = useClub()
  const [pick, setMode] = useState<'rotation' | 'lottery' | 'mix'>('rotation')
  const [friendly, setFriendly] = useState(false)
  const [cutoff, deadline] = useState<undefined | 0 | 30 | 60>()
  const yes = available(g, m),
    missing = active(g).length - responded(g, m)
  const cup = currentCup(g, now),
    countsCup = !m.secondCourt && cup && m.starts >= cup.at
  const places = m.secondCourt ? 8 : 4
  const canMix = !m.secondCourt && yes.length === 8 && (!countsCup || friendly)
  const mode = pick === 'mix' && !canMix ? 'rotation' : pick
  const option = yes.length >= places ? lineup(g, m, false, !!m.secondCourt || friendly, now) : undefined
  return (
    <section className="card stack">
      <h2>
        <Shuffle />
        {m.secondCourt ? tr('Two courts') : tr('Pick the four')}
      </h2>
      {m.secondCourt && (
        <small>
          {tr('One reply, eight players and a shared reserve list. Separate scores. Friendlies only.')}
        </small>
      )}
      {!option ? (
        <>
          <p>
            {phrase(
              '{0} more {1} needed. {2}',
              places - yes.length,
              yes.length === places - 1 ? tr('player') : tr('players'),
              missing > 0
                ? admin
                  ? ''
                  : tr('{0} yet to reply.', missing)
                : tr('Check who can make it.'),
            )}
          </p>
          {nudge}
        </>
      ) : !(admin || m.answers[me] || m.by === me) ? (
        <p>{tr('A player who’s in, the booker or your organiser can lock the four.')}</p>
      ) : (
        <>
          {missing > 0 && (
            <div className="hint warn">
              {phrase(
                '{0} yet to reply. Late arrivals will go to the back of the reserve queue.',
                missing,
              )}
            </div>
          )}
          {nudge}
          {yes.length > 4 && (
            <Tabs
              value={mode}
              label={tr('How to pick')}
              onChange={setMode}
              options={[
                ['rotation', tr('Rotation')],
                ['lottery', tr('Random')],
                ...(canMix ? [['mix', tr('Social eight')] as const] : []),
              ]}
            />
          )}
          {countsCup && (
            <Toggle on={!friendly} onChange={(v) => setFriendly(!v)}>
              {phrase('Play for {0}', cup.title)}
              <small>{tr('Cup places prioritise anyone who still needs a turn.')}</small>
            </Toggle>
          )}
          {option.reason ? (
            <p className="error">
              {phrase('{0} Switch off the Cup for a friendly.', tr(option.reason))}
            </p>
          ) : m.secondCourt ? (
            <div className="choice-block stack">
              {mode === 'rotation' && (
                <>
                  <b>
                    {m.court} · <PlayerNames ids={option.four} separator=", " />
                  </b>
                  <b>
                    {m.secondCourt} · <PlayerNames ids={option.queue.slice(0, 4)} separator=", " />
                  </b>
                  {option.queue.length > 4 && <Queue ids={option.queue.slice(4)} />}
                </>
              )}
              {mode === 'lottery' && (
                <b>
                  {tr('Random')} · {m.court} + {m.secondCourt}
                </b>
              )}
            </div>
          ) : mode === 'mix' ? (
            <p className="hint">
              {tr(
                'Same eight for 14 games. Play seven, partner everyone once and face each player twice. You may sit out two in a row. Locks the teams too.',
              )}
            </p>
          ) : mode === 'rotation' || yes.length === 4 ? (
            <div className="choice-block stack">
              <div className="flex lineup-names">
                <Stack profiles g={g} list={option.four} size={37} />
                <b>
                  <PlayerNames ids={option.four} separator=", " />
                </b>
              </div>
              {!!option.queue.length && <Queue ids={option.queue} />}
            </div>
          ) : (
            <p>
              {phrase(
                'Four from {0}, then an ordered reserve list. Everyone sees the same result.',
                yes.length,
              )}
            </p>
          )}
          {!m.secondCourt && m.starts > now && (
            <details className="reserve-rules">
              <summary>{tr('Reserve rules')}</summary>
              <div className="stack">
                <Toggle on={cutoff !== undefined} onChange={(val) => deadline(val ? 0 : undefined)}>
                  {tr('Ask reserves first')}
                  <small>
                    {tr(
                      'Join standby for a timed offer. The clock pauses from 22:00 to 08:00 in squad time.',
                    )}
                  </small>
                </Toggle>
                {cutoff !== undefined && (
                  <label>
                    {tr('Stop offers')}
                    <select
                      value={cutoff}
                      onChange={(e) => deadline(Number(e.target.value) as 0 | 30 | 60)}
                    >
                      <option value={0}>{tr('At the start')}</option>
                      {([30, 60] as const).map((n) => (
                        <option key={n} value={n} disabled={m.starts - n * 60000 <= now}>
                          {tr('{0} min before', n)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            </details>
          )}
          <small>
            <Lock size={15} />{' '}
            {cutoff === undefined
              ? tr('One pick only. A withdrawal gives the place to the first reserve.')
              : tr('Ask reserves first')}
          </small>
          <button
            className="btn primary"
            disabled={busy || !!option.reason}
            onClick={() =>
              move(
                {
                  type: 'lock',
                  game: m.id,
                  mode: yes.length === 4 ? 'rotation' : mode,
                  friendly: !!m.secondCourt || friendly,
                  cutoff: m.secondCourt ? undefined : cutoff,
                },
                mode === 'rotation' ? tr('Line-up locked') : undefined,
              )
            }
          >
            <Lock />
            {m.secondCourt
              ? tr('Lock both courts')
              : mode === 'mix'
                ? tr('Draw & lock teams')
                : mode === 'lottery' && yes.length > 4
                  ? tr('Draw & lock four')
                  : tr('Lock the four')}
          </button>
        </>
      )}
    </section>
  )
}
export function Pair({ m }: { m: Game }) {
  const { g, me, admin, busy, move } = useClub()
  const [pick, choose] = useState<'manual' | 'draw' | 'closer'>('draw'),
    manual = pick === 'manual',
    [partner, setPartner] = useState('')
  const options = splits(g, m.slots, m)
  if (!hasFour(m))
    return (
      <section className="card stack">
        <h2>{tr('Replacement needed')}</h2>
        <p>
          {m.reserve
            ? tr('Check the match for your turn on standby.')
            : tr('Someone dropped out. The next available player takes their place.')}
        </p>
      </section>
    )
  return (
    <section className="card stack">
      <h2>
        <Lock />
        {tr('Four locked')}
      </h2>
      <div className="flex lineup-names">
        <Stack profiles g={g} list={m.slots} />
        <b>
          <PlayerNames ids={m.slots} separator=", " />
        </b>
      </div>
      {m.slots.includes(me) || admin || m.by === me ? (
        <>
          <p>
            {tr(
              'Choose the pairs once. The only change after this is a replacement when someone drops out.',
            )}
          </p>
          <Tabs
            label={tr('Pairing mode')}
            value={pick}
            options={[
              ['draw', tr('Random draw')],
              ['manual', tr('Choose pairs')],
              ['closer', tr('Close game')],
            ]}
            onChange={choose}
          />
          {pick === 'closer' && (
            <p className="hint">
              {tr(
                'Uses up to 10 recent results each to aim for an even game. If anyone has fewer than five, it favours new pairings.',
              )}
            </p>
          )}
          {manual &&
            options.map((o) => (
              <div key={o.four[1]} className="pair-choice linked-match stack">
                {[o.four.slice(0, 2), o.four.slice(2)].map((ids) => (
                  <div className="flex" key={ids[0]}>
                    <Stack profiles g={g} list={ids} size={29} />
                    <b>
                      <PlayerNames ids={ids} />
                    </b>
                  </div>
                ))}
                <button
                  type="button"
                  className="match-target"
                  aria-label={
                    tr('Choose pairs') +
                    ' · ' +
                    tr('{0} vs {1}', names(g, o.four.slice(0, 2)), names(g, o.four.slice(2)))
                  }
                  aria-pressed={partner === o.four[1]}
                  onClick={() => setPartner(o.four[1])}
                >
                  <small>
                    {phrase(
                      '{0} combined prior appearances as pairs{1}',
                      o.together,
                      m.cup ? ' ' + tr('this Cup') : '',
                    )}
                  </small>
                  {partner === o.four[1] ? (
                    <CircleCheck aria-hidden="true" />
                  ) : (
                    <Circle aria-hidden="true" />
                  )}
                </button>
              </div>
            ))}
          <button
            className="btn primary"
            disabled={busy || (manual && !options.some((o) => o.four[1] === partner))}
            onClick={() =>
              move(
                {
                  type: 'pair',
                  game: m.id,
                  partner: manual ? partner : undefined,
                  mode: pick === 'closer' ? 'closer' : undefined,
                },
                manual ? tr('Teams locked') : undefined,
              )
            }
          >
            {manual ? <Lock /> : <Shuffle />}
            {manual ? tr('Lock these pairs') : tr('Draw & lock teams')}
          </button>
        </>
      ) : (
        <p>{tr('The four on court pick the teams. Cue the negotiations.')}</p>
      )}
    </section>
  )
}
