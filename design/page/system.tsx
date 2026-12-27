import { ACCESS } from '../rules/access'
import { MARK, UNDER } from '../rules/glass'
import { LIMITS, NICK } from '../rules/limits'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  AppContext,
  Btn,
  Coin,
  Coins,
  Composer,
  Court,
  Field,
  Form,
  Group,
  IconBtn,
  Medal,
  Meter,
  Note,
  NIGHT_TURF,
  Page,
  Panel,
  SideTabs,
  Reply,
  Row,
  Rows,
  seats,
  Seg as KSeg,
  Select,
  Sets,
  Stat,
  Switch,
  Tag,
  Talk,
  Text,
  Ticket,
  Tick,
  Toast,
  Alert,
  Sheet,
  Tabs,
  type Platform,
} from '../src/kit'
import { NIGHT, PEOPLE } from '../src/data'
import {
  Bell,
  CalendarPlus,
  Check,
  Flame,
  Lock,
  MessageCircle,
  Settings,
  Share2,
  Trash2,
  WifiOff,
} from 'lucide-react'
import { COLOUR, MOMENT, ROLE, RADIUS, SPACE, TYPE, hex, ratio } from '../tokens/source.mjs'
import { ICONS } from './icons'
import { Langs, Seg } from './main'

const P: [Platform, string][] = [
  ['ios', 'iOS'],
  ['android', 'Android'],
  ['web', 'Web'],
]
const Box = ({
  sky = 'page',
  children,
  p = 'ios',
  t = 'day',
  h,
  s = 'phone',
}: {
  sky?: any
  children: ReactNode
  p?: Platform
  t?: 'day' | 'night'
  h?: number
  s?: any
}) => (
  <div className="kitbox" style={{ height: h }}>
    <AppContext.Provider
      value={{ p, s, t, still: true, lang: 'en', ts: 1, go() {}, back() {}, play: 0 } as any}
    >
      <div className="app" data-p={p} data-s={s} data-t={t} data-sky={sky} data-still="">
        <div className="body" style={{ gap: 14 }}>
          {children}
        </div>
      </div>
    </AppContext.Provider>
  </div>
)
const Full = ({
  children,
  p,
  t,
  h = 420,
  ts = 1,
}: {
  children: ReactNode
  p: Platform
  t: any
  h?: number
  ts?: number
}) => (
  <div style={{ height: h, borderRadius: 28, overflow: 'hidden', position: 'relative' }}>
    <AppContext.Provider
      value={{ p, s: 'phone', t, still: true, lang: 'en', ts, go() {}, back() {}, play: 0 } as any}
    >
      {children}
    </AppContext.Provider>
  </div>
)
const Part = ({
  name,
  say,
  code,
  children,
}: {
  name: string
  say: string
  code: string
  children: ReactNode
}) => (
  <article className="v-col g8">
    <h3 className="v-h3">{name}</h3>
    {children}
    <p className="v-small">{say}</p>
    <p className="v-small v-q">{code}</p>
  </article>
)
/** A page that scrolls itself slowly, so the glass is always doing its job. Touch it and it’s yours. */
function Sliding({
  p,
  t,
  name,
  sky,
  ts = 1,
  side,
}: {
  p: Platform
  t: 'day' | 'night'
  name: string
  sky: any
  ts?: number
  /** A phone on its side. */
  side?: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>('.scroll')
    if (!el) return
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTop = calm ? 120 : 0
    if (calm) return
    let id = 0,
      began = 0
    const step = (now: number) => {
      began ||= now
      const far = Math.min(320, el.scrollHeight - el.clientHeight)
      el.scrollTop = (far * (1 - Math.cos((now - began) / 1900))) / 2
      id = requestAnimationFrame(step)
    }
    const stop = () => cancelAnimationFrame(id),
      seen = new IntersectionObserver(([e]) => {
        stop()
        if (e?.isIntersecting) id = requestAnimationFrame(step)
      })
    seen.observe(el)
    const yours = () => {
      seen.disconnect()
      stop()
    }
    for (const e of ['pointerdown', 'wheel', 'touchstart'])
      el.addEventListener(e, yours, { passive: true })
    return yours
  }, [])
  const page = (
    <Page
      nav={!side}
      sky={sky}
      tab="matches"
      squad
      actions={<IconBtn icon={Bell} label="Inbox" count={2} />}
    >
      <h2 className="scene">Three in. One more.</h2>
      <Ticket
        colour="orange"
        day="Thu 7 Jan"
        time="19:00"
        note="Riverside Padel, Court 2"
        who={['finn', 'jay', 'zoe']}
      />
      <Panel tone="violet">
        <Stat label="Your rank" value="2nd" />
      </Panel>
      <Panel tone="lime">
        <Stat label="Your streak" value="7" unit="wins" />
      </Panel>
      <Panel tone="pink">
        <Stat label="Your partner" value="11" unit="wins together" />
      </Panel>
      <Panel>
        <Stat label="Your month" value="Dec" />
      </Panel>
    </Page>
  )
  return (
    <div ref={box}>
      <b>{name}</b>
      <Full p={p} t={t} ts={ts} h={side ? 390 : 440}>
        {side ? (
          <div className="v-side" style={{ display: 'flex', height: '100%' }}>
            <SideTabs tab="matches" />
            <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>{page}</div>
          </div>
        ) : (
          page
        )}
      </Full>
    </div>
  )
}
const col = (v: string) => (v.startsWith('(') ? '' : hex(v))
export function System() {
  const [p, setP] = useState<Platform>('ios'),
    [t, setT] = useState<'day' | 'night'>('day'),
    [glass, setGlass] = useState('full'),
    [big, setBig] = useState('1'),
    b = { p, t }
  return (
    <>
      <section className="v-sec lime">
        <div className="v-col g28">
          <h1 className="v-h">One court. Five rules.</h1>
          <p className="v-lead">
            The website’s system, grown up for apps. Same colours, type, court and voice. New here: what
            colour means, what happens at night, and the parts each platform draws its own way.
          </p>
        </div>
      </section>
      <section className="v-sec page v-col" style={{ gap: 80 }}>
        <div className="v-3">
          {[
            [
              'One court, one night',
              'The four people on the court are the interface. They keep their corners from the reply to the replay.',
            ],
            [
              'Colour says where you’re up to',
              'Finding a night is orange. Four in is lilac. A win is lime. You know the state before you’ve read a word.',
            ],
            [
              'Numbers are the stars',
              'One big number a screen, in Anton. Everything else sits down and lets it speak.',
            ],
            [
              'It moves like a ball',
              'It drops, bounces once and settles. Nothing fades in, nothing floats.',
            ],
            [
              'Your mates wrote it',
              'Short and dry. One joke a screen, never on a button, never when something’s gone wrong.',
            ],
          ].map(([h, x]) => (
            <div key={h} className="v-col g8">
              <h3 className="v-h3">{h}</h3>
              <p>{x}</p>
            </div>
          ))}
        </div>

        <div className="v-col g28">
          <h2 className="v-h2">The colour of the moment</h2>
          <p className="v-lead">
            By day the sky takes the colour. By night the sky goes dark, and the court and headline keep
            it. Reveals and results keep the full colour in both.
          </p>
          <div className="v-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
            {MOMENT.map(([id, when, sky, tone, day, nt]: any) => (
              <div key={id} className="v-col g8">
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    borderRadius: 20,
                    overflow: 'hidden',
                    height: 170,
                    boxShadow: 'inset 0 0 0 1.5px rgba(12,18,64,.14)',
                  }}
                >
                  {[
                    [hex(sky), ['court', 'draw'].includes(id) ? '#f5f6ff' : '#0c1240', day],
                    [hex('night'), hex(tone), nt],
                  ].map(([bg, ink, turf], i) => (
                    <div
                      key={i}
                      style={{
                        background: bg,
                        color: ink,
                        padding: 14,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        overflow: 'hidden',
                      }}
                    >
                      <span style={{ font: '400 26px/1 Anton' }}>{i ? 'NIGHT' : 'DAY'}</span>
                      {turf && (
                        <img
                          src={`assets/court/side-${turf}-${i ? 'night' : 'day'}.webp`}
                          alt=""
                          style={{ width: '128%', marginLeft: '-14%' }}
                        />
                      )}
                    </div>
                  ))}
                </div>
                <b>{when}</b>
                <span className="v-small v-q">
                  {sky} by day, headline {tone} by night
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="v-col g28">
          <h2 className="v-h2">What each colour is for</h2>
          <div className="v-scroll">
            <table className="v-table">
              <thead>
                <tr>
                  <th style={{ position: 'static' }}>Role</th>
                  <th style={{ position: 'static' }}>Plain page, day</th>
                  <th style={{ position: 'static' }}>Coloured page, day</th>
                  <th style={{ position: 'static' }}>Night</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(ROLE).map(([k, v]: any) => (
                  <tr key={k}>
                    <td>
                      <b>{k}</b>
                    </td>
                    {v.map((x: string, i: number) => (
                      <td key={i}>
                        <span style={{ display: 'inline-flex', gap: 10, alignItems: 'center' }}>
                          <i
                            style={{
                              width: 34,
                              height: 24,
                              borderRadius: 7,
                              background:
                                col(x) ||
                                'linear-gradient(#d8ff3e 0 0) 0/33% no-repeat, linear-gradient(#cabaff 0 0) 50%/34% no-repeat, #ff9ccb',
                              boxShadow: 'inset 0 0 0 1px rgba(12,18,64,.25)',
                            }}
                          />
                          {x === '(moment)' ? (
                            'the moment’s colour'
                          ) : (
                            <span>
                              {x} {COLOUR[x as keyof typeof COLOUR]}
                            </span>
                          )}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="v-2">
            <p>
              <b>Lime</b> is the ball: the thing to press, the thing that’s on, and winning.{' '}
              <b>Orange-red</b> is losing. Neither ever means the other, and neither is ever text on a
              pale page. A win always says W and a loss L as well.
            </p>
            <p>
              Every text pair here was calculated: body text is at least 4.5 to 1 and outlines that
              matter at least 3 to 1. The tightest is quiet text on violet,{' '}
              {ratio('#d9dcf7', 'violet').toFixed(1)} to 1. Night text on green is{' '}
              {ratio('night', 'green').toFixed(1)}, and chalk on green is banned at{' '}
              {ratio('chalk', 'green').toFixed(1)}.
            </p>
          </div>
        </div>

        <div className="v-col g28">
          <h2 className="v-h2">Type</h2>
          <div className="v-col" style={{ gap: 26 }}>
            {TYPE.map(([name, fam, [a, m, w], line, wt, use]: any) => (
              <div
                key={name}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0,1fr) minmax(170px,260px)',
                  gap: 24,
                  alignItems: 'end',
                  borderBottom: '1px solid #c9d0ee',
                  paddingBottom: 18,
                }}
              >
                <span
                  style={{
                    font: `${wt} ${Math.min(a, innerWidth / 6)}px/${line} ${fam === 'Anton' ? 'Anton' : "'DM Sans'"}`,
                    textTransform: fam === 'Anton' ? 'uppercase' : 'none',
                  }}
                >
                  {
                    {
                      Shout: 'You won.',
                      Scene: 'Three in. One more.',
                      Title: 'Thursday 7 Jan',
                      Score: '6–4',
                      Figure: '63.6%',
                      Lead: 'Riverside Padel, Court 2, at seven.',
                      Heading: 'You against this lot',
                      Body: 'It counts once you all agree, or at 09:12 tomorrow.',
                      Button: 'I’m in',
                      Small: 'Said yes on Sunday',
                      Tiny: '19:04',
                    }[name as string]
                  }
                </span>
                <span className="v-small">
                  <b>{name}</b>, {fam} {wt}
                  <br />
                  {a === w ? a : `${a}, ${m} on tablet, ${w} on desktop`}, line {line}
                  <br />
                  <span className="v-q">{use}</span>
                </span>
              </div>
            ))}
          </div>
          <p className="v-lead">
            DM Sans grows with the reader’s text size, up to 200%. Anton stops at 130%, because it starts
            large. Anton takes a looser line, 1.16, in languages with accents on capitals. iOS: scale
            from <code>.largeTitle</code> and <code>.body</code>. Android: <code>sp</code>, with a cap on
            Anton. Web: <code>rem</code>.
          </p>
        </div>

        <Langs />
        <div className="v-2">
          <div className="v-col">
            <h2 className="v-h2">Space</h2>
            <div className="v-row" style={{ alignItems: 'flex-end' }}>
              {SPACE.map((s: number) => (
                <div key={s} style={{ textAlign: 'center' }}>
                  <i
                    style={{
                      display: 'block',
                      width: s,
                      height: s,
                      background: '#2148f5',
                      borderRadius: 3,
                    }}
                  />
                  <b className="v-small">{s}</b>
                </div>
              ))}
            </div>
            <p>
              Page edges are 16 on phones, 24 on tablets, 28 on desktop. 14 between things on a page, 72
              between ideas.
            </p>
          </div>
          <div className="v-col">
            <h2 className="v-h2">Corners</h2>
            <div className="v-row">
              {Object.entries(RADIUS).map(([k, v]: any) => (
                <div key={k}>
                  <i
                    style={{
                      display: 'block',
                      width: 84,
                      height: 64,
                      background: '#0c1240',
                      borderRadius: v,
                    }}
                  />
                  <b className="v-small">
                    {k} {v}
                  </b>
                </div>
              ))}
            </div>
            <p>Rounder as things get bigger. No shadows on panels and no outlines round cards.</p>
          </div>
        </div>

        <div className="v-col g28">
          <h2 className="v-h2">Three widths, three layouts</h2>
          <div className="v-3">
            {[
              [
                'Phone',
                'Under 600 points',
                'One column. Tabs at the bottom, one main button docked above them. Landscape phones move the tabs to the side.',
              ],
              [
                'Tablet',
                '600 to 1,099 points',
                'Two columns. The tabs become a bar at the top on iPad and web, or a rail at the side on Android. Match and chat sit together.',
              ],
              [
                'Wide',
                '1,100 points and up',
                'The list stays and what you picked opens beside it. Desktop web has a sidebar with your squads. Sheets become side panels or small windows.',
              ],
            ].map(([h, w, x]) => (
              <div key={h} className="v-col g8">
                <h3 className="v-h3">{h}</h3>
                <b>{w}</b>
                <p>{x}</p>
              </div>
            ))}
          </div>
          <p>
            Widths are measured on the window, not the device, so Split View, Stage Manager, folded
            phones and a narrow browser all get the right one. Tap targets: 44 points on iOS and web, 48
            on Android.
          </p>
        </div>
      </section>

      <div className="v-bar">
        <b>Parts</b>
        <Seg label="Platform" v={p} set={setP} items={P} />
        <Seg
          label="Theme"
          v={t}
          set={setT}
          items={[
            ['day', 'Day'],
            ['night', 'Night'],
          ]}
        />
      </div>
      <section className="v-sec page">
        <div
          className="v-3"
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 380px), 1fr))', gap: 48 }}
        >
          <Part
            name="The court"
            say="The main picture on Home, the match, both draws and every result. Four seats, always in the same corners. An empty seat is a dashed ring."
            code="Pre-rendered from the website’s own 3D court: 7 colours, day and night, 5 angles, as WebP, with a map of where feet land. No 3D engine in the apps."
          >
            <Box {...b} sky="lilac">
              <Court
                view="side"
                turf="blue"
                people={seats([...NIGHT.teams[0], NIGHT.teams[1][0], null])}
              />
            </Box>
          </Part>
          <Part
            name="Buttons"
            say="One filled button a screen. The rest are quiet. A button that isn’t ready can still be pressed, and tells you what’s missing."
            code="iOS ButtonStyle. Android a wrapper on Button and TextButton. Web button. Fill go, words onGo."
          >
            <Box {...b}>
              <Btn>I’m in</Btn>
              <Btn soft icon={Share2}>
                Send the proof
              </Btn>
              <div className="grid2">
                <Btn notReady>Add the score</Btn>
                <Btn busy>Sending</Btn>
              </div>
              <Btn danger icon={Trash2}>
                Delete the squad
              </Btn>
              <Text>See the full record</Text>
            </Box>
          </Part>
          <Part
            name="Reply"
            say="The most pressed thing in the app. Your answer fills in and stays loud. The other stays one press away."
            code="Two real buttons with a pressed state, not a menu."
          >
            <Box {...b} sky="lilac">
              <Reply value="yes" />
            </Box>
          </Part>
          <Part
            name="People"
            say="A photo or an initial in a round coin, ringed in their colour, always with a name nearby. A mark shows their answer: tick, cross or dots."
            code="Colour comes from the person, never from their rank. Sizes 26 to 96."
          >
            <Box {...b}>
              <div className="row" style={{ gap: 14 }}>
                <Coin who="maya" size={72} />
                <Coin who="finn" size={56} mark="yes" />
                <Coin who="ruby" size={56} mark="no" />
                <Coin who="nico" size={56} mark="wait" />
              </div>
              <div className="row">
                <Coins who={['maya', 'jay', 'liv', 'zoe']} />
                <Coin ghost size={40} />
              </div>
            </Box>
          </Part>
          <Part
            name="Score"
            say="Each set in its own cell. The winner’s cell is lime. Works the same on a card, in a list and in a shared picture."
            code="Read out as “Maya and Finn won, 6–4, 3–6, 7–5”."
          >
            <Box {...b} sky="lime">
              <Panel>
                <Sets teams={NIGHT.teams as any} sets={NIGHT.sets as any} />
              </Panel>
            </Box>
          </Part>
          <Part
            name="Numbers"
            say="A label, a number, and what it means. Two coloured ones on show at most."
            code="Panel with tone. Counts roll up only after a result."
          >
            <Box {...b} sky="lilac">
              <div className="grid2">
                <Panel tone="lime">
                  <Stat label="Your streak" value="7" unit="wins" note="Your best yet" />
                </Panel>
                <Panel tone="violet">
                  <Stat label="Your rank" value="2nd" unit="of 8" note="0.3 points behind Jay" />
                </Panel>
              </div>
              <Panel>
                <div className="row">
                  <Coin who="jay" />
                  <b className="grow">Jay</b>
                  <Form of="jay" />
                </div>
                <Meter value={55} />
              </Panel>
            </Box>
          </Part>
          <Part
            name="Tickets"
            say="A match in a list. Its colour is where it’s up to, and it says so in words too."
            code="The whole ticket is one button."
          >
            <Box {...b} sky="chalk">
              <Ticket
                colour="lilac"
                day="Thu 7 Jan"
                time="19:00"
                note="Riverside Padel, Court 2"
                tag="One more"
                who={['finn', 'jay', 'zoe']}
              />
              <Ticket
                colour="lime"
                day="Mon 14 Dec"
                note="6–3 4–6 7–5"
                tag="You won"
                who={['maya', 'ruby']}
              />
            </Box>
          </Part>
          <Part
            name="Rows"
            say="Settings, people, history. Plain, flat and easy to scan. Colour stays out of it."
            code="iOS List row. Android ListItem. Web list of links or buttons."
          >
            <Box {...b}>
              <Rows>
                <Row icon={Bell} title="Alerts" note="On for this phone" chev />
                <Row
                  lead={<Coin who="zoe" />}
                  title="Zoe"
                  note="Said yes on Sunday"
                  end={<Tag tone="lime">In</Tag>}
                />
                <Row icon={Settings} title="Big screens" end={<Switch on label="Big screens" />} />
              </Rows>
            </Box>
          </Part>
          <Part
            name="Forms"
            say="A label above, help below, and the problem in the same place as the help. What you typed is never lost."
            code="44 or 48 tall, a 3 to 1 edge, focus in night and lime."
          >
            <Box {...b}>
              <Field label="Court name" value="Alba" help="What they shout. Six letters, tops." />
              <Field
                label="Squad name"
                value="The Thursday Club"
                err="Someone’s already using that one."
              />
              <Select label="Home court" value="Riverside Padel" />
            </Box>
          </Part>
          <Part
            name="Switching views"
            say="Up to four choices about the same thing. More than that is a list."
            code="iOS segmented look. Android and web keep the same shape."
          >
            <Box {...b} sky="lilac">
              <KSeg items={['Court', 'Chat', 'Details']} value="Court" />
              <KSeg items={['Everyone', 'Since March', 'December']} value="December" fit />
            </Box>
          </Part>
          <Part
            name="Chat"
            say="Yours is lime and on the right. Reactions sit on the bubble, and a press shows who."
            code="The box stays above the keyboard. 300 characters, counted from 260."
          >
            <Box {...b} sky="lilac">
              <div className="panel flush" style={{ overflow: 'hidden' }}>
                <Talk
                  msgs={
                    [
                      { by: 'zoe', text: 'I’m in. New racket.' },
                      { by: 'jay', text: 'Another one?', reacts: ['😂 3'] },
                      { by: 'maya', text: 'I’m on the left.' },
                    ] as any
                  }
                />
                <Composer />
              </div>
            </Box>
          </Part>
          <Part
            name="Badges"
            say="Solid and struck like coins. Shape is the family. A locked one shows how far off it is."
            code="Six shapes. 70 badges exist today."
          >
            <Box {...b} sky="lilac">
              <div className="row" style={{ gap: 12 }}>
                <Medal shape="coin" text="8" colour="#d8ff3e" />
                <Medal shape="shield" icon={Flame} colour="#ff9ccb" />
                <Medal shape="coin" icon={Lock} locked />
              </div>
            </Box>
          </Part>
          <Part
            name="Notes and messages"
            say="A note stays on the page. A toast goes, and never covers the main button. Anything serious is a note."
            code="Toast: 4 seconds, 8 with an action, read out politely."
          >
            <Box {...b}>
              <Note icon={WifiOff}>You’re offline. This is Thursday’s plan from 18:20.</Note>
              <Note tone="err" icon={WifiOff}>
                That didn’t send. Your message is still here.
              </Note>
              <Toast act="Undo">You’re in for Thursday.</Toast>
            </Box>
          </Part>
          <Part
            name="Asking first"
            say="Only for things you can’t undo. The button says exactly what will happen."
            code="iOS alert or confirmationDialog. Android AlertDialog. Web dialog element, focus on the safe choice."
          >
            <Full {...b}>
              <Page
                sky="page"
                bar={false}
                over={
                  <Alert
                    title="Lock these four?"
                    acts={
                      <>
                        <Btn soft>Not yet</Btn>
                        <Btn>Lock four places</Btn>
                      </>
                    }
                  >
                    Everyone sees who’s playing. It can’t be drawn again.
                  </Alert>
                }
              >
                <span />
              </Page>
            </Full>
          </Part>
          <Part
            name="Sheets"
            say="For a small job that comes back to where you were. Half height first, full when it needs it."
            code="iOS detents. Android ModalBottomSheet. On wide screens a side panel."
          >
            <Full {...b}>
              <Page
                sky="page"
                bar={false}
                over={
                  <Sheet title="Share the teams" foot={<Btn icon={Share2}>Choose where</Btn>}>
                    <Rows bare>
                      <Row icon={MessageCircle} title="As a message" end={<Tick on round />} />
                      <Row icon={CalendarPlus} title="As a picture" end={<Tick round />} />
                    </Rows>
                  </Sheet>
                }
              >
                <span />
              </Page>
            </Full>
          </Part>
        </div>
      </section>

      <section className="v-sec orange">
        <div className="v-col g28">
          <h2 className="v-h2">Chalk</h2>
          <p className="v-lead">
            Anything that hasn’t happened yet is drawn in chalk: a dashed ring, a dashed box, no colour.
            It turns solid the moment it’s real. Use it before the first match, for people who haven’t
            joined and for anything pretend.
          </p>
          <div className="v-3">
            {[
              ['A person', 'A dashed ring with their initial. Solid means they’ve joined.'],
              [
                'A thing',
                'A dashed box: a ticket with no date, a table with no matches, a badge nobody’s earned.',
              ],
              [
                'Pretend',
                'Any number we made up carries the word Pretend for as long as it’s on screen. It never touches real stats.',
              ],
            ].map(([h, x]) => (
              <div key={h} className="v-col g8">
                <h3 className="v-h3">{h}</h3>
                <p>{x}</p>
              </div>
            ))}
          </div>
          <p className="v-small">
            2.5 dash, in the ink of whatever it sits on, never below 3 to 1. Always with words, because a
            dashed line on its own says nothing to a screen reader.
          </p>
        </div>
      </section>
      <section className="v-sec lime">
        <div className="v-col g28">
          <h2 className="v-h2">What they shout</h2>
          <p className="v-lead">
            Everybody has two names. Their full name, up to 22 characters as it is today, and a court
            name of six letters or fewer. The court name’s new, so it’s a rule change.
          </p>
          <div className="v-scroll">
            <table className="v-table">
              <tbody>
                {NICK.map(([a, b]) => (
                  <tr key={a}>
                    <th>{a}</th>
                    <td>{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <section className="v-sec page">
        <div className="v-col g28">
          <h2 className="v-h2">At the edges</h2>
          <p className="v-lead">
            The most, the least and the awkward. The limits are today’s unless they say Changed or New.
            What you see is the design.
          </p>
          <div className="v-scroll">
            <table className="v-table">
              <thead>
                <tr>
                  <th style={{ position: 'static' }}>What</th>
                  <th style={{ position: 'static' }}>Limit</th>
                  <th style={{ position: 'static' }}>What you see</th>
                </tr>
              </thead>
              <tbody>
                {LIMITS.map(([a, b, c, k]) => (
                  <tr key={a}>
                    <th>{a}</th>
                    <td>
                      {b}
                      {k && <b> ({k})</b>}
                    </td>
                    <td>{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <section className="v-sec lilac">
        <div className="v-col g28">
          <h2 className="v-h2">Glass</h2>
          <p className="v-lead">
            A padel court has glass walls, so the app does too: on the bars you look through, and nowhere
            else. On iPhone the tab bar is the system’s glass, tinted. On Android the bottom bar is
            solid, because Material’s is. Panels, cards and whole sheets are never glass.
          </p>
          <h3 className="v-h3">Pages slide under the header</h3>
          <p className="v-small">
            At the top there’s no bar at all. Scroll, and the page passes behind the clock and the title,
            blurred, with one faint line along the bottom. The words on it never move. Scroll any of
            these, and try it the ways some phones will show it.
          </p>
          <div className="v-row g8" style={{ flexWrap: 'wrap' }}>
            <Seg
              label="Glass"
              v={glass}
              set={setGlass}
              items={[
                ['full', 'Glass'],
                ['slow', 'Can’t blur'],
                ['solid', 'Less transparency'],
                ['contrast', 'More contrast'],
              ]}
            />
            <Seg
              label="Text size"
              v={big}
              set={setBig}
              items={[
                ['1', 'Usual text'],
                ['1.6', 'Bigger text'],
              ]}
            />
          </div>
          <div className="v-3" data-glass={glass === 'full' ? undefined : glass}>
            <Sliding p="ios" t="day" name="iPhone, day" sky="pink" ts={+big} />
            <Sliding p="android" t="day" name="Android, day" sky="page" ts={+big} />
            <Sliding p="ios" t="night" name="iPhone, night" sky="lilac" ts={+big} />
          </div>
          <div style={{ maxWidth: 844 }} data-glass={glass === 'full' ? undefined : glass}>
            <Sliding p="ios" t="day" name="iPhone, on its side" sky="pink" ts={+big} side />
          </div>
          <h3 className="v-h3">In every situation</h3>
          <div className="v-scroll">
            <table className="v-table">
              <thead>
                <tr>
                  {['When', 'What happens', 'iPhone and iPad', 'Android'].map((x) => (
                    <th key={x} style={{ position: 'static' }}>
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {UNDER.map(([a, ...rest]) => (
                  <tr key={a}>
                    <td style={{ width: 170 }}>
                      <b>{a}</b>
                    </td>
                    {rest.map((x, i) => (
                      <td key={i}>{x.replaceAll('`', '')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="v-small">
            <b>Fast enough to blur?</b> {MARK}
          </p>
          <h3 className="v-h3">Tabs</h3>
          <div className="v-3">
            {P.map(([k, n]) => (
              <div key={k}>
                <b>{n}</b>
                <Full p={k} t={t} h={260}>
                  <Page sky="lilac" tab="home" bar={false} title={k === 'web' ? undefined : undefined}>
                    <Panel tone="pink">
                      <Stat label="Your streak" value="7" unit="wins" />
                    </Panel>
                    <Panel tone="violet">
                      <Stat label="Your rank" value="2nd" />
                    </Panel>
                  </Page>
                </Full>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="v-sec page v-col" style={{ gap: 80 }}>
        <div className="v-col g28">
          <h2 className="v-h2">States every part has</h2>
          <div className="v-scroll">
            <table className="v-table">
              <tbody>
                {[
                  [
                    'First load',
                    'Shapes where things will be, then one bounce of the ball after 400 ms. Never a blank page.',
                  ],
                  [
                    'Nothing yet',
                    'The court with empty seats, one line on what fills it, and the button that does.',
                  ],
                  [
                    'Working',
                    'Within 400 ms, the thing you pressed shows the ball and keeps its width. It can’t be pressed twice.',
                  ],
                  [
                    'Not ready',
                    'Quiet, with no ball, so it never looks like it’s working. Press it and it says what’s missing.',
                  ],
                  [
                    'It didn’t work',
                    'What happened and what to do, beside the thing you pressed. What you typed is still there.',
                  ],
                  [
                    'Offline',
                    'What we last knew, with its time. Buttons that need a connection say so when pressed.',
                  ],
                  ['Not allowed', 'Who can do it, by role. No dead button.'],
                  [
                    'Someone got there first',
                    'What changed, who by, and the new version. Your own work is kept to compare.',
                  ],
                  ['Not final', 'A dashed ring and the words “not final yet”. Never only a colour.'],
                  [
                    'Pressed, focused, hovered',
                    'Smaller when pressed. A lime and night ring when focused. Hover only on a pointer, and never the only way in.',
                  ],
                  ['Selected', 'Filled, with a tick or a word as well as the colour.'],
                ].map(([a, c]) => (
                  <tr key={a}>
                    <td style={{ width: 220 }}>
                      <b>{a}</b>
                    </td>
                    <td>{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="v-col g28">
          <h2 className="v-h2">For everybody</h2>
          <div className="v-scroll">
            <table className="v-table">
              <tbody>
                {ACCESS.map(([a, b]) => (
                  <tr key={a}>
                    <td style={{ width: 220 }}>
                      <b>{a}</b>
                    </td>
                    <td>{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="v-col g28">
          <h2 className="v-h2">Icons</h2>
          <p className="v-lead">
            Line icons, 2.2 thick, round ends, always beside a word unless the picture is universal. The
            web already uses Lucide. Native uses the system’s own set, so they match the phone.
          </p>
          <div
            className="v-3"
            style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 16 }}
          >
            {ICONS.map(([I, use, sf, mat]) => (
              <div key={use} className="v-row g8" style={{ flexWrap: 'nowrap', alignItems: 'center' }}>
                <span
                  style={{
                    flex: 'none',
                    display: 'grid',
                    placeItems: 'center',
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    background: '#e1e6fb',
                  }}
                >
                  <I size={24} strokeWidth={2.2} />
                </span>
                <span className="v-small">
                  <b>{use}</b>
                  <br />
                  {sf}
                  <br />
                  {mat}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="v-col g28">
          <h2 className="v-h2">Each platform, being itself</h2>
          <div className="v-scroll">
            <table className="v-table">
              <thead>
                <tr>
                  <th style={{ position: 'static' }}>Thing</th>
                  <th style={{ position: 'static' }}>iOS and iPadOS</th>
                  <th style={{ position: 'static' }}>Android</th>
                  <th style={{ position: 'static' }}>Web</th>
                </tr>
              </thead>
              <tbody>
                {[
                  [
                    'Main navigation',
                    'Floating glass tabs. Top bar on iPad',
                    'Navigation bar. Rail from 600',
                    'Glass tabs, top bar, then a sidebar with squads',
                  ],
                  [
                    'Going back',
                    'Edge swipe and a chevron',
                    'System back with predictive preview',
                    'Browser back. Every place has its own address',
                  ],
                  [
                    'Small jobs',
                    'Sheet with detents',
                    'Modal bottom sheet',
                    'Bottom sheet on phones, side panel or dialog above',
                  ],
                  [
                    'More choices',
                    'Pull-down menu. Hold for the same menu',
                    'Overflow menu, long press',
                    'Menu button. Right-click does the same',
                  ],
                  [
                    'Dates and times',
                    'System pickers',
                    'Material pickers',
                    'Native inputs with our own grid for polls',
                  ],
                  ['Turning things on', 'iOS switch', 'Material switch with a tick', 'Switch role'],
                  ['Feel', 'Core Haptics patterns', 'VibrationEffect, with a fallback', 'None'],
                  [
                    'Text size',
                    'Dynamic Type to AX3, layouts stack',
                    'Font scale to 200%',
                    'Zoom to 400%, reflow at 320',
                  ],
                  [
                    'Pointer and keys',
                    'Hover effects, keyboard shortcuts on iPad',
                    'Same on tablets',
                    '1 to 5 for sections, / to search, ? for the list',
                  ],
                  [
                    'Sharing',
                    'Share sheet with the picture',
                    'Sharesheet with the picture',
                    'Web Share, or download and copy',
                  ],
                ].map((r) => (
                  <tr key={r[0]}>
                    {r.map((x, i) => (
                      <td key={i}>{i ? x : <b>{x}</b>}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="v-2">
          <div className="v-col">
            <h2 className="v-h2">How it talks</h2>
            <p>
              Say what happened, then what to do. Sound like the driest one in the group chat. One joke a
              screen, in the headline, never on the button.
            </p>
            <p>
              Drop the joke for money, safety, removal, injury or anything that’s gone wrong. No
              exclamation marks. They and them for everyone.
            </p>
          </div>
          <div className="v-scroll">
            <table className="v-table">
              <thead>
                <tr>
                  <th style={{ position: 'static' }}>Not this</th>
                  <th style={{ position: 'static' }}>This</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Result confirmed successfully!', '6–4 3–6 7–5. It counts.'],
                  ['Select participants', 'Who’s sitting out?'],
                  [
                    'You have been selected as a reserve',
                    'Liv’s sitting out. Six since a rest, so it’s their turn.',
                  ],
                  [
                    'Subscription required to continue',
                    'Three of four are covered. The score needs all four.',
                  ],
                  ['An error occurred', 'That didn’t save. Your score is still here. Try again.'],
                  ['Are you sure?', 'Remove Nico from the squad?'],
                ].map(([a, c]) => (
                  <tr key={a}>
                    <td>{a}</td>
                    <td>
                      <b>{c}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="v-col g28">
          <h2 className="v-h2">Everyone in the squad</h2>
          <div className="v-row g28">
            {PEOPLE &&
              Object.entries(PEOPLE)
                .slice(0, 10)
                .map(([k]) => (
                  <span key={k} style={{ display: 'inline-flex', gap: 10, alignItems: 'center' }}>
                    <AppContext.Provider
                      value={
                        {
                          p: 'web',
                          s: 'phone',
                          t: 'day',
                          still: true,
                          lang: 'en',
                          ts: 1,
                          go() {},
                          back() {},
                          play: 0,
                        } as any
                      }
                    >
                      <span
                        className="app"
                        style={{
                          width: 56,
                          height: 56,
                          flex: 'none',
                          overflow: 'visible',
                          background: 'none',
                        }}
                      >
                        <Coin who={k as any} size={56} />
                      </span>
                    </AppContext.Provider>
                    <b style={{ textTransform: 'capitalize' }}>{k}</b>
                  </span>
                ))}
          </div>
          <p className="v-small v-q">All fictional. The faces are generated and belong to nobody.</p>
        </div>
      </section>
    </>
  )
}
