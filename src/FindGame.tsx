import { useState } from 'react'
import {
  CalendarSearch,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Send,
} from 'lucide-react'
import { NightCourt } from './NightCourt'
import { useWidth } from './useWidth'
import { chooseCandidate, dayOffset, tentativeVotes } from './paint'
import { MonthPicker, TimePaint, civil } from './TimePaint'
import {
  type AvailabilityPoll,
  type ID,
  active,
  name,
  player,
  city,
  sameZone,
  pretty,
  shift,
  zone,
} from './display'
import {
  dayRange,
  openWindows,
  pollsFull,
  pollRange,
  timeSlots,
  windowResults,
  type GameSlot,
} from '../shared/windows'
import { tr, locale, languageQuery } from './language'
import { useClub } from './context'
import { Stack, Share, Tabs } from './ui'
import { keepFieldVisible } from './When'
import { PlayerLink } from './PlayerLink'
import './find-game.css'

import { periodLabel } from './period'
export const slotTitle = (s: GameSlot) => pretty(s.day) + ' · ' + periodLabel(s.part)
function format(day: string, style: Intl.DateTimeFormatOptions) {
  return new Date(day + 'T12:00:00Z').toLocaleDateString(locale(), { ...style, timeZone: 'UTC' })
}
function rangeTitle(from: string, to: string) {
  if (from === to) return pretty(from, true)
  const year = from.slice(0, 4) !== to.slice(0, 4) ? 'numeric' : undefined
  const d = (day: string) => format(day, { day: 'numeric', month: 'short', year })
  return d(from) + ' – ' + d(to)
}
export function PollLimit() {
  const { go } = useClub()
  return (
    <section className="card stack narrow">
      <p role="status">{tr('Eight polls are open. Close one before starting another.')}</p>
      <button className="btn soft" onClick={() => go('matches')}>
        <CalendarSearch /> {tr('View all')} <ChevronRight />
      </button>
    </section>
  )
}

export function StartPoll() {
  const { go } = useClub()
  return (
    <button type="button" className="btn soft find-launch" onClick={() => go('find')}>
      <CalendarSearch />
      {tr('Find a night')}
    </button>
  )
}
function Connection({ p }: { p: AvailabilityPoll }) {
  const { g } = useClub()
  return (
    <span className="find-host">
      <PlayerLink id={p.by} size={25} />
      <span aria-hidden="true">·</span>
      {!sameZone(p.timeZone) && (
        <>
          <span>{city(p.timeZone)}</span>
          <span aria-hidden="true">·</span>
        </>
      )}
      {tr('{0} of {1} replied', Object.keys(p.votes).length, active(g).length)}
    </span>
  )
}
export function PollPreview({ p }: { p: AvailabilityPoll }) {
  const { g, me, go, now } = useClub()
  const best = windowResults(g, p, now).best[0]
  const voted = p.votes[me] !== undefined
  return (
    <section className="card find-preview">
      <CalendarSearch aria-hidden="true" />
      <div>
        <span className="flag">{tr('Find a night')}</span>
        <h2>{rangeTitle(p.from, p.to)}</h2>
        <Connection p={p} />
      </div>
      {best && (
        <div className="find-leading">
          <Stack profiles g={g} list={best.players} size={28} limit={4} />
          <span>
            {slotTitle(best)} <b>{tr('{0} available', best.players.length)}</b>
          </span>
        </div>
      )}
      <button className={'btn ' + (voted ? 'soft' : 'primary')} onClick={() => go('find/' + p.id)}>
        {voted ? tr('View poll') : tr('Add my times')}
        <ChevronRight />
      </button>
    </section>
  )
}

