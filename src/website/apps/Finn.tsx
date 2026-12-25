// Finn's Android. It hears about everything Maya does, and always answers.
import { ChevronLeft, SendHorizontal } from 'lucide-react'
import { useEffect, useRef, useState, type Dispatch, type FormEvent } from 'react'
import { locale, tr } from '../../language'
import { sitePrefix } from '../../edition'
import { label, type Name } from '../league'
import { lineText, say, theEvening, useEvening } from '../match'
import { buzz, groan, pock } from '../sfx'
import { useStage } from '../world/current'
import { useTimers } from './context'
import type { Action, Evening, Note } from './evening'
import { Status } from './Phone'
import { Coin, Coins } from './pieces'
import { FINN_ANSWER_LINES, FINN_LINES, newsText } from './words'

const ANSWERED_BY: Name[] = ['jay', 'zoe', 'jay']
const today = () =>
  new Intl.DateTimeFormat(locale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(Date.UTC(2026, 11, 18))

export function Finn({
  evening,
  send,
  live,
}: {
  evening: Evening
  send: Dispatch<Action>
  live: boolean
}) {
  const { room, notes, round } = evening
  const stage = useStage()
  const timers = useTimers()
  const phone = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const newest = notes[0]

  // It rattles when something new arrives, but not for what was already there.
  const heard = useRef(newest?.id)
  useEffect(() => {
    if (!newest || newest.id === heard.current) return
    heard.current = newest.id
    if (!live) return
    buzz(20)
    if (!stage.still)
      phone.current?.closest('.rw-device')?.animate(
        [0, -5, 5, -4, 3, 0].map((x) => ({ translate: x + 'px 0' })),
        { duration: 340 },
      )
  }, [newest, live, stage])
  // Over an open chat a note doesn't outstay its welcome.
  useEffect(() => {
    if (!room || !newest || (newest.news.kind === 'score' && !newest.news.answered)) return
    const id = setTimeout(() => send({ type: 'drop', id: newest.id }), 4200)
    return () => clearTimeout(id)
  }, [room, newest, send])

  const moved = useRef(false)
  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    button.current?.focus({ preventScroll: true })
  }, [room])
  function go(open: boolean) {
    moved.current = true
    pock(open ? 1.1 : 0.9)
    send({ type: 'room', open })
  }
  function answer(right: boolean) {
    send({ type: 'answer', right })
    if (right) return pock(1.3)
    groan()
    timers.after(2600, () => send({ type: 'fine' }))
  }
  /** What Finn says turns up on Maya's phone, and on her court. */
  function speak(text: string, typed: boolean) {
    say('finn', text, typed)
    send({ type: 'heard', line: theEvening().chat.at(-1)! })
    if (evening.feature !== 'chat') stage.jump('finn', 13)
    pock(0.8)
    const i = typed ? -1 : FINN_LINES.findIndex((line) => line === text)
    if (i < 0) return
    timers.after(1500, () => {
      say(ANSWERED_BY[i], FINN_ANSWER_LINES[i])
      send({ type: 'heard', line: theEvening().chat.at(-1)! })
      pock(0.9)
    })
  }

  const list = (
    <ul
      className={'rw-f-notes' + (room ? ' over' : '')}
      aria-live="polite"
      aria-label={tr('Finn’s notifications')}
    >
      {notes.map((note, i) => (
        <Notice key={note.id} note={note} newest={!i} open={() => go(true)} answer={answer} />
      ))}
    </ul>
  )
  return (
    <div className="rw-finn" ref={phone} role="group" aria-label={tr('Padel Riot on Finn’s Android')}>
      <Status />
      {room ? (
        <section className="rw-f-room">
          <header>
            <button
              type="button"
              ref={button}
              aria-label={tr('Back to Finn’s lock screen')}
              onClick={() => go(false)}
            >
              <ChevronLeft size={26} strokeWidth={2.4} aria-hidden="true" />
            </button>
            <p>
              <b>{tr('Saturday, 7pm')}</b>
              <span>{tr('The Thursday Club')}</span>
            </p>
            <Coins who={['maya', 'jay', 'zoe']} size={30} />
          </header>
          {list}
          <Room key={round} speak={speak} still={stage.still} />
        </section>
      ) : (
        <section className="rw-f-lock">
          <p className="rw-f-clock" aria-hidden="true">
            <span>18</span>
            <span>42</span>
          </p>
          <p className="rw-f-date">{today()}</p>
          {list}
          <button type="button" className="rw-f-reply" ref={button} onClick={() => go(true)}>
            {tr('Tap to reply as Finn')}
          </button>
        </section>
      )}
      <div className="rw-f-gesture" aria-hidden="true" />
    </div>
  )
}

function Notice({
  note: { news },
  newest,
  open,
  answer,
}: {
  note: Note
  newest: boolean
  open: () => void
  answer: (right: boolean) => void
}) {
  return (
    <li>
      <button type="button" className="rw-f-note" onClick={open}>
        <img src={`${sitePrefix}/racket-on-dark.svg`} alt="" />
        <span>
          <b>Padel Riot</b> <em>{newest ? tr('now') : tr('1 min')}</em>
          <span>{newsText(news)}</span>
        </span>
      </button>
      {news.kind === 'score' && !news.answered && (
        <div>
          <button type="button" onClick={() => answer(true)}>
            {tr('That’s right')}
          </button>
          <button type="button" onClick={() => answer(false)}>
            {tr('It hit the cage')}
          </button>
        </div>
      )}
    </li>
  )
}

function Room({ speak, still }: { speak: (text: string, typed: boolean) => void; still: boolean }) {
  const { chat } = useEvening()
  const [draft, setDraft] = useState('')
  const left = FINN_LINES.filter((text) => !chat.some((l) => l.text === text && !l.typed))
  const log = useRef<HTMLDivElement>(null)
  const last = chat.at(-1)?.id
  const arrived = useRef(false)
  useEffect(() => {
    const el = log.current
    el?.scrollTo({
      top: el.scrollHeight,
      behavior: still || !arrived.current ? 'instant' : 'smooth',
    })
    arrived.current = true
  }, [last, still])

  function submit(e: FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    setDraft('')
    speak(text, true)
  }
  return (
    <>
      <div
        className="rw-f-log rw-m-talk"
        ref={log}
        tabIndex={0}
        role="log"
        aria-label={tr('Chat on Finn’s phone')}
      >
        {chat.slice(-14).map((line) => (
          <div key={line.id} className={line.by === 'finn' ? 'me' : ''}>
            {line.by !== 'finn' && <Coin name={line.by} size={32} />}
            <p>
              {line.by !== 'finn' && <b>{label(line.by)}</b>}
              <span>{lineText(line)}</span>
            </p>
          </div>
        ))}
      </div>
      <div className="rw-f-replies">
        {left.map((text) => (
          <button
            type="button"
            key={text}
            onClick={(e) => {
              // The chip goes once it's said. Hand its focus to the next thing.
              const next = e.currentTarget.nextElementSibling ?? log.current
              if (next instanceof HTMLElement) next.focus({ preventScroll: true })
              speak(text, false)
            }}
          >
            {tr(text)}
          </button>
        ))}
      </div>
      <form onSubmit={submit}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={90}
          aria-label={tr('Reply as Finn')}
          placeholder={tr('Reply as Finn')}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="submit" aria-label={tr('Send as Finn')}>
          <SendHorizontal size={23} strokeWidth={2.3} aria-hidden="true" />
        </button>
      </form>
    </>
  )
}
