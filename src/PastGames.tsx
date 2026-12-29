import { quantity } from './quantities'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  Check,
  ChevronLeft,
  CircleAlert,
  ClipboardPaste,
  CloudOff,
  Download,
  FileText,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react'
import { tr, problemText } from './language'
import {
  courtName,
  active,
  history,
  name,
  player,
  scoreLine,
  ukZone,
  zone,
  type Booking,
} from './display'
import {
  columns,
  exampleColumns,
  MissingColumn,
  readSheet,
  inspectRows,
  type RowCheck,
  type SheetRow,
} from '../shared/csv'
import { type HistoryEntry } from '../shared/schema'
import { useClub } from './context'
import { useDraftExit } from './useDraftExit'
import { download } from './ui'
import { TicketRow } from './BookingTicket'
import { PlayerNames } from './PlayerLink'
import { civil } from './TimePaint'
import { ManualPast } from './ManualPast'
import './past-games.css'

export { initialBooking } from './new-booking'

type UploadSheet = { label: string; rows: SheetRow[]; original: SheetRow[] }
type Page = 'start' | 'paste' | 'manual' | 'review' | 'saved'
const sides = [5, 6, 7, 8]

function SheetExample() {
  const { g } = useClub()
  const roster = active(g)
  const people = sides.map((column, i) =>
    roster[i] ? name(g, roster[i].id) : '[' + columns[column] + ']',
  )
  return (
    <div className="past-more">
      <h2>{tr('One row a match')}</h2>
      <div className="past-sample" tabIndex={0} role="region" aria-label={tr('One row a match')}>
        <table>
          <thead>
            <tr>
              {exampleColumns.map((column) => (
                <th scope="col" key={column} translate="no">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {['10/01/2026', '11:00', ...people, '6–4 6–2'].map((cell, i) => (
                <td key={i}>{cell}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <small>{tr('Day first, then month. Commas or semicolons, both work.')}</small>
      <details>
        <summary>{tr('How to fill it in')}</summary>
        <p>
          {tr(
            'Copy results into the template, using exact squad nicknames. Review up to 100 matches at a time.',
          )}
        </p>
        <p>
          {tr(
            'Use YYYY-MM-DD, 24-hour court times and scores like 6-3 4-6 [10-8]. Use “yes” in Timed for a shortened final set.',
          )}
        </p>
        <p>
          {tr(
            'Leave Time zone blank for {0}. Use 2 in Occurrence only for the second start in a repeated hour.',
            ukZone(g.settings.timeZone ?? zone) ? tr('UK time') : (g.settings.timeZone ?? zone),
          )}
        </p>
      </details>
    </div>
  )
}

function ReviewRow({
  row,
  original,
  result,
  update,
}: {
  row: SheetRow
  original: SheetRow
  result: RowCheck
  update: (next: SheetRow) => void
}) {
  const { g, busy } = useClub()
  const [edit, set] = useState<number | 'all'>()
  const control = useRef<HTMLButtonElement>(null)
  const editor = useRef<HTMLFieldSetElement>(null)
  const changed = useRef(false)
  const { entry, field, suggestion, problem, state } = result
  const wrong = state === 'problem'
  const left = state === 'skipped'
  const repeated = state === 'repeat'
  const selected = suggestion && player(g, suggestion)
  const cells = row.fields
  const raw = (i: number) => cells[i]?.trim().slice(0, 60)
  const slot = (i: number) => (row.players?.[i] ? name(g, row.players[i]!) : raw(i) || '–')
  const detail = entry
    ? civil(entry.booking.day, { day: 'numeric', month: 'short', year: 'numeric' }) +
      ' · ' +
      scoreLine(entry.score)
    : [raw(0), raw(1), raw(9)].filter(Boolean).join(' · ')
  function dismiss() {
    changed.current = true
    set(undefined)
  }
  useLayoutEffect(() => {
    if (edit !== undefined) editor.current?.querySelector<HTMLElement>('input,select')?.focus()
    else if (changed.current) {
      control.current?.focus({ preventScroll: true })
      changed.current = false
    }
  }, [edit])
  function choose(i: number, id: string) {
    update({ ...row, players: { ...row.players, [i]: id || undefined } })
  }
  function amend(i: number, text: string) {
    const fields = [...row.fields]
    fields[i] = text
    update({ ...row, fields })
  }
  const caption = tr('Row {0}', row.line)
  const unrecognised =
    wrong &&
    field !== undefined &&
    sides.includes(field) &&
    !!raw(field) &&
    problem === 'Use the exact squad nickname for each player.'
  return (
    <li className="preview-row past-entry" data-problem={wrong} data-skipped={left || repeated}>
      <div className="past-read">
        <span aria-label={caption}>{row.line}</span>
        <div>
          <b>
            {entry ? (
              <>
                <PlayerNames ids={entry.slots.slice(0, 2)} /> {tr('vs')}{' '}
                <PlayerNames ids={entry.slots.slice(2)} />
              </>
            ) : (
              <>
                {slot(5)} &amp; {slot(6)} {tr('vs')} {slot(7)} &amp; {slot(8)}
              </>
            )}
          </b>
          <small>{detail}</small>
          {entry && (
            <small className="past-exact">
              {entry.booking.day} · {entry.booking.time} ·{' '}
              {[entry.booking.venue, courtName(entry.booking.court)].filter(Boolean).join(' · ')}
            </small>
          )}
          {repeated && <b className="past-tag">{tr('Repeat, skipped')}</b>}
          {left && <b className="past-tag">{tr('Skipped')}</b>}
        </div>
        {entry && <Check role="img" aria-label={tr('Fine')} />}
        <button
          type="button"
          ref={control}
          disabled={busy}
          className="past-more-btn icon-btn"
          aria-expanded={edit !== undefined}
          aria-label={left ? tr('Undo') : tr('Edit row {0}', row.line)}
          onClick={() =>
            left ? update({ ...row, excluded: false }) : edit !== undefined ? dismiss() : set('all')
          }
        >
          {left ? <RotateCcw /> : edit !== undefined ? <X /> : <Pencil />}
        </button>
      </div>
      {wrong && (
        <div className="past-fault">
          <span>
            <CircleAlert aria-hidden />
            <span>{unrecognised ? tr('Who’s “{0}”?', raw(field)!) : problemText(problem!)}</span>
          </span>
          {edit === undefined && (
            <div className="past-fix">
              {selected && field !== undefined && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    choose(field, selected.id)
                    control.current?.focus({ preventScroll: true })
                  }}
                >
                  {tr('It’s {0}', name(g, selected.id))}
                </button>
              )}
              <button
                type="button"
                className="btn"
                onClick={() =>
                  set(field === 9 || (field !== undefined && sides.includes(field)) ? field : 'all')
                }
              >
                {field === 9
                  ? tr('Fix the score')
                  : field !== undefined && sides.includes(field)
                    ? tr('Someone else')
                    : tr('Edit row {0}', row.line)}
              </button>
              <button
                type="button"
                className="plain"
                onClick={() => {
                  update({ ...row, excluded: true })
                  control.current?.focus({ preventScroll: true })
                }}
              >
                {tr('Leave it out')}
              </button>
            </div>
          )}
        </div>
      )}
      {edit !== undefined && (
        <fieldset
          className="past-editor"
          ref={editor}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              dismiss()
            }
          }}
          disabled={busy}
        >
          <legend>{caption}</legend>
          {row.fields.length !== row.width ? (
            <div className="past-fix">
              <p>{tr('Check the number of columns.')}</p>
              {row.fields.slice(0, 24).map((v, i) => (
                <span key={i}>
                  {v.slice(0, 45)}
                  <button
                    type="button"
                    className="plain"
                    onClick={() =>
                      update({ ...row, fields: row.fields.filter((_, j) => i !== j), players: {} })
                    }
                  >
                    {tr('Remove')}
                  </button>
                </span>
              ))}
              {row.fields.length < row.width && (
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    update({
                      ...row,
                      fields: columns.slice(0, row.width).map((_, i) => row.fields[i] ?? ''),
                    })
                  }
                >
                  {tr('Add missing columns')}
                </button>
              )}
            </div>
          ) : (
            columns.slice(0, row.width).map((key, i) => {
              if (edit !== 'all' && i !== edit && !(edit === 9 && i === 10)) return null
              const value = row.fields[i] ?? ''
              return (
                <label key={key}>
                  <b translate="no">{key}</b>
                  {sides.includes(i) ? (
                    <select
                      value={row.players?.[i] ?? ''}
                      onChange={(e) => choose(i, e.currentTarget.value)}
                    >
                      <option value="">{value.slice(0, 90) || tr('Select a player')}</option>
                      {active(g).map((p) => (
                        <option key={p.id} value={p.id}>
                          {name(g, p.id)} · {p.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={value}
                      autoCapitalize="off"
                      autoComplete="off"
                      spellCheck={false}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          dismiss()
                        }
                      }}
                      onChange={(e) => amend(i, e.currentTarget.value)}
                    />
                  )}
                </label>
              )
            })
          )}
          {edit === 9 && <small>{tr('Use set scores like 6-3 4-6 [10-8].')}</small>}
          <div className="past-fix">
            <button type="button" className="btn" onClick={dismiss}>
              {tr('Done')}
            </button>
            <button
              type="button"
              className="plain"
              onClick={() => {
                update(original)
                dismiss()
              }}
            >
              {tr('Reset row')}
            </button>
            <button
              type="button"
              className="plain"
              onClick={() => {
                update({ ...row, excluded: true })
                dismiss()
              }}
            >
              {tr('Leave it out')}
            </button>
          </div>
        </fieldset>
      )}
    </li>
  )
}