export function PollTop({ title, action }: { title: React.ReactNode; action?: React.ReactNode }) {
  const { back } = useClub()
  return (
    <header className="ask-cap">
      <button type="button" className="icon-btn return" aria-label={tr('Back')} onClick={back}>
        <ChevronLeft />
      </button>
      <b>{title}</b>
      {action}
    </header>
  )
}
export function NewPoll() {
  const { g, me, move, go, now, busy, demo } = useClub()
  const timeZone = g.settings.timeZone ?? zone
  const initial = pollRange(now, timeZone)
  const [from, start] = useState(initial.from),
    [to, end] = useState(initial.to)
  const [picked, pick] = useState<string[]>([])
  const full = pollsFull(g, now)
  const same = openWindows(g, now).find((p) => p.from === from && p.to === to && p.timeZone === timeZone)
  const slots = from >= initial.today ? timeSlots({ from, to, timeZone }, now) : []
  const selected = slots.map((s) => s.key).filter((k) => picked.includes(k))
  const graph = tentativeVotes(slots, me, selected)
  function range(a: string, b: string) {
    start(a)
    end(b)
    pick((prev) => prev.filter((k) => k.slice(0, 10) >= a && k.slice(0, 10) <= b))
  }
  const monday = shift(initial.today, 7 - dayOffset(initial.today))
  const startWeek = shift(initial.today, Math.max(0, 5 - dayOffset(initial.today)))
  const presets = [
    [tr('Next seven days'), initial.from, initial.to],
    [tr('Next week'), monday, shift(monday, 6)],
    [tr('This weekend'), startWeek, shift(monday, -1)],
    [tr('Today'), initial.today, initial.today],
  ]
  async function submit() {
    if (full || busy || !valid || same) return
    const r = await move(
      { type: 'findGame', from, to, ...(selected.length ? { choices: selected } : {}) },
      demo ? tr('Demo poll created') : tr('Availability check sent'),
    )
    if (r?.windowId) go('find/' + r.windowId)
  }
  const valid = dayRange(from, to).length > 0 && slots.length > 0
  return (
    <div className="date-ask" onFocus={keepFieldVisible}>
      <PollTop title={tr('Find a night')} />
      <h1 className="night-shout">{tr('Which nights?')}</h1>
      <p aria-live="polite">{tr('{0}. Nothing’s booked and nobody’s in yet.', rangeTitle(from, to))}</p>
      {same ? (
        <div className="plan-info" role="status">
          <strong>{tr('{0}’s already asking about those dates', name(g, same.by))}</strong>
          <Connection p={same} />
          <p>{tr('Add your times to that one instead of splitting the vote.')}</p>
        </div>
      ) : full ? (
        <div className="plan-info" role="status">
          <strong>{tr('Eight polls are open. That’s the limit')}</strong>
          <p>{tr('Close one that’s run its course, or ask whoever started it to.')}</p>
          {openWindows(g, now).map((p) => (
            <button key={p.id} className="night-row" onClick={() => go('find/' + p.id)}>
              <b>{tr('{0}’s poll', name(g, p.by))}</b>
              <span>{rangeTitle(p.from, p.to)}</span>
              <ChevronRight />
            </button>
          ))}
        </div>
      ) : null}
      <div className="ask-presets">
        {presets.map(([label, a, b]) => (
          <button key={label} aria-pressed={a === from && b === to} onClick={() => range(a, b)}>
            {label}
          </button>
        ))}
      </div>
      {!valid && (
        <div role="alert" className="plan-info">
          {tr('Choose up to 31 days starting today or later.')}
        </div>
      )}
      <div className="ask-pair">
        <MonthPicker key={initial.today} today={initial.today} from={from} to={to} change={range} />
        <div className="ask-times">
          <h2>{tr('Your times, while you’re here')}</h2>
          <TimePaint
            key={from + to}
            slots={graph.slots}
            selected={selected}
            set={pick}
            disabled={!!same || full || busy}
          />
          <p>
            {tr('Leave it blank and answer later.')} {city(timeZone)}
          </p>
        </div>
      </div>
      <div className="ask-act find-save">
        {same ? (
          <button className="btn primary" onClick={() => go('find/' + same.id)}>
            {tr('Open the poll')}
          </button>
        ) : full ? (
          <button className="btn primary" onClick={() => go('matches')}>
            {tr('Back to Matches')}
          </button>
        ) : (
          <button className="btn primary" disabled={busy || !valid} onClick={submit}>
            <Send />
            {tr('Ask everyone')}
          </button>
        )}
        {!!selected.length && <small role="status">{tr('{0} selected', selected.length)}</small>}
      </div>
    </div>
  )
}

