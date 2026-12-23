import { ReplyStep } from './AfterReply'
import { MessageTools, Quote, QuickCalls, messageText } from './ThreadTools'
import { CupResult } from './CupDecisions'
import { RunWatch } from './RunWatch'
import { ChatButton, MatchConversation } from './ChatEntry'
import { AdminMark, PlayerLink, PlayerNames } from './PlayerLink'
import { courtLabel } from './display.js'
import { locale, tr, phrase } from './language'
import { useEffect, useState, useRef } from 'react'
import {
  CalendarDays,
  Circle,
  CircleCheck,
  Clock3,
  Lock,
  PenLine,
  Play,
  Send,
  ShieldCheck,
  Shuffle,
  SmilePlus,
  Share2,
  ThumbsUp,
  Trash2,
  Users,
  Zap,
} from 'lucide-react'
import {
  active,
  available,
  clockLabel,
  confirmed,
  due,
  hasFour,
  names,
  pretty,
  responded,
  startLabel,
  city,
  utcLabel,
  type Game,
  type RecordOfDraw,
  localTime,
  zone,
} from './display.js'
import { currentCup, lineup, splits, verifyRecords, needsLineup } from '../shared/rotation.js'
import { cupStory } from '../shared/cup-race'
import { WhatIf } from './CupStory'
import { callOptions } from '../shared/identity.js'
import { isEmoji, round } from '../shared/play.js'
import { PostFlag } from './Safety'
import { seriesFor, recap } from '../shared/match-story.js'
import { record } from '../shared/stats.js'
import { Page } from './Club'
import { RSVP, statusOf, RotationBox } from './Home'
import { courtHours, YourTime } from './TimeZone'
import { draft, draftKey, saveDraft } from './scoreDraft'
import { ScoreEditor } from './Booking'
import { useClub } from './context'
import { Avatar, Stack, Toggle, Tabs, FormDots, download, counted, Select } from './ui.js'
const date = (at: number, timeZone = zone) =>
  new Date(at).toLocaleString(locale(), { timeZone, dateStyle: 'medium', timeStyle: 'medium' }) +
  ' · ' +
  city(timeZone) +
  ' (' +
  utcLabel(at, timeZone) +
  ')'
