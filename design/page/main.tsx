import '../src/kit.css'
import '../src/frame.css'
import './page.css'
import { createRoot } from 'react-dom/client'
import { useEffect, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, X, Play, RotateCcw } from 'lucide-react'
import { DEVICES, device, Frame } from '../src/frame'
import type { Journey, Screen } from '../src/registry'
import { SECTIONS } from './sections'
import { MOTION, RULES } from '../rules/motion'
import { SIX } from './six'
import { System } from './system'
import { arrange } from './order.mjs'
export const LANGS = [
  ['en', 'English'],
  ['es', 'Español'],
  ['it', 'Italiano'],
  ['fr', 'Français'],
  ['pt', 'Português'],
  ['nl', 'Nederlands'],
  ['de', 'Deutsch'],
  ['sv', 'Svenska'],
  ['da', 'Dansk'],
  ['fi', 'Suomi'],
  ['long', 'Longest text test'],
]
const ALL: Screen[] = arrange(SECTIONS),
  M = new Map(ALL.map((x) => [x.id, x])),
  JOURNEYS: Journey[] = SECTIONS.flatMap((s) => s.journeys ?? []).sort(
    (a, b) => +b.id.startsWith('first-') - +a.id.startsWith('first-'),
  )
const PAGES = [
  ['start', 'Start'],
  ['play', 'Play it'],
  ['system', 'Design system'],
  ['journeys', 'Journeys'],
  ['screens', 'Screens'],
  ['motion', 'Motion'],
]
const useHash = () => {
  const [h, set] = useState(location.hash.slice(1))
  useEffect(() => {
    const f = () => {
      set(location.hash.slice(1))
    }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  return h
}
export const Seg = <T extends string>({
  v,
  set,
  items,
  dark,
  label,
}: {
  v: T
  set: (v: T) => void
  items: [T, ReactNode][]
  dark?: boolean
  label: string
}) => (
  <div className={'v-seg' + (dark ? ' on-dark' : '')} role="group" aria-label={label}>
    {items.map(([k, x]) => (
      <button key={k} aria-pressed={v === k} onClick={() => set(k)}>
        {x}
      </button>
    ))}
  </div>
)
const themes: ['day' | 'night', string][] = [
  ['day', 'Day'],
  ['night', 'Night'],
]
const quick: [string, string][] = [
  ['iphone', 'iPhone'],
  ['android', 'Android'],
  ['web-phone', 'Web'],
  ['ipad', 'iPad'],
  ['pad-wide', 'Tablet'],
  ['desktop', 'Desktop'],
]
const fits = (x: Screen, d: string) => !x.only || x.only.includes(device(d).p)
const near = (x: Screen, d: string) =>
  fits(x, d) ? d : ['iphone', 'android', 'web-phone', 'desktop'].find((k) => fits(x, k))!
const StatusTag = ({ x }: { x: Screen }) =>
  x.status === 'proposed' ? (
    <span className="v-tag new">Proposed</span>
  ) : x.status === 'new' ? (
    <span className="v-tag ok">New</span>
  ) : null

/* ---------- one screen, opened */
function Open({ hash }: { hash: string }) {
  const [, id, q = ''] = hash.match(/^s\/([^?]+)\??(.*)$/) ?? [],
    x = M.get(decodeURIComponent(id ?? '')),
    qs = new URLSearchParams(q)
  const [d, setD] = useState(qs.get('d') ?? 'iphone'),
    [t, setT] = useState<'day' | 'night'>((qs.get('t') as any) ?? 'day'),
    [st, setSt] = useState(qs.get('state') ?? undefined),
    [ts, setTs] = useState('1'),
    [still, setStill] = useState<'move' | 'still'>('move'),
    [play, setPlay] = useState(1),
    [all, setAll] = useState(false),
    [lang, setLang] = useState(qs.get('lang') ?? 'en')
  useEffect(() => {
    setSt(qs.get('state') ?? undefined)
    document.querySelector('.v-open')?.scrollTo(0, 0)
  }, [hash])
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])
  if (!x) return null
  const dd = near(x, d),
    dev = device(dd),
    i = ALL.indexOf(x),
    go = (k: number) => {
      location.hash = `s/${encodeURIComponent(ALL[(i + k + ALL.length) % ALL.length].id)}?d=${d}&t=${t}`
    },
    cur = st ?? x.states?.[0]?.id,
    wide = dev.w > 900,
    width =
      dev.w < 600
        ? Math.min(400, innerWidth - 48)
        : wide
          ? Math.min(innerWidth - 60, 1400)
          : Math.min(720, innerWidth - 60)
  const close = () => {
    if (history.length > 1) history.back()
    else location.hash = 'screens'
  }
  return (
    <div className="v-open v" role="dialog" aria-modal="true" aria-label={x.title}>
      <div className="v-obar">
        <button className="v-chip" onClick={close} aria-label="Close">
          <X size={18} />
        </button>
        <b style={{ fontSize: 19, flex: '1 0 min(240px, 60%)' }}>
          {x.title} <StatusTag x={x} />
        </b>
        <Seg
          dark
          label="Device"
          v={dd}
          set={setD}
          items={DEVICES.filter((k) => fits(x, k.id)).map((k) => [
            k.id,
            k.name.replace(', landscape', ' ↔'),
          ])}
        />
        <Seg dark label="Theme" v={t} set={setT} items={themes} />
        <Seg
          dark
          label="Text size"
          v={ts}
          set={setTs}
          items={[
            ['1', 'Aa'],
            ['1.5', <span style={{ fontSize: 20 }}>Aa</span>],
          ]}
        />
        <select
          className="v-chip"
          aria-label="Language"
          value={lang}
          onChange={(e) => setLang(e.target.value)}
        >
          {LANGS.map(([k, n]) => (
            <option key={k} value={k}>
              {n}
            </option>
          ))}
        </select>
        <Seg
          dark
          label="Movement"
          v={still}
          set={setStill}
          items={[
            ['move', 'Moving'],
            ['still', 'Reduced'],
          ]}
        />
        <button className="v-chip" onClick={() => setPlay(play + 1)}>
          <RotateCcw size={16} /> Again
        </button>
        <button className="v-chip" onClick={() => go(-1)} aria-label="Previous screen">
          <ChevronLeft size={18} />
        </button>
        <button className="v-chip" onClick={() => go(1)} aria-label="Next screen">
          <ChevronRight size={18} />
        </button>
      </div>
      <div className={'v-oin' + (wide || dev.w > 600 ? ' stackd' : '')}>
        <div className="v-col">
          {(x.states?.length ?? 0) > 1 && (
            <div className="v-row g8" style={{ maxWidth: Math.max(width, 420) }}>
              {x.states!.map((s) => (
                <button
                  key={s.id}
                  className="v-chip"
                  aria-pressed={cur === s.id}
                  onClick={() => setSt(s.id)}
                >
                  {s.name}
                </button>
              ))}
            </div>
          )}
          <Frame
            key={x.id + dd + play}
            screens={M}
            screen={x.id}
            state={cur}
            on={dd}
            theme={t}
            ts={+ts}
            lang={lang}
            still={still === 'still'}
            play={play}
            width={width}
            eager
          />
        </div>
        <div className="v-notes">
          <div>
            <h4>What changed, and why</h4>
            <p>{x.why}</p>
          </div>
          {(['all', 'web'] as const).map(
            (k) =>
              x.build[k] && (
                <div key={k}>
                  <h4>{{ all: 'Build it: everywhere', web: 'Build it: web' }[k]}</h4>
                  <p>{x.build[k]}</p>
                </div>
              ),
          )}
          {!!x.motion?.length && (
            <div>
              <h4>Movement</h4>
              <p>
                {x.motion.join(', ')}. See the <a href="#motion">motion page</a>.
              </p>
            </div>
          )}
          <button className="v-chip" style={{ alignSelf: 'flex-start' }} onClick={() => setAll(!all)}>
            {all ? 'Hide the other devices' : 'Show it on every device'}
          </button>
        </div>
      </div>
      {all && (
        <div className="v-row g40" style={{ padding: '0 24px 80px', alignItems: 'flex-start' }}>
          {DEVICES.filter((k) => fits(x, k.id)).map((k) => (
            <div key={k.id} className="v-col g8">
              <b>{k.name}</b>
              <Frame
                screens={M}
                screen={x.id}
                state={cur}
                on={k.id}
                theme={t}
                still
                width={k.w < 600 ? 260 : k.w > 1000 ? 640 : 420}
                live={false}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
const link = (id: string, state?: string, d?: string, t?: string) =>
  `#s/${encodeURIComponent(id)}?${new URLSearchParams({ ...(state ? { state } : {}), ...(d ? { d } : {}), ...(t ? { t } : {}) })}`

/* ---------- pages */
const TOUR: [string, string, string][] = [
  ['home', 'open', 'Three in. You make four.'],
  ['home', 'five', 'Then Liv says yes too.'],
  ['draw/rest', '', 'Somebody sits down.'],
  ['draw/teams', '', 'And you’re with who?'],
  ['home', 'teams', 'The bench guesses.'],
  ['home', 'tonight', 'Floodlights on.'],
  ['score/add', 'start', 'Two presses a set.'],
  ['home', 'check', 'Everyone agrees.'],
  ['result/won', '', 'Balls everywhere.'],
  ['share/result', '', 'Proof.'],
  ['stats', '', 'Top of the table.'],
]
function Start() {
  const [i, set] = useState(0),
    [hold, stop] = useState(false),
    step = TOUR.filter(([id]) => M.has(id)),
    [id, state, say] = step[i % step.length]
  useEffect(() => {
    if (hold || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const k = setTimeout(() => set((i + 1) % step.length), id.startsWith('draw') ? 6800 : 3600)
    return () => clearTimeout(k)
  }, [i, hold])
  return (
    <>
      <section className="v-sec lime v-hero">
        <div className="v-col g28">
          <h1 className="v-h">The whole night, in your pocket.</h1>
          <p className="v-lead">
            The website’s court, colour and cheek, on every screen of the iPhone, Android and web apps.{' '}
            {ALL.length} screens in {ALL.reduce((a, x) => a + (x.states?.length || 1), 0)} states, all
            live on this page, each on phone, tablet and desktop, by day and by night.
          </p>
          <div className="v-row">
            <a className="v-btn" href="#play">
              Play the app
            </a>
            <a className="v-btn soft" href="#journeys">
              See the journeys
            </a>
          </div>
        </div>
        <div className="v-col" style={{ alignItems: 'center' }}>
          <div className="v-duo">
            <Frame
              key={'a' + i}
              screens={M}
              screen={id}
              state={state || undefined}
              on="iphone"
              theme="day"
              width={Math.min(310, innerWidth - 60)}
              eager
              play={i}
              onGo={() => stop(true)}
            />
            {innerWidth > 1180 && (
              <Frame
                key={'b' + i}
                screens={M}
                screen={id}
                state={state || undefined}
                on="android"
                theme="night"
                width={290}
                eager
                play={i}
                onGo={() => stop(true)}
              />
            )}
          </div>
          <p className="v-h3" aria-live="polite">
            {say}
          </p>
          <div className="v-row g8">
            <button
              className="v-chip"
              onClick={() => {
                stop(true)
                set((i - 1 + step.length) % step.length)
              }}
              aria-label="Back"
            >
              <ChevronLeft size={18} />
            </button>
            <button className="v-chip" onClick={() => stop(!hold)}>
              {hold ? 'Carry on' : 'Pause'}
            </button>
            <button
              className="v-chip"
              onClick={() => {
                stop(true)
                set((i + 1) % step.length)
              }}
              aria-label="Next"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </section>
      <section className="v-sec orange">
        <div className="v-col g28">
          <h2 className="v-h2">Before the first match</h2>
          <p className="v-lead">
            Nobody’s joined and nothing’s booked. Put your mates on the court in chalk, play a pretend
            night with them, then get them in for real. Every tab points at the same next step until
            there’s a score.
          </p>
          <div className="v-row g40" style={{ alignItems: 'flex-start' }}>
            {(
              [
                ['first/mates', 'three', 'Names first'],
                ['first/taste', 'won', 'A pretend night'],
                ['first/home', 'two', 'They turn solid as they join'],
                ['first/result', 'won', 'The first real score'],
              ] as [string, string, string][]
            )
              .filter(([id]) => M.has(id))
              .map(([id, st, say]) => (
                <a
                  key={id}
                  href={link(id, st, 'iphone', 'day')}
                  className="v-col g8"
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <span style={{ pointerEvents: 'none' }}>
                    <Frame
                      screens={M}
                      screen={id}
                      state={st}
                      on="iphone"
                      theme="day"
                      width={Math.min(250, innerWidth - 60)}
                      still
                    />
                  </span>
                  <b>{say}</b>
                </a>
              ))}
          </div>
          <div className="v-row">
            <a className="v-btn" href="#journeys">
              Follow it all the way
            </a>
          </div>
        </div>
      </section>
      <section className="v-sec night dark">
        <h2 className="v-h2" style={{ marginBottom: 32 }}>
          Six things that change everything
        </h2>
        <div className="v-3" style={{ gap: 40 }}>
          {SIX.map(([h, p, to]) => (
            <div className="v-col g8" key={h}>
              <h3 className="v-h3">{h}</h3>
              <p>{p}</p>
              <a href={to} style={{ fontWeight: 700 }}>
                See it
              </a>
            </div>
          ))}
        </div>
      </section>
      <section className="v-sec lilac">
        <div className="v-col g28">
          <h2 className="v-h2">Same night, bigger table</h2>
          <p className="v-lead">
            Bigger screens aren’t stretched phones. The court gets room, and the chat stays beside it.
          </p>
          {M.has('home') && (
            <Frame
              screens={M}
              screen="home"
              state="teams"
              on="desktop"
              width={Math.min(1240, innerWidth - 48)}
              still
            />
          )}
          <div className="v-row g40">
            <Frame
              screens={M}
              screen="match"
              state="five"
              on="ipad"
              width={Math.min(480, innerWidth - 48)}
              still
              theme="night"
            />
            <Frame
              screens={M}
              screen="stats"
              on="pad-wide"
              width={Math.min(700, innerWidth - 48)}
              still
            />
          </div>
        </div>
      </section>
    </>
  )
}
function PlayPage() {
  const [d, setD] = useState('iphone'),
    [t, setT] = useState<'day' | 'night'>('day'),
    [k, again] = useState(0),
    [from, setFrom] = useState(M.has('welcome') ? 'home' : 'home'),
    [lost, setLost] = useState<string | null>(null),
    dev = device(d)
  const starts: [string, string, string?][] = (
      [
        ['home', 'Home, waiting for you', 'open'],
        ['welcome', 'Opening it for the first time'],
        ['first/mates', 'Brand new squad'],
        ['first/home', 'New player, joining four mates', 'p-poll'],
        ['join', 'Invited by Maya'],
        ['poll', 'Finding a night'],
        ['draw/rest', 'The sit-out draw'],
        ['score/add', 'Adding a score', 'start'],
        ['cup', 'The Cup'],
        ['stats', 'Stats'],
        ['wrapped/play', 'Wrapped'],
        ['squad', 'The squad'],
      ] as [string, string, string?][]
    ).filter(([id]) => M.has(id)),
    s = starts.find(([id]) => id === from)
  return (
    <>
      <div className="v-bar">
        <select
          value={from}
          onChange={(e) => {
            setFrom(e.target.value)
            again(k + 1)
          }}
          aria-label="Start from"
        >
          {starts.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <Seg
          label="Device"
          v={d}
          set={setD}
          items={DEVICES.map((x) => [x.id, x.name.replace(', landscape', ' ↔')])}
        />
        <Seg label="Theme" v={t} set={setT} items={themes} />
        <button className="v-chip" onClick={() => again(k + 1)}>
          <RotateCcw size={16} /> Start again
        </button>
      </div>
      <section
        className="v-sec tight page"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 20,
          minHeight: '90vh',
        }}
      >
        <Frame
          key={d + k + from}
          screens={M}
          screen={from}
          state={s?.[2]}
          on={d}
          theme={t}
          width={
            dev.w < 600
              ? Math.min(410, innerWidth - 40)
              : dev.w > 1000
                ? Math.min(1320, innerWidth - 48)
                : Math.min(780, innerWidth - 48)
          }
          eager
          play={k + 1}
          onGo={(id) => setLost(M.has(id.split('#')[0]) ? null : id)}
        />
        <p className="v-small v-q">
          {lost
            ? 'That one belongs to the phone itself, so it isn’t drawn here.'
            : 'Press anything. The back button works, and so does everything in the bars.'}
        </p>
      </section>
    </>
  )
}
function Journeys() {
  const [d, setD] = useState('iphone'),
    [t, setT] = useState<'day' | 'night'>('day'),
    w = device(d).w < 600 ? 240 : device(d).w > 1000 ? 560 : 360
  const Step = ({ s, n: i, when }: { s: any; n?: number; when?: string }) => {
    const x = M.get(s.screen)
    return (
      <div className="v-step" style={{ width: w }}>
        {when && <b>{when}</b>}
        {x ? (
          <a
            href={link(x.id, s.state, near(x, d), t)}
            aria-label={`Open ${x.title}`}
            style={{ display: 'block' }}
          >
            <span style={{ pointerEvents: 'none', display: 'block' }}>
              <Frame
                screens={M}
                screen={x.id}
                state={s.state}
                on={near(x, d)}
                theme={t}
                width={device(near(x, d)).w < 600 ? Math.min(w, 260) : w}
                still
                live={false}
              />
            </span>
          </a>
        ) : null}
        <p>
          {i !== undefined && <b>{i + 1}. </b>}
          {s.does ?? s.then}
        </p>
      </div>
    )
  }
  return (
    <>
      <section className="v-sec lilac tight">
        <h1 className="v-h">{JOURNEYS.length} ways through the night</h1>
      </section>
      <div className="v-bar">
        <select
          aria-label="Go to a journey"
          onChange={(e) => document.getElementById('j-' + e.target.value)?.scrollIntoView()}
        >
          {JOURNEYS.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title}
            </option>
          ))}
        </select>
        <Seg label="Device" v={d} set={setD} items={quick} />
        <Seg label="Theme" v={t} set={setT} items={themes} />
      </div>
      <section className="v-sec page v-col" style={{ gap: 64 }}>
        {JOURNEYS.map((j) => (
          <article key={j.id} id={'j-' + j.id} className="v-col" style={{ scrollMarginTop: 130 }}>
            <h2 className="v-h2">{j.title}</h2>
            <p className="v-lead">
              {j.who}. {j.goal}
            </p>
            <div className="v-strip">
              {j.steps.map((s, i) => (
                <Step key={i} s={s} n={i} />
              ))}
            </div>
            {!!j.edges?.length && (
              <>
                <h3 className="v-h3">When it doesn’t go to plan</h3>
                <div className="v-strip">
                  {j.edges.map((e, i) => (
                    <Step key={i} s={e} when={e.when} />
                  ))}
                </div>
              </>
            )}
          </article>
        ))}
      </section>
    </>
  )
}
const SECS = [...new Set(ALL.map((x) => x.section))]
function Screens() {
  const [d, setD] = useState('iphone'),
    [t, setT] = useState<'day' | 'night'>('day'),
    [sec, setSec] = useState('all'),
    [q, setQ] = useState(''),
    [every, setEvery] = useState<'first' | 'all'>('first'),
    w = device(d).w < 600 ? 250 : device(d).w > 1000 ? 620 : 380
  const list = ALL.filter(
    (x) =>
      (sec === 'all' || x.section === sec) &&
      fits(x, d) &&
      (!q || (x.title + ' ' + x.id).toLowerCase().includes(q.toLowerCase())),
  )
  return (
    <>
      <div className="v-bar">
        <input
          type="search"
          placeholder="Name"
          aria-label="Search screens"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select value={sec} onChange={(e) => setSec(e.target.value)} aria-label="Part of the app">
          <option value="all">Everything</option>
          {SECS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <Seg label="Device" v={d} set={setD} items={quick} />
        <Seg label="Theme" v={t} set={setT} items={themes} />
        <Seg
          label="States"
          v={every}
          set={setEvery}
          items={[
            ['first', 'One each'],
            ['all', 'Every state'],
          ]}
        />
      </div>
      <section className="v-sec page tight">
        {SECS.filter((s) => list.some((x) => x.section === s)).map((s) => (
          <div key={s} style={{ marginBottom: 64 }}>
            <h2 className="v-h2" style={{ marginBottom: 24 }}>
              {s}
            </h2>
            <div className="v-row" style={{ gap: '40px 34px' }}>
              {list
                .filter((x) => x.section === s)
                .flatMap((x) =>
                  (every === 'all' && x.states?.length ? x.states : [x.states?.[0]]).map((st) => (
                    <a
                      className="v-card"
                      key={x.id + st?.id}
                      href={link(x.id, st?.id, d, t)}
                      style={{ width: w, textDecoration: 'none' }}
                    >
                      <span style={{ pointerEvents: 'none', display: 'block' }}>
                        <Frame
                          screens={M}
                          screen={x.id}
                          state={st?.id}
                          on={d}
                          theme={t}
                          width={w}
                          still
                          live={false}
                        />
                      </span>
                      <span className="cap">
                        <span>
                          {x.title}
                          {every === 'all' && st?.name ? (
                            <span className="v-q" style={{ fontWeight: 600 }}>
                              <br />
                              {st.name}
                            </span>
                          ) : null}
                        </span>
                        <StatusTag x={x} />
                      </span>
                    </a>
                  )),
                )}
            </div>
          </div>
        ))}
      </section>
    </>
  )
}
function MotionPage() {
  const [d, setD] = useState('iphone'),
    [n, again] = useState<Record<string, number>>({}),
    [still, setStill] = useState<'move' | 'still'>('move')
  return (
    <>
      <section className="v-sec violet dark">
        <div className="v-col g28">
          <h1 className="v-h">Everything moves like a ball</h1>
          <p className="v-lead">
            It drops, bounces once and settles. Everyday things take a third of a second. Nine moments
            get to take their time.
          </p>
        </div>
      </section>
      <div className="v-bar">
        <Seg
          label="Device"
          v={d}
          set={setD}
          items={[
            ['iphone', 'iPhone'],
            ['android', 'Android'],
            ['web-phone', 'Web'],
          ]}
        />
        <Seg
          label="Movement"
          v={still}
          set={setStill}
          items={[
            ['move', 'Moving'],
            ['still', 'Reduced motion'],
          ]}
        />
      </div>
      <section className="v-sec page v-col" style={{ gap: 56 }}>
        {(['Moment', 'Everyday'] as const).map((k) => (
          <div key={k}>
            <h2 className="v-h2" style={{ marginBottom: 10 }}>
              {k === 'Moment' ? 'The moments' : 'Every day'}
            </h2>
            {MOTION.filter((m) => m.kind === k).map((m) => {
              const x = m.demo && M.get(m.demo.screen)
              return (
                <article
                  key={m.name}
                  className="v-issue"
                  style={{ gridTemplateColumns: x ? undefined : '1fr' }}
                >
                  {x && (
                    <div className="v-col g8">
                      <Frame
                        key={(n[m.name] ?? 0) + still + d}
                        screens={M}
                        screen={x.id}
                        state={m.demo!.state}
                        on={near(x, d)}
                        width={190}
                        still={still === 'still'}
                        play={n[m.name] ?? 0}
                      />
                      <button
                        className="v-chip"
                        onClick={() => again({ ...n, [m.name]: (n[m.name] ?? 0) + 1 })}
                      >
                        <Play size={15} /> Play
                      </button>
                    </div>
                  )}
                  <div>
                    <h3 className="v-h3">{m.name}</h3>
                    <p style={{ margin: '6px 0' }}>{m.what}</p>
                    <dl>
                      <dt>When</dt>
                      <dd>{m.when}</dd>
                      <dt>Time</dt>
                      <dd>
                        {m.ms} ms. {m.ease}
                      </dd>
                      <dt>iOS</dt>
                      <dd>{m.ios}</dd>
                      <dt>Android</dt>
                      <dd>{m.android}</dd>
                      <dt>Web</dt>
                      <dd>{m.web}</dd>
                      {m.haptic && (
                        <>
                          <dt>Haptic</dt>
                          <dd>{m.haptic}</dd>
                        </>
                      )}
                      {m.sound && (
                        <>
                          <dt>Sound</dt>
                          <dd>{m.sound}, if sound is on</dd>
                        </>
                      )}
                      <dt>Reduced</dt>
                      <dd>{m.still}</dd>
                    </dl>
                    {x && (
                      <p className="v-small" style={{ marginTop: 10 }}>
                        <a href={link(x.id, m.demo!.state)}>Beat-by-beat timing is with the screen</a>
                      </p>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        ))}
        <div>
          <h2 className="v-h2" style={{ marginBottom: 20 }}>
            House rules
          </h2>
          <div className="v-3">
            {RULES.map(([h, p]) => (
              <div key={h} className="v-col g8">
                <h3 className="v-h3">{h}</h3>
                <p>{p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
const VIEW: Record<string, () => ReactNode> = {
  start: Start,
  play: PlayPage,
  system: () => <System />,
  journeys: Journeys,
  screens: Screens,
  motion: MotionPage,
}
let lastPage = 'start'
function App() {
  const hash = useHash(),
    open = hash.startsWith('s/'),
    page = open ? lastPage : VIEW[hash] ? hash : 'start'
  lastPage = page
  const V = VIEW[page]
  useEffect(() => {
    if (!open) scrollTo(0, 0)
  }, [page])
  return (
    <div className="v">
      <header className="v-top">
        <img src="assets/brand/wordmark-line-on-dark.svg" alt="Padel Riot" />
        <nav aria-label="Design">
          {PAGES.map(([id, name]) => (
            <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined}>
              {name}
            </a>
          ))}
        </nav>
      </header>
      <V key={page} />
      {open && <Open hash={hash} />}
      <footer className="v-foot">
        Fictional players and scores throughout. This is the design, so some of it isn’t in the app yet.
      </footer>
    </div>
  )
}
export function Langs() {
  const [l, set] = useState('de')
  return (
    <div className="v-col g28">
      <div className="v-row between">
        <h2 className="v-h2">Ten languages</h2>
        <Seg
          label="Language"
          v={l}
          set={set}
          items={LANGS.slice(0, 10).map(([k]) => [k, k.toUpperCase()])}
        />
      </div>
      <p className="v-lead">
        Headlines wrap to three lines before they shrink, and a button wraps before it cuts a word.
        Finnish and German decide the layout, not English.
      </p>
      <div className="v-scroll" style={{ display: 'flex', gap: 24, justifyContent: 'space-between' }}>
        {[
          ['home', 'open'],
          ['match', 'five'],
          ['draw/teams', 'live'],
          ['score/check', 'yours'],
        ].map(([id, st]) => (
          <Frame
            key={id + l}
            screens={M}
            screen={id}
            state={st}
            on="iphone"
            theme="day"
            lang={l}
            still
            width={270}
          />
        ))}
      </div>
      <p className="v-small v-q">
        These are drafts for checking fit. Where the app already had the line, its own translation is
        used. A fluent player should read the rest before it ships. The lines are in design/page/lang.
      </p>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