export function needed(n: number) {
  return n >= 4
    ? tr('Enough for a game')
    : n === 3
      ? tr('One more needed')
      : n === 2
        ? tr('Two more needed')
        : tr('Three more needed')
}
export function longSlot(s: GameSlot) {
  return civil(s.day, { weekday: 'long' }) + ' ' + periodLabel(s.part).toLocaleLowerCase(locale())
}
function Story({
  p,
  top,
  dirty,
  count,
  first,
}: {
  first: boolean
  p: AvailabilityPoll
  top?: GameSlot
  dirty: boolean
  count: number
}) {
  const { g, me, go, admin } = useClub()
  const ready = !!top && top.players.length >= 4
  const Heading = first ? 'h1' : 'h2'
  return (
    <div className="ask-story" aria-live="polite">
      <Heading className="night-shout">
        {!top
          ? tr('When are you free?')
          : !ready
            ? tr('Nobody’s at four yet.')
            : tr('{0}. {1} free.', longSlot(top), top.players.length)}
      </Heading>
      {top && (
        <p>
          {dirty
            ? ready &&
              top.players.length === 4 &&
              top.players.includes(me) &&
              !p.votes[me]?.includes(top.key)
              ? tr('You make it four. Send it.')
              : tr('{0} is closest. Send your times.', longSlot(top))
            : ready
              ? tr(
                  '{0} can all make it. Book a court, then come back and say so.',
                  new Intl.ListFormat(locale(), { type: 'conjunction' }).format(
                    top.players.map((id) => name(g, id)),
                  ),
                )
              : slotTitle(top) + ' · ' + needed(top.players.length)}
        </p>
      )}
      {top && (
        <NightCourt
          layout={top.players.length > 4 ? 'net' : 'partners'}
          moment="find"
          turf="blue"
          players={Array.from({ length: Math.max(top.players.length, 4) }, (_, i) =>
            player(g, top.players[i]),
          )}
          select={(who) => go('player/' + who.id)}
        />
      )}
      {!top && <p>{tr('The best times will appear as people reply.')}</p>}
      {ready && !dirty && count > 0 && (admin || me === p.by) && (
        <a href="https://app.playtomic.com/" target="_blank" rel="noreferrer" className="plain">
          {tr('Open Playtomic')}
          <ArrowUpRight size={16} />
        </a>
      )}
    </div>
  )
}
export function ClosePollButton({
  id,
  by,
  n,
  single = false,
}: {
  id: ID
  by: ID
  n: number
  single?: boolean
}) {
  const { me, g, admin, busy, decide, go, move } = useClub()
  if (!admin && by !== me) return null
  const title = single ? tr('Close {0}’s question?', name(g, by)) : tr('Close {0}’s poll?', name(g, by))
  const detail = single
    ? tr('{0} said they could. Nothing gets booked.', n)
    : n === 1
      ? tr('One person has replied. Their times go with it, and nothing gets booked.')
      : tr('{0} people have replied. Their times go with it, and nothing gets booked.', n)
  return (
    <button
      type="button"
      className="plain find-close"
      disabled={busy}
      onClick={async () => {
        if (
          (await decide(tr('Close it'), title + ' ' + detail, true, tr('Keep it open'))) &&
          (await move({ type: 'closePoll', poll: id }))
        )
          go('matches')
      }}
    >
      {single ? tr('Close it') : tr('Close this poll')}
    </button>
  )
}

function Results({
  p,
  best,
  dirty,
  submit,
  showMine,
  stale,
  first,
}: {
  first: boolean
  stale: boolean
  p: AvailabilityPoll
  best: GameSlot[]
  dirty: boolean
  submit: () => void
  showMine: () => void
}) {
  const { g, me, admin, now, go, busy } = useClub()
  const { pending, unavailable } = windowResults(g, p, now)
  const [chosen, choose] = useState('')
  const [more, expand] = useState(false)
  const selected = chooseCandidate(best, chosen),
    ready = !!selected && selected.players.length >= 4
  const others = best.filter((s) => s !== selected)
  const manage = admin || me === p.by
  const Subtitle = first ? 'h2' : 'h3'
  return (
    <section className="find-results">
      <div className="find-result" data-choice={selected?.key}>
        <Story first={first} p={p} top={selected} count={best.length} dirty={dirty} />
        {selected && (
          <div className="find-faces">
            {selected.players.map((id) => (
              <PlayerLink id={id} key={id} size={26} showForm />
            ))}
          </div>
        )}
      </div>
      {others.length > 0 && (
        <>
          <Subtitle>{ready ? tr('Next best') : tr('Closest first')}</Subtitle>
          <div className="ask-rows">
            {(more ? others : others.slice(0, 4)).map((slot) => (
              <button
                className="night-row find-result"
                data-choice={slot.key}
                type="button"
                key={slot.key}
                onClick={() => choose(slot.key)}
              >
                <strong className="ask-count" data-four={slot.players.length >= 4 || undefined}>
                  {slot.players.length}
                </strong>
                <span className="grow">
                  <b>{slotTitle(slot)}</b>
                  <small>{needed(slot.players.length)}</small>
                </span>
                <Stack g={g} list={slot.players} limit={4} size={27} />
              </button>
            ))}
          </div>
          {others.length > 4 && (
            <button className="plain" aria-expanded={more} onClick={() => expand(!more)}>
              {more ? tr('Show less') : tr('All times · {0}', best.length)}
            </button>
          )}
        </>
      )}
      {(pending.length > 0 || unavailable.length > 0) && (
        <div className="ask-hold">
          {pending.length > 0 && (
            <>
              <Subtitle>{tr('Who hasn’t said')}</Subtitle>
              <div className="ask-who">
                {pending.map((id) => (
                  <PlayerLink id={id} key={id} size={33} />
                ))}
              </div>
            </>
          )}
          {unavailable.length > 0 && (
            <>
              <Subtitle>{tr('None of these work')}</Subtitle>
              <div className="ask-who">
                {unavailable.map((id) => (
                  <PlayerLink id={id} key={id} size={33} />
                ))}
              </div>
            </>
          )}
        </div>
      )}
      <ClosePollButton id={p.id} by={p.by} n={Object.keys(p.votes).length} />
      <div className="ask-act">
        {dirty ? (
          <button type="button" className="btn primary" disabled={busy} onClick={submit}>
            {tr('Send my times')}
          </button>
        ) : ready && manage ? (
          <button
            type="button"
            className="btn primary"
            disabled={busy || stale}
            onClick={() => go('find/' + p.id + '/' + selected.key)}
          >
            {tr('We’ve booked it')}
          </button>
        ) : (
          <button type="button" className="btn soft" onClick={showMine}>
            {tr('My times')}
          </button>
        )}
      </div>
    </section>
  )
}

