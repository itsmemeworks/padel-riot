// The match chat. The page and both phones write in the same one.
import { Check, SendHorizontal } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from 'react'
import { tr } from '../../language'
import { SPOT } from '../court'
import { LIME, type FeatureProps } from '../kit'
import { label, type Name } from '../league'
import { lineText, onLine, say, theEvening, useEvening, type Line } from '../match'
import { pock } from '../sfx'
import { useCourt } from './parts'

export const QUICK_LINES = [
  'I’ll drive',
  '5 mins away',
  'Who’s got balls?',
  'Finn, you’re not better on the left',
] as const
export const ANSWER_LINES = [
  'You’re a hero. Outside the station?',
  'Shotgun.',
  'You’re still in the shower.',
  'You’re not getting a warm-up.',
  'Last one in brings them.',
  'That was you.',
  'Finally, someone said it.',
  'I’m screenshotting this.',
] as const
/** What anything typed gets back, in turn. */
export const BACK_LINES = [
  'Is that a yes?',
  'Noted. Ignored.',
  'Can we talk about the balls first?',
  'You lot put me in the fridge last week.',
  'I’m muting this until Friday.',
  'Quick, book it before anyone changes their mind.',
] as const
/** Two answers for each quick line. */
const ANSWERED_BY: Name[] = ['zoe', 'finn', 'jay', 'liv', 'liv', 'jay', 'jay', 'finn']
const BACK_BY: Name[] = ['jay', 'zoe', 'jay', 'finn', 'liv', 'jay']
type Answer = [by: Name, text: string]
let typed = 0

export function Chat({ live }: FeatureProps) {
  const { chat } = useEvening()
  const [typing, setTyping] = useState<Name | null>(null)
  const [laughs, setLaughs] = useState<readonly number[]>([])
  const [draft, setDraft] = useState('')
  const log = useRef<HTMLDivElement>(null)
  const { court, run, still } = useCourt(
    live,
    () => {
      court.stand({
        maya: [...SPOT.a, 0, LIME],
        jay: [...SPOT.b],
        zoe: [...SPOT.c],
        finn: [...SPOT.d],
        ...(theEvening().yes.length > 4 ? { liv: [0, 0, 0] } : {}),
      })
      run.later(() => court.says('finn', tr('I’m better on the left')), 900)
    },
    () => setTyping(null),
  )
  const last = chat.at(-1)?.id
  useEffect(() => {
    const el = log.current
    el?.scrollTo({ top: el.scrollHeight, behavior: still ? 'auto' : 'smooth' })
  }, [last, typing, still])

  // Whoever spoke jumps, wherever they typed it.
  const heard = useEffectEvent((line: Line) => {
    const text = lineText(line)
    court.jump(line.by, 12)
    if (text.length < 36) court.says(line.by, text, 2200)
  })
  useEffect(() => (live ? onLine((line) => heard(line)) : undefined), [live])

  function send(text: string, answers: Answer[], own = false) {
    say('maya', text, own)
    pock(1.3)
    answers.forEach(([by, answer], i) =>
      run.later(
        () => {
          setTyping(by)
          court.says(by, '…', 900)
          run.later(() => {
            setTyping(null)
            say(by, answer)
            pock(0.9)
          }, 850)
        },
        350 + i * 1500,
      ),
    )
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    setDraft('')
    const i = typed++ % BACK_LINES.length
    send(text, [[BACK_BY[i], BACK_LINES[i]]], true)
  }
  function laugh(line: Line) {
    const on = !laughs.includes(line.id)
    setLaughs(on ? [...laughs, line.id] : laughs.filter((id) => id !== line.id))
    pock(1.5)
    if (on) court.jump(line.by, 12)
  }

  return (
    <div className="rw-feat">
      <div className="rw-d-chat" ref={log} tabIndex={0} role="log" aria-label={tr('Match chat')}>
        {chat.slice(-14).map((line) => {
          const on = laughs.includes(line.id)
          return line.by === 'maya' ? (
            <p className="me" key={line.id}>
              {lineText(line)}
            </p>
          ) : (
            <p key={line.id}>
              <b>{label(line.by)}</b>
              {lineText(line)}
              <button
                type="button"
                className="rw-d-laugh"
                aria-label={tr('Laugh at {0}’s message', label(line.by))}
                aria-pressed={on}
                onClick={() => laugh(line)}
              >
                <span>😂</span>
                {on && ' 1'}
              </button>
            </p>
          )
        })}
        {typing && (
          <p className="typing" key="typing">
            {tr('{0} is typing', label(typing))}
            <i aria-hidden="true" />
            <i aria-hidden="true" />
            <i aria-hidden="true" />
          </p>
        )}
      </div>
      <div className="rw-d-chips rw-d-quick">
        {QUICK_LINES.map((text, i) => {
          const sent = chat.some((line) => line.text === text && !line.typed)
          const answers = [0, 1].map((k): Answer => [ANSWERED_BY[i * 2 + k], ANSWER_LINES[i * 2 + k]])
          return (
            <button
              type="button"
              key={text}
              aria-disabled={sent || undefined}
              onClick={() => sent || send(text, answers)}
            >
              {sent && <Check size={17} aria-hidden="true" />}
              {tr(text)}
            </button>
          )
        })}
      </div>
      <form className="rw-d-send" onSubmit={submit}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={90}
          aria-label={tr('Message')}
          placeholder={tr('Say something')}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="submit" aria-label={tr('Send message')}>
          <SendHorizontal size={22} aria-hidden="true" />
        </button>
      </form>
    </div>
  )
}
