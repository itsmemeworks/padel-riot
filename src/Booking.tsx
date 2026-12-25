import { PlayerNames } from './PlayerLink'
import { StartPoll, slotTitle, PollLimit } from './FindGame'
import { fitsSlot, windowBooking, type GameSlot, pollsFull } from '../shared/windows'
import type { AvailabilityPoll } from '../shared/model'
import { problemText, tr, phrase } from './language'
import { standalone } from './edition'
import { readScreen } from './screenshot'
import { useState, useEffect, useRef, type FormEvent } from 'react'
import {
  CalendarPlus,
  ClipboardPaste,
  Download,
  FileUp,
  ImagePlus,
  ShieldCheck,
  Upload,
  Check,
} from 'lucide-react'
import {
  type Booking,
  type Game,
  type Score,
  localTime,
  shift,
  active,
  linkIsPlaytomic,
  playtomicKey,
  scoreLine,
  pretty,
  kickoff,
  startLabel,
  ukZone,
  zone,
  possibleStarts,
} from './display.js'
import { type HistoryEntry } from '../shared/schema.js'
import { conflict, rematch, availability } from '../shared/schedule.js'
import { columns, parseCSV } from '../shared/csv.js'
import {
  shareBooking,
  calendarBooking,
  foundDetails,
  replaceShare,
  verifyBookingDate,
  weekdayMismatch,
} from '../shared/import.js'
import { useClub } from './context'
import { Select, Stack, Tabs, Toggle, download } from './ui.js'
import { Page } from './Club'
import { CourtField, courtHours, YourTime } from './TimeZone'
import { ScoreEditor } from './ScoreEditor'
export function initialBooking(
  venue: string,
  now: number,
  defaultZone = zone,
  m?: Game,
  past = false,
): Booking {
  const timeZone = m ? (m.timeZone ?? zone) : defaultZone
  const { day, time, minutes, court, link } = m || {
    day: shift(localTime(now, timeZone).day, past ? -1 : 1),
    time: '19:00',
    minutes: 90,
    court: '',
    link: '',
  }
  return { day, time, timeZone, later: !!m?.later, minutes, court, link, venue: m?.venue || venue }
}
function BookingFields({
  b,
  onChange,
  asking = false,
}: {
  b: Booking
  asking?: boolean
  onChange: (b: Booking) => void
}) {
  const field = (key: 'day' | 'time' | 'venue' | 'court' | 'link') => ({
    value: b[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange({
        ...b,
        [key]: e.currentTarget.value,
        later: key === 'day' || key === 'time' ? false : b.later,
      }),
  })
  return (
    <>
      <div className="fields two">
        <label>
          {tr('Date')}
          <input type="date" required min="2000-01-01" max="2099-12-31" {...field('day')} />
        </label>
        <label>
          {tr('Start time')}
          <input type="time" required {...field('time')} />
        </label>
      </div>
      <CourtField b={b} onChange={onChange} />
      <label>
        {tr('Duration in minutes')}
        <input
          type="number"
          min={15}
          max={300}
          value={b.minutes || ''}
          onChange={(e) => onChange({ ...b, minutes: Number(e.target.value) })}
          required
        />
      </label>
      <label>
        {tr('Venue')}
        <input maxLength={80} placeholder={tr('Club name')} required {...field('venue')} />
      </label>
      {!asking && (
        <>
          <label>
            {tr('Court')} <small>{tr('Optional')}</small>
            <input maxLength={30} placeholder={tr('Court 2')} {...field('court')} />
          </label>
          <label>
            {tr('Playtomic link')} <small>{tr('Optional')}</small>
            <input
              type="url"
              placeholder="https://app.playtomic.com/…"
              maxLength={1024}
              {...field('link')}
            />
          </label>
          {b.link && !linkIsPlaytomic(b.link) && (
            <p className="error">{tr('Use an HTTPS link from Playtomic or leave this field blank.')}</p>
          )}
        </>
      )}
    </>
  )
}
export function BookingPage({
  m,
  again,
  seed,
  poll,
  windowChoice,
  ask = false,
}: {
  m?: Game
  seed?: Booking
  again?: Game
  poll?: string
  windowChoice?: { p: AvailabilityPoll; slot: GameSlot }
  ask?: boolean
}) {
  const { decide, g, admin, move, busy, go, toast, now } = useClub()
  const [asking, askFirst] = useState(ask)
  const [base] = useState(
    () =>
      seed ??
      (windowChoice
        ? windowBooking(g, windowChoice.p, windowChoice.slot)
        : again
          ? rematch(again, now)
          : poll
            ? availability(g, now, poll)
            : undefined) ??
      initialBooking(g.settings.venue, now, g.settings.timeZone, m),
  )
  const [b, set] = useState(base)
  const [two, both] = useState(!!m?.secondCourt)
  const [courtTwo, second] = useState(m?.secondCourt ?? '')
  const secondCourt =
    !asking && !m?.slots.length ? (two ? courtTwo.trim() : m?.secondCourt ? '' : undefined) : undefined
  const invalidCourts =
    !asking &&
    two &&
    (!b.court.trim() ||
      !courtTwo.trim() ||
      b.court.trim().toLowerCase() === courtTwo.trim().toLowerCase())
  const [manual, remember] = useState<Partial<Booking>>({})
  const [review, needsReview] = useState(false)
  const [checked, check] = useState(false)
  const [pending, unapplied] = useState(false)
  const atLimit = asking && pollsFull(g, now)
  const pollProblem = windowChoice
    ? windowChoice.slot.players.length < 4
      ? tr('Fewer than four players are free. Check the poll again.')
      : !fitsSlot(b, windowChoice.p, windowChoice.slot.key)
        ? tr('Check the date and time against the selected slot.')
        : ''
    : ''
  const confirmTime = review || possibleStarts(b).length === 2 || (!asking && (!!again || !!poll))
  const existing = conflict(g, asking ? { ...b, link: '', court: '' } : { ...b, secondCourt }, m?.id)
  function edit(next: Booking) {
    remember({
      ...manual,
      ...Object.fromEntries(Object.entries(next).filter(([k, v]) => b[k as keyof Booking] !== v)),
    })
    set(next)
    check(false)
  }
  const [reading, scanning] = useState(false)
  const reader = useRef<AbortController | undefined>(undefined)
  useEffect(() => () => reader.current?.abort(), [])
  const [raw, paste] = useState(''),
    [found, show] = useState('')
  const [error, warn] = useState('')
  const pasted = shareBooking(raw, localTime(now, b.timeZone).day)
  const bare = pasted.link && (!pasted.day || !pasted.time)
  async function screenshot(file: File) {
    const ctl = new AbortController()
    reader.current?.abort()
    reader.current = ctl
    scanning(true)
    show('')
    warn('')
    try {
      const details = await readScreen(file, localTime(now, b.timeZone).day, ctl.signal)
      if (ctl.signal.aborted) return
      fill({ ...details, ...(bare ? { link: pasted.link } : {}) }, true)
      needsReview(true)
      show(tr('Check the date, time and venue. Only the schedule was read.'))
    } catch {
      if (!ctl.signal.aborted)
        warn(tr('Couldn’t read a date and time. Paste the full share or enter the details below.'))
    } finally {
      if (!ctl.signal.aborted) scanning(false)
    }
  }
  function fill(data: Partial<Booking>, calendar = false) {
    const keys = foundDetails(data)
    if (!keys.length) {
      show('')
      warn(tr('No booking details found. Enter the date, time and venue below.'))
      return
    }
    set(replaceShare(base, manual, data))
    needsReview(
      calendar ? !data.day || !data.time || !data.minutes || !data.venue : verifyBookingDate(raw, data),
    )
    check(false)
    unapplied(false)
    if (calendar) paste('')
    show(tr('Filled {0}. Check the details before saving.', keys.map((k) => tr(k)).join(', ')))
    warn('')
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (
      atLimit ||
      pollProblem ||
      reading ||
      pending ||
      (confirmTime && !checked) ||
      existing ||
      invalidCourts
    )
      return
    try {
      if (!b.venue.trim()) throw Error(tr('Enter a venue.'))
      if (kickoff(b) <= now) throw Error(tr('Choose a future start time.'))
      if (asking) {
        if (
          await move(
            { type: 'ask', booking: { ...b, court: '', link: '' } },
            tr('Availability check sent'),
          )
        )
          go('matches')
        return
      }
      if (b.link && !linkIsPlaytomic(b.link)) throw Error(tr('Check the Playtomic link.'))
      if (
        m &&
        !m.cup &&
        m.starts !== kickoff(b) &&
        Object.keys(m.answers).length &&
        !(await decide(
          tr('Change time'),
          tr('Changing the time clears existing replies. Ask everyone again?'),
        ))
      )
        return
      const r = await move(
        m
          ? { type: 'edit', game: m.id, booking: b, secondCourt }
          : { type: 'book', booking: b, poll, slot: windowChoice?.slot.key, secondCourt },
        m ? tr('Booking updated') : tr('Squad notified'),
      )
      if (r?.game) go('match/' + r.game)
    } catch (e) {
      toast(problemText((e as Error).message), true)
    }
  }
  return (
    <Page
      title={m ? tr('Edit match') : again ? tr('Same time next week?') : tr('Add a match')}
      action={
        !m &&
        (admin || g.settings.history) && (
          <button className="btn soft compact" onClick={() => go('history')}>
            {tr('Past results')}
          </button>
        )
      }
    >
      {!m && !poll && (
        <div className="toolbar">
          <Tabs
            label={tr('Booking details')}
            value={asking ? 'ask' : 'game'}
            options={[
              ['game', tr('Court booked')],
              ['ask', tr('Ask who’s free')],
            ]}
            onChange={(v) => {
              askFirst(v === 'ask')
              check(false)
              if (v === 'ask') {
                reader.current?.abort()
                scanning(false)
                unapplied(false)
                paste('')
              }
            }}
          />
          <StartPoll />
        </div>
      )}
      {atLimit && <PollLimit />}
      {windowChoice && (
        <section className="card find-handoff">
          <div>
            <small>{tr('Find a game')}</small>
            <h2>{slotTitle(windowChoice.slot)}</h2>
          </div>
          <Stack profiles list={windowChoice.slot.players} g={g} />
          <button className="plain" onClick={() => go('find/' + poll)}>
            {tr('View poll')}
          </button>
          <p>
            {tr(
              'Book a court first, then add the booking here. Everyone confirms the exact time separately.',
            )}
          </p>
        </section>
      )}
      <div className="split booking-page">
        <aside className="stack">
          {asking ? (
            <section className="card stack">
              <h2>
                <CalendarPlus />
                {tr('Availability check')}
              </h2>
              <p>{tr('This asks who’s free. Nobody is booked in and rotation stays the same.')}</p>
              {pending && (
                <button
                  className="btn ghost"
                  onClick={() => {
                    unapplied(false)
                    paste('')
                  }}
                >
                  {tr('Clear')}
                </button>
              )}
            </section>
          ) : (
            <section className="card stack">
              {!windowChoice && (again || poll) && (
                <p className="hint">
                  {tr('Book the court first. Old links, players and replies won’t carry over.')}
                </p>
              )}
              <h2>
                <ClipboardPaste />
                {tr('Import a booking')}
              </h2>
              <div className="import-steps">
                <b>Playtomic</b>
                <span>
                  {tr('Share')} → {tr('Share externally')} → {tr('Copy')}
                </span>
              </div>
              <p>
                {tr(
                  'Paste the whole message, including the calendar line. You choose the players here.',
                )}
              </p>
              <textarea
                aria-label={tr('Playtomic share')}
                rows={4}
                placeholder={tr('Paste the full Playtomic message…')}
                disabled={reading}
                value={raw}
                maxLength={12000}
                onChange={(e) => {
                  paste(e.target.value)
                  unapplied(!!e.target.value.trim())
                  show('')
                  warn('')
                }}
              />
              {bare && !reading && (
                <div className="hint warn" role="status">
                  {tr(
                    'Missing the date or time. Choose Share externally in Playtomic, then paste the whole message.',
                  )}
                </div>
              )}
              <div className="button-row">
                <button
                  className="btn soft"
                  disabled={!raw.trim() || reading}
                  onClick={() => fill(pasted)}
                >
                  {tr('Use details')}
                </button>
                <label className="btn ghost file">
                  <FileUp />
                  {tr('Import .ics')}
                  <input
                    disabled={reading}
                    type="file"
                    accept=".ics,text/calendar"
                    onChange={async (e) => {
                      const f = e.target.files?.[0]
                      e.target.value = ''
                      if (f)
                        try {
                          if (f.size > 250000) throw Error(tr('File too large. Use one calendar event.'))
                          fill(calendarBooking(await f.text(), b.timeZone), true)
                        } catch (e) {
                          warn(problemText((e as Error).message))
                        }
                    }}
                  />
                </label>
                {!standalone && (
                  <label className="btn ghost file">
                    <ImagePlus />
                    {tr('Screenshot')}
                    <input
                      type="file"
                      disabled={reading}
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const f = e.currentTarget.files?.[0]
                        e.currentTarget.value = ''
                        if (f) void screenshot(f)
                      }}
                    />
                  </label>
                )}
              </div>
              {!standalone && (
                <small role={reading ? 'status' : undefined}>
                  {reading ? tr('Reading on this device…') : tr('Screenshots stay on this device.')}
                </small>
              )}
              {found && !bare && (
                <div className="hint" role="status">
                  <Check />
                  {found}
                </div>
              )}
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              {!bare && !found && (
                <small>
                  {tr('A link alone often has no date or venue. Only the fields you save are shared.')}
                </small>
              )}
            </section>
          )}
          {possibleStarts(b).length > 0 && b.minutes > 0 && b.minutes <= 300 && (
            <div className="booking-sample">
              <div className="label">{tr('Preview')}</div>
              <h2>
                {pretty(b.day, true)} {b.day.slice(0, 4)}
              </h2>

              <p>{phrase('{0} · {1} min', courtHours(b), b.minutes)}</p>
              <YourTime b={b} />
              <p>
                {[b.venue, !asking && b.court, secondCourt].filter(Boolean).join(' · ') ||
                  tr('Venue to confirm')}
              </p>
            </div>
          )}
        </aside>
        <form className="card stack" onSubmit={submit} inert={reading}>
          <h2>
            <CalendarPlus />
            {tr('Booking details')}
          </h2>
          {m?.cup && admin && (
            <p className="hint">
              {tr(
                'Move the date to keep the draw and replies. We’ll tell the squad so everyone can check they’re still in.',
              )}
            </p>
          )}
          <BookingFields b={b} onChange={edit} asking={asking} />
          {!asking && !m?.slots.length && (!g.settings.capacity || g.settings.capacity >= 8) && (
            <>
              <Toggle
                on={two}
                onChange={(v) => {
                  both(v)
                  check(false)
                }}
              >
                {tr('Two courts')}
                <small>
                  {tr(
                    'One reply, eight players and a shared reserve list. Separate scores. Friendlies only.',
                  )}
                </small>
              </Toggle>
              {two && (
                <>
                  <label>
                    {tr('Second court')}
                    <input
                      maxLength={30}
                      value={courtTwo}
                      onChange={(e) => {
                        second(e.target.value)
                        check(false)
                      }}
                      required
                    />
                  </label>
                  {invalidCourts && <small>{tr('Give each court a different name.')}</small>}
                </>
              )}
            </>
          )}
          {pollProblem && (
            <p className="hint" role="alert">
              {pollProblem}
            </p>
          )}
          {existing && (
            <div className="hint stack">
              {tr('This booking is already in the calendar.')}
              {!asking &&
                !(playtomicKey(b.link) && playtomicKey(b.link) === playtomicKey(existing.link)) && (
                  <span>
                    {existing.court.trim()
                      ? tr('Another court at the same time? Give each court a different name.')
                      : tr(
                          'Another court at the same time? Name the court on the first booking, then use a different name here.',
                        )}
                  </span>
                )}
              <button type="button" className="plain" onClick={() => go('match/' + existing.id)}>
                {tr('View match')}
              </button>
            </div>
          )}
          {pending ? (
            <div className="hint">{tr('Use the pasted details or clear the message.')}</div>
          ) : (
            confirmTime &&
            b.day &&
            b.time &&
            possibleStarts(b).length > 0 && (
              <div className="stack">
                <p className="hint">
                  {raw && weekdayMismatch(raw, b.day)
                    ? tr('The weekday and date don’t match. Check the date before sending.')
                    : tr('Check the year, local time and venue before sending.')}
                </p>
                <Toggle on={checked} onChange={check}>
                  {asking
                    ? tr('Time checked')
                    : again || poll
                      ? tr('I’ve booked this court')
                      : tr('Booking checked')}
                  <small>
                    {pretty(b.day, true)} {b.day.slice(0, 4)} · {courtHours(b)}
                  </small>
                </Toggle>
              </div>
            )
          )}
          <button
            className="btn primary"
            disabled={
              busy ||
              atLimit ||
              !!pollProblem ||
              reading ||
              invalidCourts ||
              !!existing ||
              pending ||
              (confirmTime && !checked)
            }
          >
            {m
              ? tr('Save changes')
              : asking
                ? tr('Send availability check')
                : tr('Add match & ask the squad')}
          </button>
        </form>
      </div>
    </Page>
  )
}