function HistoryPass({ entries }: { entries: HistoryEntry[] }) {
  const { board } = useClub()
  if (!board.passes || !entries.length) return null
  return (
    <p className="past-pass">
      <ShieldCheck />
      {tr('Every player in the import needs an active pass.')}
    </p>
  )
}

export function HistoryPage({ given }: { given?: Booking } = {}) {
  const { g, path, go, back, move, now, busy, status, decide } = useClub()
  const [page, see] = useState<Page>(given || path === 'history/manual' ? 'manual' : 'start')
  const [sheet, put] = useState<UploadSheet>()
  const [paste, write] = useState('')
  const [filename, titleFile] = useState('')
  const [error, warn] = useState('')
  const [sheetError, recognize] = useState(false)
  const [dirty, mark] = useState(false)
  const [saved, done] = useState<{ imported: number; skipped: number; results: string }>()
  const [reading, wait] = useState(false)
  const [drag, hover] = useState(false)
  const contents = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const sending = useRef(false)
  const ticket = useRef(0)
  const [saving, block] = useState(false)
  const waiting = busy || saving || reading
  const readySite = status !== 'offline'
  const eligible = active(g).length >= 4
  const checks = sheet ? inspectRows(sheet.rows, g, now) : []
  const problems = checks.filter((x) => x.state === 'problem').length
  const entries = checks.flatMap((x) => (x.entry ? [x.entry] : []))
  const skipped = checks.length - entries.length - problems
  const reviewing = page === 'review' && sheet
  useDraftExit(!saved && (dirty || !!sheet || !!paste.trim()), {
    title: tr('Leave these results?'),
    stay: tr('Keep editing'),
    leave: tr('Leave'),
  })
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [page, filename])
  useEffect(
    () => () => {
      ticket.current++
    },
    [],
  )
  const change = (next: Page) => {
    ticket.current++
    titleFile('')
    warn('')
    wait(false)
    see(next)
  }
  const read = (text: string, label: string) => {
    try {
      const rows = readSheet(text)
      put({ label, rows, original: rows })
      change('review')
    } catch (e) {
      recognize(true)
      warn(
        e instanceof MissingColumn
          ? tr('Add the missing “{0}” column.', e.column)
          : problemText((e as Error).message),
      )
      titleFile(label)
    }
  }
  async function file(f: File | undefined) {
    if (!f || waiting) return
    const key = ++ticket.current
    titleFile(f.name)
    recognize(false)
    warn('')
    if (f.size > 180000) {
      warn(tr('Choose a CSV smaller than 180 KB.'))
      return
    }
    if (!/\.csv$/i.test(f.name)) {
      warn(tr('{0} can’t be read. Save the sheet as a CSV and try that.', f.name))
      return
    }
    wait(true)
    try {
      const body = await f.text()
      if (key === ticket.current) read(body, f.name)
    } catch {
      if (key === ticket.current)
        warn(tr('{0} can’t be read. Save the sheet as a CSV and try that.', f.name))
    } finally {
      if (key === ticket.current) wait(false)
    }
  }
  async function apply(rows: HistoryEntry[]) {
    if (!rows.length || waiting || sending.current || !readySite || !eligible) return
    sending.current = true
    block(true)
    try {
      const r = await move({ type: 'history', rows })
      if (r) {
        const results = r.importBatch
          ? 'matches/results/all/all/newest/1/' + r.importBatch
          : 'matches/results'
        done({ results, imported: rows.length, skipped })
        put(undefined)
        write('')
        see('saved')
      }
    } finally {
      sending.current = false
      block(false)
    }
  }
  const cap = (text: string, click: () => void, cross = false) => (
    <header className="ask-cap">
      <button
        type="button"
        className="icon-btn return"
        disabled={saving}
        aria-label={cross ? tr('Close') : tr('Back')}
        onClick={click}
      >
        {cross ? <X /> : <ChevronLeft />}
      </button>
      <b>{text}</b>
    </header>
  )
  const headline = (text: string, description: ReactNode) => (
    <div className="past-intro">
      <h1 ref={heading} className="night-shout" tabIndex={-1}>
        {text}
      </h1>
      <div>{description}</div>
    </div>
  )
  let content: ReactNode
  if (saved) {
    const games = history(g, now)
    const earliest = games.at(-1)
    content = (
      <>
        {cap(tr('Past results'), () => go('matches/results'), true)}
        {headline(
          saved.imported === 1
            ? tr('One more for the record.')
            : saved.imported === 6
              ? tr('Six more for the record.')
              : tr('{0} more for the record.', saved.imported),
          <>
            {earliest &&
              games.length > 1 &&
              tr(
                '{0} matches now, back to {1}.',
                games.length,
                civil(earliest.day, { day: 'numeric', month: 'long', year: 'numeric' }),
              )}{' '}
            {tr('Past Cups stay as they were. The rest order may change.')}
          </>,
        )}
        <dl className="plan-info past-tally">
          <div>
            <dt>{tr('Brought in')}</dt>
            <dd>{saved.imported}</dd>
          </div>
          <div>
            <dt>{tr('Skipped')}</dt>
            <dd>{saved.skipped}</dd>
          </div>
          <div>
            <dt>{tr('In total')}</dt>
            <dd>{games.length}</dd>
          </div>
        </dl>
        <footer className="ask-act find-save">
          <button className="btn primary" onClick={() => go('stats')}>
            {tr('See what it did')}
          </button>
          <button className="btn soft" onClick={() => go(saved.results)}>
            {tr('Look through them')}
          </button>
        </footer>
      </>
    )
  } else if (!eligible) {
    content = (
      <>
        {cap(tr('Past results'), back)}
        <p className="plan-info" role="status">
          {tr('Invite four players before uploading history.')}
        </p>
      </>
    )
  } else if (page === 'manual') {
    content = (
      <>
        {cap(tr('Add a past result'), back)}
        <ManualPast
          given={given}
          intro={headline}
          mark={() => mark(true)}
          saving={saving}
          save={(entry) => apply([entry])}
          pass={(entry) => <HistoryPass entries={entry ? [entry] : []} />}
        />
      </>
    )
  } else if (reviewing) {
    const label = problems
      ? problems === 2
        ? tr('Two to fix first')
        : tr('{0} to fix first', problems)
      : entries.length === 1
        ? tr('Bring in one match')
        : entries.length
          ? tr('Bring in {0} matches', entries.length)
          : tr('Nothing to bring in')
    content = (
      <>
        {cap(reviewing.label, async () => {
          if (
            reviewing.rows !== reviewing.original &&
            !(await decide(tr('Leave'), tr('Leave these results?'), true, tr('Keep editing')))
          )
            return
          put(undefined)
          change(paste ? 'paste' : 'start')
        })}
        {headline(
          problems
            ? problems === 1
              ? tr('One row needs a look.')
              : checks.length === 7 && problems === 2
                ? tr('Seven found. Two need a look.')
                : tr('{0} found. {1} need a look.', checks.length, problems)
            : entries.length === 1
              ? tr('One ready to go.')
              : entries.length
                ? entries.length === 6
                  ? tr('Six ready to go.')
                  : tr('{0} ready to go.', entries.length)
                : tr('Nothing to bring in'),
          problems
            ? tr('Fix them here. Your file stays as it is.')
            : entries.length
              ? tr('They’ll count in the league straight away.')
              : tr('Check the rows you left out.'),
        )}
        <div className="past-columns">
          <ol className="past-review plan-info" aria-label={tr('Review results')}>
            {checks.map((check, index) => (
              <ReviewRow
                key={check.line}
                result={check}
                row={reviewing.rows[index]}
                original={reviewing.original[index]}
                update={(next) => {
                  put({ ...reviewing, rows: reviewing.rows.map((r, i) => (i === index ? next : r)) })
                }}
              />
            ))}
          </ol>
          <aside className="past-more">
            <h2>{tr('What it read')}</h2>
            <div className="plan-info ticket-ways">
              <TicketRow
                icon={FileText}
                title={checks.length === 1 ? tr('One row') : tr('{0} rows', checks.length)}
                detail={tr('Day first, then month. Commas or semicolons, both work.')}
              />
              <TicketRow
                icon={Check}
                title={
                  entries.length === 1 ? tr('One ready to go.') : tr('{0} ready to go.', entries.length)
                }
                detail={quantity('{0} skipped', skipped)}
              />
            </div>
            <HistoryPass entries={entries} />
          </aside>
        </div>
        <footer className="ask-act find-save">
          <button
            type="button"
            className="btn primary"
            aria-live="polite"
            onClick={() => apply(entries)}
            disabled={waiting || problems > 0 || !entries.length || !readySite}
          >
            {saving ? tr('Saving…') : label}
          </button>
        </footer>
      </>
    )
  } else {
    const openPaste = () => change('paste')
    content = (
      <>
        {cap(tr('Bring in old results'), page === 'paste' ? () => change('start') : back)}
        {headline(
          !error
            ? tr('Got it all in a spreadsheet?')
            : sheetError
              ? tr('Check the spreadsheet.')
              : tr('That isn’t a spreadsheet.'),
          error ? (
            <p role="alert">{error}</p>
          ) : (
            tr('Bring it in. Nothing counts until you’ve looked it over.')
          ),
        )}
        <div className="past-columns">
          {page === 'paste' ? (
            <label className="past-text">
              {tr('Or paste the rows')}
              <textarea
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={paste}
                onChange={(e) => {
                  write(e.currentTarget.value)
                  warn('')
                }}
              />
            </label>
          ) : (
            <button
              type="button"
              className="past-drop"
              data-over={drag}
              disabled={waiting}
              onClick={openPaste}
              onDragOver={(e) => {
                e.preventDefault()
                hover(true)
              }}
              onDragLeave={() => hover(false)}
              onDrop={(e) => {
                e.preventDefault()
                hover(false)
                void file(e.dataTransfer.files[0])
              }}
            >
              {reading ? <FileText /> : <Upload />}
              <b>
                {reading ? (
                  tr('Reading…')
                ) : (
                  <>
                    <span>{tr('Drop it here')}</span>
                    <span>{tr('Or paste the rows')}</span>
                  </>
                )}
              </b>
              <small>{tr('CSV from Excel, Numbers or Sheets. Up to 100 matches at a time')}</small>
            </button>
          )}
          <div className="past-more">
            <SheetExample />
            <div className="plan-info ticket-ways">
              <TicketRow
                icon={Pencil}
                title={tr('Only got one?')}
                detail={tr('Add it by hand')}
                open={() => go('history/manual')}
              />
            </div>
          </div>
        </div>
        <input
          ref={contents}
          type="file"
          hidden
          accept=".csv,text/csv"
          onChange={(e) => {
            const f = e.currentTarget.files?.[0]
            e.currentTarget.value = ''
            void file(f)
          }}
        />
        <footer className="ask-act find-save">
          {page === 'paste' ? (
            <button
              disabled={waiting || !paste.trim()}
              type="button"
              className="btn primary"
              onClick={() => read(paste, tr('Pasted rows'))}
            >
              <ClipboardPaste />
              {tr('Review results')}
            </button>
          ) : (
            <button
              type="button"
              className="btn primary"
              disabled={waiting}
              onClick={() => contents.current?.click()}
            >
              <Upload />
              {error ? tr('Choose another file') : tr('Choose a file')}
            </button>
          )}
          <button
            type="button"
            className="btn soft"
            onClick={() => download(columns.join(',') + '\r\n', 'padel-riot-template.csv', 'text/csv')}
          >
            <Download />
            {tr('Get the template')}
          </button>
        </footer>
      </>
    )
  }
  return (
    <section
      className="date-ask ask-screen book-ticket past-record"
      data-mode={page}
      aria-busy={waiting}
    >
      {!readySite && !saved && (
        <p role="status" className="plan-info">
          <CloudOff />
          {tr('You’re offline.')}
        </p>
      )}
      {content}
    </section>
  )
}
