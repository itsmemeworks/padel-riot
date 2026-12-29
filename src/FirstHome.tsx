import { useEffect, type ReactNode } from 'react'
import {
  CalendarSearch,
  Shuffle,
  Zap,
  Target,
  Trophy,
  Check,
  ChevronRight,
  Plus,
  UserPlus,
  Play,
  MessageCircle,
  KeyRound,
  MapPin,
  Image,
  Medal,
  ClipboardPaste,
  type LucideIcon,
} from 'lucide-react'
import ball from '../design/assets/ball.webp'
import {
  name,
  player,
  available,
  courtLabel,
  pretty,
  startLabel,
  type Game,
  type Player,
} from './display'
import { useClub } from './context'
import { useQuestionCard } from './HomeQuestion'
import { YourTime } from './TimeZone'
import { tr, locale } from './language'
import { firstNight, writeSlate, readSlate } from './first-night'
import { chalkPlayer, pretendMates } from './PlayAlong'
import { slotTitle } from './FindGame'
import { NightCourt } from './NightCourt'
import { NightSheet } from './NightSheet'
import { CourtScene, HomeCard, MatchHook, useNight } from './NightHero'
import { Avatar, Share } from './ui'
import { PlayerLink } from './PlayerLink'
import { when } from './Devices'
import { Greeting } from './StylePreview'
import { AdmitGuest } from './SquadAccess'
import { nextColour } from '../shared/avatars'
import './first-home.css'