export function HistoryPage({ given }: { given?: Booking } = {}) {
  const { g, go, move, busy, now, toast, board } = useClub()
  const [tab, setTab] = useState(given ? 'manual' : 'csv'),
    [rows, preview] = useState<HistoryEntry[]>([]),
    [error, warn] = useState('')
  const [b, set] = useState(
    () => given ?? initialBooking(g.settings.venue, now, g.settings.timeZone, undefined, true),
  )
  const [slots, pick] = useState(() =>
    active(g)
      .slice(0, 4)
      .map((p) => p.id),
  )
  const [edited, edit] = useState<Score>()
  const [text, setText] = useState('')
  function read(raw: string) {
    try {
      const entries = parseCSV(raw, g, now)
      preview(entries)
      warn('')
    } catch (e) {
      warn(problemText((e as Error).message))
      preview([])
    }
  }
  async function apply() {
    const r = await move(
      { type: 'history', rows },
      rows.length === 1 ? tr('Result added') : tr('{0} results added', rows.length),
    )
    if (r) go(r.importBatch ? 'matches/results/all/all/newest/1/' + r.importBatch : 'matches/results')
  }
  return (
    <Page
      title={tr('Past results')}
      subtitle={tr('Check the teams and final scores against the original booking.')}
    >
      {board.passes && (
        <div className="hint">
          <ShieldCheck />
          {tr('All four players need a pass before this score can be saved.')}
        </div>
      )}
      {active(g).length < 4 ? (
        <div className="hint">
          <ShieldCheck />
          {tr('Invite four players before uploading history.')}
        </div>
      ) : rows.length ? (
        <section className="card stack narrow">
          <h2>
            {phrase('Review {0} {1}', rows.length, rows.length === 1 ? tr('match') : tr('matches'))}
          </h2>
          <p>
            {tr(
              'These will count immediately. They don’t change past Cup rosters or create a rotation rest for anyone.',
            )}
          </p>
          {rows.map((r, i) => (
            <div key={i} className="preview-row">
              <b>
                {r.booking.day} · {startLabel(r.booking)}
              </b>{' '}
              · {r.booking.venue}
              <p>
                {phrase(
                  '{0} vs {1}',
                  <PlayerNames ids={r.slots.slice(0, 2)} />,
                  <PlayerNames ids={r.slots.slice(2)} />,
                )}
              </p>
              <strong>{scoreLine(r.score)}</strong>
            </div>
          ))}
          <div className="button-row">
            <button className="btn soft" onClick={() => preview([])}>
              {tr('Edit')}
            </button>
            <button className="btn primary" disabled={busy} onClick={apply}>
              {tr('Confirm import')}
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="toolbar">
            <Tabs
              value={tab}
              onChange={setTab}
              label={tr('Import type')}
              options={[
                ['csv', tr('Upload CSV')],
                ['manual', tr('Single result')],
              ]}
            />
          </div>
          {tab === 'csv' ? (
            <div className="split">
              <div className="card stack">
                <h2>
                  <Upload />
                  {tr('Bring your history')}
                </h2>
                <p>
                  {tr(
                    'Copy results into the template, using exact squad nicknames. Review up to 100 matches at a time.',
                  )}
                </p>
                <small>
                  {tr(
                    'Use YYYY-MM-DD, 24-hour court times and scores like 6-3 4-6 [10-8]. Use “yes” in Timed for a shortened final set.',
                  )}
                </small>
                <small>
                  {tr('Excel CSVs work too. Use commas or semicolons. We read 04/05/2026 as 4 May.')}
                </small>
                <small>
                  {tr(
                    'Leave Time zone blank for {0}. Use 2 in Occurrence only for the second start in a repeated hour.',
                    ukZone(g.settings.timeZone ?? zone) ? tr('UK time') : (g.settings.timeZone ?? zone),
                  )}
                </small>
                <button
                  className="btn soft"
                  onClick={() =>
                    download(columns.join(',') + '\r\n', 'padel-riot-template.csv', 'text/csv')
                  }
                >
                  <Download />
                  {tr('Get template')}
                </button>
              </div>
              <section className="card stack">
                <label className="btn ghost file">
                  <Upload />
                  {tr('Select CSV')}
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={async (e) => {
                      const f = e.target.files?.[0]
                      e.target.value = ''
                      if (!f) return
                      if (f.size > 180000) {
                        warn(tr('Use a CSV smaller than 180 KB.'))
                        return
                      }
                      try {
                        const t = await f.text()
                        setText(t)
                        read(t)
                      } catch {
                        warn(tr('Couldn’t read the file.'))
                      }
                    }}
                  />
                </label>
                <label>
                  {tr('Or paste CSV')}
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={columns.join(',')}
                    rows={5}
                  />
                </label>
                {error && (
                  <p role="alert" className="error">
                    {error}
                  </p>
                )}
                <button className="btn primary" onClick={() => read(text)} disabled={!text.trim()}>
                  {tr('Review results')}
                </button>
              </section>
            </div>
          ) : (
            <div className="split">
              <div className="card stack">
                <h2>{tr('Match details')}</h2>
                <BookingFields b={b} onChange={set} />
              </div>
              <div className="card stack">
                <h2>{tr('Teams & score')}</h2>
                <div className="fields two">
                  {slots.map((id, i) => (
                    <label key={i}>
                      {['A1', 'A2', 'B1', 'B2'][i]}
                      <Select
                        label={tr('Past player {0}', i + 1)}
                        value={id}
                        options={active(g).map((p) => [p.id, p.courtName ?? p.name])}
                        onChange={(v) => {
                          const next = [...slots],
                            old = slots.indexOf(v)
                          if (old >= 0) next[old] = id
                          next[i] = v
                          pick(next)
                        }}
                      />
                    </label>
                  ))}
                </div>
                <ScoreEditor
                  slots={slots}
                  initial={edited}
                  label={tr('Review result')}
                  onSubmit={(score) => {
                    try {
                      if (
                        kickoff(b) > now ||
                        !b.venue.trim() ||
                        b.minutes < 15 ||
                        b.minutes > 300 ||
                        (b.link && !linkIsPlaytomic(b.link))
                      )
                        throw Error(tr('Check the date, venue, link and duration.'))
                      edit(score)
                      preview([{ booking: b, score, slots }])
                    } catch (e) {
                      toast(problemText((e as Error).message), true)
                    }
                  }}
                />
              </div>
            </div>
          )}
        </>
      )}
    </Page>
  )
}
