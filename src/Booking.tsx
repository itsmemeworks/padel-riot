import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import {
  CalendarSearch,
  ChevronLeft,
  Check as CheckMark,
  ClipboardPaste,
  FileText,
  ImagePlus,
  PencilLine,
  Send,
  ShieldCheck,
  Upload,
  Trophy,
  X,
} from 'lucide-react'
import { bookingReceipt, calendarBooking, replaceShare } from '../shared/import'
import { conflict, rematch } from '../shared/schedule'
import {
  active,
  type Booking,
  type Game,
  linkIsPlaytomic,
  localTime,
  name,
  possibleStarts,
  playtomicKey,
} from './display'
import { cloud, standalone } from './edition'
import { tr, phrase, problemText } from './language'
import { PlayerLink } from './PlayerLink'
import { Share } from './ui'
import { useClub } from './context'
import { useDraftExit } from './useDraftExit'
import { CupPlaces, nightsLeft } from './CupNight'
import { type Cup } from './display'
import { cupGames } from '../shared/rotation'
import { HistoryPage, initialBooking } from './PastGames'
import { AskOrBook, SecondCourt } from './Question'
import { NightCourt } from './NightCourt'
import { civil, dayTitle } from './TimePaint'
import { weekday, When, WhenPreview, CheckLine, keepFieldVisible } from './When'
import { courtHours, YourTime, CourtField } from './TimeZone'
import {
  WrongFile,
  type CalendarRefusal,
  TicketStub,
  TicketEdit,
  TicketRow,
  AttachedLink,
  PrintedMessage,
  courtPart,
  type Part,
} from './BookingTicket'
import { readScreen } from './screenshot'
import './book-ticket.css'

type Scene = 'start' | 'typed' | 'read' | 'link' | 'file' | 'shot' | 'again' | 'ask' | 'history'
type Recorder = ReturnType<typeof bookingReceipt> & { raw: string }
function headingCopy(step: Scene) {
  switch (step) {
    case 'start':
      return [tr('Got a court?'), tr('Paste the club’s message to fill it in.')]
    case 'read':
      return [
        tr('Read it. Check it.'),
        tr('Press anything that’s wrong. Names in the message don’t count as a yes.'),
      ]
    case 'link':
      return [
        tr('That’s only a link.'),
        tr('It doesn’t say when. Pick the time and the link stays attached.'),
      ]
    case 'file':
      return [
        tr('One booking. Look right?'),
        tr(
          'Press anything that’s wrong. This booking is a copy. It won’t follow changes in your calendar.',
        ),
      ]
    case 'shot':
      return [
        tr('Read it. Check it.'),
        tr('Check the date, time and venue. Only the schedule was read.'),
      ]
    default:
      return [tr('When and where?'), tr('For a court you’ve already booked with the club.')]
  }
}
function BookingSent({ id, b }: { id: string; b: Booking }) {
  const { go, g, me, base, demo } = useClub()
  const next = 'match/' + id
  const count = active(g).filter((p) => p.id !== me).length
  const who = g.players.find((p) => p.id === me)
  const title = tr('{0}’s on. Who’s in?', weekday(b.day))
  const summary = [dayTitle(b.day) + ', ' + courtHours(b, true), b.venue, b.court && courtPart(b.court)]
    .filter(Boolean)
    .join(' · ')
  const share = [
    g.name,
    title,
    summary,
    !demo && location.origin + (cloud ? '/open' : '/') + '#' + base + '/' + next,
  ]
    .filter(Boolean)
    .join('\n')
  return (
    <div className="date-ask booked-night" data-moment="replies" onFocus={keepFieldVisible}>
      <button type="button" className="icon-btn" aria-label={tr('Close')} onClick={() => go(next)}>
        <X />
      </button>
      <div>
        <h1 tabIndex={-1} className="night-shout">
          {title}
        </h1>
        <p>
          {summary}.{' '}
          {count > 1
            ? tr('The other {0} have been asked.', count)
            : count
              ? tr('The other player has been asked.')
              : tr('Invite your squad')}
        </p>
      </div>
      <NightCourt
        turf="blue"
        layout="partners"
        moment="replies"
        players={[who, undefined, undefined, undefined]}
      />
      <footer className="ask-act find-save">
        <button className="btn primary" type="button" onClick={() => go(next)}>
          {tr('See the match')}
        </button>
        <Share text={share} label={tr('Drop it in the group chat')} />
      </footer>
    </div>
  )
}

