import {
  Bell,
  BellOff,
  BellRing,
  Check,
  CheckCheck,
  CircleHelp,
  Cloud,
  CloudOff,
  CreditCard,
  FileText,
  HardDrive,
  House,
  Image as Picture,
  KeyRound,
  Link2,
  Lock as LockIcon,
  MapPin,
  MessageCircle,
  Moon,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Server,
  Settings,
  Share,
  ShieldCheck,
  Shuffle,
  SquarePlus,
  Ticket as TicketIcon,
  Trash2,
  TriangleAlert,
  Trophy,
  UserRoundX,
  Wallet,
  WifiOff,
  type LucideIcon,
} from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import {
  A,
  Alert,
  Btn,
  Chip,
  Coin,
  Coins,
  Court,
  Field,
  Group,
  IconBtn,
  Meter,
  Note,
  Page,
  Panel,
  Reply,
  Row,
  Rows,
  seats,
  Sets,
  Sheet,
  Stat,
  Switch,
  Tag,
  Text,
  Ticket,
  Toast,
  useApp,
  useT,
  type PageProps,
  type Turf,
} from '../kit'
import { ME, NIGHT, type Name } from '../data'
import type { Section } from '../registry'

/* ---------- parts of my own */
const useWords = () => {
  const { p, s } = useApp()
  const store = p === 'android' ? 'Google Play' : 'the App Store'
  return {
    store,
    Store: store[0].toUpperCase() + store.slice(1),
    otherStore: p === 'android' ? 'the App Store' : 'Google Play',
    device:
      p === 'web'
        ? 'browser'
        : p === 'ios'
          ? s === 'phone'
            ? 'iPhone'
            : 'iPad'
          : s === 'phone'
            ? 'phone'
            : 'tablet',
  }
}
/** A screen that is one sentence, one picture and one thing to do. Side by side when there's room. */
function Moment({
  h,
  p,
  act,
  art,
  children,
  ...page
}: Omit<PageProps, 'children' | 'dock'> & {
  h: ReactNode
  p?: ReactNode
  act?: ReactNode
  art?: ReactNode
  children?: ReactNode
}) {
  const { s } = useApp(),
    phone = s === 'phone'
  const say = (
    <div className="col g16">
      <div className="col g8">
        <h1
          className={s === 'tablet' ? 'shout' : 'scene'}
          style={s === 'tablet' ? { fontSize: 76 } : undefined}
        >
          {h}
        </h1>
        {p && (
          <p className="lead q" style={{ maxWidth: 560 }}>
            {p}
          </p>
        )}
      </div>
      {!phone && act && (
        <div className="row wrap" style={{ paddingTop: 4 }}>
          {act}
        </div>
      )}
      {children}
    </div>
  )
  return (
    <Page {...page} dock={phone ? act : undefined}>
      {phone ? (
        <>
          {say}
          {art}
        </>
      ) : (
        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: s === 'wide' ? 'minmax(0,1fr) minmax(0,1.2fr)' : 'minmax(0,1fr)',
            gap: s === 'wide' ? 40 : 28,
            alignItems: 'center',
            alignContent: 'center',
            paddingBottom: s === 'wide' ? 0 : 60,
          }}
        >
          {say}
          {art}
        </div>
      )}
    </Page>
  )
}
const Say = ({ h, p }: { h: ReactNode; p?: ReactNode }) => (
  <div className="col g8">
    <h1 className="scene">{h}</h1>
    {p && (
      <p className="lead q" style={{ maxWidth: 580 }}>
        {p}
      </p>
    )}
  </div>
)
/** Words and the picture on the left, the detail on the right. One column on a phone. */
const Halves = ({ a, b }: { a: ReactNode; b: ReactNode }) => (
  <div className="cols" style={{ gap: 20 }}>
    <div className="col g16">{a}</div>
    <div className="col g16">{b}</div>
  </div>
)
const under: CSSProperties = { isolation: 'isolate' }
/** An empty court and where the ball ended up. Tall on a phone, so it fills the page. */
const Empty4 = ({
  ball = [1.6, 3.4, 0] as [number, number, number],
  tall,
  turf = 'blue' as Turf,
  flood,
}: {
  ball?: [number, number, number]
  tall?: boolean
  turf?: Turf
  flood?: boolean
}) => {
  const { s } = useApp(),
    up = tall && s === 'phone'
  return (
    <Court
      view={up ? 'tall' : s === 'phone' ? 'side' : 'corner'}
      turf={turf}
      flood={flood}
      ball={ball}
      style={{ ...under, ...(up ? { width: '84%', margin: '0 auto' } : null) }}
    />
  )
}

