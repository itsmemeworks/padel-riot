import { quantity } from './quantities'
import { useState, type ReactNode } from 'react'
import { Check, ChevronRight, Lock, Moon, Play, Shuffle, Trophy, UserMinus } from 'lucide-react'
import {
  courtName,
  available,
  active,
  responded,
  name,
  player,
  pretty,
  startLabel,
  type Game,
} from './display'
import { currentCup, cupGames, cupLength, lineup, rotation } from '../shared/rotation'
import { NightSheet } from './NightSheet'
import { useClub } from './context'
import { PlayerLink } from './PlayerLink'
import { tr, locale } from './language'
import { Tabs, Toggle } from './ui'
import './pick.css'

type Cutoff = undefined | 0 | 30 | 60
type Choice = 'rotation' | 'lottery' | 'mix'
export function PickConfirmation({
  teams = false,
  message,
  submit,
  close,
}: {
  teams?: boolean
  message: string
  submit: () => void
  close: () => void
}) {
  const { busy } = useClub()
  return (
    <NightSheet
      kind="confirm-pick"
      title={teams ? tr('Draw the teams?') : tr('Draw it at random?')}
      close={close}
      foot={
        <div className="choice-tools">
          <button type="button" className="btn soft" onClick={close}>
            {tr('Not yet')}
          </button>
          <button type="button" className="btn primary" disabled={busy} onClick={submit}>
            <Shuffle />
            {teams ? tr('Draw them') : tr('Draw it')}
          </button>
        </div>
      }
    >
      <p>{message}</p>
    </NightSheet>
  )
}
export function PickChanged({ m, lost = false }: { m: Game; lost?: boolean }) {
  const { go, g, replay, me } = useClub()
  const r = m.records.at(-1)
  const watch =
    r &&
    (['closer', 'shuffle', 'mix', 'lottery'].includes(r.kind) ||
      (r.kind === 'rotation' && !!r.queue.length))
  const close = () => go('match/' + m.id)
  const at = r
    ? new Date(r.at).toLocaleTimeString(locale(), {
        timeZone: m.timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : ''
  return (
    <NightSheet
      kind="confirm-pick"
      title={
        lost
          ? tr('The signal dropped')
          : r && r.actor !== me
            ? tr('{0} got there first', name(g, r.actor))
            : tr('The line-up changed')
      }
      close={close}
      foot={
        <>
          {lost ? (
            <button className="btn primary" onClick={() => window.location.reload()}>
              {tr('Check now')}
            </button>
          ) : watch && r ? (
            <button
              className="btn primary"
              onClick={() => {
                close()
                replay(r)
              }}
            >
              <Play />
              {tr('Watch it')}
            </button>
          ) : null}
          <button className="btn soft" onClick={close}>
            {lost ? tr('Leave it') : tr('Back to the match')}
          </button>
        </>
      }
    >
      {lost ? (
        <p>
          {tr(
            'Your pick may have gone through. Check before anyone tries again. It can’t happen twice.',
          )}
        </p>
      ) : (
        r && (
          <p>
            {tr(
              '{0} saved the pick at {1}. There’s only ever one pick, so yours didn’t go through.',
              name(g, r.actor),
              at,
            )}
          </p>
        )
      )}
    </NightSheet>
  )
}
export function TurnList({ ids, out, starts }: { ids: string[]; out: string[]; starts: number }) {
  const { g, me } = useClub()
  const rows = rotation(g, starts).filter((p) => ids.includes(p.id))
  return (
    <div className="pick-runs">
      {rows.map(({ id, run }) => {
        const rests = out.includes(id)
        return (
          <div key={id} className={'pick-run' + (rests ? ' off' : '')}>
            <PlayerLink id={id} size={40}>
              {id === me ? tr('You') : name(g, id)}
            </PlayerLink>
            <span aria-hidden className="run-sticks">
              {Array.from({ length: Math.min(run, 14) }, (_, i) => (
                <i key={i} />
              ))}
            </span>
            {rests && <b>{tr('Sits out')}</b>}
            <strong aria-label={tr('{0} since a rest', run)}>{run}</strong>
          </div>
        )
      })}
    </div>
  )
}
function BenchRules({
  m,
  value,
  close,
  save,
}: {
  m: Game
  value: Cutoff
  close: () => void
  save: (v: Cutoff) => void
}) {
  const { now } = useClub()
  const [cutoff, choose] = useState<Cutoff>(value)
  const late = cutoff !== undefined && m.starts - cutoff * 60000 <= now
  return (
    <NightSheet
      kind="pick-sheet"
      title={tr('If someone drops out')}
      close={close}
      foot={
        <button className="btn primary tall" disabled={late} onClick={() => save(cutoff)}>
          {tr('Keep these')}
        </button>
      }
    >
      <div role="radiogroup" aria-label={tr('Reserve rules')} className="choice-list">
        {[false, true].map((ask) => (
          <button
            type="button"
            key={String(ask)}
            className="night-row"
            role="radio"
            aria-checked={ask === (cutoff !== undefined)}
            onClick={() => choose(ask ? 0 : undefined)}
          >
            <span className="radio-ball">{ask === (cutoff !== undefined) && <Check size={16} />}</span>
            <span>
              <b>{ask ? tr('Ask the reserves in turn') : tr('First reserve goes straight in')}</b>
              <small>
                {ask
                  ? tr('Each gets a while to say yes before the next.')
                  : tr('No questions. They said yes, so they play.')}
              </small>
            </span>
          </button>
        ))}
      </div>
      {cutoff !== undefined && (
        <>
          <b>{tr('Stop asking')}</b>
          <div className="seg" role="group" aria-label={tr('Stop asking')}>
            {([0, 30, 60] as const).map((minutes) => (
              <button
                type="button"
                key={minutes}
                disabled={m.starts - minutes * 60000 <= now}
                aria-pressed={cutoff === minutes}
                onClick={() => choose(minutes)}
              >
                {minutes === 60
                  ? tr('An hour before')
                  : minutes === 30
                    ? tr('30 min before')
                    : tr('At the start')}
              </button>
            ))}
          </div>
          <b>{tr('How long each person gets')}</b>
          <div className="pick-chips">
            <span>
              <strong>{tr('1 h')}</strong>
              {tr('a day or more to go')}
            </span>
            <span>
              <strong>{tr('30 min')}</strong>
              {tr('six hours or more')}
            </span>
            <span>
              <strong>{tr('5 min')}</strong>
              {tr('any later')}
            </span>
          </div>
          <p className="pick-note">
            <Moon />
            {tr('The clock stops from 22:00 to 08:00, so nobody loses a place in their sleep.')}
          </p>
          {late && <p role="alert">{tr('The reserve list is closed.')}</p>}
        </>
      )}
      <small>{tr('This locks with the four. Two-court nights always use the first one.')}</small>
    </NightSheet>
  )
}
function Places({ ids, hide = false }: { ids: string[]; hide?: boolean }) {
  const { g, me } = useClub()
  return (
    <div className="pick-faces">
      {ids.map((id) => (
        <PlayerLink key={id} id={id} size={ids.length <= 5 ? 55 : 44} faceOnly={hide}>
          {hide ? undefined : id === me ? tr('You') : (player(g, id)?.courtName ?? name(g, id))}
        </PlayerLink>
      ))}
    </div>
  )
}
export function LockFour({
  m,
  nudge,
  friendly,
  setFriendly,
}: {
  m: Game
  nudge: ReactNode
  friendly: boolean
  setFriendly: (v: boolean) => void
}) {
  const { g, me, now, busy, move, admin, status, go } = useClub()
  const [pick, set] = useState<Choice>('rotation')
  const [panel, show] = useState<'rules' | 'confirm' | 'lost'>()
  const [cutoff, deadline] = useState<Cutoff>()
  const yes = available(g, m),
    total = yes.length,
    missing = active(g).length - responded(g, m)
  const two = !!m.secondCourt,
    places = two ? 8 : 4,
    exact = total === places
  const current = currentCup(g, now)
  const cup = !two && current && m.starts >= current.at ? current : undefined
  const canMix = !two && total === 8 && (!cup || friendly)
  const mode = (!two && exact) || (pick === 'mix' && !canMix) ? 'rotation' : pick
  const may = admin || m.answers[me] === true || m.by === me
  const option = total >= places ? lineup(g, m, false, two || friendly, now) : undefined
  const out = option?.queue.slice(two ? 4 : 0) ?? []
  const random = mode === 'lottery'
  const action = option?.reason
    ? tr('Play it as a friendly')
    : random
      ? tr('Draw at random')
      : two
        ? tr('Fill both courts')
        : mode === 'mix'
          ? tr('Lock all eight')
          : exact
            ? tr('Lock the four')
            : out.length === 1
              ? tr('Rest {0}, lock the four', name(g, out[0]))
              : tr('Lock four, rest {0}', out.length)
  const close = () => go('match/' + m.id)
  const late = cutoff !== undefined && m.starts - cutoff * 60000 <= now
  const run = async () => {
    if (!option || busy || late || !may) return
    if (option.reason) {
      setFriendly(true)
      return
    }
    if (random && panel !== 'confirm') {
      show('confirm')
      return
    }
    const reply = await move(
      { type: 'lock', game: m.id, mode, friendly: two || friendly, cutoff: two ? undefined : cutoff },
      mode === 'rotation' ? tr('Line-up locked') : undefined,
    )
    if (reply) close()
    else show('lost')
  }
  if (panel === 'lost') return <PickChanged m={m} lost />
  const title = two ? tr('Who’s on which court?') : exact ? tr('Lock the four?') : tr('Who sits out?')
  return (
    <NightSheet
      kind="pick-sheet"
      title={title}
      close={close}
      foot={
        may &&
        option && (
          <>
            <button
              className="btn primary tall"
              disabled={busy || late || status === 'offline'}
              onClick={run}
            >
              {random ? <Shuffle /> : <Lock />}
              {busy ? tr('Locking it') : action}
            </button>
            {status === 'offline' ? (
              <small role="status">{tr('You’re offline. Reconnect to make the pick.')}</small>
            ) : late ? (
              <small role="alert">{tr('The reserve list is closed.')}</small>
            ) : (
              !exact &&
              !two &&
              mode === 'rotation' &&
              !option.reason && <small>{tr('One pick. No second goes.')}</small>
            )}
          </>
        )
      }
    >
      {!option ? (
        <>
          <p>{quantity('{0} more needed before you can lock the line-up.', places - total)}</p>
          {nudge}
        </>
      ) : (
        <>
          {may && (total > places || two) && (
            <Tabs
              label={tr('How to pick')}
              value={mode}
              options={[
                ['rotation', tr('Fair turns')],
                ['lottery', tr('Random')],
                ...(canMix ? [['mix', tr('Social eight')] as const] : []),
              ]}
              onChange={set}
            />
          )}
          {random ? (
            <>
              <Places ids={yes} />
              <div className="pick-lilac">
                <strong>{tr('{0} in {1}', places, total)}</strong>
                <p>
                  {option.cup
                    ? tr('Cup places prioritise anyone who still needs a turn.')
                    : tr(
                        'That’s everyone’s chance of playing. Runs don’t count, and neither does who presses the button.',
                      )}
                </p>
              </div>
            </>
          ) : two ? (
            <>
              <p>
                {tr(
                  '{0} places, {1} of you. Players with the fewest matches since a rest go first.',
                  places,
                  total,
                )}
              </p>
              {[option.four, option.queue.slice(0, 4)].map((ids, i) => (
                <div key={i} className={i ? 'pick-violet' : 'pick-lilac'}>
                  <b>{courtName(i ? m.secondCourt : m.court)}</b>
                  <Places ids={ids} />
                </div>
              ))}
              {out.length > 0 && <TurnList ids={out} out={out} starts={m.starts} />}
            </>
          ) : mode === 'mix' ? (
            <>
              <Places ids={yes} hide />
              <div className="pick-chips social">
                <span>
                  <strong>14</strong>
                  {tr('games')}
                </span>
                <span>
                  <strong>7</strong>
                  {tr('each')}
                </span>
                <span>
                  <strong>1</strong>
                  {tr('court')}
                </span>
              </div>
              <p>
                {tr(
                  'You partner everyone once and face everyone twice, if the same eight stay to the end. It picks the pairs too.',
                )}
              </p>
              <small>
                {tr(
                  'Somebody may rest twice in a row. It’s one court and a friendly. For two games at once, book two courts.',
                )}
              </small>
            </>
          ) : exact ? (
            <>
              <Places ids={yes} />
              <p>
                {tr(
                  'Exactly four of you, so nobody sits out. Anyone who says yes after this goes in reserve.',
                )}
              </p>
            </>
          ) : (
            <>
              <TurnList ids={yes} out={option.reason ? [] : out} starts={m.starts} />
              <small>
                {option.cup
                  ? tr('Cup places prioritise anyone who still needs a turn.')
                  : tr(
                      'Matches since a rest. Whoever’s played most rests first. Saying you can’t play isn’t a rest.',
                    )}
              </small>
            </>
          )}
          {two && (
            <small>
              {tr(
                'One reserve list covers both courts. Friendlies only, so neither counts for the Cup.',
              )}
            </small>
          )}
          {!may ? (
            <p className="pick-note">
              <Lock />
              {tr('A player who’s in, the booker or your organiser can lock the four.')}
            </p>
          ) : (
            <>
              {option.reason && (
                <p role="alert" className="pick-note blocked">
                  <Trophy />
                  {tr(option.reason)}
                </p>
              )}
              {(cup || (!two && m.starts > now)) && (
                <div className="choice-list">
                  {cup && (
                    <Toggle
                      on={!friendly}
                      onChange={(v) => {
                        setFriendly(!v)
                        if (v && pick === 'mix') set('rotation')
                      }}
                    >
                      <span className="pick-inline">
                        <Trophy />
                        <span>
                          <b>{tr('Counts for {0}', cup.title)}</b>
                          <small>
                            {tr(
                              'Match {0} of {1}',
                              Math.min(cupGames(g, cup).length + 1, cupLength(cup)),
                              cupLength(cup),
                            )}
                          </small>
                        </span>
                      </span>
                    </Toggle>
                  )}
                  {!two && m.starts > now && (
                    <button className="night-row" onClick={() => show('rules')}>
                      <UserMinus />
                      <span className="grow">
                        <b>{tr('If someone drops out')}</b>
                        <small>
                          {cutoff === undefined
                            ? tr('First reserve goes straight in')
                            : tr('Ask the reserves in turn')}
                        </small>
                      </span>
                      <ChevronRight />
                    </button>
                  )}
                </div>
              )}
              {missing > 0 && (
                <>
                  <small>
                    {tr(
                      '{0} yet to reply. Late arrivals will go to the back of the reserve queue.',
                      missing,
                    )}
                  </small>
                  {nudge}
                </>
              )}
            </>
          )}
        </>
      )}
      {panel === 'rules' && (
        <BenchRules
          m={m}
          value={cutoff}
          close={() => show(undefined)}
          save={(x) => {
            deadline(x)
            show(undefined)
          }}
        />
      )}
      {panel === 'confirm' && option && random && may && (
        <PickConfirmation
          message={tr('{0} of {1} play. Nobody can draw again, including you.', places, total)}
          close={() => show(undefined)}
          submit={run}
        />
      )}
    </NightSheet>
  )
}

export function Watching({ m }: { m: Game }) {
  const { go, g } = useClub()
  return (
    <NightSheet kind="pick-sheet" title={tr('Who’s with who?')} close={() => go('match/' + m.id)}>
      <p>
        {tr(
          'The four on court, the booker or your organiser can sort the teams. You’ll see it when they do.',
        )}
      </p>
      <div className="pick-runs">
        {m.slots.map((id) => (
          <PlayerLink
            key={id}
            size={42}
            id={id}
            caption={
              id === g.owner
                ? tr('Organiser, and playing')
                : id === m.by
                  ? tr('Booked it, and playing')
                  : tr('Playing')
            }
          />
        ))}
      </div>
      <small>
        {pretty(m.day)} · {startLabel(m)}
      </small>
    </NightSheet>
  )
}