type Ballot = { before: string[] | null; next: string[] }
export function PollPage({ p }: { p: AvailabilityPoll }) {
  const { base, demo, me, g, busy, move, now } = useClub()
  const saved = p.votes[me] ?? null
  const [draft, edit] = useState<Ballot>()
  const [tab, setTab] = useState(saved !== null && saved.length ? 'best' : 'mine')
  const [sent, posted] = useState(false)
  const wide = useWidth(1100),
    beside = useWidth(760)
  const stale = !!draft && JSON.stringify(draft.before) !== JSON.stringify(saved)
  const incoming = windowResults(g, p, now)
  const selected = incoming.slots
    .filter((s) => (!stale && draft ? draft.next : (saved ?? [])).includes(s.key))
    .map((s) => s.key)
  const dirty = !!draft && !stale && JSON.stringify(saved ?? []) !== JSON.stringify(selected)
  const graph = tentativeVotes(incoming.slots, me, selected)
  const leader = graph.best[0]
  const enough = leader && leader.players.length >= 4
  const title = rangeTitle(p.from, p.to)
  const text = [
    '🎾 ' + g.name + ' · ' + tr('Who’s free?'),
    sameZone(p.timeZone) ? title : title + ' · ' + city(p.timeZone),
    tr('No court booked yet'),
    ...(demo ? [] : [location.origin + '/' + languageQuery() + '#' + base + '/find/' + p.id]),
  ].join('\n')
  const simulate = demo && active(g).some((x) => x.id !== me && !p.votes[x.id])
  function switchTo(next: string) {
    setTab(next)
    window.scrollTo({ top: 0 })
  }
  function paint(times: string[]) {
    posted(false)
    edit({ before: draft?.before === undefined ? saved : draft.before, next: times })
  }
  async function save(next: string[]) {
    if (busy || stale) return
    if (
      await move(
        { type: 'windowVote', poll: p.id, choices: next, previous: saved },
        next.length ? tr('Availability saved') : tr('Marked unavailable'),
      )
    ) {
      edit(undefined)
      posted(true)
      if (!next.length) switchTo('mine')
    }
  }
  const painted = dirty && enough && leader.players.includes(me) && !saved?.includes(leader.key)
  const thisDay = pollRange(now, p.timeZone).today
  const nextMonday = shift(thisDay, 7 - dayOffset(thisDay))
  const nextWeek = p.from >= nextMonday && p.to <= shift(nextMonday, 6)
  const none = saved !== null && !saved.length && !dirty
  const side = beside && !wide
  return (
    <div className="date-ask" data-vote="true" onFocus={keepFieldVisible}>
      <PollTop
        title={tr('{0}’s poll', name(g, p.by)) + ', ' + title}
        action={<Share label={tr('Share')} text={text} />}
      />
      <div className="find-mobile-tabs">
        <Tabs
          label={tr('Find a night')}
          value={tab}
          options={[
            ['mine', tr('My times')],
            ['best', tr('Best times')],
          ]}
          onChange={switchTo}
        />
      </div>
      {stale && (
        <div className="plan-info" role="alert">
          <strong>{tr('You changed these on your other phone')}</strong>
          <p>{tr('This is the latest. Nothing you sent there was lost.')}</p>
          <button
            className="btn soft"
            onClick={() => {
              edit({ before: saved, next: saved ?? [] })
              posted(false)
            }}
          >
            {tr('View latest reply')}
          </button>
        </div>
      )}
      <div className="ask-columns" data-tab={tab}>
        {(side || tab === 'mine') && (
          <section className="ask-times">
            <header className="paint-summary">
              <div>
                <h1 className="night-shout">
                  {none
                    ? nextWeek
                      ? tr('Not next week, then.')
                      : tr('None of these work')
                    : tr('When are you free?')}
                </h1>
                <p>
                  {none
                    ? tr(
                        '{0}’s been told none of these work for you. Changed your mind? Paint away.',
                        name(g, p.by),
                      )
                    : wide
                      ? tr('{0}’s after a game. Pick every time you could make.', name(g, p.by))
                      : tr(
                          '{0}’s after a game. Slide your thumb over every time you could make.',
                          name(g, p.by),
                        )}
                </p>
              </div>
              {wide && leader && (
                <button type="button" onClick={() => switchTo('best')} className="closest">
                  <small>{enough ? tr('Best times') : tr('Closest so far')}</small>
                  <strong>{slotTitle(leader)}</strong>
                  <span>{leader.players.length}</span>
                  <small>
                    {painted && leader.players.length === 4
                      ? tr('You make it four. Send it.')
                      : needed(leader.players.length)}
                  </small>
                  <Stack g={g} list={leader.players} limit={4} size={26} />
                </button>
              )}
            </header>
            <TimePaint
              slots={graph.slots}
              large={wide}
              votes={p.votes}
              selected={selected}
              set={paint}
              disabled={busy || stale}
            />
            {!wide && (
              <p className="paint-explain">
                {tr(
                  'Each dot is a place on court. A ball means there’s four. Press a day or a heading for the lot.',
                )}{' '}
                {city(p.timeZone)}
              </p>
            )}
            <div className="ask-act find-save">
              <span role="status" className="paint-count">
                {dirty
                  ? painted && leader.players.length === 4
                    ? tr('You make it four. Send it.')
                    : tr('{0} selected', selected.length)
                  : sent
                    ? tr('Sent')
                    : stale || (!!saved?.length && !!draft)
                      ? tr('{0} selected', selected.length)
                      : ''}
              </span>
              {sent && saved?.length ? (
                <button className="btn primary" onClick={() => switchTo('best')}>
                  {tr('See the best times')}
                </button>
              ) : (
                <button
                  className={'btn ' + (selected.length ? 'primary' : 'soft')}
                  disabled={busy || stale || (selected.length ? !dirty : none)}
                  onClick={() => save(selected)}
                >
                  {selected.length ? tr('Send my times') : tr('None of these work')}
                </button>
              )}
              {selected.length > 0 && (
                <button disabled={busy || stale} className="plain" onClick={() => save([])}>
                  {tr('None of these work')}
                </button>
              )}
            </div>
          </section>
        )}
        {(side || tab === 'best') && (
          <Results
            first={!side}
            stale={stale}
            p={p}
            best={graph.best}
            dirty={dirty}
            submit={() => save(selected)}
            showMine={() => switchTo('mine')}
          />
        )}
      </div>
      <footer className="poll-foot">
        <Connection p={p} />
        {simulate && (
          <button
            type="button"
            className="btn soft"
            onClick={() => {
              demo('replies', p.id)
              switchTo('best')
            }}
          >
            <FlaskConical />
            {tr('Simulate replies')}
          </button>
        )}
      </footer>
    </div>
  )
}
export function PollClosed() {
  const { go } = useClub()
  return (
    <div className="date-ask">
      <PollTop title={tr('Find a night')} />
      <NightCourt players={[null, null, null, null]} layout="partners" moment="find" />
      <h1 className="night-shout">{tr('This one’s closed.')}</h1>
      <p>{tr('This poll is closed.')}</p>
      <button className="btn primary" onClick={() => go('matches')}>
        {tr('Back to Matches')}
      </button>
      <StartPoll />
    </div>
  )
}