type Kind = RecordOfDraw['kind']
import { Reserves, SwapLabel } from './Reserve'
import { roundOf } from '../shared/draw-options.js'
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
function People({ m }: { m: Game }) {
  const { g, go, demo } = useClub(),
    yes = available(g, m)
  return (
    <section className="card">
      <div className="card-head">
        <h2>
          <Users />
          {tr('Availability')}
        </h2>
        <span className="flag">{phrase('{0} in', yes.length)}</span>
      </div>
      {active(g).map((p) => {
        const n = m.waiting.indexOf(p.id)
        const status = m.slots.includes(p.id)
          ? tr('Playing')
          : n >= 0
            ? tr('Reserve {0}', n + 1)
            : m.answers[p.id] === true
              ? tr('Available')
              : m.answers[p.id] === false
                ? tr('Out')
                : tr('Waiting')
        return (
          <button className="person-row touch" key={p.id} onClick={() => go('player/' + p.id)}>
            <Avatar p={p} />
            <b>
              {p.name}
              <AdminMark id={p.id} />
            </b>
            <span className={'flag ' + (m.answers[p.id] ? 'ok' : 'sub')}>{status}</span>
          </button>
        )
      })}
      {demo && !m.score && responded(g, m) < active(g).length && (
        <button className="plain" onClick={() => demo('rsvp', m.id)}>
          {tr('Demo · Fill remaining replies')}
        </button>
      )}
    </section>
  )
}
function Played({ m }: { m: Game }) {
  const { g, move, busy, admin } = useClub()
  const courts = m.secondCourt ? [m.court, m.secondCourt] : [m.court]
  const players = active(g)
  const [picked, setPicked] = useState<string[]>([])
  const slots = Array.from({ length: courts.length * 4 }, (_, i) =>
    players.some((p) => p.id === picked[i]) ? picked[i] : '',
  )
  const complete = slots.every(Boolean) && new Set(slots).size === slots.length
  return (
    <section className="card stack played-teams">
      <h2>
        <PenLine />
        {tr('Who played?')}
      </h2>
      {admin ? (
        <>
          <p>
            {tr(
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
                          .map((p) => [p.id, p.name] as const),
                      ]}
                      disabled={busy}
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
function LockFour({ m }: { m: Game }) {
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
        <p>
          {phrase(
            '{0} more {1} needed. {2}',
            places - yes.length,
            yes.length === places - 1 ? tr('player') : tr('players'),
            missing > 0 ? tr('{0} yet to reply.', missing) : tr('Check who can make it.'),
          )}
        </p>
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
                  {option.queue.length > 4 && (
                    <small>
                      {phrase(
                        'Reserves in order · {0}',
                        <PlayerNames ids={option.queue.slice(4)} separator=", " />,
                      )}
                    </small>
                  )}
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
              <div className="flex">
                <Stack profiles g={g} list={option.four} size={37} />
                <b>
                  <PlayerNames ids={option.four} separator=", " />
                </b>
              </div>
              {!!option.queue.length && (
                <small>
                  {phrase('Reserves in order · {0}', <PlayerNames ids={option.queue} separator=", " />)}
                </small>
              )}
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
function Pair({ m }: { m: Game }) {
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
      <div className="flex">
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
        <p>{tr('Waiting for the players to pick their teams.')}</p>
      )}
    </section>
  )
}
function DrawReason({ r }: { r?: RecordOfDraw }) {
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
function Teams({ m }: { m: Game }) {
  const { g, games, go, now } = useClub()
  const series = seriesFor(m, games, now)
  const season = m.cup && !m.score && m.paired && g.cups.find((c) => c.id === m.cup)
  const preview = season ? cupStory(g, season, now, undefined, m)?.preview : undefined
  const before = games.filter((x) => x.starts < m.starts)
  return (
    <section className="card stack">
      <div className="card-head">
        <h2>
          <ShieldCheck />
          {tr('Teams')}
        </h2>
        {m.cup && (
          <button className="plain" onClick={() => go('cups/' + m.cup)}>
            {tr('Cup standings')}
          </button>
        )}
      </div>
      <DrawReason r={m.records.at(-1)} />
      {[0, 1].map((i) => {
        const ids = m.slots.slice(i * 2, i * 2 + 2),
          stats = record(before, ids[0], ids[1])
        return (
          <div className="pair-info" key={i}>
            <div className="flex">
              <Stack profiles g={g} list={ids} size={40} />
              <strong>
                <PlayerNames ids={ids} />
              </strong>
              <span className="flag">{i ? 'B' : 'A'}</span>
            </div>
            {!!stats.total && (
              <div className="side-by">
                <small>
                  {phrase('{0} from {1} · {2}%', counted(stats.wins, 'win'), stats.total, stats.rate)}
                </small>
                <FormDots values={stats.form} />
              </div>
            )}
          </div>
        )
      })}
      {preview && <WhatIf key={m.id + preview.teams.join()} preview={preview} inline />}
      {series && (
        <div className="series-call">
          <strong>
            {phrase('These teams · A {0}–{1} B', series.a, series.b)}
            {series.draws > 0 && phrase(' · {0} drawn', series.draws)}
          </strong>
          {series.chaser && (
            <span>{phrase('A win for team {0} levels the series.', series.chaser)}</span>
          )}
        </div>
      )}
      {m.waiting.length > 0 && (
        <div>
          <b>{tr('Reserve order')}</b>
          <p>
            {m.waiting.map((id, n) => (
              <span key={id}>
                {n ? ' · ' : ''}
                {n + 1}. <PlayerLink id={id} />
              </span>
            ))}
          </p>
        </div>
      )}
    </section>
  )
}
function Tip({ m }: { m: Game }) {
  const { me, now, g, move, go, games } = useClub()
  const picks = recap(m, games, g.players, now)
  const open = m.starts > now && !m.score,
    p = m.predictions[me]
  const choices: [number, number][] = [
    [2, 0],
    [2, 1],
    [1, 2],
    [0, 2],
    [1, 0],
    [1, 1],
    [0, 1],
    [3, 0],
    [0, 3],
  ]
  const list = m.picked || Object.keys(m.predictions)
  const [more, set] = useState(false)
  if (!open && !list.length) return null
  return (
    <section className="card stack">
      <div className="card-head">
        <h2>
          <Zap />
          {tr('Predictions')}
        </h2>
        <button className="plain" onClick={() => go('stats/picks')}>
          {tr('League')}
        </button>
      </div>
      {open ? (
        <>
          <p>
            {phrase(
              'Call the sets before {0}. Three points for the winner, five for an exact score.',
              startLabel(m),
            )}
          </p>
          <div className="side-by">
            <b>{phrase('A · {0}', <PlayerNames ids={m.slots.slice(0, 2)} />)}</b>
            <b>{phrase('B · {0}', <PlayerNames ids={m.slots.slice(2)} />)}</b>
          </div>
          <div className="tip-options">
            {choices.slice(0, more ? 9 : 4).map((sets) => (
              <button
                key={sets.join()}
                aria-pressed={sets.join() === p?.sets.join()}
                onClick={() => move({ type: 'predict', game: m.id, sets }, tr('Prediction saved'))}
              >
                {sets.join('–')}
              </button>
            ))}
          </div>
          <button className="plain align-start" onClick={() => set(!more)}>
            {more ? tr('Fewer scores') : tr('Other scores')}
          </button>
          <div className="side-by">
            <b>{p ? tr('Your call · {0}', p.sets.join('–')) : tr('Make a pick')}</b>
            <small>{phrase('{0} · Hidden until start', counted(list.length, 'pick'))}</small>
          </div>
        </>
      ) : picks ? (
        <div className="picks-finish">
          <small>{tr('League places after this match · All time')}</small>
          {picks.map((pick) => (
            <div key={pick.id} className="person-row">
              <PlayerLink id={pick.id} size={32} faceOnly />
              <b>
                <PlayerLink id={pick.id} />{' '}
                {pick.best && <Zap size={14} className="pop" aria-label={tr('Best prediction')} />}
                <small>
                  {pick.after && (
                    <>
                      {pick.before ? '#' + pick.before + ' → ' : ''}#{pick.after} ·{' '}
                    </>
                  )}
                  {pick.points === 5
                    ? tr('Bang on!')
                    : pick.points === 3
                      ? tr('Right result')
                      : tr('Unlucky!')}
                </small>
              </b>
              <span>{pick.sets.join('–')}</span>
              <span className={'flag' + (pick.best ? ' ok' : '')}>
                {phrase('+{0} pts', pick.points)}
              </span>
            </div>
          ))}
          <small>{tr('3 points for the outcome, plus 2 for the exact score in sets.')}</small>
        </div>
      ) : (
        <div>
          {list.map((id) => (
            <div className="person-row" key={id}>
              <PlayerLink id={id} size={29} faceOnly />
              <b>
                <PlayerLink id={id} />
              </b>
              <span>{m.predictions[id]?.sets.join('–') || tr('Sealed')}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function PassReady({ m }: { m: Game }) {
  const { board, me, go } = useClub()
  if (!board.passes || m.score || m.slots.length !== 4) return null
  const n = board.passes.ready[m.id]
  if (n === undefined) return null
  const mine = m.slots.includes(me) && !board.passes.mine
  return (
    <section className="card pass-ready" aria-live="polite">
      <div className="pass-read-row">
        <h2>
          <ShieldCheck />
          {tr('Player passes')}
        </h2>
        <b>{n} / 4</b>
      </div>
      <div className="pass-bars" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <i key={i} className={i < n ? 'paid' : ''} />
        ))}
      </div>
      <p>
        {n === 4
          ? tr('All four players are ready to record the score.')
          : mine
            ? tr(
                'In the iOS or Android app, open My account → Padel Riot Cloud. Activate your pass or link one you already have.',
              )
            : !m.slots.includes(me)
              ? tr('No player pass needed to sit out.')
              : tr('All four players need a pass before this score can be saved.')}
      </p>
      {mine && (
        <>
          <small>
            {tr('£1.49 per player per month.')} {tr('One pass covers all your linked Cloud squads.')}
          </small>
          <button className="btn soft compact" onClick={() => go('devices')}>
            {tr('Link my phone')}
          </button>
        </>
      )}
    </section>
  )
}
function Review({ m }: { m: Game }) {
  const { g, now, me, go, move, demo, busy } = useClub(),
    r = m.review
  const storage = demo ? undefined : draftKey(g.id, me, m)
  const [edit, set] = useState(() => !!m.score && !!draft(storage))
  const playing = m.slots.includes(me),
    final = confirmed(m, now)
  const [current, correction] = [m.score, r?.change?.score]
  if (!current) {
    if (m.starts > now)
      return (
        <div className="card stack">
          <h2>
            <Clock3 />
            {phrase('Score opens at {0}', startLabel(m))}
          </h2>
          <p>{tr('One of the four players can enter the score once the game starts.')}</p>
          {demo && (
            <button className="btn soft" onClick={() => demo('play', m.id)}>
              {tr('Demo · Skip to scoring')}
            </button>
          )}
        </div>
      )
    if (!playing) return <div className="hint">{tr('Waiting for a player to submit the score.')}</div>
    return (
      <section className="card stack">
        <h2>
          <PenLine />
          {tr('Enter the score')}
        </h2>
        <ScoreEditor
          key={storage}
          storage={storage}
          slots={m.slots}
          label={tr('Send for approval')}
          onSubmit={async (score) => {
            if (
              await move(
                { type: 'score', game: m.id, slots: m.slots, score },
                tr('Score sent to the four players'),
              )
            )
              saveDraft(storage)
          }}
        />
      </section>
    )
  }
  return (
    <section className="card stack">
      <div className="card-head">
        <h2>
          <ShieldCheck />
          {final ? tr('Final score') : correction ? tr('Pick the right score') : tr('Review the score')}
        </h2>
        {final && (
          <button
            type="button"
            className="btn soft compact"
            onClick={() => go('match/' + m.id + '/share')}
          >
            <Share2 />
            {tr('Share result')}
          </button>
        )}
      </div>
      {!final && r && (
        <p>
          {correction
            ? tr('Automatic approval is paused. All four players need to agree.')
            : tr(
                'Confirm by {0}. The score counts after 12 hours unless challenged.',
                date(due(m), m.timeZone),
              )}
        </p>
      )}
      {[current, ...(!final && correction ? [correction] : [])].map((s, j) => {
        const approved = j ? r?.change?.approved : r?.approved
        const by = j ? r?.change?.by : r?.by
        return (
          <div className="choice-block stack" key={j}>
            {by && (
              <small>
                {j ? tr('Suggestion by') + ' ' : tr('Posted by') + ' '}
                <PlayerLink id={by} />
              </small>
            )}
            {[0, 1].map((i) => (
              <div key={i} className="score-row">
                <Stack profiles g={g} list={m.slots.slice(i * 2, i * 2 + 2)} size={28} />
                <b>
                  <PlayerNames ids={m.slots.slice(i * 2, i * 2 + 2)} />
                </b>
                {s.sets.map((set, k) => (
                  <strong key={k} className={set[i] > set[1 - i] ? 'pop' : ''}>
                    {set[i]}
                  </strong>
                ))}
              </div>
            ))}
            {s.timed && <small>{tr('Timed finish')}</small>}
            {!final && approved && (
              <div className="flex">
                <Stack profiles g={g} list={approved} size={26} />
                <small>{phrase('{0} of 4 approved', approved.length)}</small>
              </div>
            )}
            {!final && playing && (
              <button
                className={'btn ' + (approved?.includes(me) ? 'soft' : 'primary')}
                disabled={busy || approved?.includes(me)}
                onClick={() =>
                  move({ type: 'approve', game: m.id, change: !!j, round: round(m) }, tr('Vote saved'))
                }
              >
                <ThumbsUp />
                {approved?.includes(me)
                  ? tr('Approved')
                  : j
                    ? tr('Approve correction')
                    : tr('Approve score')}
              </button>
            )}
          </div>
        )
      })}
      {!final && playing && (
        <button className="plain" onClick={() => set(!edit)}>
          {edit ? tr('Keep reviewing') : tr('Suggest a different score')}
        </button>
      )}
      {edit && !final && playing && (
        <ScoreEditor
          key={storage}
          storage={storage}
          initial={correction || current}
          slots={m.slots}
          label={tr('Send correction')}
          onSubmit={async (score) => {
            if (
              await move({ type: 'suggest', game: m.id, score, round: round(m) }, tr('Correction sent'))
            ) {
              saveDraft(storage)
              set(false)
            }
          }}
        />
      )}
      {!final && demo && (
        <button className="btn soft compact" onClick={() => demo('approve', m.id)}>
          {phrase('Demo · Agree on {0}', correction ? tr('correction') : tr('score'))}
        </button>
      )}
      {final && (
        <small>
          {m.imported
            ? tr('Imported from history')
            : r?.settledByOrganiser
              ? tr('Cup decision')
              : r?.acceptedAt
                ? tr('All four approved')
                : tr('Confirmed after 12 hours')}
        </small>
      )}
    </section>
  )
}
function ReactionBar({ m }: { m: Game }) {
  const { move, me, g } = useClub()
  const [own, set] = useState('')
  const options = Array.from(
    new Set(['🔥', '👏', '😂', '🏆', '🫡', ...callOptions(g), ...Object.values(m.reactions)]),
  )
  const react = (v: string) => move({ type: 'react', game: m.id, emoji: m.reactions[me] === v ? '' : v })
  return (
    <section className="card stack">
      <h2>
        <SmilePlus />
        {tr('Match reactions')}
      </h2>
      <div className="button-row reacts">
        {options.map((o) => {
          const voters = Object.keys(m.reactions).filter((key) => m.reactions[key] === o)
          return (
            <button
              key={o}
              className={isEmoji(o) ? undefined : 'call-reaction'}
              title={names(g, voters, ', ')}
              aria-pressed={o === m.reactions[me]}
              disabled={!isEmoji(o) && !callOptions(g).includes(o) && m.reactions[me] !== o}
              onClick={() => react(o)}
            >
              {o}
              {voters.length > 0 && <small>{voters.length}</small>}
            </button>
          )
        })}
      </div>
      <form
        className="flex"
        onSubmit={(e) => {
          e.preventDefault()
          if (isEmoji(own.trim()) && own.trim()) {
            void react(own.trim())
            set('')
          }
        }}
      >
        <input
          aria-label={tr('Custom reaction')}
          placeholder={tr('Any emoji')}
          value={own}
          maxLength={24}
          onChange={(e) => set(e.target.value)}
        />
        <button className="btn soft compact" disabled={!own.trim() || !isEmoji(own.trim())}>
          {tr('React')}
        </button>
      </form>
    </section>
  )
}
export function Match({ m }: { m: Game; tab?: string }) {
  const { g, me, admin, go, move, now, replay } = useClub()
  const full = hasFour(m),
    canMoveCup = admin && !!m.cup && !m.score,
    canEdit = !m.score && !m.session && (canMoveCup || (m.starts > now && (admin || me === m.by)))
  const random = m.records.filter((r) => ['lottery', 'shuffle', 'mix', 'closer'].includes(r.kind))
  return (
    <Page
      title={pretty(m.day, true)}
      subtitle={
        <>
          {courtHours(m) + ' · ' + [m.venue, courtLabel(g, m)].filter(Boolean).join(' · ')}
          <YourTime b={m} />
        </>
      }
      action={<ChatButton m={m} />}
    >
      <div className="split">
        <div className="stack">
          {!m.score && m.starts > now && (
            <ReplyStep>
              <section className="card stack">
                <div className="card-head">
                  <h2>{tr('Can you play?')}</h2>
                  <span className="flag">{statusOf(g, m, me, now)}</span>
                </div>
                <RSVP m={m} />
              </section>
            </ReplyStep>
          )}
          {m.session && (
            <button className="btn soft" onClick={() => go('match/' + m.session!.other)}>
              {tr('View match')} · {m.session.label}
            </button>
          )}
          <Reserves m={m} />
          {!m.slots.length ? (
            needsLineup(g, m, now) ? (
              <Played key={m.id} m={m} />
            ) : (
              <LockFour m={m} />
            )
          ) : !full || !m.paired ? (
            <Pair m={m} />
          ) : (
            <>
              <PassReady m={m} />
              {(m.score || m.starts <= now) && <Review m={m} />}
              {m.cup && m.score && (
                <CupResult m={m} key={m.id + ':' + round(m) + ':' + m.review?.acceptedAt} />
              )}
              <Teams m={m} />
              <RunWatch match={m} />
              {!m.imported && <Tip m={m} />}
              {!m.score && m.starts > now && <Review m={m} />}
            </>
          )}
          {m.records.length > 0 && (
            <section className="card stack">
              <h2>
                <Lock />
                {tr('Pick history')}
              </h2>
              {random.map((r) => (
                <button key={r.id} className="btn soft" onClick={() => replay(r)}>
                  <Play />
                  {phrase('Replay {0}', r.kind === 'lottery' ? tr('line-up') : tr('team draw'))}
                </button>
              ))}
              <button className="plain" onClick={() => go('receipts/' + m.id)}>
                {phrase('View pick records · {0}', m.records.length)}
              </button>
            </section>
          )}
        </div>
        <div className="stack">
          {confirmed(m, now) && (
            <button className="btn primary" onClick={() => go('rematch/' + m.id)}>
              <CalendarDays />
              {tr('Same time next week?')}
            </button>
          )}
          {!m.imported && !m.score && <People m={m} />}
          <MatchConversation m={m} />
          <ReactionBar m={m} />
          {!m.score && !full && <RotationBox m={m} />}
          <section className="card stack">
            <h2>
              <CalendarDays />
              {tr('Booking')}
            </h2>
            <p>
              {[m.venue, courtLabel(g, m)].filter(Boolean).join(' · ')}
              <br />
              {phrase('{0} · {1}', m.day, courtHours(m))}
              <br />
              {phrase('{0} min · Added by {1}', m.minutes, <PlayerLink id={m.by} />)}
            </p>
            {m.link && (
              <a href={m.link} className="btn soft" rel="noopener noreferrer" target="_blank">
                {tr('Open Playtomic')}
              </a>
            )}
            {canEdit && (
              <button className="btn soft" onClick={() => go('edit/' + m.id)}>
                {tr('Edit booking')}
              </button>
            )}
            {(m.cup ? canMoveCup : admin || (me === m.by && !m.slots.length && !m.score)) && (
              <button
                className="plain danger"
                onClick={async () => {
                  if (
                    confirm(
                      m.cup
                        ? tr(
                            'Return this match to the Cup and notify the squad? Your court reservation won’t change.',
                          )
                        : tr(
                            '{0} and notify the squad? This won’t change your court reservation.',
                            m.score
                              ? tr('Remove this result from the stats')
                              : tr('Cancel this booking in Padel Riot'),
                          ),
                    )
                  )
                    if (await move({ type: 'remove', game: m.id }, tr('Removed'))) go('matches')
                }}
              >
                {m.cup ? tr('Cancel Cup booking') : m.score ? tr('Remove result') : tr('Cancel match')}
              </button>
            )}
          </section>
        </div>
      </div>
    </Page>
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
            <b>{phrase('{0} · {1}', <PlayerLink id={r.actor} />, date(r.at, m.timeZone))}</b>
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

function Post({
  m,
  post,
  reply,
  open,
  toggle,
}: {
  m: Game
  post: NonNullable<Game['messages']>[number]
  reply: () => void
  open: boolean
  toggle: (closeOnly?: boolean) => void
}) {
  const { me, admin, g, move } = useClub()
  const readers = Object.keys(m.seen || {}).filter((id) => id !== me && m.seen![id] === post.id)
  return (
    <article
      tabIndex={-1}
      id={'post-' + post.id}
      className={'post ' + (post.by === me ? 'my-post' : '')}
    >
      <PlayerLink className="chat-avatar" id={post.by} size={35} faceOnly />
      <div>
        <div className="chat-author">
          <b>
            <PlayerLink id={post.by} />
          </b>
          <small title={date(post.at, m.timeZone)}>{clockLabel(post.at, m.timeZone)}</small>
          {!!readers.length && (
            <span title={tr('Seen by {0}', names(g, readers, ', '))}>
              <Stack profiles g={g} size={24} list={readers} />
            </span>
          )}
          <PostFlag by={post.by} id={post.id} m={m} />
          {(admin || post.by === me) && (
            <button
              aria-label={tr('Remove message')}
              className="chat-erase"
              onClick={() => {
                if (confirm(tr('Remove this message for the squad?')))
                  void move({ type: 'erase', game: m.id, message: post.id })
              }}
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
        <div className="bubble">
          {post.replyTo !== undefined && <Quote m={m} id={post.replyTo} />}
          <span>{messageText(g, post)}</span>
        </div>
        <MessageTools post={post} m={m} open={open} toggle={toggle} reply={reply} />
      </div>
    </article>
  )
}
export function MatchChat({ m, review }: { m: Game; review?: string }) {
  const { g, go } = useClub()
  if (!g.settings.chat)
    return (
      <Page
        title={pretty(m.day)}
        subtitle={startLabel(m)}
        action={
          <button className="btn soft compact" onClick={() => go('match/' + m.id)}>
            {tr('View match')}
          </button>
        }
      >
        <div className="narrow">
          <MatchConversation m={m} />
        </div>
      </Page>
    )
  return <Thread m={m} review={review} />
}
function Thread({ m, review }: { m: Game; review?: string }) {
  const { me, g, move, busy, go } = useClub()
  const [text, set] = useState('')
  const [reply, setReply] = useState<string>()
  const [palette, setPalette] = useState<string>()
  const composer = useRef<HTMLInputElement>(null)
  const list = m.messages || [],
    last = list.at(-1)
  const listEl = useRef<HTMLDivElement>(null),
    scrollDown = useRef(true)
  useEffect(() => {
    const box = listEl.current
    if (!box || !last) return
    const target = review && box.querySelector('.reported')
    if (target) target.scrollIntoView({ block: 'center' })
    else if (scrollDown.current || last.by === me) box.scrollTop = box.scrollHeight
  }, [last?.id, review])
  useEffect(() => {
    const box = listEl.current
    if (!box || !last || m.seen?.[me] === last.id) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const check = () => {
      clearTimeout(timer)
      const end = box.lastElementChild?.getBoundingClientRect()
      if (
        !document.hidden &&
        !busy &&
        end &&
        end.bottom <= Math.min(box.getBoundingClientRect().bottom, window.innerHeight) + 2 &&
        end.bottom > 0
      )
        timer = setTimeout(() => {
          void move({ type: 'seen', game: m.id, message: last.id })
        }, 550)
    }
    check()
    box.addEventListener('scroll', check)
    window.addEventListener('scroll', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearTimeout(timer)
      box.removeEventListener('scroll', check)
      window.removeEventListener('scroll', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [last?.id, me, busy, m.seen?.[me]])
  return (
    <Page
      title={tr('Match chat')}
      subtitle={pretty(m.day) + ' · ' + startLabel(m)}
      action={
        <button className="btn soft compact" onClick={() => go('match/' + m.id)}>
          {tr('View match')}
        </button>
      }
    >
      <div className="split">
        <section className="card thread">
          <div
            className="convo"
            ref={listEl}
            onScroll={(e) => {
              const el = e.currentTarget
              scrollDown.current = el.scrollTop + el.clientHeight >= el.scrollHeight - 50
            }}
          >
            {!list.length && <p>{tr('Who’s bringing the balls?')}</p>}
            {review && !list.some((p) => p.id === review) && (
              <p>{tr('This message is no longer available.')}</p>
            )}
            {list.map((post, i) => (
              <div key={post.id} className={post.id === review ? 'reported' : ''}>
                {(!i ||
                  localTime(post.at, m.timeZone).day !== localTime(list[i - 1].at, m.timeZone).day) && (
                  <div className="chat-day">{pretty(localTime(post.at, m.timeZone).day)}</div>
                )}
                <Post
                  post={post}
                  m={m}
                  open={palette === post.id}
                  toggle={(closeOnly) =>
                    setPalette((current) =>
                      current === post.id ? undefined : closeOnly ? current : post.id,
                    )
                  }
                  reply={() => {
                    setPalette(undefined)
                    setReply(post.id)
                    composer.current?.focus()
                  }}
                />
              </div>
            ))}
          </div>
          <form
            className="compose"
            onSubmit={async (e) => {
              e.preventDefault()
              if (
                !busy &&
                text.trim() &&
                (await move({
                  type: 'post',
                  game: m.id,
                  text: text.trim(),
                  ...(reply ? { replyTo: reply } : {}),
                }))
              ) {
                set((v) => (v === text ? '' : v))
                setReply((v) => (v === reply ? undefined : v))
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setReply(undefined)
            }}
          >
            {reply && <Quote m={m} id={reply} close={() => setReply(undefined)} />}
            <QuickCalls
              room={300 - (text.trimEnd().length ? text.trimEnd().length + 1 : 0)}
              choose={(s) => {
                set((v) => [v.trimEnd(), s].filter(Boolean).join(' '))
                composer.current?.focus()
              }}
            />
            <input
              ref={composer}
              autoComplete="off"
              aria-label={tr('Message')}
              placeholder={tr('Message the squad…')}
              maxLength={300}
              value={text}
              onChange={(e) => set(e.target.value)}
            />
            <button
              className="icon-btn"
              aria-label={tr('Send message')}
              disabled={busy || !text.trim() || (!!reply && !list.some((p) => p.id === reply))}
            >
              <Send />
            </button>
          </form>
        </section>
        <aside className="stack">
          <ReactionBar m={m} />
          <div className="hint">
            <Lock />
            {phrase(
              'Everyone in {0} can see this chat. Small photos show who’s caught up. The last 60 messages are kept.',
              g.name,
            )}
          </div>
        </aside>
      </div>
    </Page>
  )
}