/** The pass is a thing you own: a ticket with your face on the stub. */
export function PassCard({
  tone = 'lime',
  label,
  big,
  note,
  off,
  stub,
}: {
  tone?: 'lime' | 'lilac' | 'orange'
  label: ReactNode
  big: ReactNode
  note?: ReactNode
  off?: boolean
  stub?: ReactNode
}) {
  const cut = 'calc(100% - 112px)',
    hole = (y: string) => `radial-gradient(circle 11px at ${cut} ${y}, #0000 97%, #000)`
  return (
    <section
      className={'panel ' + tone}
      style={
        {
          display: 'grid',
          gridTemplateColumns: '1fr 112px',
          padding: 0,
          gap: 0,
          minHeight: 168,
          WebkitMaskImage: `${hole('0')},${hole('100%')}`,
          WebkitMaskComposite: 'source-in',
          maskImage: `${hole('0')},${hole('100%')}`,
          maskComposite: 'intersect',
          filter: off ? 'saturate(.35)' : undefined,
        } as CSSProperties
      }
    >
      <div className="col g4" style={{ padding: '18px 8px 18px 20px', justifyContent: 'space-between' }}>
        <b className="small">{label}</b>
        <span className="num" style={{ fontSize: typeof big === 'string' && big.length > 7 ? 46 : 58 }}>
          {big}
        </span>
        <span className="small q">{note}</span>
      </div>
      <div
        className="col g8"
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          borderLeft: '2.5px dashed rgba(12,18,64,.4)',
          margin: '16px 0',
        }}
      >
        {stub ?? (
          <>
            <Coin who={ME} size={58} />
            <b>Maya</b>
          </>
        )}
      </div>
    </section>
  )
}
/** How many of the four can save a score. A count, in no order, and never a name. */
export const Four = ({ count, size = 56 }: { count: number; size?: number }) => {
  const t = useT()
  return (
    <div className="row g8" role="img" aria-label={t('{0} of 4 ready', count)}>
      {[0, 1, 2, 3].map((i) =>
        i < count ? (
          <img key={i} src={A + 'ball.webp'} alt="" style={{ width: size, height: size }} />
        ) : (
          <i
            key={i}
            style={{ width: size, height: size, borderRadius: '50%', border: '3px dashed var(--edge)' }}
          />
        ),
      )}
    </div>
  )
}
/** What lands on a locked phone. Generic on purpose. */
export function Push({
  body,
  when = 'now',
  title = 'Padel Riot',
  acts,
  children,
}: {
  body: ReactNode
  when?: ReactNode
  title?: ReactNode
  acts?: ReactNode
  children?: ReactNode
}) {
  return (
    <div
      className="col g8"
      style={{
        padding: '12px 14px',
        borderRadius: 22,
        background: 'rgba(245,246,255,.94)',
        color: '#0c1240',
      }}
    >
      <div className="row">
        <span
          style={{
            flex: 'none',
            width: 40,
            height: 40,
            borderRadius: 11,
            background: '#d8ff3e',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <img src={A + 'brand/racket-on-light.svg'} alt="" style={{ width: 24 }} />
        </span>
        <span className="grow" style={{ lineHeight: 1.3 }}>
          <b style={{ display: 'block' }}>{title}</b>
          <span style={{ fontSize: 15 }}>{body}</span>
        </span>
        <span className="tiny" style={{ alignSelf: 'flex-start', color: '#4b5679' }}>
          {when}
        </span>
      </div>
      {children}
      {acts}
    </div>
  )
}
/** A locked phone. `mini` is a cropped panel inside a page; otherwise it fills the screen. */
export function LockFace({
  day = 'Thursday 7 January',
  time = '18:18',
  children,
  mini,
  wall = 'low-violet-night',
}: {
  day?: string
  time?: string
  children?: ReactNode
  mini?: boolean
  wall?: string
}) {
  return (
    <div
      style={{
        position: 'relative',
        flex: mini ? 'none' : 1,
        borderRadius: mini ? 28 : 0,
        overflow: 'hidden',
        background: '#0c1240',
        color: '#f5f6ff',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        padding: mini ? '18px 14px 16px' : '26px 16px 60px',
      }}
    >
      <img
        data-wide-ok=""
        src={`${A}court/${wall}.webp`}
        alt=""
        style={{
          position: 'absolute',
          left: '50%',
          bottom: mini ? '-34%' : '4%',
          width: mini ? '118%' : '150%',
          maxWidth: mini ? undefined : 1050,
          transform: 'translateX(-50%)',
          opacity: mini ? 0.45 : 0.9,
        }}
      />
      <div className="c" style={{ position: 'relative', paddingBottom: mini ? 4 : 18 }}>
        <b style={{ fontSize: mini ? 14 : 19 }}>{day}</b>
        <div style={{ font: `700 ${mini ? 46 : 92}px/1 'DM Sans'`, letterSpacing: '-.04em' }}>
          {time}
        </div>
      </div>
      <div
        className="col"
        style={{ position: 'relative', gap: 8, width: '100%', maxWidth: 460, margin: '0 auto' }}
      >
        {children}
      </div>
    </div>
  )
}
/** Apple, Google or the bank draws this part. We only mark where it goes and what it will say. */
const TheirSheet = ({
  who,
  lines,
  icon: I = LockIcon,
  acts,
}: {
  who: ReactNode
  lines: ReactNode[]
  icon?: LucideIcon
  acts?: ReactNode
}) => {
  const { s } = useApp(),
    phone = s === 'phone'
  return (
    <>
      <div className="veil" />
      <div
        role="note"
        style={
          {
            position: 'absolute',
            zIndex: 72,
            ...(phone
              ? { left: 10, right: 10, bottom: 12 }
              : { left: '50%', top: '50%', width: 460, transform: 'translate(-50%,-50%)' }),
            borderRadius: 34,
            padding: '24px 22px 22px',
            background: '#e9e9ee',
            color: '#1c1c22',
            border: '2.5px dashed #8b8b96',
            fontFamily: '-apple-system, Roboto, Arial, sans-serif',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            '--ink': '#1c1c22',
            '--on': '#1c1c22',
          } as CSSProperties
        }
      >
        <div className="row">
          <I size={24} />
          <b style={{ fontSize: 19 }}>{who}</b>
        </div>
        <ul className="col g8" style={{ color: '#4a4a55', fontSize: 16 }}>
          {lines.map((l, i) => (
            <li key={i} className="row g8" style={{ alignItems: 'flex-start' }}>
              <i
                style={{
                  flex: 'none',
                  width: 7,
                  height: 7,
                  borderRadius: 9,
                  background: '#8b8b96',
                  marginTop: 8,
                }}
              />
              {l}
            </li>
          ))}
        </ul>
        {acts}
      </div>
    </>
  )
}
const Strip = ({
  icon: I = RefreshCw,
  children,
  act,
  ...press
}: {
  icon?: LucideIcon
  children: ReactNode
  act?: string
  to?: string
  onClick?: () => void
}) => (
  <div
    className="note"
    role="status"
    style={{
      alignItems: 'center',
      background: 'var(--panel)',
      color: '#f5f6ff',
      padding: '8px 8px 8px 14px',
      minHeight: 52,
    }}
  >
    <I size={20} strokeWidth={2.3} style={{ marginTop: 0 }} />
    <b className="grow" style={{ lineHeight: 1.3 }}>
      {children}
    </b>
    {act && (
      <Text {...press}>
        <span style={{ color: '#d8ff3e', padding: '0 8px' }}>{act}</span>
      </Text>
    )}
  </div>
)
/** Home, as it looks behind a banner, sheet or toast. */
function Behind({
  strip,
  over,
  reply = 'yes',
  stale,
  children,
}: {
  strip?: ReactNode
  over?: ReactNode
  reply?: 'yes' | 'no'
  stale?: boolean
  children?: ReactNode
}) {
  const { s } = useApp(),
    t = useT(),
    phone = s === 'phone'
  return (
    <Page
      tab="home"
      squad
      sky="lilac"
      actions={
        <>
          <IconBtn icon={Bell} label="Notifications" count={2} to="inbox" />
          <button
            type="button"
            aria-label="Your account"
            style={{ minWidth: 44, minHeight: 44, display: 'grid', placeItems: 'center' }}
          >
            <Coin who={ME} size={36} />
          </button>
        </>
      }
      over={over}
    >
      {strip}
      <div className="stage">
        <h1 className={phone ? 'scene' : 'shout'}>
          {reply === 'yes' ? t('That’s four.') : t('Still three.')}
        </h1>
        <p className="lead">{t('Thursday 7 January, 19:00. Riverside Padel, Court 2.')}</p>
        <Court
          view={phone ? 'side' : 'corner'}
          people={seats([reply === 'yes' ? 'maya' : null, 'finn', 'jay', 'zoe'])}
          coin={phone ? 2.1 : 1.9}
          style={{ ...under, maxWidth: 820, filter: stale ? 'saturate(.35)' : undefined }}
        />
        <div style={{ maxWidth: 520 }}>
          <Reply value={reply} words={[t('I’m in'), t('Can’t')]} />
        </div>
      </div>
      {children}
      {stale || (
        <div className="grid2" style={{ maxWidth: 820 }}>
          <Panel tone="lime">
            <Stat label={t('Your streak')} value={7} unit={t('wins')} note={t('Your best yet')} />
          </Panel>
          <Panel tone="violet">
            <Stat
              label={t('Your rank')}
              value="2nd"
              unit={t('of 8')}
              note={t('0.3 points behind Jay')}
            />
          </Panel>
        </div>
      )}
    </Page>
  )
}

/* ---------- 86 · the inbox: one ticket a night, newest thing first, one button */
function Inbox({ is = 'new' }: { is?: 'new' | 'quiet' | 'empty' | 'gone' }) {
  const { s } = useApp(),
    t = useT(),
    phone = s === 'phone',
    fresh = is === 'new'
  const tools = (
    <>
      <IconBtn icon={CheckCheck} label={t('Mark all read')} />
      <IconBtn icon={Settings} label={t('Alert settings')} to="alerts" />
    </>
  )
  if (is === 'empty')
    return (
      <Moment
        back
        title={t('Inbox')}
        tab="home"
        nav={!phone}
        actions={<IconBtn icon={Settings} label={t('Alert settings')} to="alerts" />}
        h={t('Nothing yet. Enjoy it.')}
        p={t('Bookings, replies and scores land here, one ticket for each night.')}
        act={
          <Btn size="lg" to="poll/new">
            {t('Find a night')}
          </Btn>
        }
        art={<Empty4 />}
      />
    )
  const story = (
    <Rows bare>
      <Row lead={<Coin who="liv" size={32} />} title={t('Liv said yes')} note={t('Today, 16:20')} />
      <Row
        lead={<Coin who="ruby" size={32} />}
        title={t('Ruby can’t make it')}
        note={t('Sunday, 20:11')}
      />
      <Row
        lead={<Coin who="finn" size={32} />}
        title={t('Finn booked Court 2')}
        note={t('Sunday, 19:04')}
      />
    </Rows>
  )
  const join = (
    <Panel>
      <div className="row">
        <Coin who="indi" size={46} />
        <div className="grow">
          <b className="h">{t('Indi wants to join')}</b>
          <p className="small q">{t('Asked at 17:50. The request runs out at 17:50 tomorrow.')}</p>
        </div>
        <i
          style={{ width: 11, height: 11, borderRadius: 9, background: 'var(--link)', flex: 'none' }}
          role="img"
          aria-label={t('Unread')}
        />
      </div>
      <div className="grid2">
        <Btn soft size="sm" to="squad">
          {t('Let Indi in')}
        </Btn>
        <Btn soft size="sm">
          {t('Say no')}
        </Btn>
      </div>
      <Text to="squad">{t('Not sure it’s Indi?')}</Text>
    </Panel>
  )
  const past = (
    <>
      <Group title={t('Monday 14 December')}>
        <Rows>
          <Row
            icon={Check}
            title={t('You and Ruby won, 6–3 4–6 7–5')}
            note={t('Everyone agreed the score')}
            to="matches/results"
          />
        </Rows>
      </Group>
      <Group title={t('The squad')}>
        <Rows>
          <Row icon={Trophy} title={t('Winter Cup started')} note={t('1 December')} to="cup" />
          <Row
            icon={ShieldCheck}
            title={t('Your iPad was linked to your profile')}
            note={t('28 November. If that wasn’t you, sign it out')}
            to="account"
          />
        </Rows>
      </Group>
    </>
  )
  const detail = (
    <>
      <div className="col" style={{ padding: '22px 22px 0' }}>
        <h2 className="title" style={{ fontSize: 34 }}>
          {fresh ? t('Five of you. Four places.') : t('Thursday, seven o’clock.')}
        </h2>
        <p className="q">{t('Riverside Padel, Court 2, 19:00 to 20:30.')}</p>
      </div>
      <div style={{ padding: '4px 16px' }}>
        <Court
          view="side"
          people={[...seats(NIGHT.four), { who: 'liv', x: 6.4, z: 0, name: true, under: true }]}
          coin={2}
        />
      </div>
      <div className="scroll" style={{ padding: '8px 22px' }}>
        {story}
      </div>
      <div style={{ padding: 16 }}>
        <Btn
          size="lg"
          icon={fresh ? Shuffle : undefined}
          soft={!fresh}
          to={fresh ? 'draw/rest' : 'match'}
          className="full"
        >
          {fresh ? t('Pick who sits out') : t('Open the match')}
        </Btn>
      </div>
    </>
  )
  return (
    <Page
      back
      title={t('Inbox')}
      tab="home"
      nav={!phone}
      actions={tools}
      aside={is === 'gone' ? undefined : detail}
      over={
        is === 'gone' && (
          <Toast act={t('Find a night')} to="poll/new">
            {t('No match to open.')}
          </Toast>
        )
      }
    >
      <Say
        h={
          fresh
            ? t('Two things need you.')
            : is === 'gone'
              ? t('Thursday’s off.')
              : t('Nothing needs you.')
        }
        p={
          fresh
            ? undefined
            : is === 'gone'
              ? t('You followed an old alert. The match isn’t there any more.')
              : t('You’re up to date. Here’s what happened.')
        }
      />
      {is === 'gone' ? (
        <Ticket colour="chalk" day={t('Thursday')} time="19:00" tag={t('Cancelled')}>
          <span style={{ fontWeight: 600 }}>{t('Finn cancelled it at 16:02.')}</span>
        </Ticket>
      ) : (
        <Ticket
          colour="pink"
          day={t('Thursday')}
          time="19:00"
          tag={fresh ? t('Five in') : undefined}
          {...(phone ? {} : { to: 'match' })}
        >
          <span className="row between">
            <span style={{ fontWeight: 600 }}>
              {fresh
                ? t('Five said yes and there are four places.')
                : t('Five said yes. Liv’s sitting this one out.')}
            </span>
            <Coins who={NIGHT.yes} size={30} on="var(--tk)" />
          </span>
          {phone && fresh && (
            <Btn icon={Shuffle} to="draw/rest">
              {t('Pick who sits out')}
            </Btn>
          )}
          {phone && <hr className="hr" style={{ background: 'rgba(12,18,64,.25)' }} />}
          {phone && (
            <Rows bare>
              <Row
                title={t('Liv said yes')}
                note={t('And 2 more updates since Sunday')}
                to="match/details"
              />
            </Rows>
          )}
        </Ticket>
      )}
      {fresh && join}
      {past}
    </Page>
  )
}

/* ---------- 86 · alert settings. Every line is true for this host, this build and this device. */
type AlertState = { is?: 'ask' | 'on' | 'blocked' | 'host' }
function Alerts({ is = 'ask' }: AlertState) {
  const { p, s } = useApp(),
    t = useT(),
    { device } = useWords(),
    web = p === 'web',
    phone = s === 'phone'
  const S = {
    ask: {
      h: t('Know when it’s your night.'),
      p: web
        ? t('This browser can tell you about bookings, draws and scores when Padel Riot is closed.')
        : t('This {0} can tell you about bookings, draws and scores when the app is closed.', device),
      act: (
        <Btn size="lg" icon={BellRing} to="alerts/ask#system">
          {t('Turn on alerts')}
        </Btn>
      ),
    },
    on: {
      h: t('Alerts are on.'),
      p: web
        ? t('For The Thursday Club, in this browser. Other squads and devices have their own switch.')
        : t(
            'For The Thursday Club, on this {0}. Other squads and devices have their own switch.',
            device,
          ),
      act: web ? (
        <Btn size="lg" soft to="alerts/test">
          {t('Send a test')}
        </Btn>
      ) : undefined,
    },
    blocked: {
      h: t('Alerts are blocked here.'),
      p: web
        ? t(
            'This browser is set to block them for Padel Riot. Allow notifications in its site settings, then come back.',
          )
        : t(
            'Notifications are off for Padel Riot in your {0}’s settings. Only you can change that.',
            device,
          ),
      act: web ? (
        <Btn size="lg" icon={RefreshCw} to="alerts#on">
          {t('I’ve allowed them')}
        </Btn>
      ) : (
        <Btn size="lg" icon={Settings}>
          {t('Open Settings')}
        </Btn>
      ),
    },
    host: web
      ? {
          h: t('Your host hasn’t set up alerts.'),
          p: t(
            'This squad runs on its own server, and the person who looks after it has to switch alerts on.',
          ),
          act: (
            <Btn size="lg" icon={MessageCircle}>
              {t('Copy a note for your host')}
            </Btn>
          ),
        }
      : {
          h: t('This app can’t alert you here.'),
          p: t(
            'The Thursday Club runs on its own server, which can’t send alerts to the app. If your host has set them up, your browser can.',
          ),
          act: (
            <Btn size="lg" icon={Share}>
              {t('Set it up in my browser')}
            </Btn>
          ),
        },
  }[is]
  const works = is === 'ask' || is === 'on'
  const look = works ? (
    <LockFace mini day={t('Thursday 7 January')} time="12:06">
      <Push title="Padel Riot" body={t('You’re playing. See who you’re with.')} />
      <Push title="Padel Riot" when="11:58" body={t('There’s a new booking. Are you in?')} />
    </LockFace>
  ) : (
    <Panel tone="lilac">
      <b className="h">{t('Nothing gets lost')}</b>
      <p>{t('Everything still lands in your inbox, and the app updates itself while it’s open.')}</p>
      <Btn soft size="sm" to="inbox">
        {t('Open the inbox')}
      </Btn>
    </Panel>
  )
  const list = (
    <>
      <Group
        title={works ? t('What you’ll hear about') : t('What alerts cover, once they work')}
        note={t(
          'Between 22:00 and 08:00, reserve and line-up alerts wait for morning. Unless the match is that night, or before noon.',
        )}
      >
        <Rows>
          <Row icon={MapPin} title={t('Bookings')} note={t('New, moved or cancelled')} />
          <Row
            icon={Shuffle}
            title={t('Whether you’re playing')}
            note={t('And a reserve place, when it’s your turn')}
          />
          <Row icon={CheckCheck} title={t('A score to check')} note={t('Posted or questioned')} />
          <Row
            icon={KeyRound}
            title={t('Join requests and new devices')}
            note={t('Requests go to the organiser only')}
          />
        </Rows>
      </Group>
      <Group title={t('What you won’t')}>
        <Rows>
          <Row
            icon={MessageCircle}
            title={t('Chat, reactions and other people’s replies')}
            note={t('They never send an alert. They wait in the app')}
          />
          <Row
            icon={BellOff}
            title={t('Mute chat')}
            note={t('Keeps it out of your inbox too, on all your devices')}
            end={<Switch label={t('Mute chat')} />}
          />
        </Rows>
      </Group>
      {is === 'on' && <Text bad>{t('Turn off alerts for this squad')}</Text>}
    </>
  )
  return (
    <Page back title={t('Alerts')} tab="squad" nav={!phone} dock={phone ? S.act : undefined}>
      <Halves
        a={
          <>
            <Say h={S.h} p={S.p} />
            {!phone && S.act && <div className="row">{S.act}</div>}
            {look}
            {works && (
              <p className="small q">
                {t('No names, scores or places on the lock screen. Those stay in the app.')}
              </p>
            )}
          </>
        }
        b={list}
      />
    </Page>
  )
}
/* asked after a yes, when the answer is worth having */
function Ask({ is = 'yes' }: { is?: 'yes' | 'waiting' | 'system' | 'declined' }) {
  const { p } = useApp(),
    t = useT(),
    { device } = useWords()
  const sheet = (title: string, body: string, note: string) => (
    <Sheet
      title={title}
      foot={
        <>
          <Btn size="lg" to="alerts/ask#system">
            {t('Tell me')}
          </Btn>
          <Btn soft to="home">
            {t('Not now')}
          </Btn>
        </>
      }
    >
      <p>{body}</p>
      <LockFace mini day={t('Thursday 7 January')} time="12:06">
        <Push
          body={
            is === 'waiting'
              ? t('You’re in. Come and meet everyone.')
              : t('You’re playing. See who you’re with.')
          }
        />
      </LockFace>
      <p className="small q">{note}</p>
    </Sheet>
  )
  if (is === 'waiting')
    return (
      <Page
        sky="lilac"
        nav={false}
        squad
        over={sheet(
          t('Want to know when you’re in?'),
          t('Maya has to let you in. We can tell this {0} the moment it happens.', device),
          t('One alert, for this. Say no and you can still open the app to check.'),
        )}
      >
        <Say h={t('Maya’s got your name.')} p={t('You’ll be in once Maya says yes.')} />
        <Court view="side" people={seats([null, 'finn', 'jay', 'zoe'])} coin={2.1} style={under} />
      </Page>
    )
  if (is === 'declined')
    return (
      <Behind
        over={
          <Toast act={t('Change it')} to="alerts#blocked">
            {t('No alerts, then. It’s all in the inbox.')}
          </Toast>
        }
      />
    )
  if (is === 'system')
    return (
      <Behind
        over={
          <TheirSheet
            icon={Bell}
            who={
              p === 'web'
                ? t('Your browser asks here')
                : p === 'ios'
                  ? t('iOS asks here')
                  : t('Android asks here')
            }
            lines={[
              t('It asks whether Padel Riot can send notifications'),
              t('We can’t change its words or its buttons'),
              t('Say no and it won’t ask again. Settings can'),
            ]}
            acts={
              <div className="grid2">
                <Btn soft to="alerts/ask#declined">
                  {t('If they say no')}
                </Btn>
                <Btn soft to="alerts#on">
                  {t('If they allow')}
                </Btn>
              </div>
            }
          />
        }
      />
    )
  return (
    <Behind
      over={sheet(
        t('You’re in. Want the draw?'),
        t(
          'We can tell you when the teams are out, if the booking moves, and when there’s a score to check.',
        ),
        t('We’ll only ask here once. It’s in Alerts if you change your mind.'),
      )}
    />
  )
}
function TestAlert({ is = 'ready' }: { is?: 'ready' | 'sending' | 'sent' | 'here' | 'repair' }) {
  const { s } = useApp(),
    t = useT(),
    phone = s === 'phone'
  const S = {
    ready: {
      h: t('Try it now.'),
      p: t('We’ll send one alert to this browser. Nobody else gets it.'),
      act: (
        <Btn size="lg" icon={Bell} to="alerts/test#sending">
          {t('Send a test')}
        </Btn>
      ),
    },
    sending: {
      h: t('Sending it.'),
      p: t('This takes a few seconds.'),
      act: (
        <Btn size="lg" busy>
          {t('Sending')}
        </Btn>
      ),
    },
    sent: {
      h: t('Sent. Did it turn up?'),
      p: t('We know it left. Only you can see whether it arrived.'),
      act: (
        <>
          <Btn size="lg" to="alerts/test#here">
            {t('Yes, it’s here')}
          </Btn>
          <Btn size={phone ? undefined : 'lg'} soft to="alerts/test#repair">
            {t('Nothing came')}
          </Btn>
        </>
      ),
    },
    here: {
      h: t('Good. You’re set.'),
      p: t('Alerts reach this browser. Any other device needs its own switch.'),
      act: (
        <Btn size="lg" to="home">
          {t('Back to Home')}
        </Btn>
      ),
    },
    repair: {
      h: t('Let’s find out why.'),
      p: t('Start with the first one. It’s usually that.'),
      act: (
        <>
          <Btn size="lg" icon={RefreshCw} to="alerts/test#sending">
            {t('Set it up again and test')}
          </Btn>
          <Btn size={phone ? undefined : 'lg'} soft to="support">
            {t('Ask support')}
          </Btn>
        </>
      ),
    },
  }[is]
  return (
    <Moment
      back
      title={t('Test alert')}
      tab="squad"
      nav={!phone}
      h={S.h}
      p={S.p}
      act={S.act}
      art={
        is === 'repair' ? (
          <Rows>
            {[
              [
                Moon,
                t('Focus or Do Not Disturb'),
                t('Turn it off for a minute, or let Padel Riot through'),
              ],
              [
                Settings,
                t('Your computer’s own settings'),
                t('It can block a browser even when the browser says yes'),
              ],
              [
                BellRing,
                t('This browser’s link to us'),
                t('It can go stale. The button below makes a new one'),
              ],
            ].map(([I, a, b]: any) => (
              <Row key={a} icon={I} title={a} note={b} />
            ))}
          </Rows>
        ) : (
          <LockFace mini day={t('Monday 4 January')} time="18:42">
            {is === 'ready' || is === 'sending' ? (
              <div
                style={{ height: 66, borderRadius: 22, border: '2.5px dashed rgba(245,246,255,.6)' }}
              />
            ) : (
              <Push body={t('This is the test. It got here.')} />
            )}
          </LockFace>
        )
      }
    />
  )
}
const Install = () => {
  const t = useT()
  return (
    <Moment
      back
      title={t('Alerts')}
      tab="squad"
      h={t('Put it on your Home Screen first.')}
      p={t('An iPhone only lets a website send alerts once it’s been added. It takes three taps.')}
      act={
        <Btn size="lg" to="alerts">
          {t('I’ve added it')}
        </Btn>
      }
      art={
        <Rows>
          <Row icon={Share} title={t('Press Share in Safari')} note={t('The square with an arrow')} />
          <Row
            icon={SquarePlus}
            title={t('Choose Add to Home Screen')}
            note={t('Scroll down if you can’t see it')}
          />
          <Row
            icon={House}
            title={t('Open Padel Riot from there')}
            note={t('Then turn on alerts. You may need to link this phone again')}
          />
        </Rows>
      }
    />
  )
}

/* ---------- 86 · support: a private conversation */
type Line = { me?: boolean; text: string; when: string; unsure?: boolean }
const Writer = ({ value, busy }: { value?: string; busy?: boolean }) => {
  const t = useT()
  return (
    <div
      className="col g8"
      style={{ flex: 'none', padding: '10px var(--pad) 26px', background: 'var(--sky)' }}
    >
      <div className="field">
        <div
          className={'inp' + (value ? ' focus' : '')}
          role="textbox"
          aria-label={t('Message to support')}
          tabIndex={0}
          style={{ alignItems: 'flex-start', minHeight: 92, paddingTop: 13 }}
        >
          <span className="grow" style={{ fontWeight: 500 }}>
            {value ?? <span className="ph">{t('What happened, and on which device?')}</span>}
          </span>
        </div>
      </div>
      <div className="row between">
        <span className="small q tab">{t('{0} of 1,000', value?.length ?? 0)}</span>
        <Btn size="sm" icon={Send} notReady={!value} busy={busy} to="support#thread">
          {t('Send')}
        </Btn>
      </div>
    </div>
  )
}
const Private = () => {
  const t = useT()
  return (
    <Note icon={LockIcon}>{t('Only you and Padel Riot support can read this. Your squad can’t.')}</Note>
  )
}
const House2 = () => {
  const t = useT()
  return (
    <Rows>
      <Row
        icon={KeyRound}
        title={t('Leave out links and codes')}
        note={t('Invites, recovery links and card details. We never need them')}
      />
      <Row
        icon={MessageCircle}
        title={t('The last 50 messages are kept')}
        note={t('And deleted after 90 quiet days')}
      />
      <Row
        icon={ShieldCheck}
        title={t('We don’t see your squad’s chat')}
        note={t('If it matters, tell us what it said')}
      />
    </Rows>
  )
}
function Support({ is = 'new' }: { is?: 'new' | 'thread' | 'unsure' | 'solved' | 'blocked' }) {
  const { s } = useApp(),
    t = useT(),
    phone = s === 'phone'
  const first: Line = {
    me: true,
    text: t('My iPad says it’s linked but Thursday isn’t there. Lunch Smashers is.'),
    when: t('Sunday, 21:14'),
  }
  const lines: Line[] =
    is === 'new' || is === 'blocked'
      ? []
      : is === 'unsure'
        ? [
            first,
            {
              me: true,
              text: t('Still the same after signing in again.'),
              when: t('Just now'),
              unsure: true,
            },
          ]
        : [
            first,
            {
              text: t(
                'Thanks, Maya. Each squad links separately, so the iPad only knows about Lunch Smashers. On your phone, open Account in The Thursday Club and choose Link another device.',
              ),
              when: t('Today, 09:20'),
            },
            ...(is === 'solved' ? [{ me: true, text: t('That did it.'), when: t('Today, 09:41') }] : []),
          ]
  const about = (
    <>
      <div style={{ padding: '22px 20px 6px' }}>
        <h2 className="h">{t('Before you write')}</h2>
      </div>
      <div style={{ padding: '0 20px' }}>
        <Rows bare>
          <Row
            icon={KeyRound}
            title={t('Leave out links and codes')}
            note={t('Invites, recovery links and card details. We never need them')}
          />
          <Row
            icon={MessageCircle}
            title={t('The last 50 messages are kept')}
            note={t('And deleted after 90 quiet days')}
          />
          <Row
            icon={ShieldCheck}
            title={t('We don’t see your squad’s chat')}
            note={t('If it matters, tell us what it said')}
          />
        </Rows>
      </div>
    </>
  )
  return (
    <Page
      back
      title={t('Support')}
      tab="squad"
      nav={!phone}
      aside={about}
      foot={
        is === 'solved' ? undefined : (
          <Writer
            value={
              is === 'blocked'
                ? 'Can you check this? padelriot.app/join/…'
                : is === 'unsure'
                  ? undefined
                  : is === 'thread'
                    ? t('That was it. Thank you.')
                    : undefined
            }
          />
        )
      }
      dock={
        is === 'solved' ? (
          <Btn soft size="lg" to="support#thread">
            {t('Write again')}
          </Btn>
        ) : undefined
      }
    >
      {lines.length === 0 ? (
        <>
          <Say
            h={t('What’s gone wrong?')}
            p={t('A person reads this. Tell us what you were doing and what happened instead.')}
          />
          <Private />
          {phone && <House2 />}
          {is === 'blocked' && (
            <Note tone="err" icon={TriangleAlert}>
              <b>{t('There’s a private link in that.')}</b>
              <br />
              {t('Anyone with it could use it. Take it out and send the rest.')}
            </Note>
          )}
        </>
      ) : (
        <>
          <div className="row between">
            <b className="h">{t('Your iPad and Thursday')}</b>
            <Tag tone={is === 'solved' ? 'lime' : is === 'thread' ? 'lilac' : undefined}>
              {is === 'solved' ? t('Sorted') : is === 'thread' ? t('We replied') : t('Waiting for us')}
            </Tag>
          </div>
          <Private />
          <div className="talk" style={{ padding: '6px 0' }}>
            {lines.map((l, i) => (
              <div key={i} className={'msg' + (l.me ? ' mine' : '')}>
                {!l.me && (
                  <span
                    style={{
                      flex: 'none',
                      width: 32,
                      height: 32,
                      borderRadius: 10,
                      background: '#d8ff3e',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <img src={A + 'brand/racket-on-light.svg'} alt="" style={{ width: 19 }} />
                  </span>
                )}
                <div>
                  <div
                    className="bub"
                    style={l.me ? undefined : { background: 'var(--panel)', color: 'var(--on)' }}
                  >
                    {l.text}
                  </div>
                  <p className="by" style={{ paddingTop: 4, textAlign: l.me ? 'right' : undefined }}>
                    {l.unsure ? <b className="bad">{t('We don’t know if this sent')}</b> : l.when}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {is === 'unsure' && (
            <Panel>
              <b>{t('The connection dropped as it was sending.')}</b>
              <p className="small q">{t('Check first, so we don’t get it twice.')}</p>
              <Btn size="sm" icon={RefreshCw} to="support#thread">
                {t('Check the conversation')}
              </Btn>
            </Panel>
          )}
          {is === 'solved' && (
            <p className="small q c">
              {t('We marked this as sorted. Write again and it opens back up.')}
            </p>
          )}
        </>
      )}
    </Page>
  )
}
const Storage = () => {
  const { s } = useApp(),
    t = useT(),
    phone = s === 'phone'
  return (
    <Page
      back
      title={t('Squad storage')}
      tab="squad"
      nav={!phone}
      foot={
        <Writer
          value={t(
            'Could you raise the storage for The Thursday Club? We’d like to keep our photos and chat.',
          )}
        />
      }
    >
      <Halves
        a={
          <>
            <Say
              h={t('84% full.')}
              p={t(
                'Nothing’s lost, and results always save. Above 90%, new photos and chat stop until there’s room.',
              )}
            />
          </>
        }
        b={
          <Panel>
            <div className="row between">
              <b>{t('Squad storage')}</b>
              <b className="tab">84%</b>
            </div>
            <Meter value={84} h={14} colour="var(--orange)" />
            <Rows bare>
              <Row icon={MessageCircle} title={t('Chat')} end={<b className="tab">61%</b>} />
              <Row icon={Picture} title={t('Photos and squad style')} end={<b className="tab">14%</b>} />
              <Row icon={Trophy} title={t('Results and stats')} end={<b className="tab">9%</b>} />
            </Rows>
          </Panel>
        }
      />
      <Note icon={LockIcon}>
        {t(
          'This goes to support, privately. Asking doesn’t change anything or cost anything. We’ll reply here.',
        )}
      </Note>
      <Text to="organiser">{t('Or make room by clearing old chats')}</Text>
    </Page>
  )
}
function Help({ is = 'cloud' }: { is?: 'cloud' | 'self' | 'guest' }) {
  const { s } = useApp(),
    t = useT(),
    phone = s === 'phone',
    self = is === 'self',
    guest = is === 'guest'
  return (
    <Page back title={t('Help')} tab="squad" nav={!phone && !guest}>
      <Halves
        a={
          <>
            <Say
              h={
                guest
                  ? t('Stuck outside?')
                  : self
                    ? t('Your host runs this one.')
                    : t('What do you need?')
              }
              p={
                guest
                  ? t('You can ask for help without signing in.')
                  : self
                    ? t(
                        'The Thursday Club lives on a private server. For access or anything missing, ask the person who looks after it.',
                      )
                    : t('Quick answers first. A person if that doesn’t do it.')
              }
            />
            {self ? (
              <Panel tone="violet">
                <div className="row">
                  <Server size={26} />
                  <b className="h">padel.thursdayclub.example</b>
                </div>
                <p className="small q">
                  {t(
                    'Your matches, chat and photos are kept there. Padel Riot can’t see or restore them.',
                  )}
                </p>
                <Btn size="sm" soft style={{ color: '#f5f6ff' }}>
                  {t('Copy the address')}
                </Btn>
              </Panel>
            ) : guest ? (
              <Rows>
                <Row
                  icon={KeyRound}
                  title={t('I’ve lost my way in')}
                  note={t('How to get back with a recovery link')}
                  to="join"
                />
                <Row
                  icon={MessageCircle}
                  title={t('Send a private message')}
                  note={t('You get a code to check for the reply')}
                  to="support"
                />
                <Row
                  icon={Search}
                  title={t('Check for a reply')}
                  note={t('With the code from last time')}
                  to="support#thread"
                />
              </Rows>
            ) : (
              <Panel tone="violet">
                <b className="h">{t('Ask us')}</b>
                <p>{t('Private, and nothing to do with your squad’s chat.')}</p>
                <Btn icon={MessageCircle} to="support">
                  {t('Write to support')}
                </Btn>
              </Panel>
            )}
          </>
        }
        b={
          <>
            <Group title={t('How it works')}>
              <Rows>
                <Row icon={Shuffle} title={t('Who sits out, and why')} to="help" />
                <Row icon={CheckCheck} title={t('When a score counts')} to="help" />
                {!self && <Row icon={TicketIcon} title={t('What a pass is for')} to="pass" />}
              </Rows>
            </Group>
            <Group
              title={t('Your data')}
              note={
                self
                  ? t(
                      'Padel Riot’s privacy page covers the app. Your host decides how the server keeps your data.',
                    )
                  : t('These open in your browser.')
              }
            >
              <Rows>
                <Row
                  icon={ShieldCheck}
                  title={self ? t('App privacy') : t('Privacy')}
                  note={self ? undefined : t('What we keep, and why')}
                  to="help"
                />
                <Row icon={FileText} title={t('Terms')} to="help" />
                {!guest && (
                  <Row
                    icon={Trash2}
                    title={t('Delete my profile')}
                    note={t('Your results stay with the squad')}
                    to="account"
                  />
                )}
              </Rows>
            </Group>
          </>
        }
      />
    </Page>
  )
}
const Update = ({ is = 'ready' }: { is?: 'ready' | 'busy' }) => {
  const t = useT()
  return (
    <Behind
      strip={
        is === 'ready' ? (
          <Strip act={t('Reload')}>{t('There’s a new version.')}</Strip>
        ) : (
          <Strip>{t('There’s a new version. We’ll wait till your score’s sent.')}</Strip>
        )
      }
    />
  )
}

/* ---------- 86 · no signal. The colour drains out until it's live again. */
function Offline({ is = 'saved' }: { is?: 'saved' | 'lost' | 'draft' | 'empty' }) {
  const { s } = useApp(),
    t = useT(),
    { device } = useWords(),
    phone = s === 'phone',
    retry = (
      <Btn size="lg" icon={RefreshCw} to="home">
        {t('Try again')}
      </Btn>
    )
  if (is === 'lost')
    return (
      <Behind
        stale
        strip={
          <Strip icon={WifiOff} act={t('Try now')}>
            {t('No connection. This is from 18:31.')}
          </Strip>
        }
        over={<Toast>{t('Your reply didn’t send. It’s still yes.')}</Toast>}
      />
    )
  if (is === 'empty')
    return (
      <Moment
        nav={false}
        squad
        h={t('No signal, and nothing saved.')}
        p={t(
          'Matches are kept on this {0} once you’ve seen them here. You’ll need a connection for the first look.',
          device,
        )}
        act={retry}
        art={
          <div style={{ filter: 'grayscale(1)' }}>
            <Empty4 tall />
          </div>
        }
      />
    )
  if (is === 'draft')
    return (
      <Moment
        nav={false}
        close
        title={t('Add the score')}
        h={t('Not sent yet.')}
        p={t(
          'There’s no signal, so the score is only on this {0}. It’s kept for seven days. Send it when you’re back.',
          device,
        )}
        act={
          <>
            <Btn size="lg" icon={RefreshCw} to="score/sent">
              {t('Try sending again')}
            </Btn>
            <Btn soft size={phone ? undefined : 'lg'} to="score/add#done">
              {t('Change it')}
            </Btn>
          </>
        }
        art={
          <Panel>
            <div className="row between">
              <b>{NIGHT.long}</b>
              <Tag tone="orange">{t('Only on this {0}', device)}</Tag>
            </div>
            <Sets teams={NIGHT.teams} sets={NIGHT.sets} />
          </Panel>
        }
      />
    )
  return (
    <Moment
      nav={false}
      squad
      h={t('No signal. Here’s Thursday.')}
      p={t('Saved today at 17:20. It may have changed since.')}
      act={retry}
      art={
        <div className="col g16">
          <div style={{ filter: 'grayscale(1)' }}>
            <Court
              view={phone ? 'side' : 'corner'}
              people={seats(['maya', 'finn', 'jay', 'zoe'])}
              coin={phone ? 2.1 : 1.8}
            />
          </div>
          <Rows>
            <Row
              icon={MapPin}
              title={t('Riverside Padel, Court 2')}
              note={t('Thursday 7 January, 19:00 to 20:30')}
            />
            <Row
              lead={
                <span style={{ filter: 'grayscale(1)' }}>
                  <Coins who={NIGHT.yes} size={30} />
                </span>
              }
              title={t('Five were in')}
              note={t('Teams weren’t out yet')}
            />
          </Rows>
          <p className="small q">
            {t('This is the only match saved. Replies, draws, chat and scores need a connection.')}
          </p>
        </div>
      }
    />
  )
}
function Unavailable({
  is = 'missing',
}: {
  is?: 'missing' | 'cancelled' | 'removed' | 'invite' | 'host'
}) {
  const { s } = useApp(),
    t = useT(),
    phone = s === 'phone',
    inside = is === 'missing' || is === 'cancelled'
  const S = {
    missing: {
      h: t('That’s gone, or never was.'),
      p: t('The page has moved, or it isn’t yours to see. The link can’t tell us which.'),
      act: (
        <Btn size="lg" to="home">
          {t('Go Home')}
        </Btn>
      ),
    },
    cancelled: {
      h: t('This one’s off.'),
      p: t('Finn cancelled Thursday 7 January at 16:02. It won’t count in anyone’s stats.'),
      act: (
        <>
          <Btn size="lg" to="poll/new">
            {t('Find another night')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="matches">
            {t('See what’s left')}
          </Btn>
        </>
      ),
    },
    removed: {
      h: t('You’re not in this squad now.'),
      p: t(
        'This device can’t open The Thursday Club any more. If that’s a mistake, ask the organiser for a link to reconnect.',
      ),
      act: (
        <Btn size="lg" to="squads">
          {t('Go to your other squads')}
        </Btn>
      ),
    },
    invite: {
      h: t('This invite’s run out.'),
      p: t('Invites last 48 hours. Ask whoever sent it for a new one. It takes them a second.'),
      act: (
        <>
          <Btn size="lg" icon={MessageCircle}>
            {t('Ask for a new link')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="welcome">
            {t('Have a look round first')}
          </Btn>
        </>
      ),
    },
    host: {
      h: t('The server isn’t answering.'),
      p: t(
        'padel.thursdayclub.example may be off, or you may be offline. Your squad and its matches are still on it.',
      ),
      act: (
        <>
          <Btn size="lg" icon={RefreshCw} to="home">
            {t('Try again')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="squads">
            {t('Switch squad')}
          </Btn>
        </>
      ),
    },
  }[is]
  const art =
    is === 'invite' ? (
      <PassCard
        tone="lilac"
        off
        label={t('Invite to a squad')}
        big={t('48 hours')}
        note={t('Used up. The next one starts fresh')}
        stub={<img src={A + 'brand/racket-on-light.svg'} alt="" style={{ width: 46 }} />}
      />
    ) : is === 'host' ? (
      <Rows>
        <Row icon={Server} title="padel.thursdayclub.example" note={t('No answer at 18:42')} />
        <Row icon={ShieldCheck} title={t('Nothing’s been deleted')} note={t('We just can’t reach it')} />
      </Rows>
    ) : is === 'cancelled' ? (
      <Empty4 flood={false} turf="clay" ball={[-4.2, 8.6, 0]} />
    ) : (
      <Empty4 tall ball={is === 'missing' ? [phone ? 6.7 : 9.5, -3, 0] : [-1, -8.6, 0]} />
    )
  return (
    <Moment
      tab="home"
      nav={inside && !phone}
      back={inside}
      squad={is === 'host'}
      title={inside ? '' : 'Padel Riot'}
      h={S.h}
      p={S.p}
      act={S.act}
      art={art}
    />
  )
}

/* ---------- 90 · the pass */
const Covers = () => {
  const t = useT()
  return (
    <Group title={t('What it pays for')}>
      <Rows>
        <Row
          icon={Check}
          title={t('Saving new scores')}
          note={t('Each of the four on court needs a pass')}
        />
        <Row
          icon={Cloud}
          title={t('Every Cloud squad you’re in')}
          note={t('One pass, linked to each')}
        />
      </Rows>
    </Group>
  )
}
const Always = () => {
  const t = useT()
  return (
    <Group title={t('Free either way')}>
      <Rows>
        <Row icon={MapPin} title={t('Joining, booking, replies and chat')} />
        <Row icon={Shuffle} title={t('Draws and predictions')} />
        <Row
          icon={Trophy}
          title={t('Everything you’ve already played')}
          note={t('Results, stats, badges and Wrapped stay yours')}
        />
      </Rows>
    </Group>
  )
}
type PassState = {
  is?: 'free' | 'notyet' | 'looking' | 'active' | 'ending' | 'ended' | 'elsewhere' | 'self'
}
function Pass({ is = 'free' }: PassState) {
  const { p, s } = useApp(),
    t = useT(),
    { store, otherStore } = useWords(),
    phone = s === 'phone',
    web = p === 'web',
    buy = web ? 'pass/web' : 'pass/buy'
  if (is === 'self')
    return (
      <Moment
        back
        title={t('Your pass')}
        tab="squad"
        nav={!phone}
        h={t('Nothing to pay here.')}
        p={t(
          'The Thursday Club runs on its own server, so there’s no pass and no price. Scores, stats and everything else just work.',
        )}
        act={
          <Btn size="lg" soft to="account">
            {t('Back to your account')}
          </Btn>
        }
        art={
          <Court view={phone ? 'side' : 'corner'} people={seats(NIGHT.four)} coin={phone ? 2.1 : 1.9} />
        }
      />
    )
  if (is === 'looking')
    return (
      <Page back title={t('Your pass')} tab="squad" nav={!phone}>
        <Halves
          a={
            <>
              <Say
                h={t('Finding your pass.')}
                p={t('Checking with Padel Riot and {0}.', web ? t('your payment provider') : store)}
              />
              <div
                className="panel"
                style={{ minHeight: 168, justifyContent: 'space-between' }}
                aria-busy="true"
              >
                <i className="skel" style={{ width: '34%', height: 16 }} />
                <i className="skel" style={{ width: '62%', height: 54 }} />
                <i className="skel" style={{ width: '48%', height: 16 }} />
              </div>
            </>
          }
          b={<Always />}
        />
      </Page>
    )
  const S = {
    free: {
      h: t('Free until 18 January.'),
      p: t('Then it’s up to you. Nothing is charged unless you choose a pass.'),
      card: (
        <PassCard
          label={t('Free month')}
          big={t('18 Jan')}
          note={t('Ends Monday, 19:00. 14 days left')}
        />
      ),
    },
    notyet: {
      h: t('You don’t need one yet.'),
      p: t(
        'Your free month ended on 18 January. Passes aren’t on sale, so scores still save as normal.',
      ),
      card: (
        <PassCard
          tone="lilac"
          label={t('No pass needed')}
          big={t('All yours')}
          note={t('We’ll tell you before that changes')}
        />
      ),
    },
    active: {
      h: t('You’re covered.'),
      p: web
        ? t('Paid by card. Renews on 18 February.')
        : t('Paid through {0}. Renews on 18 February.', store),
      card: <PassCard label={t('Player pass, monthly')} big={t('18 Feb')} note={t('Next renewal')} />,
    },
    ending: {
      h: t('Covered until 18 February.'),
      p: t('You’ve cancelled, so it won’t renew. It works until then.'),
      card: (
        <PassCard
          tone="lilac"
          label={t('Player pass, cancelled')}
          big={t('18 Feb')}
          note={t('Last day. Nothing more to pay')}
        />
      ),
    },
    ended: {
      h: t('Your pass has ended.'),
      p: t(
        'Your last day was 18 February. Everything you’ve played is still here. You’ll need a pass for the next score.',
      ),
      card: (
        <PassCard tone="lilac" off label={t('Player pass')} big={t('Ended')} note={t('18 February')} />
      ),
    },
    elsewhere: {
      h: t('You’re covered.'),
      p: t('You pay through {0}, so that’s where you change or cancel it.', otherStore),
      card: (
        <PassCard
          label={t('Player pass, monthly')}
          big={t('18 Feb')}
          note={t('Next renewal, in {0}', otherStore)}
        />
      ),
    },
  }[is]
  const has = is === 'active' || is === 'ending' || is === 'elsewhere'
  const side = (
    <>
      {is === 'free' && (
        <Rows>
          <Row
            icon={Bell}
            title={t('Remind me a week before')}
            note={t('One message, on 11 January')}
            end={<Switch label={t('Remind me a week before')} />}
          />
        </Rows>
      )}
      {has ? (
        <Group title={t('Where it works')}>
          <Rows>
            <Row
              lead={
                <i
                  className="ico"
                  style={{
                    background: '#d8ff3e',
                    color: '#0c1240',
                    font: '400 17px Anton',
                    width: 34,
                    height: 34,
                    borderRadius: 11,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  T
                </i>
              }
              title="The Thursday Club"
              end={<Tag tone="lime">{t('Covered')}</Tag>}
            />
            <Row
              lead={
                <i
                  className="ico"
                  style={{
                    background: '#ff9ccb',
                    color: '#0c1240',
                    font: '400 17px Anton',
                    width: 34,
                    height: 34,
                    borderRadius: 11,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  L
                </i>
              }
              title="Lunch Smashers"
              note={t('Not linked yet')}
              end={
                <Text to="pass/link">
                  <span style={{ padding: '0 6px' }}>{t('Link')}</span>
                </Text>
              }
            />
          </Rows>
        </Group>
      ) : (
        <Covers />
      )}
      {!has && <Always />}
      <Rows>
        {has && is !== 'elsewhere' && (
          <Row
            icon={Settings}
            title={web ? t('Change or cancel') : t('Change or cancel in {0}', store)}
            note={t('Deleting your profile doesn’t cancel it')}
            onClick={() => {}}
            chev
          />
        )}
        {is === 'elsewhere' && (
          <Row icon={Settings} title={t('How to find it in {0}', otherStore)} onClick={() => {}} chev />
        )}
        {!has && is !== 'notyet' && (
          <Row icon={Link2} title={t('I already pay in another squad')} to="pass/link" />
        )}
        {!web && !has && is !== 'notyet' && (
          <Row icon={RotateCcw} title={t('Restore a pass')} to="pass/restore" />
        )}
        <Row icon={FileText} title={t('Terms and privacy')} to="help" />
      </Rows>
    </>
  )
  const act =
    is === 'ended' ? (
      <Btn size="lg" to={buy}>
        {t('See the monthly pass')}
      </Btn>
    ) : is === 'ending' ? (
      <Btn size="lg" soft>
        {t('Keep it going')}
      </Btn>
    ) : undefined
  return (
    <Page back title={t('Your pass')} tab="squad" nav={!phone} dock={phone ? act : undefined}>
      <Halves
        a={
          <>
            <Say h={S.h} p={S.p} />
            {S.card}
            {!phone && act && <div className="row">{act}</div>}
            {is === 'free' && (
              <p className="small q">
                {t('A pass is £1.49 a player a month in the UK. Only the four on court need one.')}
              </p>
            )}
          </>
        }
        b={side}
      />
    </Page>
  )
}
const Price = ({ small }: { small?: boolean }) => {
  const t = useT()
  return (
    <div className="row" style={{ alignItems: 'baseline', gap: 10 }}>
      <span className="num" style={{ fontSize: small ? 56 : 104 }}>
        £1.49
      </span>
      <b className="h">{t('a month')}</b>
    </div>
  )
}
/* native: the app explains it, the store takes the money */
function Buy({ is = 'offer' }: { is?: 'offer' | 'noprice' | 'paused' }) {
  const { s } = useApp(),
    t = useT(),
    { store, Store: cap } = useWords(),
    phone = s === 'phone',
    ok = is === 'offer'
  const act = ok ? (
    <>
      <Btn size="lg" to="pass/store">
        {t('Continue to {0}', store)}
      </Btn>
      <Btn soft size={phone ? undefined : 'lg'} to="pass">
        {t('Not now')}
      </Btn>
    </>
  ) : is === 'noprice' ? (
    <>
      <Btn size="lg" icon={RefreshCw} to="pass/buy">
        {t('Try again')}
      </Btn>
      <Btn soft size={phone ? undefined : 'lg'} to="support">
        {t('Ask support')}
      </Btn>
    </>
  ) : (
    <Btn size="lg" to="pass/restore">
      {t('Check for my pass')}
    </Btn>
  )
  return (
    <Page close title={t('Player pass')} nav={false} dock={phone ? act : undefined}>
      <Halves
        a={
          <>
            <Say
              h={
                ok
                  ? t('One player. One month.')
                  : is === 'noprice'
                    ? t('We can’t get the price.')
                    : t('No new passes right now.')
              }
              p={
                ok
                  ? t('It covers you when you’re one of the four, in every Cloud squad you’re in.')
                  : is === 'noprice'
                    ? t(
                        '{0} isn’t answering. Nothing has been charged. We won’t guess the price, so try again in a bit.',
                        cap,
                      )
                    : t('We’ve paused sales. Passes people already have still work.')
              }
            />
            {ok && (
              <Panel tone="lime">
                <Price />
                <p className="small q">{t('This is the price {0} gave us for your country.', store)}</p>
              </Panel>
            )}
            {!phone && <div className="row wrap">{act}</div>}
          </>
        }
        b={
          <>
            {ok && (
              <Rows>
                <Row
                  icon={RefreshCw}
                  title={t('Renews every month until you cancel')}
                  note={t('Cancel any time in {0}', store)}
                />
                <Row
                  icon={LockIcon}
                  title={t('Only you know you have one')}
                  note={t('The squad sees a count of four, never a name')}
                />
              </Rows>
            )}
            <Rows>
              <Row icon={Link2} title={t('I already pay in another squad')} to="pass/link" />
              <Row icon={RotateCcw} title={t('Restore a pass')} to="pass/restore" />
              <Row icon={FileText} title={t('Terms and privacy')} to="help" />
            </Rows>
          </>
        }
      />
    </Page>
  )
}
function Store({
  is = 'sheet',
}: {
  is?: 'sheet' | 'checking' | 'done' | 'cancelled' | 'waiting' | 'unsure'
}) {
  const { s } = useApp(),
    t = useT(),
    { store, Store: cap } = useWords(),
    phone = s === 'phone'
  if (is === 'sheet')
    return (
      <Page
        close
        title={t('Player pass')}
        nav={false}
        over={
          <TheirSheet
            who={t('{0} takes over here', cap)}
            lines={[
              t('Its own sheet, its own wording'),
              t('The monthly price and when it renews'),
              t('Face, fingerprint or password, handled by the phone'),
            ]}
            acts={
              <div className="grid2">
                <Btn soft to="pass/store#cancelled">
                  {t('If they cancel')}
                </Btn>
                <Btn soft to="pass/store#checking">
                  {t('If they confirm')}
                </Btn>
              </div>
            }
          />
        }
      >
        <Say
          h={t('One player. One month.')}
          p={t('It covers you when you’re one of the four, in every Cloud squad you’re in.')}
        />
        <Panel tone="lime">
          <Price />
        </Panel>
      </Page>
    )
  const S = {
    checking: {
      h: t('Checking with {0}.', store),
      p: t('Usually a few seconds. You can close this. We’ll keep checking.'),
      act: (
        <Btn size="lg" soft to="pass">
          {t('Close')}
        </Btn>
      ),
      card: (
        <PassCard
          tone="lilac"
          off
          label={t('Player pass')}
          big={t('Checking')}
          note={t('Not active yet')}
        />
      ),
    },
    done: {
      h: t('You’re covered.'),
      p: t('Until 18 February, then monthly. Your score’s where you left it.'),
      act: (
        <>
          <Btn size="lg" to="pass/short#ready">
            {t('Back to the score')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="pass#active">
            {t('See your pass')}
          </Btn>
        </>
      ),
      card: <PassCard label={t('Player pass, monthly')} big={t('18 Feb')} note={t('Next renewal')} />,
    },
    cancelled: {
      h: t('Nothing was charged.'),
      p: t('You closed it before paying. The score is still saved on this device.'),
      act: (
        <>
          <Btn size="lg" to="pass/short#you">
            {t('Back to the score')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="pass/buy">
            {t('See the pass again')}
          </Btn>
        </>
      ),
      card: null,
    },
    waiting: {
      h: t('It needs someone’s OK.'),
      p: t(
        '{0} is waiting for approval, which can happen on a family account. You won’t be covered until it’s given.',
        cap,
      ),
      act: (
        <Btn size="lg" to="home">
          {t('Back to Home')}
        </Btn>
      ),
      card: (
        <PassCard
          tone="lilac"
          off
          label={t('Player pass')}
          big={t('Waiting')}
          note={t('Not active yet')}
        />
      ),
    },
    unsure: {
      h: t('We can’t tell if that went through.'),
      p: t('Please don’t pay again yet. Check first. If you were charged, we’ll find it.'),
      act: (
        <>
          <Btn size="lg" icon={RefreshCw} to="pass/store#checking">
            {t('Check now')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="support">
            {t('Ask support')}
          </Btn>
        </>
      ),
      card: (
        <PassCard
          tone="lilac"
          off
          label={t('Player pass')}
          big={t('Not sure')}
          note={t('Last tried at 18:42')}
        />
      ),
    },
  }[is]
  return (
    <Moment
      close
      title={t('Player pass')}
      nav={false}
      h={S.h}
      p={S.p}
      act={S.act}
      art={
        S.card ?? (
          <Panel>
            <div className="row between">
              <b>{NIGHT.long}</b>
              <Tag>{t('Not sent')}</Tag>
            </div>
            <Sets teams={NIGHT.teams} sets={NIGHT.sets} />
          </Panel>
        )
      }
    />
  )
}
/* one pass, more than one squad */
function Link({ is = 'pick' }: { is?: 'pick' | 'none' | 'confirm' | 'conflict' | 'linked' }) {
  const { s } = useApp(),
    t = useT(),
    phone = s === 'phone',
    coin = (c: string, l: string) => (
      <i
        style={{
          flex: 'none',
          width: 46,
          height: 46,
          borderRadius: 14,
          background: c,
          color: '#0c1240',
          display: 'grid',
          placeItems: 'center',
          font: '400 22px Anton',
        }}
      >
        {l}
      </i>
    )
  if (is === 'none')
    return (
      <Moment
        back
        title={t('Link a pass')}
        nav={false}
        h={t('Open the other squad first.')}
        p={t(
          'To use a pass from another squad, sign in to that squad on this device. Then come back here.',
        )}
        act={
          <Btn size="lg" to="squads">
            {t('Open another squad')}
          </Btn>
        }
        art={
          <Note icon={ShieldCheck}>
            {t(
              'Only link your own profiles. A squad you’ve asked to join but aren’t in yet won’t show up.',
            )}
          </Note>
        }
      />
    )
  if (is === 'linked')
    return (
      <Moment
        back
        title={t('Link a pass')}
        nav={false}
        h={t('Same pass, both squads.')}
        p={t('No second charge. If it ends in one, it ends in both.')}
        act={
          <Btn size="lg" to="pass#active">
            {t('See your pass')}
          </Btn>
        }
        art={
          <PassCard
            label={t('The Thursday Club and Lunch Smashers')}
            big={t('18 Feb')}
            note={t('Next renewal')}
          />
        }
      />
    )
  const ask =
    is === 'confirm' ? (
      <Alert
        title={t('Is this you in both?')}
        acts={
          <>
            <Btn to="pass/link#linked">{t('Link them')}</Btn>
            <Btn soft to="pass/link">
              {t('Cancel')}
            </Btn>
          </>
        }
      >
        <div className="row mid" style={{ padding: '4px 0 12px' }}>
          <span className="col g8" style={{ alignItems: 'center', flex: 1 }}>
            <Coin who={ME} size={52} />
            <b className="small c">
              Maya
              <br />
              Lunch Smashers
            </b>
          </span>
          <Link2 size={26} />
          <span className="col g8" style={{ alignItems: 'center', flex: 1 }}>
            <Coin who={ME} size={52} />
            <b className="small c">
              Maya
              <br />
              The Thursday Club
            </b>
          </span>
        </div>
        {t('Your pass will cover both. You won’t be charged again.')}
      </Alert>
    ) : is === 'conflict' ? (
      <Alert
        title={t('That pass is already linked')}
        acts={
          <>
            <Btn to="support">{t('Ask support')}</Btn>
            <Btn soft to="pass/link">
              {t('Choose another')}
            </Btn>
          </>
        }
      >
        {t(
          'It covers a different profile in The Thursday Club, so we’ve left everything as it was. If both are yours, support can sort it out.',
        )}
      </Alert>
    ) : undefined
  return (
    <Page back title={t('Link a pass')} nav={false} over={ask}>
      <Halves
        a={
          <>
            <Say
              h={t('Where do you pay already?')}
              p={t(
                'Choose the squad where you have a pass. It’ll cover The Thursday Club as well, for nothing extra.',
              )}
            />
          </>
        }
        b={
          <>
            <Rows>
              <Row
                lead={coin('#ff9ccb', 'L')}
                title="Lunch Smashers"
                note={t('You’re Maya there. Pass active')}
                to="pass/link#confirm"
              />
            </Rows>
            <Row
              icon={CircleHelp}
              title={t('It’s in a squad I can’t see')}
              note={t('Sign in to that squad on this device first')}
              to="pass/link#none"
            />
            <Note icon={ShieldCheck}>
              {t('Only link your own profiles. This doesn’t join your stats or tell anyone.')}
            </Note>
          </>
        }
      />
    </Page>
  )
}
function Restore({ is = 'looking' }: { is?: 'looking' | 'found' | 'none' | 'other' }) {
  const { s } = useApp(),
    t = useT(),
    { store, Store: cap, otherStore } = useWords(),
    phone = s === 'phone'
  const S = {
    looking: {
      h: t('Looking for your pass.'),
      p: t('Asking {0} what this account has.', store),
      act: (
        <Btn size="lg" busy>
          {t('Looking')}
        </Btn>
      ),
      card: (
        <div
          className="panel"
          style={{ minHeight: 168, justifyContent: 'space-between' }}
          aria-busy="true"
        >
          <i className="skel" style={{ width: '34%', height: 16 }} />
          <i className="skel" style={{ width: '62%', height: 54 }} />
          <i className="skel" style={{ width: '48%', height: 16 }} />
        </div>
      ),
    },
    found: {
      h: t('Found it.'),
      p: t('Your pass is back on this device. Nothing new to pay.'),
      act: (
        <Btn size="lg" to="pass#active">
          {t('See your pass')}
        </Btn>
      ),
      card: <PassCard label={t('Player pass, monthly')} big={t('18 Feb')} note={t('Next renewal')} />,
    },
    none: {
      h: t('No pass on this account.'),
      p: t(
        '{0} doesn’t have one for the account on this device. You may have paid with a different account, or in another squad.',
        cap,
      ),
      act: (
        <>
          <Btn size="lg" to="pass/link">
            {t('Look in my other squads')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="support">
            {t('Ask support')}
          </Btn>
        </>
      ),
      card: (
        <Rows>
          <Row
            icon={RotateCcw}
            title={t('Try another account')}
            note={t('Switch in {0}, then come back', store)}
            to="pass/restore"
          />
          <Row icon={CreditCard} title={t('See the monthly pass')} to="pass/buy" />
        </Rows>
      ),
    },
    other: {
      h: t('You pay in {0}.', otherStore),
      p: t('It works here too. To change or cancel it, use the store you bought it from.'),
      act: (
        <Btn size="lg" to="pass#elsewhere">
          {t('See your pass')}
        </Btn>
      ),
      card: (
        <PassCard
          label={t('Player pass, monthly')}
          big={t('18 Feb')}
          note={t('Next renewal, in {0}', otherStore)}
        />
      ),
    },
  }[is]
  return <Moment back title={t('Restore')} nav={false} h={S.h} p={S.p} act={S.act} art={S.card} />
}
/* four on court, fewer than four covered: a count, a kept score and your own next step */
function Short({ is = 'three' }: { is?: 'three' | 'you' | 'ready' | 'left' }) {
  const { p, s } = useApp(),
    t = useT(),
    { device } = useWords(),
    phone = s === 'phone',
    count = is === 'ready' ? 4 : is === 'you' ? 2 : 3,
    later = (
      <Btn soft size={phone ? undefined : 'lg'} to="pass/short#left">
        {t('Leave it for now')}
      </Btn>
    )
  if (is === 'left')
    return (
      <Page
        tab="home"
        squad
        sky="night"
        dock={
          <Btn size="lg" to="pass/short">
            {t('Finish the score')}
          </Btn>
        }
      >
        <Say
          h={t('Your score’s waiting.')}
          p={t(
            'It’s only on this {0}, until Thursday 14 January. It hasn’t gone to the others.',
            device,
          )}
        />
        <Panel>
          <div className="row between">
            <b>{NIGHT.long}</b>
            <Tag tone="orange">{t('Not sent')}</Tag>
          </div>
          <Sets teams={NIGHT.teams} sets={NIGHT.sets} />
        </Panel>
        <Note tone="sky" icon={MessageCircle}>
          {t('Chat, stats and Thursday’s booking carry on as normal.')}
        </Note>
      </Page>
    )
  const S = {
    three: {
      h: t('Three of four ready.'),
      p: t('You’re covered. The score can go in once everyone on court is.'),
      act: (
        <>
          <Btn size="lg" icon={RefreshCw} to="pass/short#ready">
            {t('Check again')}
          </Btn>
          {later}
        </>
      ),
    },
    you: {
      h: t('Two of four ready.'),
      p: t('You need a pass to save this one. Your free month ended on 18 January.'),
      act: (
        <>
          <Btn size="lg" to={p === 'web' ? 'pass/web' : 'pass/buy'}>
            {t('See the monthly pass')}
          </Btn>
          {later}
        </>
      ),
    },
    ready: {
      h: t('All four ready.'),
      p: t('Have a last look, then send it.'),
      act: (
        <Btn size="lg" to="score/sent">
          {t('Send it to the others')}
        </Btn>
      ),
    },
  }[is]
  return (
    <Page close title={t('Add the score')} sky="night" nav={false} dock={phone ? S.act : undefined}>
      <Halves
        a={
          <>
            <Say h={S.h} p={S.p} />
            <Four count={count} size={phone ? 62 : 76} />
            {!phone && (
              <div className="row wrap" style={{ paddingTop: 8 }}>
                {S.act}
              </div>
            )}
          </>
        }
        b={
          <>
            <Panel>
              <div className="row between">
                <b>{is === 'you' ? t('Thursday 21 January') : NIGHT.long}</b>
                <Tag tone="orange">{t('Not sent')}</Tag>
              </div>
              <Sets
                teams={NIGHT.teams}
                sets={
                  is === 'you'
                    ? [
                        [6, 4],
                        [6, 4],
                      ]
                    : NIGHT.sets
                }
              />
              <p className="small q">{t('Kept on this {0} for seven days.', device)}</p>
            </Panel>
            {is !== 'ready' && (
              <Rows>
                {is === 'you' && (
                  <Row icon={Link2} title={t('I already pay in another squad')} to="pass/link" />
                )}
                <Row
                  icon={LockIcon}
                  title={t('Who isn’t ready is private')}
                  note={t('We don’t tell anyone, you included')}
                />
              </Rows>
            )}
          </>
        }
      />
    </Page>
  )
}
/* the browser: card or wallet, one at a time, and never "paid" until we know */
function WebPass({
  is = 'choose',
}: {
  is?: 'choose' | 'card' | 'cancelled' | 'checking' | 'unsure' | 'done' | 'paused' | 'down'
}) {
  const { s } = useApp(),
    t = useT(),
    phone = s === 'phone',
    page = { back: true as const, title: t('Your pass'), tab: 'squad', nav: !phone }
  if (is === 'choose' || is === 'card')
    return (
      <Page
        {...page}
        over={
          is === 'card' && (
            <TheirSheet
              icon={CreditCard}
              who={t('The payment provider takes over here')}
              lines={[t('Card details go to them, not to us'), t('The bank may ask you to approve it')]}
              acts={
                <div className="grid2">
                  <Btn soft to="pass/web#cancelled">
                    {t('If they cancel')}
                  </Btn>
                  <Btn soft to="pass/web#checking">
                    {t('If they pay')}
                  </Btn>
                </div>
              }
            />
          )
        }
      >
        <Halves
          a={
            <>
              <Say
                h={t('One player. One month.')}
                p={t('It covers you when you’re one of the four, in every Cloud squad you’re in.')}
              />
              <Panel tone="lime">
                <Price />
                <p className="small q">{t('Renews every month until you cancel.')}</p>
              </Panel>
            </>
          }
          b={
            <>
              <Group
                title={t('How do you want to pay?')}
                note={t('You’ll see the total again before anything is taken.')}
              >
                <div className="col g8">
                  <Btn size="lg" icon={CreditCard} to="pass/web#card">
                    {t('Pay by card')}
                  </Btn>
                  <Btn soft size="lg" icon={Wallet} to="pass/web#card">
                    {t('Use this device’s wallet')}
                  </Btn>
                </div>
              </Group>
              <Rows>
                <Row icon={Link2} title={t('I already pay in another squad')} to="pass/link" />
                <Row
                  icon={Settings}
                  title={t('I bought it in an app')}
                  note={t('Change or cancel it in that store')}
                  to="pass#elsewhere"
                />
                <Row icon={FileText} title={t('Terms and privacy')} to="help" />
              </Rows>
            </>
          }
        />
      </Page>
    )
  const S = {
    cancelled: {
      h: t('Nothing was charged.'),
      p: t('You closed it before paying.'),
      act: (
        <>
          <Btn size="lg" to="pass/short#you">
            {t('Back to the score')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="pass/web">
            {t('See the pass again')}
          </Btn>
        </>
      ),
      card: (
        <PassCard
          tone="lilac"
          off
          label={t('Player pass')}
          big={t('Not active')}
          note={t('Nothing to pay')}
        />
      ),
    },
    checking: {
      h: t('Checking your payment.'),
      p: t('Keep this page open. If it takes more than a minute, you can check again from here.'),
      act: (
        <Btn size="lg" busy>
          {t('Checking')}
        </Btn>
      ),
      card: (
        <PassCard
          tone="lilac"
          off
          label={t('Player pass')}
          big={t('Checking')}
          note={t('Not active yet')}
        />
      ),
    },
    unsure: {
      h: t('Check before you pay again.'),
      p: t('The payment page closed before we heard back. It may have gone through.'),
      act: (
        <>
          <Btn size="lg" icon={RefreshCw} to="pass/web#checking">
            {t('Check my payment')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="support">
            {t('Ask support')}
          </Btn>
        </>
      ),
      card: (
        <PassCard
          tone="lilac"
          off
          label={t('Player pass')}
          big={t('Not sure')}
          note={t('Last tried at 18:42')}
        />
      ),
    },
    done: {
      h: t('You’re covered.'),
      p: t('Until 18 February, then monthly. The receipt is in your email.'),
      act: (
        <>
          <Btn size="lg" to="pass/short#ready">
            {t('Back to the score')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="pass#active">
            {t('See your pass')}
          </Btn>
        </>
      ),
      card: <PassCard label={t('Player pass, monthly')} big={t('18 Feb')} note={t('Next renewal')} />,
    },
    paused: {
      h: t('No new passes right now.'),
      p: t('We’ve paused sales. Passes people already have still work.'),
      act: (
        <Btn size="lg" to="pass/web#checking">
          {t('Check for my pass')}
        </Btn>
      ),
      card: <Always />,
    },
    down: {
      h: t('We can’t reach the payment page.'),
      p: t('Nothing has been charged. Try again in a minute.'),
      act: (
        <Btn size="lg" icon={RefreshCw} to="pass/web">
          {t('Try again')}
        </Btn>
      ),
      card: (
        <Rows>
          <Row icon={Link2} title={t('I already pay in another squad')} to="pass/link" />
        </Rows>
      ),
    },
  }[is]
  return <Moment {...page} h={S.h} p={S.p} act={S.act} art={S.card} />
}

/* ---------- 90 · things that can happen anywhere */
function Unsure({ is = 'unknown' }: { is?: 'unknown' | 'changed' | 'drawn' | 'saved' }) {
  const { s } = useApp(),
    t = useT(),
    phone = s === 'phone'
  if (is === 'saved')
    return (
      <Behind
        strip={<Strip icon={Check}>{t('Your reply’s saved. Reconnecting for the rest.')}</Strip>}
      />
    )
  if (is === 'drawn')
    return (
      <Moment
        back
        title={NIGHT.day + ', ' + NIGHT.time}
        sky="violet"
        nav={false}
        h={t('Finn got there first.')}
        p={t('The teams were drawn at 18:41. There’s only ever one draw, so this is it.')}
        act={
          <>
            <Btn size="lg" icon={RotateCcw} to="draw/teams">
              {t('Watch the draw')}
            </Btn>
            <Btn soft size={phone ? undefined : 'lg'} to="match#teams">
              {t('Skip to the teams')}
            </Btn>
          </>
        }
        art={
          <Court
            view={phone ? 'side' : 'corner'}
            turf="clay"
            people={seats(NIGHT.four)}
            coin={phone ? 2.1 : 1.9}
          />
        }
      />
    )
  if (is === 'changed')
    return (
      <Moment
        back
        title={t('Edit the booking')}
        nav={false}
        h={t('Finn changed this too.')}
        p={t(
          'Finn moved it to 19:30 a minute ago, while you were changing the court. Nothing of yours is saved yet.',
        )}
        act={
          <>
            <Btn size="lg" to="match/booking">
              {t('Use Finn’s time, my court')}
            </Btn>
            <Btn soft size={phone ? undefined : 'lg'} to="match">
              {t('Drop my change')}
            </Btn>
          </>
        }
        art={
          <div className="col">
            <Panel tone="lilac">
              <div className="row">
                <Coin who="finn" size={36} />
                <b>{t('Saved by Finn')}</b>
              </div>
              <div className="row between">
                <span className="num md">19:30</span>
                <b className="h">{t('Court 2')}</b>
              </div>
            </Panel>
            <Panel>
              <div className="row">
                <Coin who="maya" size={36} />
                <b>{t('Yours, not saved')}</b>
              </div>
              <div className="row between">
                <span className="num md">19:00</span>
                <b className="h">{t('Court 4')}</b>
              </div>
            </Panel>
          </div>
        }
      />
    )
  return (
    <Moment
      close
      title={t('Add the score')}
      sky="night"
      nav={false}
      h={t('We don’t know if that sent.')}
      p={t('The connection dropped halfway. Check before you send it again, so it only goes in once.')}
      act={
        <>
          <Btn size="lg" icon={RefreshCw} to="score/sent">
            {t('Check the match')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="home">
            {t('Leave it for now')}
          </Btn>
        </>
      }
      art={
        <Panel>
          <div className="row between">
            <b>{NIGHT.long}</b>
            <Tag tone="orange">{t('Not sure')}</Tag>
          </div>
          <Sets teams={NIGHT.teams} sets={NIGHT.sets} />
        </Panel>
      }
    />
  )
}
function Feedback({ is = 'saved' }: { is?: 'saved' | 'undo' | 'failed' | 'leave' | 'kept' }) {
  const t = useT()
  if (is === 'undo')
    return <Behind reply="no" over={<Toast act={t('Undo')}>{t('You’re out for Thursday.')}</Toast>} />
  if (is === 'failed')
    return <Behind over={<Toast act={t('Try again')}>{t('That didn’t save. It’s still yes.')}</Toast>} />
  if (is === 'leave' || is === 'kept')
    return (
      <Page
        close
        title={t('Edit your profile')}
        nav={false}
        over={
          is === 'leave' ? (
            <Alert
              title={t('Leave without saving?')}
              acts={
                <div className="col g8 full">
                  <Btn to="account">{t('Save and leave')}</Btn>
                  <Btn danger to="account">
                    {t('Lose the changes')}
                  </Btn>
                  <Btn soft to="system/feedback#kept">
                    {t('Keep editing')}
                  </Btn>
                </div>
              }
            >
              {t('Your new court name and catchphrase haven’t been saved.')}
            </Alert>
          ) : (
            <Toast>{t('Kept as a draft on this device.')}</Toast>
          )
        }
      >
        <Say h={t('Who are you today?')} />
        <div className="col g16" style={{ maxWidth: 560 }}>
          <Field label={t('Nickname')} value="Maya B" focus={is !== 'leave'} help={t('6 of 22')} />
          <Field label={t('Catchphrase')} value={t('All mine.')} help={t('Two words, ten letters')} />
        </div>
      </Page>
    )
  return <Behind over={<Toast>{t('Copied. Paste it in the group chat.')}</Toast>} />
}
function Version({ is = 'old' }: { is?: 'old' | 'app' | 'unknown' }) {
  const { s, p } = useApp(),
    t = useT(),
    phone = s === 'phone',
    back2 = (
      <Btn soft size={phone ? undefined : 'lg'} to="squads">
        {t('Use Padel Riot Cloud')}
      </Btn>
    )
  const S = {
    old: {
      h: t('This server needs an update.'),
      p: t(
        'It’s too old for the app. Only the person who runs it can update it. Your squad is safe, and the browser still works.',
      ),
      act: (
        <>
          <Btn size="lg" icon={Share}>
            {t('Open it in my browser')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'}>
            {t('Copy a note for your host')}
          </Btn>
        </>
      ),
    },
    app: {
      h: t('Update the app first.'),
      p: t('This server is newer than the app you’ve got. Update and you’ll come straight back here.'),
      act: (
        <>
          <Btn size="lg">{p === 'android' ? t('Open Google Play') : t('Open the App Store')}</Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="home">
            {t('Not now')}
          </Btn>
        </>
      ),
    },
    unknown: {
      h: t('That isn’t a Padel Riot server.'),
      p: t('Something answered, but not one of ours. Check the address with whoever gave it to you.'),
      act: (
        <>
          <Btn size="lg" to="squads">
            {t('Change the address')}
          </Btn>
          {back2}
        </>
      ),
    },
  }[is]
  return (
    <Moment
      back
      title={t('Choose a server')}
      nav={false}
      h={S.h}
      p={S.p}
      act={S.act}
      art={
        <Panel>
          <div className="row">
            <i
              style={{
                width: 46,
                height: 46,
                borderRadius: 14,
                background: 'var(--raise)',
                display: 'grid',
                placeItems: 'center',
                flex: 'none',
              }}
            >
              {is === 'unknown' ? <CloudOff size={24} /> : <Server size={24} />}
            </i>
            <div className="grow">
              <b className="cut" style={{ display: 'block' }}>
                padel.thursdayclub.example
              </b>
              <span className="small q">
                {is === 'unknown'
                  ? t('Not recognised')
                  : is === 'old'
                    ? t('Older than this app needs')
                    : t('Newer than this app')}
              </span>
            </div>
          </div>
          {is !== 'unknown' && (
            <Rows bare>
              <Row icon={Check} title={t('Your matches and stats are safe')} />
              <Row
                icon={Check}
                title={
                  is === 'old' ? t('The browser version still works') : t('Your other squads still work')
                }
              />
            </Rows>
          )}
        </Panel>
      }
    />
  )
}
/* skeleton, slow, broken, not yours, nothing found, signed out */
const Bone = ({ w, h, r = 12, on }: { w: number | string; h: number; r?: number; on?: boolean }) => (
  <i
    className="skel"
    style={{
      display: 'block',
      background: on ? 'var(--raise)' : undefined,
      width: w,
      height: h,
      borderRadius: r,
    }}
  />
)
function Loading() {
  const { s } = useApp(),
    t = useT(),
    phone = s === 'phone'
  return (
    <Page
      tab="home"
      squad
      sky="lilac"
      counts={{}}
      aside={
        s === 'wide' ? (
          <div className="col g16" style={{ padding: 22 }} aria-hidden="true">
            <Bone on w="50%" h={22} />
            <Bone on w="72%" h={44} r={20} />
            <Bone on w="56%" h={44} r={20} />
            <Bone on w="64%" h={44} r={20} />
          </div>
        ) : undefined
      }
    >
      <div
        className="stage"
        role="status"
        aria-label={t('Opening The Thursday Club')}
        style={{ gap: 12 }}
      >
        <Bone w={phone ? '78%' : 460} h={phone ? 46 : 76} />
        <Bone w={phone ? '52%' : 300} h={phone ? 46 : 26} />
        <Court view={phone ? 'side' : 'corner'} style={{ maxWidth: 820 }} />
        <div style={{ maxWidth: 520 }}>
          <Bone w="100%" h={70} r={24} />
        </div>
      </div>
      <div className="grid2">
        <Bone w="100%" h={118} r={24} />
        <Bone w="100%" h={118} r={24} />
      </div>
    </Page>
  )
}
function Trouble({ is = 'slow' }: { is?: 'slow' | 'error' | 'denied' | 'search' | 'out' }) {
  const { s } = useApp(),
    t = useT(),
    phone = s === 'phone'
  if (is === 'slow') return <Behind strip={<Strip>{t('Slow connection. Still trying.')}</Strip>} />
  if (is === 'search')
    return (
      <Page tab="matches" back title={t('Results')} sky="chalk" nav={!phone}>
        <div style={{ maxWidth: 640 }}>
          <Field
            icon={Search}
            value="Harbour"
            focus
            end={
              <button type="button" style={{ minHeight: 44, padding: '0 6px', fontWeight: 700 }}>
                {t('Clear')}
              </button>
            }
          />
        </div>
        <div className="chips">
          <Chip on>{t('This year')}</Chip>
          <Chip on>{t('With Ruby')}</Chip>
        </div>
        <div className="col g16" style={{ paddingTop: 12, maxWidth: 640 }}>
          <Say
            h={t('Nothing for “Harbour”.')}
            p={t('You’re only looking at this year, with Ruby. There may be more without that.')}
          />
          <div className="row wrap">
            <Btn to="matches/results">{t('Search everything')}</Btn>
          </div>
        </div>
      </Page>
    )
  const S = {
    error: {
      h: t('That’s us, not you.'),
      p: t(
        'Something broke at our end. Nothing you’ve saved is lost. Try again, and if it keeps happening, tell us.',
      ),
      act: (
        <>
          <Btn size="lg" icon={RefreshCw} to="home">
            {t('Try again')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="support">
            {t('Tell support')}
          </Btn>
        </>
      ),
    },
    denied: {
      h: t('That’s the organiser’s job.'),
      p: t(
        'Only the organiser of Lunch Smashers can change the squad’s settings. You can still see them.',
      ),
      act: (
        <>
          <Btn size="lg" to="squad">
            {t('See who that is')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="home">
            {t('Back')}
          </Btn>
        </>
      ),
    },
    out: {
      h: t('You’re signed out.'),
      p: t(
        'This happens after 180 quiet days, or if someone signed this device out. Your profile and results are still there.',
      ),
      act: (
        <>
          <Btn size="lg" icon={KeyRound} to="join">
            {t('Sign back in')}
          </Btn>
          <Btn soft size={phone ? undefined : 'lg'} to="help#guest">
            {t('I’ve lost my recovery link')}
          </Btn>
        </>
      ),
    },
  }[is]
  return (
    <Moment
      nav={is === 'denied' && !phone}
      tab="squad"
      back={is === 'denied'}
      squad={is === 'error'}
      title={is === 'denied' ? t('Squad settings') : is === 'out' ? 'Padel Riot' : undefined}
      h={S.h}
      p={S.p}
      act={S.act}
      art={
        is === 'out' ? (
          <PassCard
            tone="lilac"
            label={t('Your profile')}
            big={t('Safe')}
            note={t('Every match, badge and Cup is still there')}
            stub={<img src={A + 'brand/racket-on-light.svg'} alt="" style={{ width: 46 }} />}
          />
        ) : is === 'denied' ? (
          <Empty4 turf="violet" ball={[0, 9.4, 0]} />
        ) : (
          <Empty4 tall ball={[0.6, 0.5, 0.4]} />
        )
      }
    />
  )
}

const st = (list: [id: string, name: string, reg?: string[]][]) =>
  list.map(([id, name, reg]) => ({ id, name, reg, params: { is: id } }))
const ev = (device: string, id: string, theme: 'dark' | 'light' = 'light') => ({ device, theme, id })
const ALERTS = 'Alerts, support and updates',
  PASS = 'Cloud passes',
  ANY = 'When things go wrong'

export default {
  screens: [
    {
      id: 'inbox',
      title: 'Inbox',
      section: ALERTS,
      kind: 'page',
      status: 'changed',
      states: st([
        ['new', 'Two things need you'],
        ['quiet', 'Up to date'],
        ['empty', 'A new squad'],
        ['gone', 'It was about a cancelled match'],
      ]),
      render: (p) => <Inbox {...p} />,
      why: 'One ticket for each night, newest news first, with the one thing it needs from you. Today every reply, score and device is its own card, so what needs doing is buried under what doesn’t.',
      build: {
        all: 'Group the last 90 notices by match id. One ticket per match, coloured by where that night is up to, with its latest line, a count of the rest and a single action worked out from the match state (not from the notice). Notices with no match go under “The squad”. Join requests keep one-press approval, with the four-digit check behind “Not sure it’s Indi?”. Opening a ticket marks that night’s notices read. A notice whose match has gone shows the toast and stays on the inbox.',
        web: 'Controls.tsx. Route /inbox, list left and detail right from 1000 px, arrow keys move between nights, Enter opens. Unread is a dot and a hidden word, never colour alone.',
      },
      motion: ['Drop in'],
    },
    {
      id: 'alerts',
      title: 'Alert settings',
      section: ALERTS,
      kind: 'page',
      status: 'changed',
      states: st([
        ['ask', 'Can be turned on'],
        ['on', 'On for this device'],
        ['blocked', 'Blocked in settings'],
        ['host', 'This host can’t send them'],
      ]),
      render: (p) => <Alerts {...p} />,
      why: 'It says what this device can really do on this host, shows the actual lock-screen wording, and lists what never sends an alert. Today the app promises chat alerts the server doesn’t send.',
      build: {
        all: 'Pick the state from three facts, in this order: can this host and build send, has the system allowed it, is this squad’s subscription on. Chat isn’t in the push filter (server/push.ts, needsAlert), so remove “and chat” from every string. Mute chat only hides chat notices in the inbox, across devices. Say that. Lock-screen bodies stay generic: no names, scores or venues. All bodies need the ten languages; the native sender still has English literals. No native test button until there is a delivery check. Self-hosted native never offers push.',
        web: 'browserAlerts.ts and the alerts part of Controls.tsx. “Host” here means no sender keys are configured. Send a test appears only once this browser is subscribed.',
      },
    },
    {
      id: 'alerts/ask',
      title: 'Asking for permission',
      section: ALERTS,
      kind: 'sheet',
      status: 'changed',
      states: st([
        ['yes', 'After your first yes'],
        ['waiting', 'While you wait to be let in'],
        ['system', 'The system’s own question'],
        ['declined', 'They said no'],
      ]),
      render: (p) => <Ask {...p} />,
      why: 'We ask straight after a yes, when “are the teams out?” is a real question, and show the exact alert you’d get. The system prompt only appears if you’ve already said you want it, because it can only be asked once.',
      build: {
        all: 'Show once per squad after the first saved “I’m in”, or once on the waiting screen. Never at launch. “Not now” is remembered and never asked again here. The grey dashed sheet marks where the system draws its own prompt. Build nothing there. After a refusal go back to where they were with the toast.',
        web: 'AfterReply.tsx and Waiting.tsx. requestPermission must run inside the click.',
      },
    },
    {
      id: 'alerts/test',
      title: 'Test or repair an alert',
      section: ALERTS,
      kind: 'page',
      status: 'changed',
      only: ['web'],
      states: st([
        ['ready', 'Ready to try'],
        ['sending', 'Sending'],
        ['sent', 'Sent, not proven'],
        ['here', 'It arrived'],
        ['repair', 'It didn’t arrive'],
      ]),
      render: (p) => <TestAlert {...p} />,
      why: '“Sent” isn’t “arrived”, so it asks. If nothing came, one button sets it up again and tests, with the usual causes above it in the order worth trying.',
      build: {
        web: 'browserAlerts.ts and Controls.tsx. Repair unsubscribes, subscribes again and sends a test in one press, replacing today’s “turn alerts off and on again”. Name the operating system’s own setting from the user agent. One test at a time, with the server’s limit shown as “try again in a minute”.',
        all: 'Browser only. Add to native when the service can confirm delivery.',
      },
    },
    {
      id: 'alerts/install',
      title: 'Alerts on an iPhone browser',
      section: ALERTS,
      kind: 'page',
      status: 'changed',
      only: ['web'],
      render: () => <Install />,
      why: 'An iPhone browser can’t send alerts until the site is on the Home Screen, so the steps come before the switch, not after it fails.',
      build: {
        web: 'InstallGuide.tsx. Show only on iOS browsers that aren’t running from the Home Screen. Warn that the installed copy may need linking again.',
      },
    },
    {
      id: 'support',
      title: 'Private support',
      section: ALERTS,
      kind: 'page',
      status: 'changed',
      states: st([
        ['new', 'First message'],
        ['thread', 'We replied'],
        ['unsure', 'It may not have sent'],
        ['solved', 'Sorted'],
        ['blocked', 'Private link found'],
      ]),
      render: (p) => <Support {...p} />,
      why: 'It reads like a conversation, with where it’s up to at the top and who can see it in one line. An uncertain send asks you to check first, so support doesn’t get it twice.',
      build: {
        all: 'Cloud only. 1,000 characters, last 50 messages, deleted after 90 quiet days. Status words: Waiting for us, We replied, Sorted. After a dropped send, re-read the thread before offering to send again. Refuse text that looks like an invite, recovery or device link and keep it in the box. Keep unsent text on the device.',
        web: 'The support view reached from Hosting.tsx and Controls.tsx. Facts sit in a side pane from 1000 px. Status changes are announced once.',
      },
    },
    {
      id: 'support/storage',
      title: 'Ask for more storage',
      section: ALERTS,
      kind: 'page',
      status: 'changed',
      render: () => <Storage />,
      why: 'The number that caused the warning comes with you, the message is already written, and it says plainly that results always save and asking costs nothing.',
      build: {
        all: 'Organiser, Cloud. Opened from the 80% warning in Squad storage. Prefill the message, editable, and attach the current figures server-side. Never imply an automatic increase or a purchase. Self-hosted organisers get host advice instead.',
        web: 'Hosting.tsx, storage panel.',
      },
    },
    {
      id: 'help',
      title: 'Help and privacy',
      section: ALERTS,
      kind: 'page',
      status: 'changed',
      states: st([
        ['cloud', 'Cloud'],
        ['self', 'Self-hosted'],
        ['guest', 'Not signed in'],
      ]),
      render: (p) => <Help {...p} />,
      why: 'The first thing it settles is who can help you: us, or the person who runs your server. Everything else is a short list.',
      build: {
        all: 'Choose the version from the server edition, not a setting. External pages open in the browser and say so. The self-hosted page never links to Cloud support or passes. The address shown is the current host.',
        web: 'Controls.tsx and Lobby.tsx. The guest version keeps the private support code flow.',
      },
    },
    {
      id: 'system/update',
      title: 'A new version is ready',
      section: ALERTS,
      kind: 'system',
      status: 'changed',
      only: ['web'],
      states: st([
        ['ready', 'Ready'],
        ['busy', 'Waiting for you to finish'],
      ]),
      render: (p) => <Update {...p} />,
      why: 'One line above the page, not a panel that pushes the match down. It waits if you’re halfway through a score.',
      build: {
        web: 'HostUpdate.tsx. One 52 px strip under the top bar. Hold the reload while a form is dirty or a write is in flight, then return to the same route and scroll position. Show it once per version. This loads the browser app only; it doesn’t update a self-hosted server.',
      },
    },
    {
      id: 'offline',
      title: 'No signal',
      section: ALERTS,
      kind: 'page',
      status: 'changed',
      states: st([
        ['saved', 'Opened with no signal'],
        ['lost', 'Lost it while inside'],
        ['draft', 'A score that hasn’t sent'],
        ['empty', 'Nothing saved'],
      ]),
      render: (p) => <Offline {...p} />,
      why: 'You need the court, the time and who’s coming, so that’s what’s there. The colour drains out of the court and the time it was saved is in the first line, so it can’t be mistaken for live.',
      build: {
        all: 'Read only, up to four upcoming matches for this squad. The saved time is always visible. No queued replies, draws, chat or scores. An unsent score uses the existing seven-day draft and is labelled as only on this device. Reconnecting brings the colour back over 400 ms. A lost action says what the saved value still is.',
        web: 'OfflineSchedule.tsx, offline.ts and scoreDraft.ts. Match the wording to native.',
      },
      motion: ['Lights down'],
    },
    {
      id: 'unavailable',
      title: 'You can’t open this',
      section: ALERTS,
      kind: 'page',
      status: 'changed',
      states: st([
        ['missing', 'Missing or private'],
        ['cancelled', 'A cancelled match'],
        ['removed', 'No longer in the squad'],
        ['invite', 'An old invite'],
        ['host', 'The server isn’t answering'],
      ]),
      render: (p) => <Unavailable {...p} />,
      why: 'Five different problems used to share one “Unavailable”. Each now says what happened, as far as we’re allowed to say, and gives the next step for that one.',
      build: {
        all: 'Unknown path and no permission must look identical, so the page never confirms that something exists. Only a member of the squad sees who cancelled and when. Removed is an access refusal, not a network failure. Old invites offer to message the sender through the share sheet; we don’t know who they are.',
        web: 'Club.tsx, Lobby.tsx and Routes.tsx. Return the right status code and move focus to the headline.',
      },
    },

    {
      id: 'pass',
      title: 'Your pass',
      section: PASS,
      kind: 'page',
      status: 'changed',
      states: st([
        ['free', 'Free month'],
        ['notyet', 'Free month over, passes not on sale'],
        ['looking', 'Looking it up'],
        ['active', 'Active'],
        ['ending', 'Cancelled, still covered'],
        ['ended', 'Ended'],
        ['elsewhere', 'Bought in another store'],
        ['self', 'Self-hosted squad'],
      ]),
      render: (p) => <Pass {...p} />,
      why: 'It leads with your own date, on a ticket with your name on it. What’s free either way sits beside what the pass pays for, so nobody has to work out whether the squad is about to stop.',
      build: {},
      motion: ['Drop in'],
    },
    {
      id: 'pass/buy',
      title: 'Subscribe monthly',
      section: PASS,
      kind: 'full',
      status: 'changed',
      only: ['ios', 'android'],
      states: st([
        ['offer', 'The offer'],
        ['noprice', 'No price from the store'],
        ['paused', 'Sales paused'],
      ]),
      render: (p) => <Buy {...p} />,
      why: 'One price, what it covers, when it renews and how to stop, before the button. The button names where you’re going next.',
      build: {},
    },
    {
      id: 'pass/store',
      title: 'Paying in the store',
      section: PASS,
      kind: 'system',
      status: 'changed',
      only: ['ios', 'android'],
      states: st([
        ['sheet', 'The store takes over'],
        ['checking', 'Checking'],
        ['done', 'You’re covered'],
        ['cancelled', 'They closed it'],
        ['waiting', 'Waiting for approval'],
        ['unsure', 'We can’t tell'],
      ]),
      render: (p) => <Store {...p} />,
      why: 'The store’s sheet is the store’s. We design the minute either side of it: never “covered” until our server agrees, and never “try again” when you might have paid.',
      build: {},
      motion: ['Drop in'],
    },
    {
      id: 'pass/link',
      title: 'Link a pass',
      section: PASS,
      kind: 'page',
      status: 'changed',
      states: st([
        ['pick', 'Choose the squad'],
        ['none', 'No other squad here'],
        ['confirm', 'Is this you?'],
        ['conflict', 'Already linked'],
        ['linked', 'Linked'],
      ]),
      render: (p) => <Link {...p} />,
      why: 'It asks the question people actually have, “where do you pay already?”, and shows both of you side by side before joining them.',
      build: {},
    },
    {
      id: 'pass/restore',
      title: 'Restore a pass',
      section: PASS,
      kind: 'page',
      status: 'changed',
      only: ['ios', 'android'],
      states: st([
        ['looking', 'Looking'],
        ['found', 'Found'],
        ['none', 'Nothing there'],
        ['other', 'Bought in the other store'],
      ]),
      render: (p) => <Restore {...p} />,
      why: 'Restoring always ends in a clear answer. Finding nothing suggests the two likely reasons instead of offering to sell you another.',
      build: {},
    },
    {
      id: 'pass/short',
      title: 'Short of four passes',
      section: PASS,
      kind: 'full',
      status: 'changed',
      states: st([
        ['three', 'You’re covered, someone isn’t'],
        ['you', 'You need one'],
        ['ready', 'All four ready'],
        ['left', 'The score’s waiting on Home'],
      ]),
      render: (p) => <Short {...p} />,
      why: 'Four balls, a count and never a name. Your score stays put, and you only see something to buy if you’re the one who can fix it.',
      build: {},
      motion: ['Drop in'],
    },
    {
      id: 'pass/web',
      title: 'Paying in the browser',
      section: PASS,
      kind: 'page',
      status: 'changed',
      only: ['web'],
      states: st([
        ['choose', 'How to pay'],
        ['card', 'The provider takes over'],
        ['cancelled', 'They closed it'],
        ['checking', 'Checking'],
        ['unsure', 'Check first'],
        ['done', 'You’re covered'],
        ['paused', 'Sales paused'],
        ['down', 'Payment page won’t load'],
      ]),
      render: (p) => <WebPass {...p} />,
      why: 'The renewal sits next to the price, and every way the payment can end has its own page. Today cancelling looks the same as never starting.',
      build: {},
    },

    {
      id: 'system/unsure',
      title: 'Did that go through?',
      section: ANY,
      kind: 'system',
      status: 'changed',
      states: st([
        ['unknown', 'We don’t know if it sent'],
        ['changed', 'Someone changed it first'],
        ['drawn', 'The draw’s already done'],
        ['saved', 'Saved, page still catching up'],
      ]),
      render: (p) => <Unsure {...p} />,
      why: 'Four different problems, four different answers. Not knowing says check. A clash shows both versions. A draw that’s already happened is replayed, never repeated.',
      build: {
        all: 'Scope the message to the action that failed. Never re-send a draw, score, booking, message or payment without reading the item first. Keep the person’s text or score. A clash shows the accepted value beside theirs and needs a deliberate choice. If fields don’t overlap offer both.',
        web: 'Club.tsx and api.ts.',
      },
    },
    {
      id: 'system/feedback',
      title: 'Toast, undo and leaving',
      section: ANY,
      kind: 'system',
      status: 'changed',
      states: st([
        ['saved', 'It worked'],
        ['undo', 'Undo'],
        ['failed', 'It didn’t'],
        ['leave', 'Leaving with changes'],
        ['kept', 'Kept as a draft'],
      ]),
      render: (p) => <Feedback {...p} />,
      why: 'Toasts sit above the tab bar where your thumb already is, and never cover the title. “Undo” only appears where it really undoes. A failure says what the saved value still is.',
      build: {
        all: 'One toast at a time, 4 seconds, 8 with a button, paused while focused. Announce once. Never the only place an error is shown. Undo a reply by sending the earlier one, and only while the line-up isn’t locked: once it is, a change voids predictions and needs a confirmation instead. Ask before leaving only if something changed and can’t be kept.',
        web: 'ui.tsx and Decision.tsx. Undo reachable by keyboard; Escape keeps you editing.',
      },
      motion: ['Toast'],
    },
    {
      id: 'system/version',
      title: 'This server won’t work here',
      section: ANY,
      kind: 'page',
      status: 'changed',
      only: ['ios', 'android'],
      states: st([
        ['old', 'Server too old'],
        ['app', 'App too old'],
        ['unknown', 'Not one of ours'],
      ]),
      render: (p) => <Version {...p} />,
      why: 'Says which side is out of date and who can fix it. Today a system alert says “Update this server” to someone who can’t.',
      build: {
        all: 'Split the version check into server older, app older and not recognised. Players get a note to send to the host. Never suggest touching the database. The current squad stays selected until a new server passes.',
      },
    },
    {
      id: 'system/loading',
      title: 'Opening the app',
      section: ANY,
      kind: 'system',
      status: 'changed',
      render: () => <Loading />,
      why: 'The court is there from the first frame and people drop onto it when they load. Nothing on screen suggests an empty squad.',
      build: {
        all: 'Use the last known squad name and colour. Show bones only after 200 ms, and saved data instead of bones when there is any. No shimmer with reduced motion. Same sizes as the real content, so nothing jumps.',
        web: 'Root.tsx. aria-busy on the region, one status message.',
      },
      motion: ['Drop in'],
    },
    {
      id: 'system/trouble',
      title: 'Slow, broken, not yours',
      section: ANY,
      kind: 'system',
      status: 'changed',
      states: st([
        ['slow', 'Slow connection'],
        ['error', 'Server error'],
        ['denied', 'Not allowed'],
        ['search', 'Nothing found'],
        ['out', 'Signed out'],
      ]),
      render: (p) => <Trouble {...p} />,
      why: 'Shared pages for every section to point to, so the same problem always looks and reads the same.',
      build: {
        all: 'Slow shows after 4 seconds and keeps what’s on screen. Error is for 5xx only. Not allowed names the role, never the rule. Nothing found names the filters that are on and clears them. Signed out never says the profile is gone.',
        web: 'ui.tsx. Move focus to the headline when a page replaces the content.',
      },
    },
  ],
  journeys: [
    {
      id: 'sys-inbox',
      title: 'From the bell to the next thing',
      who: 'Maya',
      goal: 'Clear what needs her in under a minute',
      steps: [
        { screen: 'home', state: 'five', does: 'Sees a 2 on the bell and opens it' },
        { screen: 'inbox', state: 'new', does: 'Reads one ticket for Thursday and lets Indi in' },
        { screen: 'draw/rest', does: 'Presses “Pick who sits out” and goes straight to the draw' },
        { screen: 'inbox', state: 'quiet', does: 'Comes back to nothing waiting' },
      ],
      edges: [
        {
          when: 'The match was cancelled since',
          screen: 'inbox',
          state: 'gone',
          then: 'A toast says so and she stays in the inbox',
        },
        {
          when: 'A brand-new squad',
          screen: 'inbox',
          state: 'empty',
          then: 'It points at finding a night',
        },
        {
          when: 'Finn drew the teams first',
          screen: 'system/unsure',
          state: 'drawn',
          then: 'She watches the same draw. It isn’t run again',
        },
      ],
    },
    {
      id: 'sys-alerts',
      title: 'Turning on alerts',
      who: 'Finn',
      goal: 'Hear when the teams are out',
      steps: [
        { screen: 'home', state: 'open', does: 'Says he’s in' },
        { screen: 'alerts/ask', state: 'yes', does: 'Reads the alert he’d get and presses “Tell me”' },
        { screen: 'alerts/ask', state: 'system', does: 'Answers the phone’s own question' },
        { screen: 'alerts', state: 'on', does: 'Sees it’s on for this squad, on this phone' },
      ],
      edges: [
        {
          when: 'He says no',
          screen: 'alerts/ask',
          state: 'declined',
          then: 'He carries on. We don’t ask again here',
        },
        {
          when: 'It’s blocked in settings',
          screen: 'alerts',
          state: 'blocked',
          then: 'One button opens the right settings page',
        },
        {
          when: 'The squad is self-hosted and he’s in the app',
          screen: 'alerts',
          state: 'host',
          then: 'It says why, and hands him to his browser',
        },
        {
          when: 'He’s using an iPhone browser',
          screen: 'alerts/install',
          then: 'Home Screen first, then alerts',
        },
      ],
    },
    {
      id: 'sys-test',
      title: 'The alert that never came',
      who: 'Zoe',
      goal: 'Find out why her laptop is quiet',
      steps: [
        { screen: 'alerts', state: 'on', does: 'Presses “Send a test”' },
        { screen: 'alerts/test', state: 'sent', does: 'Nothing appears, so she says so' },
        { screen: 'alerts/test', state: 'repair', does: 'Checks Do Not Disturb, then sets it up again' },
        { screen: 'alerts/test', state: 'here', does: 'It arrives' },
      ],
      edges: [{ when: 'Still nothing', screen: 'support', state: 'new', then: 'She writes to support' }],
    },
    {
      id: 'sys-support',
      title: 'Getting help in private',
      who: 'Maya',
      goal: 'Get her iPad showing Thursday',
      steps: [
        { screen: 'help', state: 'cloud', does: 'Opens Help and presses “Write to support”' },
        { screen: 'support', state: 'new', does: 'Says what’s wrong' },
        { screen: 'support', state: 'thread', does: 'Reads the reply next morning' },
        { screen: 'support', state: 'solved', does: 'It’s marked sorted' },
      ],
      edges: [
        {
          when: 'The message may not have sent',
          screen: 'support',
          state: 'unsure',
          then: 'Checking comes before sending again',
        },
        {
          when: 'She pastes an invite link',
          screen: 'support',
          state: 'blocked',
          then: 'It asks her to take it out and keeps the rest',
        },
        {
          when: 'The squad is self-hosted',
          screen: 'help',
          state: 'self',
          then: 'It sends her to the host instead',
        },
        {
          when: 'Storage is nearly full',
          screen: 'support/storage',
          then: 'The figures and the message are ready to send',
        },
      ],
    },
    {
      id: 'sys-offline',
      title: 'No signal at the court',
      who: 'Jay',
      goal: 'Find Court 2, then get the score in',
      steps: [
        {
          screen: 'offline',
          state: 'saved',
          does: 'Opens the app in the car park and reads the court and time',
        },
        { screen: 'score/add', state: 'done', does: 'Types the score after the match' },
        { screen: 'offline', state: 'draft', does: 'It’s kept on his phone, marked not sent' },
        { screen: 'score/sent', does: 'Sends it from home' },
      ],
      edges: [
        {
          when: 'He’s never opened the match',
          screen: 'offline',
          state: 'empty',
          then: 'It says nothing’s saved, not that nothing’s booked',
        },
        {
          when: 'It drops while he’s inside',
          screen: 'offline',
          state: 'lost',
          then: 'The page stays, drained of colour, with the time it’s from',
        },
        {
          when: 'It drops halfway through sending',
          screen: 'system/unsure',
          state: 'unknown',
          then: 'He checks the match before sending again',
        },
      ],
    },
    {
      id: 'pass-free',
      title: 'The free month, start to finish',
      who: 'Maya',
      goal: 'Know where she stands before it matters',
      steps: [
        { screen: 'account', does: 'Opens her pass from Account' },
        { screen: 'pass', state: 'free', does: 'Sees 18 January and turns on the reminder' },
        {
          screen: 'pass',
          state: 'notyet',
          does: 'If passes aren’t on sale by then, it says scores still save',
        },
      ],
      edges: [
        {
          when: 'It’s still loading',
          screen: 'pass',
          state: 'looking',
          then: 'The page holds its shape and offers nothing to buy',
        },
        { when: 'The squad is self-hosted', screen: 'pass', state: 'self', then: 'Nothing to pay' },
      ],
    },
    {
      id: 'pass-buy',
      title: 'One short, at the court',
      who: 'Maya',
      goal: 'Get the score in',
      steps: [
        { screen: 'score/add', state: 'done', does: 'Finishes the score' },
        { screen: 'pass/short', state: 'you', does: 'Sees two of four ready and that she’s not' },
        { screen: 'pass/buy', state: 'offer', does: 'Reads the price and when it renews' },
        { screen: 'pass/store', state: 'sheet', does: 'Confirms in the store’s own sheet' },
        { screen: 'pass/store', state: 'done', does: 'Goes back to the score' },
        { screen: 'pass/short', state: 'ready', does: 'Sends it once all four are ready' },
      ],
      edges: [
        {
          when: 'She closes the store',
          screen: 'pass/store',
          state: 'cancelled',
          then: 'Nothing charged, score still there',
        },
        {
          when: 'A parent has to approve it',
          screen: 'pass/store',
          state: 'waiting',
          then: 'It waits and says she’s not covered yet',
        },
        {
          when: 'We lose contact',
          screen: 'pass/store',
          state: 'unsure',
          then: 'Check first. No buy button',
        },
        {
          when: 'The store gives no price',
          screen: 'pass/buy',
          state: 'noprice',
          then: 'No price, no button',
        },
        {
          when: 'Sales are paused',
          screen: 'pass/buy',
          state: 'paused',
          then: 'Existing passes still work',
        },
        {
          when: 'She’s covered but someone isn’t',
          screen: 'pass/short',
          state: 'three',
          then: 'A count, no name, nothing to buy',
        },
        {
          when: 'She leaves it',
          screen: 'pass/short',
          state: 'left',
          then: 'Home keeps the unsent score with its date',
        },
      ],
    },
    {
      id: 'pass-web',
      title: 'Paying in the browser',
      who: 'Zoe',
      goal: 'Pay once and know it worked',
      steps: [
        { screen: 'pass', state: 'ended', does: 'Opens the monthly pass' },
        { screen: 'pass/web', state: 'choose', does: 'Chooses card' },
        { screen: 'pass/web', state: 'card', does: 'Pays on the provider’s form' },
        { screen: 'pass/web', state: 'checking', does: 'Waits a moment' },
        { screen: 'pass/web', state: 'done', does: 'Covered until 18 February' },
      ],
      edges: [
        {
          when: 'She closes it',
          screen: 'pass/web',
          state: 'cancelled',
          then: 'It says nothing was charged',
        },
        {
          when: 'The tab closes halfway',
          screen: 'pass/web',
          state: 'unsure',
          then: 'Check my payment comes before paying again',
        },
        {
          when: 'The payment page won’t load',
          screen: 'pass/web',
          state: 'down',
          then: 'Nothing charged, try again',
        },
      ],
    },
    {
      id: 'pass-link',
      title: 'One pass, two squads',
      who: 'Maya',
      goal: 'Not pay twice',
      steps: [
        { screen: 'pass', state: 'active', does: 'Sees Lunch Smashers isn’t linked' },
        { screen: 'pass/link', state: 'pick', does: 'Chooses where she already pays' },
        { screen: 'pass/link', state: 'confirm', does: 'Checks both are her' },
        { screen: 'pass/link', state: 'linked', does: 'Both squads are covered' },
      ],
      edges: [
        {
          when: 'The other squad isn’t on this device',
          screen: 'pass/link',
          state: 'none',
          then: 'Open that squad first',
        },
        {
          when: 'The pass covers someone else here',
          screen: 'pass/link',
          state: 'conflict',
          then: 'Nothing changes. Support can help',
        },
        { when: 'New phone', screen: 'pass/restore', state: 'found', then: 'Her pass comes back' },
        {
          when: 'She paid with another account',
          screen: 'pass/restore',
          state: 'none',
          then: 'It suggests where to look before showing a price',
        },
      ],
    },
  ],
} satisfies Section
