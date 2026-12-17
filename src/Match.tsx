import { useEffect, useState, useRef } from 'react'
import {
  CalendarDays,
  Clock3,
  Lock,
  MessageCircle,
  PenLine,
  Play,
  Send,
  ShieldCheck,
  Shuffle,
  SmilePlus,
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
  name,
  names,
  player,
  pretty,
  responded,
  scoreLine,
  timeLabel,
  type Game,
  type RecordOfDraw,
  localTime,
  zone,
} from '../shared/model.js'
import { currentCup, lineup, splits, verifyRecords } from '../shared/rotation.js'
import { isEmoji, round } from '../shared/play.js'
import { predictPoints, record } from '../shared/stats.js'
import { Page } from './Club'
import { RSVP, statusOf, RotationBox } from './Home'
import { ScoreEditor } from './Booking'
import { useClub } from './context'
import { Avatar, Stack, Toggle, Share, Tabs, FormDots, download, counted } from './ui.js'
const date = (at: number) =>
  new Date(at).toLocaleString('en-GB', { timeZone: zone, dateStyle: 'medium', timeStyle: 'medium' })
type Kind = RecordOfDraw['kind']
const verbs: Record<Kind, string> = {
  manual: 'Set the pairs',
  shuffle: 'Random team draw',
  rotation: 'Rotation',
  lottery: 'Random line-up',
  replacement: 'Replacement',
  import: 'Past result',
}
function People({ m }: { m: Game }) {
  const { g, go, demo } = useClub(),
    yes = available(g, m)
  return (
    <section className="card">
      <div className="card-head">
        <h2>
          <Users />
          Availability
        </h2>
        <span className="flag">{yes.length} in</span>
      </div>
      {active(g).map((p) => {
        const n = m.waiting.indexOf(p.id)
        const status = m.slots.includes(p.id)
          ? 'Playing'
          : n >= 0
            ? 'Reserve ' + (n + 1)
            : m.answers[p.id] === true
              ? 'Available'
              : m.answers[p.id] === false
                ? 'Out'
                : 'Waiting'
        return (
          <button className="person-row touch" key={p.id} onClick={() => go('player/' + p.id)}>
            <Avatar p={p} />
            <b>{p.name}</b>
            <span className={'flag ' + (m.answers[p.id] ? 'ok' : 'sub')}>{status}</span>
          </button>
        )
      })}
      {demo && !m.score && responded(g, m) < active(g).length && (
        <button className="plain" onClick={() => demo('rsvp', m.id)}>
          Demo · Fill remaining replies
        </button>
      )}
    </section>
  )
}
function LockFour({ m }: { m: Game }) {
  const { g, me, now, move, busy, admin } = useClub()
  const [mode, setMode] = useState<'rotation' | 'lottery'>('rotation')
  const [friendly, setFriendly] = useState(false)
  const yes = available(g, m),
    missing = active(g).length - responded(g, m)
  const cup = currentCup(g, now),
    countsCup = cup && m.starts >= cup.at
  const option = yes.length >= 4 ? lineup(g, m, false, friendly, now) : undefined
  return (
    <section className="card stack">
      <h2>
        <Shuffle />
        Pick the four
      </h2>
      {!option ? (
        <p>
          {4 - yes.length} more {yes.length === 3 ? 'player' : 'players'} needed.{' '}
          {missing > 0 ? missing + ' yet to reply.' : 'Check who can make it.'}
        </p>
      ) : !(admin || m.answers[me] || m.by === me) ? (
        <p>A player who’s in, the booker or your organiser can lock the four.</p>
      ) : (
        <>
          {missing > 0 && (
            <div className="hint warn">
              {missing} yet to reply. Late arrivals will go to the back of the reserve queue.
            </div>
          )}
          {yes.length > 4 && (
            <Tabs
              value={mode}
              label="How to pick"
              onChange={setMode}
              options={[
                ['rotation', 'Rotation'],
                ['lottery', 'Random'],
              ]}
            />
          )}
          {countsCup && (
            <Toggle on={!friendly} onChange={(v) => setFriendly(!v)}>
              Play for {cup.title}
              <small>Cup places prioritise anyone who still needs a turn.</small>
            </Toggle>
          )}
          {option.reason ? (
            <p className="error">{option.reason} Switch off the Cup for a friendly.</p>
          ) : mode === 'rotation' || yes.length === 4 ? (
            <div className="choice-block stack">
              <div className="flex">
                <Stack g={g} list={option.four} size={37} />
                <b>{names(g, option.four, ', ')}</b>
              </div>
              {!!option.queue.length && (
                <small>Reserves in order · {names(g, option.queue, ', ')}</small>
              )}
            </div>
          ) : (
            <p>Four from {yes.length}, then an ordered reserve list. Everyone sees the same result.</p>
          )}
          <small>
            <Lock size={15} /> One pick only. A withdrawal gives the place to the first reserve.
          </small>
          <button
            className="btn primary"
            disabled={busy || !!option.reason}
            onClick={() =>
              move(
                { type: 'lock', game: m.id, mode: yes.length === 4 ? 'rotation' : mode, friendly },
                mode === 'rotation' ? 'Line-up locked' : undefined,
              )
            }
          >
            <Lock />
            {mode === 'lottery' && yes.length > 4 ? 'Draw & lock four' : 'Lock the four'}
          </button>
        </>
      )}
    </section>
  )
}
function Pair({ m }: { m: Game }) {
  const { g, me, admin, busy, move } = useClub()
  const [manual, choose] = useState(false),
    [partner, setPartner] = useState('')
  const options = splits(g, m.slots, m)
  if (!hasFour(m))
    return (
      <section className="card stack">
        <h2>Replacement needed</h2>
        <p>Someone dropped out. The next available player takes their place.</p>
      </section>
    )
  return (
    <section className="card stack">
      <h2>
        <Lock />
        Four locked
      </h2>
      <div className="flex">
        <Stack g={g} list={m.slots} />
        <b>{names(g, m.slots, ', ')}</b>
      </div>
      {m.slots.includes(me) || admin || m.by === me ? (
        <>
          <p>
            Choose the pairs once. The only change after this is a replacement when someone drops out.
          </p>
          <Tabs
            label="Pairing mode"
            value={manual ? 'manual' : 'draw'}
            options={[
              ['draw', 'Random draw'],
              ['manual', 'Choose pairs'],
            ]}
            onChange={(v) => choose(v === 'manual')}
          />
          {manual &&
            options.map((o) => (
              <button
                key={o.four[1]}
                className="pair-choice stack touch"
                aria-pressed={partner === o.four[1]}
                onClick={() => setPartner(o.four[1])}
              >
                <div className="flex">
                  <Stack g={g} list={o.four.slice(0, 2)} size={29} />
                  <b>{names(g, o.four.slice(0, 2))}</b>
                </div>
                <div className="flex">
                  <Stack g={g} list={o.four.slice(2)} size={29} />
                  <b>{names(g, o.four.slice(2))}</b>
                </div>
                <small>
                  {o.together} combined prior appearances as pairs{m.cup ? ' this Cup' : ''}
                </small>
              </button>
            ))}
          <button
            className="btn primary"
            disabled={busy || (manual && !options.some((o) => o.four[1] === partner))}
            onClick={() =>
              move(
                { type: 'pair', game: m.id, partner: manual ? partner : undefined },
                manual ? 'Teams locked' : undefined,
              )
            }
          >
            {manual ? <Lock /> : <Shuffle />}
            {manual ? 'Lock these pairs' : 'Draw & lock teams'}
          </button>
        </>
      ) : (
        <p>Waiting for the players to pick their teams.</p>
      )}
    </section>
  )
}
function pairGoal(stats: ReturnType<typeof record>) {
  const { streak, peak, worst, wins, total } = stats
  if (!total) return 'First outing together'
  if (streak > 0 && streak === peak) return 'A win sets a new best of ' + (streak + 1) + ' in a row'
  if (streak === 1) return 'Can they make it two in a row?'
  if (streak > 1) return streak + ' wins in a row'
  if (streak < -1 && -streak === worst) return 'A win breaks a ' + -streak + '-match losing streak'
  if (!wins) return 'Playing for a first win'
  if (streak < 0) return 'Time to bounce back'
  return 'Chasing win number ' + (wins + 1)
}
function Teams({ m }: { m: Game }) {
  const { g, games, go } = useClub()
  const before = games.filter((x) => x.starts < m.starts)
  return (
    <section className="card stack">
      <div className="card-head">
        <h2>
          <ShieldCheck />
          Teams
        </h2>
        {m.cup && (
          <button className="plain" onClick={() => go('cups/' + m.cup)}>
            Cup standings
          </button>
        )}
      </div>
      {[0, 1].map((i) => {
        const ids = m.slots.slice(i * 2, i * 2 + 2),
          stats = record(before, ids[0], ids[1])
        return (
          <div className="pair-info" key={i}>
            <div className="flex">
              <Stack g={g} list={ids} size={40} />
              <strong>{names(g, ids)}</strong>
              <span className="flag">{i ? 'B' : 'A'}</span>
            </div>
            {!!stats.total && (
              <div className="side-by">
                <small>
                  {counted(stats.wins, 'win')} from {stats.total} · {stats.rate}%
                </small>
                <FormDots values={stats.form} />
              </div>
            )}
            {!m.score && (
              <div className="stake">
                <Zap size={16} />
                {pairGoal(stats)}
              </div>
            )}
          </div>
        )
      })}
      {m.waiting.length > 0 && (
        <div>
          <b>Reserve order</b>
          <p>{m.waiting.map((id, n) => n + 1 + '. ' + name(g, id)).join(' · ')}</p>
        </div>
      )}
    </section>
  )
}
function Tip({ m }: { m: Game }) {
  const { me, now, g, move, go } = useClub()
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
          Predictions
        </h2>
        <button className="plain" onClick={() => go('stats/picks')}>
          League
        </button>
      </div>
      {open ? (
        <>
          <p>Call the sets before {m.time}. Three points for the winner, five for an exact score.</p>
          <div className="side-by">
            <b>A · {names(g, m.slots.slice(0, 2))}</b>
            <b>B · {names(g, m.slots.slice(2))}</b>
          </div>
          <div className="tip-options">
            {choices.slice(0, more ? 9 : 4).map((sets) => (
              <button
                key={sets.join()}
                aria-pressed={sets.join() === p?.sets.join()}
                onClick={() => move({ type: 'predict', game: m.id, sets }, 'Prediction saved')}
              >
                {sets.join('–')}
              </button>
            ))}
          </div>
          <button className="plain align-start" onClick={() => set(!more)}>
            {more ? 'Fewer scores' : 'Other scores'}
          </button>
          <div className="side-by">
            <b>{p ? 'Your call · ' + p.sets.join('–') : 'Make a pick'}</b>
            <small>{counted(list.length, 'pick')} · Hidden until start</small>
          </div>
        </>
      ) : (
        <div>
          {list.map((id) => (
            <div className="person-row" key={id}>
              <Avatar p={player(g, id)} size={29} />
              <b>{name(g, id)}</b>
              <span>{m.predictions[id]?.sets.join('–') || 'Sealed'}</span>
              {confirmed(m, now) && (
                <span className="flag">+{predictPoints(m, m.predictions[id])} pts</span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function Review({ m }: { m: Game }) {
  const { g, now, me, move, demo, busy } = useClub(),
    r = m.review
  const [edit, set] = useState(false)
  const playing = m.slots.includes(me),
    final = confirmed(m, now)
  const [current, correction] = [m.score, r?.change?.score]
  if (!current) {
    if (m.starts > now)
      return (
        <div className="card stack">
          <h2>
            <Clock3 />
            Score opens at {m.time}
          </h2>
          <p>One of the four players can enter the score once the game starts.</p>
          {demo && (
            <button className="btn soft" onClick={() => demo('play', m.id)}>
              Demo · Skip to scoring
            </button>
          )}
        </div>
      )
    if (!playing) return <div className="hint">Waiting for a player to submit the score.</div>
    return (
      <section className="card stack">
        <h2>
          <PenLine />
          Enter the score
        </h2>
        <ScoreEditor
          slots={m.slots}
          label="Send for approval"
          onSubmit={(score) =>
            move({ type: 'score', game: m.id, score }, 'Score sent to the four players')
          }
        />
      </section>
    )
  }
  const text = [
    g.name + ' · ' + pretty(m.day),
    names(g, m.slots.slice(0, 2)) + ' vs ' + names(g, m.slots.slice(2)),
    scoreLine(current),
  ].join('\n')
  return (
    <section className="card stack">
      <div className="card-head">
        <h2>
          <ShieldCheck />
          {final ? 'Final score' : correction ? 'Pick the right score' : 'Review the score'}
        </h2>
        {final && <Share text={text} />}
      </div>
      {!final && r && (
        <p>
          {correction
            ? 'Automatic approval is paused. All four players need to agree.'
            : 'Confirm by ' +
              date(due(m)) +
              ' UK time. The score counts after 12 hours unless challenged.'}
        </p>
      )}
      {[current, ...(!final && correction ? [correction] : [])].map((s, j) => {
        const approved = j ? r?.change?.approved : r?.approved
        const by = j ? r?.change?.by : r?.by
        return (
          <div className="choice-block stack" key={j}>
            {by && (
              <small>
                {j ? 'Suggestion by ' : 'Posted by '}
                {name(g, by)}
              </small>
            )}
            {[0, 1].map((i) => (
              <div key={i} className="score-row">
                <Stack g={g} list={m.slots.slice(i * 2, i * 2 + 2)} size={28} />
                <b>{names(g, m.slots.slice(i * 2, i * 2 + 2))}</b>
                {s.sets.map((set, k) => (
                  <strong key={k} className={set[i] > set[1 - i] ? 'pop' : ''}>
                    {set[i]}
                  </strong>
                ))}
              </div>
            ))}
            {s.timed && <small>Timed finish</small>}
            {!final && approved && (
              <div className="flex">
                <Stack g={g} list={approved} size={26} />
                <small>{approved.length} of 4 approved</small>
              </div>
            )}
            {!final && playing && (
              <button
                className={'btn ' + (approved?.includes(me) ? 'soft' : 'primary')}
                disabled={busy || approved?.includes(me)}
                onClick={() =>
                  move({ type: 'approve', game: m.id, change: !!j, round: round(m) }, 'Vote saved')
                }
              >
                <ThumbsUp />
                {approved?.includes(me) ? 'Approved' : j ? 'Approve correction' : 'Approve score'}
              </button>
            )}
          </div>
        )
      })}
      {!final && playing && (
        <button className="plain" onClick={() => set(!edit)}>
          {edit ? 'Keep reviewing' : 'Suggest a different score'}
        </button>
      )}
      {edit && !final && playing && (
        <ScoreEditor
          initial={correction || current}
          slots={m.slots}
          label="Send correction"
          onSubmit={async (score) => {
            if (await move({ type: 'suggest', game: m.id, score, round: round(m) }, 'Correction sent'))
              set(false)
          }}
        />
      )}
      {!final && demo && (
        <button className="btn soft compact" onClick={() => demo('approve', m.id)}>
          Demo · Agree on {correction ? 'correction' : 'score'}
        </button>
      )}
      {final && (
        <small>
          {m.imported
            ? 'Imported from history'
            : r?.acceptedAt
              ? 'All four approved'
              : 'Confirmed after 12 hours'}
        </small>
      )}
    </section>
  )
}
function ReactionBar({ m }: { m: Game }) {
  const { move, me, g } = useClub()
  const [own, set] = useState('')
  const options = Array.from(new Set(['🔥', '👏', '😂', '🏆', '🫡', ...Object.values(m.reactions)]))
  const react = (v: string) => move({ type: 'react', game: m.id, emoji: m.reactions[me] === v ? '' : v })
  return (
    <section className="card stack">
      <h2>
        <SmilePlus />
        Match reactions
      </h2>
      <div className="button-row reacts">
        {options.map((o) => {
          const voters = Object.keys(m.reactions).filter((key) => m.reactions[key] === o)
          return (
            <button
              key={o}
              title={names(g, voters, ', ')}
              aria-pressed={o === m.reactions[me]}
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
          aria-label="Custom reaction"
          placeholder="Any emoji"
          value={own}
          maxLength={24}
          onChange={(e) => set(e.target.value)}
        />
        <button className="btn soft compact" disabled={!own.trim() || !isEmoji(own.trim())}>
          React
        </button>
      </form>
    </section>
  )
}
export function Match({ m }: { m: Game; tab?: string }) {
  const { g, me, admin, go, move, now, replay } = useClub()
  const full = hasFour(m),
    canEdit = !m.score && m.starts > now && (admin || me === m.by)
  const random = m.records.filter((r) => r.kind === 'lottery' || r.kind === 'shuffle')
  return (
    <Page
      title={pretty(m.day, true)}
      subtitle={timeLabel(m) + ' · ' + [m.venue, m.court].filter(Boolean).join(' · ')}
      action={
        g.settings.chat ? (
          <button className="btn soft" onClick={() => go('chat/' + m.id)}>
            <MessageCircle />
            Chat{m.messages?.length ? ' · ' + m.messages.length : ''}
          </button>
        ) : (
          <span className="flag">{statusOf(g, m, me, now)}</span>
        )
      }
    >
      <div className="split">
        <div className="stack">
          {!m.score && m.starts > now && (
            <section className="card stack">
              <div className="card-head">
                <h2>Can you play?</h2>
                <span className="flag">{statusOf(g, m, me, now)}</span>
              </div>
              <RSVP m={m} />
            </section>
          )}
          {!m.slots.length ? (
            <LockFour m={m} />
          ) : !full || !m.paired ? (
            <Pair m={m} />
          ) : (
            <>
              {(m.score || m.starts <= now) && <Review m={m} />}
              <Teams m={m} />
              {!m.imported && <Tip m={m} />}
              {!m.score && m.starts > now && <Review m={m} />}
            </>
          )}
          {m.records.length > 0 && (
            <section className="card stack">
              <h2>
                <Lock />
                Pick history
              </h2>
              {random.map((r) => (
                <button key={r.id} className="btn soft" onClick={() => replay(r)}>
                  <Play />
                  Replay {r.kind === 'lottery' ? 'line-up' : 'team draw'}
                </button>
              ))}
              <button className="plain" onClick={() => go('receipts/' + m.id)}>
                View pick records · {m.records.length}
              </button>
            </section>
          )}
        </div>
        <div className="stack">
          {!m.imported && !m.score && <People m={m} />}
          <ReactionBar m={m} />
          {g.settings.chat && (
            <button className="link-row card" onClick={() => go('chat/' + m.id)}>
              <MessageCircle />
              Match chat <span className="flag">{m.messages?.length || 0}</span>
            </button>
          )}
          {!m.score && !full && <RotationBox m={m} />}
          <section className="card stack">
            <h2>
              <CalendarDays />
              Booking
            </h2>
            <p>
              {[m.venue, m.court].filter(Boolean).join(' · ')}
              <br />
              {m.day} · {timeLabel(m)} UK
              <br />
              {m.minutes} min · Added by {name(g, m.by)}
            </p>
            {m.link && (
              <a href={m.link} className="btn soft" rel="noopener noreferrer" target="_blank">
                Open Playtomic
              </a>
            )}
            {canEdit && (
              <button className="btn soft" onClick={() => go('edit/' + m.id)}>
                Edit booking
              </button>
            )}
            {(admin || (me === m.by && !m.slots.length && !m.score)) && !m.cup && (
              <button
                className="plain danger"
                onClick={async () => {
                  if (
                    confirm(
                      (m.score
                        ? 'Remove this result from the stats'
                        : 'Cancel this booking in Padel Riot') +
                        ' and notify the squad? This won’t change your court reservation.',
                    )
                  )
                    if (await move({ type: 'remove', game: m.id }, 'Removed')) go('matches')
                }}
              >
                {m.score ? 'Remove result' : 'Cancel match'}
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
    <Page title="Pick records" subtitle={pretty(m.day) + ' · ' + m.venue}>
      <div className="stack narrow">
        <div className="hint">
          <ShieldCheck />
          {demo
            ? 'Demo records are stored on this device and have no digital signatures.'
            : valid === undefined
              ? 'Checking digital signatures…'
              : valid
                ? 'Signatures match this squad’s key and each record links to the previous one.'
                : 'Couldn’t verify this record. Check with your organiser.'}
        </div>
        {m.records.map((r) => (
          <section className="card stack" key={r.id}>
            <h2>{verbs[r.kind]}</h2>
            <b>
              {name(g, r.actor)} · {date(r.at)} UK
            </b>
            <p>Available · {names(g, r.eligible, ', ')}</p>
            <div className="flex">
              <Stack g={g} list={r.four} />
              <b>
                {['manual', 'shuffle', 'import'].includes(r.kind)
                  ? names(g, r.four.slice(0, 2)) + ' vs ' + names(g, r.four.slice(2))
                  : names(g, r.four, ', ')}
              </b>
            </div>
            {r.queue.length > 0 && <p>Reserve order · {names(g, r.queue, ', ')}</p>}
            {['lottery', 'shuffle'].includes(r.kind) && (
              <button className="btn soft" onClick={() => replay(r)}>
                <Play />
                Replay draw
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
          Download records
        </button>
        <small>
          Signatures help detect changes to the saved picks. They don’t certify the server’s random
          number generator.
        </small>
      </div>
    </Page>
  )
}

function Post({ m, post }: { m: Game; post: NonNullable<Game['messages']>[number] }) {
  const { me, admin, g, games, move, go } = useClub()
  const readers = Object.keys(m.seen || {}).filter((id) => id !== me && m.seen![id] === post.id)
  const stats = record(games, post.by)
  return (
    <article className={'post ' + (post.by === me ? 'my-post' : '')}>
      <button className="chat-avatar" onClick={() => go('player/' + post.by)}>
        <Avatar p={player(g, post.by)} size={35} form={stats.form} />
        <span role="tooltip">{stats.form.length ? <FormDots values={stats.form} /> : 'No results'}</span>
      </button>
      <div>
        <div className="chat-author">
          <b>{name(g, post.by)}</b>
          <small title={date(post.at)}>{clockLabel(post.at)}</small>
          {!!readers.length && (
            <span title={'Seen by ' + names(g, readers, ', ')}>
              <Stack g={g} size={19} list={readers} />
            </span>
          )}
          {(admin || post.by === me) && (
            <button
              aria-label="Remove message"
              className="chat-erase"
              onClick={() => {
                if (confirm('Remove this message for the squad?'))
                  void move({ type: 'erase', game: m.id, message: post.id })
              }}
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
        <div className="bubble">{post.text}</div>
      </div>
    </article>
  )
}
export function MatchChat({ m }: { m: Game }) {
  const { me, g, move, busy, go } = useClub()
  const [text, set] = useState('')
  const list = m.messages || [],
    last = list.at(-1)
  const listEl = useRef<HTMLDivElement>(null),
    scrollDown = useRef(true)
  useEffect(() => {
    const box = listEl.current
    if (!box || !last) return
    if (scrollDown.current || last.by === me) box.scrollTop = box.scrollHeight
  }, [last?.id])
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
      title="Match chat"
      subtitle={pretty(m.day) + ' · ' + m.time}
      action={
        <button className="btn soft compact" onClick={() => go('match/' + m.id)}>
          View match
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
            {!list.length && <p>Who’s bringing the balls?</p>}
            {list.map((post, i) => (
              <div key={post.id}>
                {(!i || localTime(post.at).day !== localTime(list[i - 1].at).day) && (
                  <div className="chat-day">{pretty(localTime(post.at).day)}</div>
                )}
                <Post post={post} m={m} />
              </div>
            ))}
          </div>
          <form
            className="compose"
            onSubmit={async (e) => {
              e.preventDefault()
              if (text.trim() && (await move({ type: 'post', game: m.id, text: text.trim() })))
                set((v) => (v === text ? '' : v))
            }}
          >
            <input
              autoComplete="off"
              aria-label="Message"
              placeholder="Message the squad…"
              maxLength={300}
              value={text}
              onChange={(e) => set(e.target.value)}
            />
            <button className="icon-btn" aria-label="Send message" disabled={busy || !text.trim()}>
              <Send />
            </button>
          </form>
        </section>
        <aside className="stack">
          <ReactionBar m={m} />
          <div className="hint">
            <Lock />
            Everyone in {g.name} can see this chat. Small photos show who’s caught up. The last 60
            messages are kept.
          </div>
        </aside>
      </div>
    </Page>
  )
}
