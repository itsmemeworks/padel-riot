import { useState, type FormEvent } from 'react'
import {
  CalendarPlus,
  ClipboardPaste,
  Download,
  FileUp,
  Plus,
  ShieldCheck,
  Upload,
  Check,
} from 'lucide-react'
import {
  type Booking,
  type Game,
  type Score,
  type ID,
  localTime,
  shift,
  active,
  names,
  linkIsPlaytomic,
  scoreError,
  scoreLine,
  pretty,
  kickoff,
  timeLabel,
} from '../shared/model.js'
import { type HistoryEntry } from '../shared/schema.js'
import { columns, parseCSV } from '../shared/csv.js'
import { shareBooking, calendarBooking, foundDetails } from '../shared/import.js'
import { useClub } from './context'
import { Select, Stack, Tabs, Toggle, download } from './ui.js'
import { Page } from './Club'

function initialBooking(venue: string, now: number, m?: Game, past = false): Booking {
  const { day, time, minutes, court, link } = m || {
    day: shift(localTime(now).day, past ? -1 : 1),
    time: '19:00',
    minutes: 90,
    court: '',
    link: '',
  }
  return { day, time, minutes, court, link, venue: m?.venue || venue }
}
function BookingFields({ b, onChange }: { b: Booking; onChange: (b: Booking) => void }) {
  const field = (key: 'day' | 'time' | 'venue' | 'court' | 'link') => ({
    value: b[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange({ ...b, [key]: e.currentTarget.value }),
  })
  return (
    <>
      <div className="fields two">
        <label>
          Date
          <input type="date" required min="2000-01-01" max="2099-12-31" {...field('day')} />
        </label>
        <label>
          Start time
          <input type="time" required {...field('time')} />
        </label>
      </div>
      <label>
        Duration in minutes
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
        Venue
        <input maxLength={80} placeholder="Club name" required {...field('venue')} />
      </label>
      <label>
        Court <small>Optional</small>
        <input maxLength={30} placeholder="Court 2" {...field('court')} />
      </label>
      <label>
        Playtomic link <small>Optional</small>
        <input
          type="url"
          placeholder="https://app.playtomic.com/…"
          maxLength={1024}
          {...field('link')}
        />
      </label>
      {b.link && !linkIsPlaytomic(b.link) && (
        <p className="error">Use an HTTPS link from Playtomic or leave this field blank.</p>
      )}
      <small>Dates and start times use UK time.</small>
    </>
  )
}
export function BookingPage({ m }: { m?: Game }) {
  const { g, admin, move, busy, go, toast, now } = useClub()
  const [b, set] = useState(() => initialBooking(g.settings.venue, now, m))
  const [raw, paste] = useState(''),
    [found, show] = useState('')
  const [error, warn] = useState('')
  function fill(data: Partial<Booking>) {
    const keys = foundDetails(data)
    if (!keys.length) {
      show('')
      warn('No booking details found. Enter the date, time and venue below.')
      return
    }
    set({ ...b, ...data })
    show('Filled ' + keys.join(', ') + '. Check the details before saving.')
    warn('')
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      if (!b.venue.trim()) throw Error('Enter a venue.')
      if (kickoff(b) <= now) throw Error('Choose a future start time.')
      if (b.link && !linkIsPlaytomic(b.link)) throw Error('Check the Playtomic link.')
      if (
        m &&
        m.starts !== kickoff(b) &&
        Object.keys(m.answers).length &&
        !confirm('Changing the time clears existing replies. Ask everyone again?')
      )
        return
      const r = await move(
        m ? { type: 'edit', game: m.id, booking: b } : { type: 'book', booking: b },
        m ? 'Booking updated' : 'Squad notified',
      )
      if (r?.game) go('match/' + r.game)
    } catch (e) {
      toast((e as Error).message, true)
    }
  }
  return (
    <Page
      title={m ? 'Edit match' : 'Add a match'}
      action={
        !m &&
        (admin || g.settings.history) && (
          <button className="btn soft compact" onClick={() => go('history')}>
            Past results
          </button>
        )
      }
    >
      <div className="split booking-page">
        <aside className="stack">
          <section className="card stack">
            <h2>
              <ClipboardPaste />
              Import a booking
            </h2>
            <p>
              Paste a Playtomic share message or choose one calendar event. Names on the booking won’t
              set the teams.
            </p>
            <textarea
              aria-label="Playtomic share"
              rows={4}
              placeholder="Paste the share message or link…"
              value={raw}
              maxLength={12000}
              onChange={(e) => {
                paste(e.target.value)
                show('')
                warn('')
              }}
            />
            <div className="button-row">
              <button
                className="btn soft"
                disabled={!raw.trim()}
                onClick={() => fill(shareBooking(raw, localTime(now).day))}
              >
                Use details
              </button>
              <label className="btn ghost file">
                <FileUp />
                Import .ics
                <input
                  type="file"
                  accept=".ics,text/calendar"
                  onChange={async (e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    if (f)
                      try {
                        if (f.size > 250000) throw Error('File too large. Use one calendar event.')
                        fill(calendarBooking(await f.text()))
                      } catch (e) {
                        warn((e as Error).message)
                      }
                  }}
                />
              </label>
            </div>
            {found && (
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
            <small>A link alone often has no date or venue. Only the fields you save are shared.</small>
          </section>
          {b.day && b.time && b.minutes > 0 && (
            <div className="booking-sample">
              <div className="label">Preview</div>
              <h2>{pretty(b.day, true)}</h2>
              <p>
                {timeLabel(b)} · {b.minutes} min
              </p>
              <p>{[b.venue, b.court].filter(Boolean).join(' · ') || 'Venue to confirm'}</p>
            </div>
          )}
        </aside>
        <form className="card stack" onSubmit={submit}>
          <h2>
            <CalendarPlus />
            Booking details
          </h2>
          <BookingFields b={b} onChange={set} />
          <button className="btn primary" disabled={busy}>
            {m ? 'Save changes' : 'Add match & ask the squad'}
          </button>
        </form>
      </div>
    </Page>
  )
}

export function ScoreEditor({
  slots,
  initial,
  label,
  onSubmit,
}: {
  slots: ID[]
  initial?: Score
  label: string
  onSubmit: (score: Score) => void
}) {
  const { g, busy } = useClub()
  const [s, set] = useState<Score>(
    initial || {
      sets: [
        [0, 0],
        [0, 0],
      ],
      timed: false,
      tiebreak: false,
    },
  )
  const err = scoreError(s)
  function value(i: number, j: number, v: number) {
    const next = structuredClone(s)
    next.sets[i][j] = Math.min(99, Math.max(0, v))
    set(next)
  }
  const common = [
    ['6–4', 6, 4],
    ['6–3', 6, 3],
    ['7–5', 7, 5],
    ['4–6', 4, 6],
    ['3–6', 3, 6],
    ['5–7', 5, 7],
  ] as const
  return (
    <div className="stack score-editor">
      <div className="teams">
        {[0, 1].map((t) => (
          <div key={t}>
            <Stack g={g} list={slots.slice(t * 2, t * 2 + 2)} size={36} />
            <b>{names(g, slots.slice(t * 2, t * 2 + 2))}</b>
          </div>
        ))}
      </div>
      {s.sets.map((row, i) => (
        <div className="set-edit" key={i}>
          <div className="side-by">
            <b>Set {i + 1}</b>
            {i > 0 && i === s.sets.length - 1 && (
              <button
                className="plain"
                type="button"
                onClick={() => set({ ...s, sets: s.sets.slice(0, -1), tiebreak: false })}
              >
                Remove set
              </button>
            )}
          </div>
          <div className="score-inputs">
            {row.map((v, j) => (
              <div key={j}>
                <button
                  type="button"
                  aria-label={'Decrease ' + (j ? 'B' : 'A') + ' in set ' + (i + 1)}
                  disabled={!v}
                  onClick={() => value(i, j, v - 1)}
                >
                  −
                </button>
                <input
                  aria-label={'Set ' + (i + 1) + ' ' + (j ? 'B' : 'A')}
                  inputMode="numeric"
                  type="text"
                  pattern="[0-9]*"
                  value={v}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => {
                    const n = e.target.value
                    if (/^\d{0,2}$/.test(n)) value(i, j, Number(n))
                  }}
                />
                <button
                  type="button"
                  aria-label={'Increase ' + (j ? 'B' : 'A') + ' in set ' + (i + 1)}
                  onClick={() => value(i, j, v + 1)}
                >
                  +
                </button>
              </div>
            ))}
          </div>
          {!(s.tiebreak && i === 2) && (
            <div className="quick-sets">
              {common.map(([title, a, b]) => (
                <button
                  key={title}
                  type="button"
                  aria-label={'Set ' + (i + 1) + ' ' + title}
                  aria-pressed={row[0] === a && row[1] === b}
                  onClick={() => {
                    const copy = structuredClone(s)
                    copy.sets[i] = [a, b]
                    set(copy)
                  }}
                >
                  {title}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
      {s.sets.length < 3 ? (
        <button
          type="button"
          className="btn soft compact"
          onClick={() => set({ ...s, sets: [...s.sets, [0, 0]] })}
        >
          <Plus />
          Add set
        </button>
      ) : (
        <Toggle on={s.tiebreak} onChange={(v) => set({ ...s, tiebreak: v, timed: false })}>
          Match tie-break<small>Third set to 10, win by two.</small>
        </Toggle>
      )}
      {!s.tiebreak && (
        <Toggle on={s.timed} onChange={(v) => set({ ...s, timed: v })}>
          Timed finish<small>Count the unfinished final set as it stands.</small>
        </Toggle>
      )}
      <div className="hint">{err || 'Final score · ' + scoreLine(s)}</div>
      <button
        className="btn primary"
        type="button"
        disabled={!!err || busy || slots.length !== 4 || new Set(slots).size !== 4}
        onClick={() => onSubmit(s)}
      >
        {label}
      </button>
    </div>
  )
}
export function HistoryPage() {
  const { g, go, move, busy, now, toast } = useClub()
  const [tab, setTab] = useState('csv'),
    [rows, preview] = useState<HistoryEntry[]>([]),
    [error, warn] = useState('')
  const [b, set] = useState(() => initialBooking(g.settings.venue, now, undefined, true))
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
      warn((e as Error).message)
      preview([])
    }
  }
  async function apply() {
    const r = await move(
      { type: 'history', rows },
      rows.length === 1 ? 'Result added' : rows.length + ' results added',
    )
    if (r) go(r.importBatch ? 'matches/results/all/all/newest/1/' + r.importBatch : 'matches/results')
  }
  return (
    <Page title="Past results" subtitle="Check the teams and final scores against the original booking.">
      {active(g).length < 4 ? (
        <div className="hint">
          <ShieldCheck />
          Invite four players before uploading history.
        </div>
      ) : rows.length ? (
        <section className="card stack narrow">
          <h2>
            Review {rows.length} {rows.length === 1 ? 'match' : 'matches'}
          </h2>
          <p>
            These will count immediately. They don’t change past Cup rosters or create a rotation rest
            for anyone.
          </p>
          {rows.map((r, i) => (
            <div key={i} className="preview-row">
              <b>
                {r.booking.day} · {r.booking.time}
              </b>{' '}
              · {r.booking.venue}
              <p>
                {names(g, r.slots.slice(0, 2))} vs {names(g, r.slots.slice(2))}
              </p>
              <strong>{scoreLine(r.score)}</strong>
            </div>
          ))}
          <div className="button-row">
            <button className="btn soft" onClick={() => preview([])}>
              Edit
            </button>
            <button className="btn primary" disabled={busy} onClick={apply}>
              Confirm import
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="toolbar">
            <Tabs
              value={tab}
              onChange={setTab}
              label="Import type"
              options={[
                ['csv', 'Upload CSV'],
                ['manual', 'Single result'],
              ]}
            />
          </div>
          {tab === 'csv' ? (
            <div className="split">
              <div className="card stack">
                <h2>
                  <Upload />
                  Bring your history
                </h2>
                <p>
                  Copy results into the template, using exact squad nicknames. Review up to 100 matches
                  at a time.
                </p>
                <small>
                  Use YYYY-MM-DD, 24-hour UK times and set scores like 6-3 4-6 [10-8]. Use “yes” in Timed
                  for a shortened final set.
                </small>
                <button
                  className="btn soft"
                  onClick={() =>
                    download(columns.join(',') + '\r\n', 'padel-riot-template.csv', 'text/csv')
                  }
                >
                  <Download />
                  Get template
                </button>
              </div>
              <section className="card stack">
                <label className="btn ghost file">
                  <Upload />
                  Select CSV
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={async (e) => {
                      const f = e.target.files?.[0]
                      e.target.value = ''
                      if (!f) return
                      if (f.size > 180000) {
                        warn('Use a CSV smaller than 180 KB.')
                        return
                      }
                      try {
                        const t = await f.text()
                        setText(t)
                        read(t)
                      } catch {
                        warn('Couldn’t read the file.')
                      }
                    }}
                  />
                </label>
                <label>
                  Or paste CSV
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
                  Review results
                </button>
              </section>
            </div>
          ) : (
            <div className="split">
              <div className="card stack">
                <h2>Match details</h2>
                <BookingFields b={b} onChange={set} />
              </div>
              <div className="card stack">
                <h2>Teams &amp; score</h2>
                <div className="fields two">
                  {slots.map((id, i) => (
                    <label key={i}>
                      {['A1', 'A2', 'B1', 'B2'][i]}
                      <Select
                        label={'Past player ' + (i + 1)}
                        value={id}
                        options={active(g).map((p) => [p.id, p.name])}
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
                  label="Review result"
                  onSubmit={(score) => {
                    try {
                      if (
                        kickoff(b) > now ||
                        !b.venue.trim() ||
                        b.minutes < 15 ||
                        b.minutes > 300 ||
                        (b.link && !linkIsPlaytomic(b.link))
                      )
                        throw Error('Check the date, venue, link and duration.')
                      edit(score)
                      preview([{ booking: b, score, slots }])
                    } catch (e) {
                      toast((e as Error).message, true)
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
