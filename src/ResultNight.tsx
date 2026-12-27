import { quantity } from './quantities'
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Medal,
  MessageCircle,
  Share2,
  Trophy,
  X,
} from 'lucide-react'
import { type Game, name, player, counts } from './display'
import { shortExcuse } from '../shared/excuses'
import { finishStats } from '../shared/finish'
import { rematch } from '../shared/schedule'
import { useClub } from './context'
import { locale, phrase, tr } from './language'
import { Avatar } from './ui'
import { PlayerLink } from './PlayerLink'
import { ClubMedal, useHonours } from './ClubMedal'
import { NightCourt } from './NightCourt'
import { NightSheet } from './NightSheet'
import { weekday } from './FirstHome'
import { SetBoard } from './ScorePad'
import { begin } from './set-pad'
import { ping } from './sound'
import './finish.css'

type Story = ReturnType<typeof finishStats>
type Slide = Story['slide']
type Row = Slide['rows'][number]
type ResultProps = {
  firstResult: boolean
  game: Game
  more: number
  close: () => void
  done: () => void
}
const dec = (n: number) =>
  n.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'
function vibrate(ms: number) {
  try {
    if (!document.hidden) navigator.vibrate?.(ms)
  } catch {
    /* Haptics may be disabled by the host. */
  }
}
function useTimeline(m: Game, story: Story) {
  const { voices, quiet, sound, me } = useClub()
  const win = story.result === 'W'
  const [phase, step] = useState(quiet ? 5 : 0)
  const played = useRef(false)
  const finish = () => step(5)
  const reduced = quiet || phase === 5
  useEffect(() => {
    if (!played.current) {
      played.current = true
      if (
        win &&
        sound &&
        navigator.userActivation?.hasBeenActive &&
        !document.hidden &&
        !voices.play('win', m.id)
      )
        ping(true)
      if (quiet) vibrate(16)
    }
    if (reduced) {
      finish()
      return
    }
    const timers: number[] = []
    const at = (ms: number, n: number, haptic = 0) =>
      timers.push(
        window.setTimeout(() => {
          step((current) => Math.max(current, n))
          if (haptic) vibrate(haptic)
        }, ms),
      )
    const meNow = story.slide.rows.find((x) => x.id === me)
    const shift = meNow?.from && meNow.from !== meNow.to
    at(420, 1)
    if (win) {
      at(760, 1, 7)
      at(865, 1, 7)
      at(900, 2, 26)
      at(2300, 3, shift ? 7 : 0)
      at(3100, 4, 8)
      at(3600, 5)
    } else {
      at(700, 2, 12)
      at(1300, 3)
      at(2000, 5)
    }
    const complete = () => {
      if (document.hidden) finish()
    }
    document.addEventListener('visibilitychange', complete)
    return () => {
      timers.forEach(clearTimeout)
      document.removeEventListener('visibilitychange', complete)
    }
  }, [reduced])
  return { phase: quiet ? 5 : phase, finish, reduced }
}
function Rain() {
  const [count] = useState(() => (window.innerWidth < 700 ? 26 : 44))
  return (
    <div className="finish-rain" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          style={
            {
              '--lane': ((53 * i + 3) % 100) + '%',
              '--ball': 10 + ((i * 11) % 19) + 'px',
              '--tilt': ((i * 37) % 143) - 72 + 'deg',
              '--fall': 1600 + ((i * 163) % 1001) + 'ms',
              '--drop': 900 + ((i * 13) % 87) + 'ms',
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
function Podium({ slide, phase }: { slide: Slide; phase: number }) {
  const { g, me, go } = useClub()
  const rows = slide.rows
  const mine = rows.find((x) => x.id === me)

  const done = phase >= 3 || !mine?.from
  const [crossed, cross] = useState(false)
  useEffect(() => {
    if (!done || phase >= 4) return
    const clock = window.setTimeout(() => cross(true), 240)
    return () => window.clearTimeout(clock)
  }, [done, phase])
  const arrived = phase >= 4 || crossed || !mine?.from
  if (!mine) return null
  const base = Math.min(Math.max(0, mine.to - 2), Math.max(0, rows.length - 3))
  const change = mine.placeBefore && mine.placeAfter ? mine.placeBefore - mine.placeAfter : 0
  const place = (r: Row) => Math.max(-1, Math.min(3, (done ? r.to : r.from || r.to) - base - 1))
  const focus = rows.filter(
    (x) => (x.to > base && x.to <= base + 3) || (x.from > base && x.from <= base + 3),
  )
  return (
    <section className="finish-ladder">
      <header>
        <strong>{tr('Win rate, all matches')}</strong>
        <button onClick={() => go('stats')}>{tr('Whole table')}</button>
      </header>
      <div className="ladder-display" style={{ '--rows': Math.min(3, rows.length) } as CSSProperties}>
        {focus.map((r) => {
          const isMe = r.id === me
          const lane = done ? r.to : r.from || r.to
          const rank = done ? r.placeAfter : r.placeBefore
          const visible = lane > base && lane <= base + 3 && (done || !mine.from || !!r.from)
          const position = place(r)
          return (
            <button
              type="button"
              key={r.id}
              onClick={() => go('player/' + r.id)}
              aria-current={isMe ? 'true' : undefined}
              tabIndex={visible ? 0 : -1}
              aria-hidden={!visible}
              style={{
                transform: `translateY(${position * 100}%)`,
                opacity: done || r.from || !mine.from ? 1 : 0,
              }}
            >
              <b>{rank || '–'}</b>
              <Avatar p={player(g, r.id)!} decorative size={32} />
              <strong>{isMe ? tr('You') : name(g, r.id)}</strong>
              {isMe && done && change !== 0 && (
                <small>{change > 0 ? tr('Up {0}', change) : tr('Down {0}', -change)}</small>
              )}
              <b>{dec(arrived ? r.after : (r.before ?? r.after))}</b>
            </button>
          )
        })}
      </div>
    </section>
  )
}
function Run({ slide, phase, win }: { slide: Slide; phase: number; win: boolean }) {
  const n = win ? slide.streak : slide.previous
  if (n <= 0) return null
  const now = phase >= 4 || !win
  const run = win && !now ? Math.max(0, n - 1) : n
  return (
    <section className="finish-run">
      <div>
        <b>{run}</b>
        <strong>{win ? tr('In a row') : tr('Your run')}</strong>
      </div>
      <small>
        {win
          ? slide.personalBest
            ? tr('Your best yet.')
            : tr('One more next time?')
          : tr('It had to end somewhere.')}
      </small>
      <div className="finish-balls" aria-hidden="true" data-stop={!win}>
        {Array.from({ length: Math.min(18, n) }, (_, i) => (
          <i key={i} className={win && i === Math.min(18, n) - 1 ? 'last' : ''} data-on={now} />
        ))}
      </div>
    </section>
  )
}
function Reward({
  icon,
  title,
  detail,
  tap,
}: {
  icon: ReactNode
  title: ReactNode
  detail?: ReactNode
  tap?: () => void
}) {
  const content = (
    <>
      {icon}
      <span>
        <strong>{title}</strong>
        {detail && <small>{detail}</small>}
      </span>
      {tap && <ChevronRight aria-hidden />}
    </>
  )
  return tap ? (
    <button type="button" className="finish-reward" onClick={tap}>
      {content}
    </button>
  ) : (
    <div className="finish-reward">{content}</div>
  )
}
function Lead({ slide }: { slide: Slide }) {
  const [us, them] = slide.games
  const margin = Math.abs(us - them)
  const { lead } = slide
  if (margin > 2 || us >= them)
    return (
      <p className="finish-line">
        {slide.wonSets > 0
          ? tr('You took a set off them.')
          : lead
            ? phrase(
                'You still lead {0} against {1}.',
                lead.wins + '–' + lead.losses,
                <PlayerLink id={lead.id} />,
              )
            : tr('Same time next week?')}
      </p>
    )
  return (
    <div className="finish-lead">
      <strong>{margin === 1 ? tr('One game in it.') : tr('Two games in it.')}</strong>
      <div>
        <b>{us}</b>
        <span>
          <i style={{ flex: us }} />
          <i style={{ flex: them }} />
        </span>
        <b>{them}</b>
      </div>
      <div>
        <span>{tr('You')}</span>
        <span>{tr('They win')}</span>
      </div>
    </div>
  )
}
function Excuse({ m, close, sent }: { m: Game; close: () => void; sent: (words: string) => void }) {
  const { busy, move, status } = useClub()
  const [text, write] = useState('')
  const [failed, fail] = useState(false)
  const line = text.trim()
  const choices = [tr('The glass moved.'), tr('Windy indoors.'), tr('Wrong shoes.')]
  const valid = !busy && status !== 'offline' && shortExcuse(line)
  async function save() {
    if (!valid) return
    fail(false)
    if (await move({ type: 'post', game: m.id, excuse: true, text: line })) sent(line)
    else fail(true)
  }
  const posted = m.messages?.some((p) => p.excuse)
  return (
    <NightSheet
      title={tr('Excuse of the night')}
      close={close}
      kind="finish-excuse"
      foot={
        <>
          <button className="btn primary" type="button" disabled={!valid || posted} onClick={save}>
            {tr('Put it in the chat')}
          </button>
          <button className="btn soft" type="button" onClick={close}>
            {tr('No excuse')}
          </button>
        </>
      }
    >
      <p>{tr('One for the whole match, and only the losers get it. Six words at most.')}</p>
      <div className="finish-presets">
        {choices.filter(shortExcuse).map((t) => (
          <button
            className="btn soft compact"
            type="button"
            key={t}
            aria-pressed={line === t}
            onClick={() => write(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <label>
        {tr('Or your own')}
        <input
          autoComplete="off"
          value={text}
          maxLength={48}
          onChange={(e) => write(e.currentTarget.value)}
        />
        <small>{tr('{0} of 48 characters', text.length)}</small>
      </label>
      <small>{tr('Six words. Goes in match chat and Wrapped.')}</small>
      {posted ? (
        <p role="alert">{tr('There’s already an excuse for this match.')}</p>
      ) : failed ? (
        <p role="alert">{tr('That didn’t send.')}</p>
      ) : status === 'offline' ? (
        <p role="status">{tr('Reconnecting. Recent changes may be missing.')}</p>
      ) : null}
    </NightSheet>
  )
}
export function Recap({ game: m, more, close, done, firstResult }: ResultProps) {
  const { g, me, now, path, go } = useClub()
  const el = useRef<HTMLDialogElement>(null)
  const here = useRef(path)
  const [room, wide] = useState(() => matchMedia('(min-width:650px)').matches)
  useLayoutEffect(() => {
    const width = matchMedia('(min-width:650px)')
    const change = () => wide(width.matches)
    width.addEventListener('change', change)
    return () => width.removeEventListener('change', change)
  }, [])
  const story = useMemo(() => finishStats(g, m, me, now), [g, m, me])
  const { result, slide, sets, badges } = story
  const win = result === 'W'
  const loss = result === 'L'
  const title = win ? tr('You won.') : loss ? tr('You lost.') : tr('A draw.')
  const motion = useTimeline(m, story)
  const [show, ask] = useState(false)
  const [myLine, said] = useState('')
  const told = m.messages?.find((q) => q.excuse)
  const line = told?.text || myLine
  const played = m.slots.includes(me)
  const swap = m.slots.indexOf(me) > 1
  const slots = swap ? [...m.slots.slice(2), ...m.slots.slice(0, 2)] : m.slots
  const score = swap
    ? { ...m.score!, sets: m.score!.sets.map(([a, b]): [number, number] => [b, a]) }
    : m.score!
  const paint = counts(score).sets
  const canExcuse = loss && played && g.settings.chat && !line && !player(g, me)?.limited
  const next = weekday(rematch(m, now).day)
  const self = slide.rows.find((x) => x.id === me)
  const change = self?.placeBefore && self.placeAfter ? self.placeBefore - self.placeAfter : 0
  const headline = [
    title,
    sets.join(', ') + '.',
    self?.placeAfter ? tr('Number {0} in the table.', self.placeAfter) : tr('Early days'),
    change > 0 ? tr('Up {0}', change) : change < 0 ? tr('Down {0}', -change) : '',
    slide.streak > 1 ? tr('{0} in a row.', slide.streak) : '',
  ]
    .filter(Boolean)
    .join(' ')
  useLayoutEffect(() => {
    const node = el.current!
    node.showModal()
    node.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
    return () => node.close()
  }, [])
  useEffect(() => {
    if (path !== here.current) close()
  }, [path])
  function visit(target: string) {
    close()
    go(target)
  }
  const aim = win ? 'agree' : loss ? 'loss' : 'replies'
  const { owners } = useHonours(me)
  const first = [...badges].sort((a, b) => owners[a.art].length - owners[b.art].length)[0]
  const ceremony = story.championCup ? 'cups/' + story.championCup + '/champions' : undefined
  const proof = (
    <button
      className={win && !ceremony ? 'btn primary' : 'btn soft'}
      onClick={() => visit('match/' + m.id + '/share')}
    >
      <Share2 />
      {win ? tr('Send the proof') : loss ? tr('Own up to it') : tr('Send it anyway')}
    </button>
  )
  const nextUp =
    more > 0 ? (
      <button className="btn soft" onClick={() => visit('matches/results')}>
        {more === 1
          ? tr('One more result since your last visit')
          : tr('{0} more results since your last visit', more)}
        <ArrowRight />
      </button>
    ) : null
  return (
    <dialog
      ref={el}
      className="result-night"
      aria-label={tr('Score confirmed')}
      data-moment={aim}
      data-keep=""
      data-final={motion.reduced}
      onCancel={(e) => {
        e.preventDefault()
        done()
      }}
      onClick={motion.finish}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') motion.finish()
      }}
    >
      {win && !motion.reduced && <Rain />}
      <article className="finish-hall">
        <div className="finish-body">
          <div className="finish-stage">
            <button type="button" className="door-round" aria-label={tr('Close')} onClick={done}>
              <X />
            </button>
            <div
              className="finish-mask"
              style={
                {
                  '--long-word': Math.max(...title.split(/\s+/).map((x) => [...x].length)),
                } as CSSProperties
              }
            >
              <h1 tabIndex={-1} aria-label={headline}>
                {title}
              </h1>
            </div>
            <p className="finish-day">
              {firstResult && tr('Your first result') + ' · '}
              {tr(
                '{0}. It’s final.',
                new Date(m.day + 'T12:00Z').toLocaleDateString(locale(), {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  timeZone: 'UTC',
                }),
              )}
            </p>
            <div className="finish-court" data-lost={loss}>
              <NightCourt
                camera={room ? 'corner' : 'side'}
                layout="wall"
                players={slots.map((id) => player(g, id))}
                night={false}
                moment={aim}
                turf={win ? 'blue' : loss ? 'green' : 'violet'}
                scale={2}
                motion={false}
                paint={motion.phase >= 2 ? [paint[0], paint[1]] : undefined}
              />
              {line && (
                <p className="court-said">
                  <MessageCircle />
                  {line}
                </p>
              )}
            </div>
          </div>
          <div className="finish-data">
            <div
              className="finish-strip"
              style={{ '--columns': Math.max(1, score.sets.length) } as CSSProperties}
            >
              <SetBoard slots={slots} pad={begin(score, true)} />
              <span className="sr-only">{sets.join(', ')}</span>
              {result === 'D' && (
                <p>
                  {m.score?.timed
                    ? tr('You ran out of time, so it’s a draw. Everybody will remember winning.')
                    : tr('Everybody will remember winning.')}
                </p>
              )}
            </div>
            {loss && <Lead slide={slide} />}
            <div className="finish-pair">
              {result !== 'D' && <Podium slide={slide} phase={motion.phase} />}
              {result === 'D' && slide.fromCup && (
                <div className="finish-run">
                  <strong>{tr('In the Cup')}</strong>
                  <div>
                    <b>1</b>
                    {tr('point each')}
                  </div>
                </div>
              )}
              <Run slide={slide} phase={motion.phase} win={win} />
            </div>
            <div className="finish-rewards">
              {first && (
                <Reward
                  icon={<ClubMedal size={52} holders={owners[first.art].length} index={first.art} />}
                  title={tr(first.title)}
                  detail={badges.length > 1 ? tr('See them') : tr('Badge unlocked')}
                  tap={() => visit('achievements/' + me + (badges.length > 1 ? '' : '/' + first.art))}
                />
              )}
              {slide.exact.map((id) => (
                <Reward
                  key={id}
                  icon={<Medal />}
                  title={phrase('{0} called it. Exactly.', <PlayerLink id={id} />)}
                  detail={tr('Five points')}
                />
              ))}
              {m.cup && slide.cupPoints != null && (
                <Reward
                  icon={<Trophy />}
                  title={m.cup && g.cups.find((x) => x.id === m.cup)?.title}
                  detail={quantity('{0} points', slide.cupPoints)}
                  tap={() => visit(ceremony ?? 'cups/' + m.cup)}
                />
              )}
              {result === 'D' && (
                <Reward
                  icon={<Check />}
                  title={change ? tr('See the table') : tr('No change in the standings.')}
                  tap={() => visit('stats')}
                />
              )}
              {line && (
                <Reward
                  icon={<MessageCircle />}
                  title={line}
                  detail={tr('Excuse of the night')}
                  tap={() => visit('chat/' + m.id)}
                />
              )}
            </div>
            {loss && canExcuse && proof}
            {!win && nextUp}
          </div>
        </div>
        <footer>
          {ceremony && (
            <button className="btn primary" onClick={() => visit(ceremony)}>
              <Trophy />
              {tr('Watch the ceremony')}
            </button>
          )}
          {!ceremony && !win && (
            <button className="btn primary" onClick={() => visit('rematch/' + m.id)}>
              <CalendarDays />
              {loss ? tr('Same again next {0}', next) : tr('Finish it next {0}', next)}
            </button>
          )}
          {canExcuse ? (
            <button className="btn soft" onClick={() => ask(true)}>
              {tr('Get your excuse in')}
            </button>
          ) : (
            proof
          )}
          {win &&
            !ceremony &&
            (nextUp || (
              <button className="btn soft finish-whole" onClick={() => visit('stats')}>
                {tr('See the table')}
              </button>
            ))}
        </footer>
      </article>
      {show && (
        <Excuse
          m={m}
          close={() => ask(false)}
          sent={(v) => {
            ask(false)
            said(v)
          }}
        />
      )}
    </dialog>
  )
}