export function BookingPage({ again, seed, cup }: { again?: Game; seed?: Booking; cup?: Cup }) {
  const { admin, g, move, busy, status, back, go, now } = useClub()
  const [base] = useState(
    () =>
      seed ?? (again ? rematch(again, now) : initialBooking(g.settings.venue, now, g.settings.timeZone)),
  )
  const [b, set] = useState(base)
  const [manual, remember] = useState<Partial<Booking>>({})
  const [scene, step] = useState<Scene>(again ? 'again' : seed || cup ? 'typed' : 'start')
  const [part, editPart] = useState<Part>()
  const [slip, show] = useState<Recorder>()
  const [confirmed, tick] = useState(false)
  const [guess, guessPlace] = useState(false)
  const [review, verify] = useState(!!again || !!seed)
  const [alternate, suggest] = useState('')
  const [refusal, reject] = useState<CalendarRefusal>()
  const [file, named] = useState<{ name: string; size: number }>()
  const [error, warn] = useState('')
  const [text, type] = useState('')
  const [focus, box] = useState(false)
  const [reading, scan] = useState(false)
  const [saving, sending] = useState(false)
  const [saved, finish] = useState('')
  const [two, both] = useState(false)
  const [other, second] = useState('')
  const [dirty, mark] = useState(false)
  const [differ, different] = useState(false)

  const reader = useRef<AbortController | undefined>(undefined)
  const area = useRef<HTMLTextAreaElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const photo = useRef<HTMLInputElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const submitted = useRef(false)
  const today = localTime(now, b.timeZone).day
  const canPast = admin || g.settings.history
  const start = scene === 'start'
  const repeat = scene === 'again'
  const typed = scene === 'typed' || scene === 'link'
  const begins = possibleStarts(b)
  const at = begins[b.later ? 1 : 0]
  const past = !!at && at <= now
  const canDouble = !cup && (!g.settings.capacity || g.settings.capacity >= 8)
  const secondCourt = canDouble && two ? other.trim() : undefined
  const invalidCourts =
    two &&
    (!secondCourt || !b.court.trim() || b.court.trim().toLowerCase() === secondCourt.toLowerCase())
  const duplicate = conflict(g, { ...b, secondCourt })
  const clash = !start && !alternate && !differ && duplicate
  const havePast = !start && !alternate && past && !typed && !clash
  const locked = busy || saving || status === 'offline'
  const confirmTime = (review && !repeat) || begins.length === 2
  const checkPlace = guess && !alternate && !clash && !havePast
  const invalid =
    !b.venue.trim() ||
    !at ||
    past ||
    b.minutes < 15 ||
    b.minutes > 300 ||
    (b.link && !linkIsPlaytomic(b.link))
  const blocked = !!(
    start ||
    alternate ||
    reading ||
    locked ||
    text.trim() ||
    invalid ||
    invalidCourts ||
    guess ||
    duplicate ||
    (confirmTime && !confirmed)
  )
  const guard = !saved && scene !== 'ask' && scene !== 'history' && (dirty || !!text.trim())
  const discard = useDraftExit(guard, {
    title:
      tr('Leave without adding it?') +
      ' ' +
      tr('What you’ve filled in goes. The court itself stays booked with the club.'),
    leave: tr('Leave'),
    stay: tr('Stay here'),
  })
  const title = cup
    ? cup.title
    : scene === 'file'
      ? tr('Calendar file')
      : scene === 'shot'
        ? tr('Read a screenshot')
        : tr('Add a booking')
  const [heading, lead] = checkPlace
    ? [
        tr('Is it {0}?', b.venue),
        tr('We couldn’t read the club. Check the place before you tell everyone.'),
      ]
    : headingCopy(scene)
  const h1: ReactNode =
    two && !alternate && !clash && !havePast
      ? tr('Eight of you. Two courts.')
      : alternate
        ? tr('{0} or {1}?', weekday(b.day), weekday(alternate))
        : clash
          ? phrase('{0} beat you to it.', <PlayerLink id={clash.by} />)
          : havePast
            ? tr('That’s been and gone.')
            : repeat
              ? tr('Same again next {0}?', weekday(b.day))
              : cup
                ? nightsLeft(cup, cupGames(g, cup).length)
                : heading
  const words =
    two && !alternate && !clash && !havePast
      ? tr('One reply, one waiting list, a score for each court. Friendlies only.')
      : alternate
        ? tr(
            'The message says {0} {1}. The date falls on a {2}.',
            weekday(alternate),
            civil(b.day, { day: 'numeric', month: 'long' }),
            weekday(b.day),
          )
        : clash
          ? tr('This booking is already in the calendar.')
          : havePast
            ? canPast
              ? tr('{0} has already happened. Add the score instead.', dayTitle(b.day))
              : tr('Choose a future time.')
            : repeat
              ? tr('Same time, same place. Teams, replies and the court number start from scratch.')
              : cup
                ? tr('It counts towards the Cup when the four are picked.')
                : lead
  useLayoutEffect(() => {
    if (focus && area.current) {
      area.current.focus()
      return
    }
    if (part || saved || !page.current) return
    page.current.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [scene, focus, alternate, saved, checkPlace])
  useLayoutEffect(() => {
    if (!saved) return
    document.querySelector<HTMLElement>('.booked-night h1')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [saved])
  useEffect(() => () => reader.current?.abort(), [])
  function change(next: Booking) {
    remember((old) => ({
      ...old,
      ...Object.fromEntries(Object.entries(next).filter(([k, v]) => b[k as keyof Booking] !== v)),
    }))
    set(next)
    if (next.venue !== b.venue) guessPlace(false)
    tick(false)
    mark(true)
    warn('')
    if (next.day !== b.day || next.time !== b.time || next.timeZone !== b.timeZone) suggest('')
  }
  function replace(data: Partial<Booking>, mode: Scene, needsReview: boolean, read?: Recorder) {
    reject(undefined)
    both(false)
    second('')
    const merged = replaceShare(base, manual, data)
    if (!data.court && !manual.court) merged.court = ''
    set(merged)
    // A second paste must never inherit confirmation from the first. Editing
    // a date (including a weekday mismatch) cannot verify a missing place.
    guessPlace(!data.venue && !!merged.venue.trim() && mode !== 'link')
    verify(needsReview)
    tick(false)
    show(read)
    type('')
    box(false)
    suggest(read?.otherDay ?? '')
    mark(true)
    different(false)
    warn('')
    step(mode)
  }
  function importText(raw: string) {
    if (!raw.trim()) {
      box(true)
      return
    }
    if (raw.length > 12000) {
      warn(tr('Use a shorter message.'))
      box(true)
      return
    }
    const read = bookingReceipt(raw, today)
    const data = read.preview
    if (!Object.keys(data).length) {
      warn(tr('No booking details found. Paste the full share or enter them by hand.'))
      type(raw)
      box(true)
      return
    }
    reader.current?.abort()
    scan(false)
    named(undefined)
    // Never carry an earlier paste into a second booking. A link on its
    // own is attached, with no inferred time, place or vote.
    const link = !!data.link && !data.day && !data.time && !data.venue
    replace(data, link ? 'link' : 'read', read.checkBooking, { ...read, raw })
  }
  useEffect(() => {
    if (cup || part || saved || reading || saving || scene === 'ask' || scene === 'history') return
    function pasted(e: ClipboardEvent) {
      if (e.defaultPrevented || document.querySelector('dialog[open]')) return
      if (
        e.target instanceof Element &&
        e.target.closest('input,[contenteditable=true],textarea') !== area.current &&
        e.target.closest('input,[contenteditable=true],textarea')
      )
        return
      const value = e.clipboardData?.getData('text/plain')
      if (!value) return
      e.preventDefault()
      importText(value)
    }
    function drop(e: DragEvent) {
      if (!e.dataTransfer?.types.includes('Files')) return
      e.preventDefault()
      if (e.type !== 'drop' || document.querySelector('dialog[open]')) return
      const { files } = e.dataTransfer
      if (files.length !== 1) {
        reject(undefined)
        warn(tr('Choose an .ics file with just one booking.'))
      } else void readUpload(files[0])
    }
    document.addEventListener('paste', pasted)
    document.addEventListener('dragover', drop)
    document.addEventListener('drop', drop)
    return () => {
      document.removeEventListener('paste', pasted)
      document.removeEventListener('dragover', drop)
      document.removeEventListener('drop', drop)
    }
  })
  async function readClipboard() {
    try {
      const value = await navigator.clipboard.readText()
      if (value.trim()) {
        importText(value)
        return
      }
    } catch {
      /* A denied or unavailable clipboard still supports an ordinary paste. */
    }
    box(true)
    area.current?.focus()
  }
  async function readFile(event: ChangeEvent<HTMLInputElement>, image = false) {
    const f = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    return readUpload(f, image)
  }
  async function readUpload(f?: File, image = false) {
    if (!f) return
    reader.current?.abort()
    const task = new AbortController()
    reader.current = task
    scan(true)
    warn('')
    try {
      reject(undefined)
      const description = { fileName: f.name, bytes: f.size }
      if (!image && f.size > 250000) {
        reject(description)
        return
      }
      let raw = ''
      if (!image) {
        raw = await f.text()
        if (task.signal.aborted) return
        const count = raw.match(/^BEGIN:VEVENT\s*$/gim)?.length ?? 0
        if (count > 1) {
          reject({ ...description, count })
          return
        }
      }
      const data = image ? await readScreen(f, today, task.signal) : calendarBooking(raw, b.timeZone)
      if (task.signal.aborted) return
      named(image ? undefined : { name: f.name, size: f.size })
      replace(
        { ...data, ...(image && scene === 'link' ? { link: b.link } : {}) },
        image ? 'shot' : 'file',
        image || !data.day || !data.time || !data.minutes || !data.venue,
      )
    } catch (e) {
      if (!task.signal.aborted) warn(problemText((e as Error).message))
    } finally {
      if (!task.signal.aborted) scan(false)
    }
  }
  function pickDay(day: string) {
    change({ ...b, day, later: false })
    suggest('')
    verify(false)
    if (day !== b.day) step('typed')
  }
  function anotherCourt() {
    const same = duplicate?.link && playtomicKey(duplicate.link) === playtomicKey(b.link)
    change({ ...b, court: '', link: same ? '' : b.link })
    different(true)
    step('typed')
  }
  async function send() {
    if (blocked || submitted.current) return
    submitted.current = true
    sending(true)
    try {
      const reply = await move({ type: 'book', booking: b, secondCourt })
      if (reply?.game) {
        finish(reply.game)
        show(undefined)
        named(undefined)
        mark(false)
      } else submitted.current = false
    } catch (e) {
      submitted.current = false
      warn(problemText((e as Error).message))
    } finally {
      sending(false)
    }
  }
  if (saved) return <BookingSent id={saved} b={b} />
  if (scene === 'history' && canPast) return <HistoryPage given={b} />
  if (scene === 'ask') return <AskOrBook seed={b} />
  const picker = (
    <input
      type="file"
      hidden
      accept=".ics,text/calendar"
      onChange={(e) => void readFile(e)}
      ref={input}
    />
  )
  if (refusal)
    return (
      <>
        {picker}
        <WrongFile
          file={refusal}
          b={b}
          choose={() => input.current?.click()}
          typeIn={() => {
            reject(undefined)
            step('typed')
          }}
          back={() => reject(undefined)}
        />
      </>
    )
  const ways = (
    <div className="plan-info ticket-ways">
      <TicketRow
        title={tr('Open a calendar file')}
        detail={tr('One booking at a time, .ics')}
        icon={FileText}
        open={() => input.current?.click()}
        disabled={reading}
      />
      <TicketRow
        title={tr('Type it in')}
        detail={tr('Four quick answers')}
        icon={PencilLine}
        open={() => {
          type('')
          warn('')
          box(false)
          step('typed')
        }}
        disabled={reading}
      />
      <TicketRow
        title={tr('No court yet?')}
        detail={tr('Ask which nights work first')}
        icon={CalendarSearch}
        open={() => go('find')}
      />
    </div>
  )
  const photoRow = !standalone && (
    <TicketRow
      title={tr('Read a screenshot')}
      detail={tr('Screenshots stay on this device.')}
      icon={ImagePlus}
      open={() => photo.current?.click()}
      disabled={reading}
    />
  )
  const pasteButton = (
    <button
      className="btn primary"
      type="button"
      onClick={() => (focus && text.trim() ? importText(text) : void readClipboard())}
      disabled={reading}
    >
      <ClipboardPaste aria-hidden />
      {focus && text.trim() ? tr('Use details') : tr('Paste the message')}
    </button>
  )
  const link =
    b.link && linkIsPlaytomic(b.link) ? (
      <AttachedLink
        link={b.link}
        remove={() => {
          change({ ...b, link: '' })
          if (scene === 'link') step('typed')
        }}
      />
    ) : null
  const choosePhoto = scene === 'link' || start
  const extras = (
    <div className="plan-info ticket-ways">
      {typed && (
        <TicketRow
          title={tr('Paste the message')}
          icon={ClipboardPaste}
          open={() => void readClipboard()}
        />
      )}
      {choosePhoto && photoRow}
      {start && (
        <TicketRow title={tr('Ask about one time')} icon={CalendarSearch} open={() => go('ask')} />
      )}
      {start && canPast && (
        <TicketRow title={tr('Past results')} icon={Upload} open={() => go('history')} />
      )}
    </div>
  )
  const pasted = slip && <PrintedMessage text={slip.raw} marks={slip.highlights} />
  const choice =
    canDouble && !repeat && !alternate && (!clash || two) && !havePast ? (
      <SecondCourt
        first={b.court}
        two={two}
        value={other}
        change={(enabled, value) => {
          both(enabled)
          second(value)
          tick(false)
          mark(true)
        }}
      />
    ) : null
  const preview = !start && !havePast && !clash && !alternate && !repeat
  const edit = (v: Booking) => {
    change(v)
    if (part === 'place') guessPlace(false)
    editPart(undefined)
  }
  const openText = focus && (
    <label className="ticket-text">
      <span>{tr('Playtomic share')}</span>
      <textarea
        rows={4}
        placeholder={tr('Paste the club’s message to fill it in.')}
        ref={area}
        value={text}
        maxLength={12000}
        onChange={(e) => {
          type(e.currentTarget.value)
          warn('')
        }}
      />
      <small>{tr('In Playtomic, tap Share, then Share externally. Copy the whole message.')}</small>
      {!start && pasteButton}
    </label>
  )
  return (
    <div
      ref={page}
      className="date-ask ask-screen booking-page book-ticket"
      data-mode={scene}
      onFocus={keepFieldVisible}
    >
      <div className="booking-split" data-preview={preview || undefined}>
        <div className="booking-edit">
          <header className="ask-cap">
            <button type="button" className="icon-btn return" onClick={back} aria-label={tr('Back')}>
              {repeat ? <X /> : <ChevronLeft />}
            </button>
            {!repeat && <b>{title}</b>}
          </header>
          <div className="ticket-intro">
            <h1 tabIndex={-1} className="night-shout">
              {h1}
            </h1>
            <p>{words}</p>
            {clash && clash.starts === at && !alternate && (
              <p>
                {clash.court.trim()
                  ? tr('Another court at the same time? Give each court a different name.')
                  : tr(
                      'Another court at the same time? Name the court on the first booking, then use a different name here.',
                    )}
              </p>
            )}
          </div>
          {cup && <CupPlaces cup={cup} />}
          {picker}
          {!standalone && (
            <input
              type="file"
              hidden
              accept="image/png,image/jpeg,image/webp"
              ref={photo}
              onChange={(e) => void readFile(e, true)}
            />
          )}
          {start && (
            <div className="ticket-start">
              <div className="ticket-drop">
                <button type="button" disabled={reading} onClick={() => void readClipboard()}>
                  <ClipboardPaste aria-hidden />
                  <b>{tr('Paste anywhere on this page')}</b>
                  <small>{tr('Or drop a calendar file here')}</small>
                </button>
                <TicketStub b={b} blank />
              </div>
              {ways}
            </div>
          )}
          {openText}
          {two && (
            <div className="two-ticket">
              {[b.court, other].map((c, i) => (
                <figure key={i}>
                  <NightCourt
                    camera="corner"
                    turf={i ? 'violet' : 'blue'}
                    players={[undefined, undefined, undefined, undefined]}
                  />
                  <figcaption>{courtPart(c)}</figcaption>
                </figure>
              ))}
            </div>
          )}
          {typed && link && <div className="plan-info ticket-ways">{link}</div>}
          {typed ? (
            <When b={b} change={change} omitLink={!!link} extras={choice} />
          ) : (
            !start && (
              <>
                {file && (
                  <div className="plan-info ticket-ways">
                    <TicketRow
                      icon={FileText}
                      title={file.name}
                      detail={tr('One event, {0} KB', Math.max(1, Math.ceil(file.size / 1000)))}
                      footer={
                        <b>
                          <CheckMark />
                          {tr('Read')}
                        </b>
                      }
                    />
                  </div>
                )}
                <div className="ticket-pair" data-linked={!!pasted || undefined}>
                  {pasted}
                  <TicketStub
                    b={b}
                    second={secondCourt}
                    otherDay={alternate}
                    guess={guess}
                    showYear={havePast || review}
                    open={alternate || havePast ? undefined : editPart}
                  />
                </div>
                {!!link && !havePast && !alternate && (
                  <div className="plan-info ticket-ways">{link}</div>
                )}
                {choice && <div className="plan-info when-place">{choice}</div>}
                {repeat && (
                  <div className="plan-info ticket-ways">
                    <TicketRow
                      icon={PencilLine}
                      title={tr('Change something')}
                      detail={tr('A different night, time or club')}
                      open={() => step('typed')}
                    />
                    <TicketRow
                      icon={ShieldCheck}
                      title={tr('Book the court with the club first')}
                      detail={tr('Padel Riot doesn’t book or pay for courts')}
                    />
                  </div>
                )}
                {!alternate && !clash && !havePast && begins.length !== 1 && (
                  <div className="plan-info">
                    <CourtField b={b} onChange={change} lockZone />
                  </div>
                )}
                {!alternate && !clash && !havePast && <YourTime b={b} />}
              </>
            )
          )}
          {reading && (
            <div className="plan-info ticket-ways" role="status">
              <TicketRow
                title={tr('Reading on this device…')}
                icon={ImagePlus}
                open={() => {
                  reader.current?.abort()
                  scan(false)
                }}
                detail={tr('Stop')}
              />
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          {start ? (
            <details className="ticket-other">
              <summary>{tr('More')}</summary>
              {extras}
            </details>
          ) : (
            typed && !cup && extras
          )}
          {two && invalidCourts && <p role="alert">{tr('Give each court a different name.')}</p>}
          {typed && past && <p role="alert">{tr('Choose a future time.')}</p>}
          {typed && differ && duplicate && <p role="alert">{tr('Give each court a different name.')}</p>}
          {typed && !b.venue.trim() && <p role="alert">{tr('Enter a venue.')}</p>}
          {status === 'offline' && <p role="status">{tr('Reconnecting to the squad…')}</p>}
          {!alternate && !clash && !havePast && !guess && confirmTime && (
            <div className="plan-info">
              <CheckLine
                className="court-confirm"
                title={
                  scene === 'shot'
                    ? tr('I’ve checked the date, time and venue')
                    : tr('I’ve checked the date and time')
                }
                value={confirmed}
                change={tick}
              />
            </div>
          )}
          <div className="ask-act find-save">
            {start ? (
              pasteButton
            ) : alternate ? (
              <>
                {[b.day, alternate].map((day, i) => (
                  <button
                    type="button"
                    className={'btn ' + (i ? 'soft' : 'primary')}
                    key={day}
                    onClick={() => pickDay(day)}
                  >
                    {civil(day, { weekday: 'long', day: 'numeric', month: 'long' })}
                  </button>
                ))}
              </>
            ) : clash ? (
              <>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => discard(() => go('match/' + clash.id))}
                >
                  {tr('Open {0}’s', name(g, clash.by))}
                </button>
                <button type="button" className="btn soft" onClick={anotherCourt}>
                  {tr('Mine’s a different court')}
                </button>
              </>
            ) : havePast ? (
              <>
                {canPast && (
                  <button className="btn primary" type="button" onClick={() => step('history')}>
                    {tr('Add a past result')}
                  </button>
                )}
                <button
                  className={'btn ' + (canPast ? 'soft' : 'primary')}
                  type="button"
                  onClick={() => step('typed')}
                >
                  {tr('Change the date')}
                </button>
              </>
            ) : checkPlace ? (
              <>
                <button type="button" className="btn primary" onClick={() => guessPlace(false)}>
                  {tr('Yes, {0}', b.venue)}
                </button>
                <button type="button" className="btn soft" onClick={() => editPart('place')}>
                  {tr('Somewhere else')}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn primary"
                  disabled={blocked}
                  aria-busy={saving}
                  onClick={send}
                >
                  {cup ? <Trophy aria-hidden /> : <Send aria-hidden />}
                  {saving
                    ? tr('Telling everyone')
                    : cup
                      ? tr('Add a Cup night')
                      : repeat
                        ? tr('It’s booked. Tell everyone')
                        : tr('Tell everyone')}
                </button>
                {repeat && (
                  <button className="btn soft" type="button" onClick={() => step('ask')}>
                    {tr('Ask who’s free first')}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        {preview && (
          <WhenPreview cup={!!cup} b={b} title={cup ? tr('The court’s booked. You in?') : undefined} />
        )}
      </div>
      {part && <TicketEdit initial={b} part={part} close={() => editPart(undefined)} save={edit} />}
    </div>
  )
}
