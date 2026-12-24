import { ReplyStep } from './AfterReply'
import { playerCount, tr } from './language'
import { useEffect, useState, useRef } from 'react'
import { Bell, Pause, Play, Shuffle, Users, Zap } from 'lucide-react'
import { active, player, name, upcoming, pretty, startLabel } from './display.js'
import { useClub } from './context'
import { Burst, Stack, isReduced, useReducedMotion } from './ui.js'
import { PlayerNames } from './PlayerLink'
import { highlights, StoryArt } from './Highlights'
import { RSVP } from './Home'
import { IntroPhoto } from './Photo'

export function Welcome() {
  const { g, go, me, quiet, now, demo } = useClub()
  const reduceMotion = useReducedMotion()
  const greeting = tr('You’re in, {0}!', name(g, me))
  const next = upcoming(g).find((m) => m.starts > now && m.answers[me] === undefined)
  const replied = upcoming(g).some((m) => m.starts > now && m.answers[me] !== undefined)
  const [at, set] = useState(0),
    [pause, toggle] = useState(quiet || isReduced())
  const tour = highlights()
  const scenes = [
    demo
      ? ([
          Users,
          greeting,
          tr('Open a match and reply. You’re in the running once you confirm you can play.'),
        ] as const)
      : tour[0],
    [
      Shuffle,
      tr('The draw is final'),
      tr(
        'See the four take shape live. Miss it? Replay it. If a player drops out, the next reserve steps up.',
      ),
    ],
    [
      Zap,
      tr('Call the score'),
      tr(
        'Lock your prediction before kick-off. A perfect call earns five points, even if you’re on the bench.',
      ),
    ],
    ...(g.settings.chat ? [tour[2]] : []),
    tour[3],
    tour[4],
    [
      Bell,
      tr('Stay in the loop'),
      tr(
        'Choose alerts for bookings, draws and score reviews on this device. You can change this in My account.',
      ),
    ],
  ] as const
  const [hidden, suspend] = useState(document.hidden)
  const stories = useRef<HTMLElement>(null)
  const [inView, seen] = useState(false)
  useEffect(() => {
    if (!stories.current || !('IntersectionObserver' in window)) {
      seen(true)
      return
    }
    const io = new IntersectionObserver(([view]) => seen(view.intersectionRatio >= 0.45), {
      threshold: [0, 0.45],
    })
    io.observe(stories.current)
    return () => io.disconnect()
  }, [])
  const person = player(g, me)
  useEffect(() => {
    const onVisibility = () => suspend(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])
  const step = Math.min(at, scenes.length - 1)
  const art = ['squad', 'draw', 'call', ...(g.settings.chat ? ['chat'] : []), 'stats', 'cup', 'alert'][
    step
  ]
  const last = step === scenes.length - 1
  const people = [...active(g)].sort((a, b) => Number(b.id === me) - Number(a.id === me))
  const advance = () => set((v) => Math.min(v + 1, scenes.length - 1))
  return (
    <div className="narrow stack welcome-page">
      {!demo && (
        <>
          <section className="arrival">
            {!quiet && !reduceMotion && <Burst count={26} />}
            <h1>{greeting}</h1>
            <div className="arrival-squad">
              <Stack profiles g={g} list={people.map((p) => p.id)} size={43} />
              <strong>{g.name}</strong>
            </div>
          </section>
          <ReplyStep>
            <section className="card stack first-step">
              {next ? (
                <>
                  <h2>{tr('Can you play?')}</h2>
                  <b>
                    {pretty(next.day, true)} · {startLabel(next)}
                  </b>
                  <p>{[next.venue, next.court].filter(Boolean).join(' · ')}</p>
                  <div className="button-row">
                    <RSVP m={next} />
                    {g.settings.chat && (
                      <button className="btn soft" onClick={() => go('chat/' + next.id)}>
                        {tr('Match chat')}
                      </button>
                    )}
                  </div>
                </>
              ) : replied ? (
                <button className="btn primary" onClick={() => go('alerts')}>
                  <Bell />
                  {tr('Alert settings')}
                </button>
              ) : (
                <>
                  <b>
                    {playerCount(active(g).length)} ·{' '}
                    <PlayerNames
                      ids={active(g)
                        .slice(0, 6)
                        .map((p) => p.id)}
                      separator=", "
                    />
                  </b>
                  <button className="btn primary" onClick={() => go('ask')}>
                    {tr('Ask who’s free')}
                  </button>
                </>
              )}
            </section>
          </ReplyStep>
          {person && g.settings.photos && (
            <section className="card welcome-photo">
              <IntroPhoto p={person} />
            </section>
          )}
        </>
      )}
      <section ref={stories} className="onboard stack" aria-label={tr('Inside Padel Riot')}>
        <div className="side-by">
          <div className="label">{g.name}</div>
          <button
            type="button"
            className="icon-btn"
            aria-label={last ? tr('Replay') : pause ? tr('Play stories') : tr('Pause stories')}
            onClick={() => (last ? set(0) : toggle(!pause))}
          >
            {last || pause ? <Play /> : <Pause />}
          </button>
        </div>
        <div className="progress-pips" aria-hidden="true">
          {scenes.map((_, i) => (
            <i
              key={i}
              className={i < step || (last && i === step) ? 'filled' : i === step ? 'current' : ''}
            >
              {i === step && !last && (
                <span
                  key={i}
                  style={{ animationPlayState: pause || hidden || !inView ? 'paused' : 'running' }}
                  onAnimationEnd={(e) => {
                    if (e.animationName === 'story-time' && !pause && !hidden && inView) advance()
                  }}
                />
              )}
            </i>
          ))}
        </div>
        <StoryArt scene={art} key={art} people={people} />
        <div className="story-words" aria-live={pause ? 'polite' : 'off'}>
          {scenes.map(([, title, body], i) => (
            <div key={i} className="welcome-story" aria-hidden={i !== step}>
              {demo ? <h1>{title}</h1> : <h2>{title}</h2>}
              <p>{body}</p>
            </div>
          ))}
        </div>
        <div className="story-actions">
          <button
            type="button"
            className="btn primary"
            onClick={() => (last ? go('alerts') : advance())}
          >
            {last ? tr('Alert settings') : tr('Next')}
          </button>
          {step > 0 && (
            <button className="btn ghost" type="button" onClick={() => set(step - 1)}>
              {tr('Previous')}
            </button>
          )}
        </div>
        <button className="plain" onClick={() => go()}>
          {tr('Go home')}
        </button>
      </section>
    </div>
  )
}