export type Night = ReturnType<typeof firstNight>
export function Row({
  title,
  detail,
  icon: Icon,
  art,
  to,
  tap,
  current = false,
  end,
}: {
  title: ReactNode
  detail?: ReactNode
  icon?: LucideIcon
  art?: ReactNode
  to?: string
  tap?: () => void
  current?: boolean
  end?: ReactNode
}) {
  const { go } = useClub()
  const content = (
    <>
      {art ??
        (Icon ? (
          <span className="row-glyph">
            <Icon size={20} />
          </span>
        ) : null)}
      <span className="grow">
        <b>{title}</b>
        {detail && <small>{detail}</small>}
      </span>
      {end}
    </>
  )
  if (!tap && to === undefined) return <div className="night-row">{content}</div>
  return (
    <button
      type="button"
      className="night-row"
      aria-current={current ? 'step' : undefined}
      onClick={tap ?? (() => go(to))}
    >
      {content}
      {!end && <ChevronRight aria-hidden size={18} />}
    </button>
  )
}
export function Scene({
  title,
  detail,
  picture,
  actions,
  children,
  header,
  extra,
}: {
  title: ReactNode
  detail?: ReactNode
  picture?: ReactNode
  actions?: ReactNode
  children?: ReactNode
  header?: ReactNode
  extra?: ReactNode
}) {
  return (
    <div className="first-scene">
      <section className="first-main">
        {header}
        <div className="first-story">
          {title && <h1 className="night-title">{title}</h1>}
          {detail && <div className="night-lead">{detail}</div>}
        </div>
        {picture}
        {actions && <div className="first-actions">{actions}</div>}
        {extra}
      </section>
      {children && <aside className="first-side">{children}</aside>}
    </div>
  )
}
export function fourFor({ players, pencilled }: Night, me: string, fill = false) {
  const group = players.filter((p) => p.id !== me)
  const who = players.find((p) => p.id === me)!
  const spare = pencilled.map(chalkPlayer)
  const next = fill ? pretendMates(who, [...group, ...spare]) : [...group, ...spare]
  const seats = Array.from({ length: 3 }, (_, i) => next[i] ?? null)
  return [who, ...seats]
}
export function PencilCourt({ night }: { night: Night }) {
  const { me, dark, g } = useClub()
  const seats = fourFor({ ...night, pencilled: night.picture }, me)
  const pending = night.gate
  const positions = pending
    ? [
        ...seats,
        {
          id: 'request',
          name: pending.courtName ?? pending.name,
          colour: pending.colour ?? nextColour(g.players),
        },
      ]
    : seats
  return (
    <NightCourt
      moment={night.moment}
      night={dark}
      layout={pending ? 'gate' : 'partners'}
      players={positions}
      turf={dark ? 'clay' : 'blue'}
      scale={2.2}
      chalk={seats.flatMap((p) => (p?.id.startsWith('chalk-') ? [p.id] : []))}
    />
  )
}
export function Road({ night: n }: { night: Night }) {
  const { g, me } = useClub()
  const step = n.m
    ? n.scene === 'score' || n.scene === 'check'
      ? 4
      : 3
    : n.players.length < 4
      ? 0
      : n.scene === 'works'
        ? 2
        : 1
  const scoreLink = n.m
    ? 'match/' + n.m.id + (step === 4 && n.m.slots.includes(me) ? '/score' : '')
    : 'first/practice'
  const rows = [
    [
      tr('Get four in'),
      n.mine ? tr('One link does everybody') : tr('{0} has the link', name(g, g.owner)),
      n.mine ? 'first/send' : 'squad',
    ],
    [
      tr('Pick a night'),
      tr('Everyone ticks the ones they can do'),
      n.vote ? 'ask/detail/' + n.vote.id : n.times ? 'find/' + n.times.p.id : 'find',
    ],
    [
      tr('Book the court'),
      tr('At your club, like you always do'),
      n.m
        ? 'match/' + n.m.id
        : n.vote
          ? n.scene === 'works' && (n.vote.by === me || n.mine)
            ? 'poll/' + n.vote.id
            : 'ask/detail/' + n.vote.id
          : 'first/book',
    ],
    [
      n.m ? tr('Turn up and play') : tr('Play a pretend night'),
      tr('We draw the teams. No arguing'),
      n.m ? 'match/' + n.m.id : 'first/taste',
    ],
    [
      tr('Call the score'),
      n.m ? tr('One of you adds it, the rest agree') : tr('Practice. Nothing is saved'),
      scoreLink,
    ],
  ]
  return (
    <section className="first-group">
      <h2>{tr('Your first match')}</h2>
      <div className="night-panel flush">
        {rows.map(([title, detail, to], i) => (
          <Row
            key={i}
            to={to}
            title={title}
            current={i === step}
            detail={i < step ? undefined : i === 0 ? tr('{0} of 4 so far', n.players.length) : detail}
            art={
              i === step ? (
                <img src={ball} width="30" height="30" alt="" />
              ) : i < step ? (
                <Check />
              ) : (
                <span className="pencil-coin" aria-hidden />
              )
            }
          />
        ))}
      </div>
    </section>
  )
}
export function Chores({ replay = false }: { replay?: boolean }) {
  const { g, me, admin, board } = useClub()
  const photo = g.settings.photos && !player(g, me)?.photo
  const save =
    !(Number(readSlate(board).remind) > board.now) &&
    (admin ? !!board.recoveryReminder : !board.hasBackup)
  const venue = admin && !g.settings.venue
  return (
    <section className="first-group">
      <h2>{tr('Two minutes, whenever')}</h2>
      <div className="night-panel flush">
        {photo && (
          <Row
            title={tr('Add your photo')}
            detail={tr('So the draw has a face')}
            to="account/photo"
            icon={Image}
          />
        )}
        {save && (
          <Row
            title={tr('Save your way back in')}
            detail={tr('Lose this phone and it’s how you get back')}
            to={admin ? 'save-link' : 'devices'}
            icon={KeyRound}
          />
        )}
        {venue && (
          <Row
            title={tr('Where do you play?')}
            detail={tr('Saves typing it for every match')}
            to="start/finish"
            icon={MapPin}
          />
        )}
        <Row
          title={tr('First serve')}
          detail={tr('Your first badge, for turning up')}
          to="achievements"
          icon={Medal}
        />
        {replay && <Row title={tr('Try a pretend night')} to="first/taste" icon={Play} />}
      </div>
    </section>
  )
}
function Tomorrow({ night }: { night: Night }) {
  const { me, go } = useClub()
  const group = fourFor(night, me, true) as Player[]
  return (
    <section className="pencilled">
      <div className="first-between">
        <h2 className="night-ticket">{tr('Four weeks from now, maybe')}</h2>
        <b className="pretend-label">{tr('Pretend')}</b>
      </div>
      {[group[1], group[0], group[2]].map((p, i) => (
        <div className="night-row" key={p.id}>
          <Avatar p={p} size={32} decorative />
          <b className="grow">{p.id === me ? tr('You') : (p.courtName ?? p.name)}</b>
          <span className="try-race" aria-hidden>
            <i style={{ width: [67, 58, 50][i] + '%' }} />
          </span>
        </div>
      ))}
      <p>{tr('{0}’s top. You’re disputing it.', group[1].courtName ?? group[1].name)}</p>
      <button className="btn soft" onClick={() => go('first/taste')}>
        <Play />
        {tr('Try a pretend night')}
      </button>
    </section>
  )
}
export function weekday(day: string) {
  return new Date(day + 'T12:00Z').toLocaleDateString(locale(), { weekday: 'long', timeZone: 'UTC' })
}
function FirstBooking({ m, n }: { m: Game; n: Night }) {
  const { go, g, me, now } = useClub()
  const { score, playing, choose, canLock, headline, reserve, held, change, partner, until, sealed } =
    useNight(m)
  const yes = available(g, m).length
  const ready =
    !sealed && n.scene === 'booked' && ((yes >= 4 && m.answers[me] === true) || m.slots.includes(me))
  const matchLink = 'match/' + m.id
  const showPlay = n.scene === 'booked' || n.scene === 'tonight'
  const h =
    change ??
    reserve?.title ??
    partner ??
    (score || until || sealed
      ? headline
      : n.scene === 'tonight'
        ? m.time < '17:00'
          ? tr('Today. {0}.', m.time)
          : tr('First one. Tonight.')
        : n.mine
          ? tr('It’s on. {0}, {1}.', weekday(m.day), m.time)
          : !m.secondCourt && !m.slots.length && yes === 4 && m.answers[me]
            ? tr('That’s four. It’s on.')
            : m.slots.length || m.answers[me] !== undefined
              ? headline
              : yes === 3 && !m.secondCourt
                ? tr('They’re one short. Hello.')
                : tr('Can you play?'))
  const when = startLabel(m)
  const detail = until
    ? [until, m.venue, courtLabel(g, m)].filter(Boolean).join(' · ')
    : held
      ? tr('Kept on this device for seven days.')
      : score
        ? tr('Any of the four can add it. When the others agree, you’ve got a league.')
        : n.scene === 'tonight' && !m.paired
          ? tr('Draw the teams when you’re all at the court. Everybody’s phone shows the same draw.')
          : [
              (!n.mine || change || partner || when !== m.time) && pretty(m.day, true) + ' · ' + when,
              m.venue,
              courtLabel(g, m),
            ]
              .filter(Boolean)
              .join(', ')
  return (
    <Scene
      title={m.score || (n.scene === 'score' && !playing) ? undefined : h}
      detail={
        m.score || (n.scene === 'score' && !playing) ? undefined : (
          <>
            {reserve && reserve.detail !== h && reserve.detail + ' '}
            {detail}
            {when !== m.time && !detail.includes(when) && ' · ' + when}
            <YourTime b={m} />
          </>
        )
      }
      picture={
        <>
          {(m.score || (n.scene === 'score' && !playing)) && <MatchHook m={m} home />}
          {ready ? <CourtScene m={m} /> : <HomeCard m={m} first />}
        </>
      }
      actions={
        <>
          {(ready || (!m.score && !choose && !canLock && m.starts > now && !m.slots.length)) && (
            <button className={ready ? 'btn primary' : 'btn soft'} onClick={() => go(matchLink)}>
              {tr('See the match')}
            </button>
          )}
          {g.settings.chat && (
            <button className="btn soft" onClick={() => go('chat/' + m.id)}>
              <MessageCircle />
              {tr('Start the arguing')}
            </button>
          )}
          {n.mine && n.players.length < 4 && (
            <button className="btn soft" onClick={() => go('first/send')}>
              <UserPlus />
              {tr('Invite players')}
            </button>
          )}
        </>
      }
    >
      {showPlay ? (
        <section className="first-group">
          <h2>{tr('What happens on the night')}</h2>
          <div className="night-panel flush">
            <Row
              icon={Shuffle}
              title={tr('Draw the teams')}
              detail={tr('When you’re all there. One go, no swaps')}
              to={matchLink}
            />
            <Row icon={Zap} title={tr('Play')} detail={tr('Put your phone down for this bit')} />
            <Row
              icon={Target}
              title={tr('One of you adds the score')}
              detail={tr('Have a practice now and look like a pro')}
              to="first/practice"
            />
          </div>
        </section>
      ) : n.scene === 'score' ? (
        <Row
          icon={Trophy}
          title={tr('This one switches on the table, head-to-head and your first badges.')}
        />
      ) : (
        <Road night={n} />
      )}
      {showPlay && <Road night={n} />}
      <Chores replay />
    </Scene>
  )
}
export function InviteAction({ night: n }: { night: Night }) {
  const { go } = useClub()
  return n.mine ? (
    <button className="btn primary" onClick={() => go('first/send')}>
      <UserPlus />
      {n.scene === 'blank'
        ? tr('Invite three more')
        : n.players.length === 2
          ? tr('Prod the other two')
          : tr('Send them the link')}
    </button>
  ) : null
}
export function FirstHome() {
  const { g, board, me, go, admin, path } = useClub()
  const n = firstNight(board)
  const question = useQuestionCard(n.vote ? n.question : undefined)
  const { scene: s, players, gate, day, times, m, mine, pencilled } = n
  const slot = day && weekday(day.day)
  const guest = gate?.name ?? ''
  const numbers = players.length
  const poll = times ? 'find/' + times.p.id : 'matches'
  const next = slot && s === 'works' ? 'first/book' : poll
  const availableToBook = day && times && (admin || times.p.by === me) && day.players.length >= 4
  const route = availableToBook ? poll + '/' + day.key : 'book'
  const missing = Math.max(0, 4 - numbers)
  if (m) return <FirstBooking n={n} m={m} />
  if (question)
    return (
      <Scene {...question}>
        <Road night={n} />
      </Scene>
    )
  const action = (label: string, to: string, Icon?: LucideIcon, soft = false) => (
    <button className={'btn ' + (soft ? 'soft' : 'primary')} onClick={() => go(to)}>
      {Icon && <Icon />}
      {label}
    </button>
  )
  const ask = action(tr('Ask which nights work'), 'find', CalendarSearch)
  const court = action(tr('I’ve got a court'), 'book', Plus, true)
  const join = action(tr('Send them the link'), 'first/send', UserPlus)
  const pitch =
    day && times ? (
      <div className="night-panel flush">
        {times.best.slice(0, 3).map((d) => (
          <Row
            key={d.key}
            title={slotTitle(d)}
            to={poll}
            end={<b className="night-number">{d.players.length}</b>}
          />
        ))}
      </div>
    ) : (
      <PencilCourt night={n} />
    )
  const list = new Intl.ListFormat(locale(), { type: 'conjunction' }).format(pencilled.slice(0, 3))
  const [title, detail, actions] = ((): [string, ReactNode, ReactNode] => {
    switch (s) {
      case 'gate':
        return [
          tr('{0}’s at the gate.', guest),
          tr('Is that your {0}? Say yes and they’re on the court.', guest),
          <>
            {gate && <AdmitGuest home request={gate} />}
            {action(tr('Not sure it’s them'), 'requests', undefined, true)}
          </>,
        ]
      case 'works':
        return [
          tr('All four can do {0}.', slot!),
          tr(
            'Quick, before somebody’s washing machine breaks. We don’t book courts, so one of you does it at the club.',
          ),
          <>
            {action(tr('How to book it'), next)}
            {action(tr('It’s booked'), route, ClipboardPaste, true)}
          </>,
        ]
      case 'asking':
        return [
          !mine || !day ? tr('Which nights can you do?') : tr('{0}’s winning.', slot!),
          times ? (
            <>
              <PlayerLink id={times.p.by} /> · {tr('{0} available', day?.players.length ?? 0)}
            </>
          ) : (
            tr('Pick a night')
          ),
          action(!times?.p.votes[me] ? tr('Pick your nights') : tr('See everyone’s answers'), poll),
        ]
      case 'sent':
        return [
          tr('Sent. Now we wait.'),
          board.inviteUntil
            ? tr(
                'The link works until {0}. While they faff about, ask which nights work and it’ll be there when they join.',
                when(board.inviteUntil),
              )
            : tr('Ask which nights work'),
          <>
            {ask}
            {action(tr('Send it again'), 'first/send', UserPlus, true)}
          </>,
        ]
      case 'stuck':
        return [
          tr('Quiet lot, aren’t they?'),
          tr('Nobody’s joined yet. People answer a night faster than a link, so give them one.'),
          <>
            {action(tr('Send it with a night'), 'first/send/night', MessageCircle)}
            {action(tr('Add a court I’ve booked'), 'book', Plus, true)}
          </>,
        ]
      case 'four':
        return [
          numbers === 4
            ? mine
              ? tr('Four of you. No night.')
              : tr('Four of you. No match.')
            : tr('{0} players', numbers),
          mine
            ? tr('Best problem to have. Ask once, and see which evening all four can do.')
            : tr('Anyone can start one, and today that’s you. It takes two presses.'),
          <>
            {action(tr('Find a night'), 'find', CalendarSearch)}
            {court}
          </>,
        ]
      case 'two':
        return [
          numbers === 2
            ? mine
              ? tr('Two in. Two to go.')
              : tr('You’re number two.')
            : tr('Three in. One more.'),
          mine ? (
            tr('Give the group chat a prod.')
          ) : (
            <>
              {' '}
              <PlayerLink id={g.owner} /> · {tr('{0} more for a match', missing)}
            </>
          ),
          mine ? (
            <>
              {action(tr('Prod the group chat'), 'first/send', MessageCircle)}
              {action(tr('Ask which nights work'), 'find', CalendarSearch, true)}
            </>
          ) : (
            <>
              {ask}
              {court}
            </>
          ),
        ]
      case 'busy':
        return [
          tr('Nobody’s got anything on you. Yet.'),
          tr('One agreed match puts you on the table.'),
          <>
            {ask}
            {court}
          </>,
        ]
      case 'alone':
        return [
          tr('One in. Three in chalk.'),
          tr('{0} don’t know about this yet. One link does all three.', list),
          <>
            {join}
            {action(tr('I’ve already got a court'), 'book', Plus, true)}
          </>,
        ]
      default:
        return [
          tr('Just you, then.'),
          tr('Padel takes four. Send one link and they’ll land on this court.'),
          mine ? (
            <>
              {action(tr('Invite three more'), 'first/send', UserPlus)}
              {action(tr('See how it works first'), 'first/mates', Play, true)}
            </>
          ) : (
            ask
          ),
        ]
    }
  })()
  return (
    <Scene title={title} detail={detail} picture={pitch} actions={actions}>
      {!!(g.style?.greetings.length || g.style?.lines.length) && <Greeting />}
      {s !== 'busy' ? (
        <Road night={n} />
      ) : (
        <div className="first-group">
          <h2>{tr('Who to watch')}</h2>
          <div className="night-panel flush">
            {players
              .filter((p) => p.id !== me)
              .slice(0, 3)
              .map((p) => (
                <Row
                  key={p.id}
                  title={name(g, p.id)}
                  art={<Avatar p={p} decorative />}
                  to={'player/' + p.id}
                  detail={p.id === g.owner ? tr('Organiser') : p.alias}
                />
              ))}
          </div>
        </div>
      )}
      {mine && gate && s !== 'gate' && (
        <button className="btn soft" onClick={() => go('requests')}>
          {tr('{0} wants in', gate.name)}
        </button>
      )}
      {s !== 'busy' && <Tomorrow night={n} />}
      <Chores />
      {path.startsWith('first/book') && <BookAtClub night={n} />}
    </Scene>
  )
}
export function useReturnFromClub(
  board: Parameters<typeof readSlate>[0],
  path: string,
  go: (p?: string) => void,
) {
  useEffect(() => {
    if (path) return
    function resume() {
      if (document.hidden) return
      const now = Date.now(),
        r = readSlate(board)
      if (r.out) {
        writeSlate(board, { ...r, out: undefined })
        if (now - r.out >= 0 && now - r.out < 3600000) go('first/book/back')
      }
    }
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('pageshow', resume)
    return () => {
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('pageshow', resume)
    }
  }, [board.group.id, board.me, path, go])
}
function BookAtClub({ night: n }: { night: Night }) {
  const { board, go, path, admin, me } = useClub()
  const { times } = n
  const back = path === 'first/book/back',
    full = path === 'first/book/full'
  const i = path === 'first/book/again' ? 1 : 0
  const day = times?.best[i]
  const alt = times?.best[1]
  const to =
    day && times
      ? day.players.length >= 4 && (admin || times.p.by === me)
        ? 'find/' + times.p.id + '/' + day.key
        : 'first/slot/' + day.key
      : 'book'
  const ask = day
    ? slotTitle(day) + '. ' + tr('90 minutes, four players.')
    : tr('90 minutes, four players.')
  return (
    <NightSheet
      close={() => go()}
      title={
        back
          ? tr('Did you get one?')
          : full && n.day
            ? tr('No courts on {0}?', weekday(n.day.day))
            : tr('Book it at your club')
      }
      foot={
        back ? (
          <>
            <button className="btn primary" onClick={() => go(to)}>
              <ClipboardPaste />
              {tr('Paste the booking')}
            </button>
            <button className="btn soft" onClick={() => go('first/book/full')}>
              {tr('Nothing was free')}
            </button>
          </>
        ) : full ? (
          <>
            {alt && (
              <button className="btn primary" onClick={() => go('first/book/again')}>
                {tr('Go for {0}', weekday(alt.day))}
              </button>
            )}
            <button className="btn soft" onClick={() => go('find')}>
              {tr('Ask about next week')}
            </button>
          </>
        ) : (
          <>
            <button className="btn primary" onClick={() => go(to)}>
              <ClipboardPaste />
              {tr('I’ve booked it')}
            </button>
            <button
              className="btn soft"
              onClick={() => {
                writeSlate(board, { ...readSlate(board), out: Date.now() })
                go()
              }}
            >
              {tr('Going to book it now')}
            </button>
          </>
        )
      }
    >
      {back ? (
        <p>
          {tr(
            'Paste the confirmation and we’ll read the day, time and court out of it. Then everybody gets asked.',
          )}
        </p>
      ) : full ? (
        <div>
          {times?.best.slice(1, 4).map((slot) => (
            <Row
              key={slot.key}
              title={slotTitle(slot)}
              detail={tr('{0} available', slot.players.length)}
              to={'find/' + times.p.id}
            />
          ))}
        </div>
      ) : (
        <>
          <p>
            {tr(
              'Padel Riot doesn’t book or pay for courts. Use the app, website or phone number you always use, then bring the confirmation back here.',
            )}
          </p>
          <div className="pencilled">
            <b>{tr('What to ask for')}</b>
            <p>{ask}</p>
            <Share label={tr('Copy that')} text={ask} copy />
          </div>
          <div>
            <Row title={tr('Book it')} detail={tr('Whoever’s quickest. Split it later')} />
            <Row title={tr('Copy the confirmation')} detail={tr('The whole message is best')} />
            <Row
              title={tr('Paste it here')}
              detail={tr('We fill in the day, time and court, and ask everyone')}
            />
          </div>
        </>
      )}
    </NightSheet>
  )
}
