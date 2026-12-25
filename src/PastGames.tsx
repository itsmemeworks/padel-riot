import { PlayerNames } from './PlayerLink'

import { problemText, tr, phrase } from './language'

import { useState } from 'react'
import { Download, ShieldCheck, Upload } from 'lucide-react'
import {
  type Booking,
  type Game,
  type Score,
  localTime,
  shift,
  active,
  linkIsPlaytomic,
  scoreLine,
  kickoff,
  startLabel,
  ukZone,
  zone,
} from './display.js'
import { type HistoryEntry } from '../shared/schema.js'

import { columns, parseCSV } from '../shared/csv.js'

import { useClub } from './context'
import { Select, Tabs, download } from './ui.js'
import { Page } from './Club'
import { CourtField } from './TimeZone'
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
