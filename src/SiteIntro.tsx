import { paint, backdrop } from './design'
import { NightWordmark } from './BrandArt'
import { tr } from './language'
import { useLayoutEffect, useRef } from 'react'
import {
  Bell,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  CircleCheck,
  Flame,
  House,
  Plus,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import { examples } from '../shared/demo.js'
import { player, name, names } from './display.js'
import { Avatar, Ball, FormDots, Stack } from './ui.js'
import { PhoneShow } from './Theatre'
import { club, table, recent } from './siteSamples'

const quick = () => [
  tr('Find a time'),
  tr('Fair rotation'),
  tr('Team draws'),
  tr('Match chat'),
  tr('Live stats'),
  tr('Prediction league'),
  tr('Season cups'),
  tr('“Let it bounce”'),
  tr('Personal bests'),
  tr('“Both of us said yours”'),
  tr('Squad Wrapped'),
]
export function Highlights() {
  const tape = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const bar = tape.current!
    const group = bar.firstElementChild!
    const small = matchMedia('(max-width: 820px), (pointer: coarse)')
    // Keep a steady reading speed as the font, language or viewport changes.
    const measure = () => {
      const speed = small.matches ? 32 : 46
      bar.style.setProperty('--lap', group.getBoundingClientRect().width / speed + 's')
    }
    const observer = new ResizeObserver(measure)
    observer.observe(group)
    let release = 0
    let resumeFrame = 0
    let touching = false
    const cancelResume = () => {
      clearTimeout(release)
      cancelAnimationFrame(resumeFrame)
    }
    const rest = () => {
      if (!small.matches && !bar.hasAttribute('data-scrolling')) return
      cancelResume()
      if (!bar.hasAttribute('data-scrolling')) {
        // WebKit can paint a few more compositor frames after a CSS pause.
        // Hold both copies at the same physical pixel until scrolling settles.
        const scale = devicePixelRatio || 1
        const offset = group.getBoundingClientRect().left - bar.getBoundingClientRect().left
        bar.style.setProperty('--hold-x', Math.round(offset * scale) / scale + 'px')
        bar.setAttribute('data-scrolling', '')
      }
      if (touching) return
      release = window.setTimeout(() => {
        // A pending scroll event runs before the next frame and cancels this.
        resumeFrame = requestAnimationFrame(() => {
          bar.removeAttribute('data-scrolling')
          bar.style.removeProperty('--hold-x')
        })
      }, 185)
    }
    const touch = (e: TouchEvent) => {
      touching = e.touches.length > 0
      rest()
    }
    const events = ['touchstart', 'touchend', 'touchcancel'] as const
    window.addEventListener('scroll', rest, { passive: true })
    window.addEventListener('touchmove', rest, { passive: true })
    for (const event of events) window.addEventListener(event, touch, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', rest)
      window.removeEventListener('touchmove', rest)
      for (const event of events) window.removeEventListener(event, touch)
      cancelResume()
    }
  }, [])
  return (
    <div className="tape" aria-hidden="true" ref={tape} dir="ltr">
      {[0, 1].map((i) => (
        <div key={i}>
          {quick().map((label) => (
            <span key={label} dir="auto">
              <Zap fill="currentColor" />
              {label}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

function Phone({ paused }: { paused: boolean }) {
  return (
    <div className="phone-stage" aria-label={tr('Example result and standings')}>
      <div className="phone-case">
        <div className="phone-glass">
          <PhoneShow g={club} paused={paused} />
          <div className="phone-status">
            <b>9:41</b>
            <i />
            <span>
              <svg viewBox="0 0 67 15" width="63" fill="currentColor">
                <path d="M0 9h3v5H0zm5-2h3v7H5zm5-3h3v10h-3zm5-3h3v13h-3zM24 5Q33-3 42 5l-2 2Q33 1 26 7zM27 8Q33 3 39 8l-2 2Q33 7 29 10zm3 3q3-3 6 0l-3 3Z" />
                <rect x="46" y="2" width="19" height="11" rx="3" fill="none" stroke="currentColor" />
                <rect x="48" y="4" width="15" height="7" rx="1" />
              </svg>
            </span>
          </div>
          <div className="phone-top">
            <span>
              <NightWordmark />
            </span>
            <Bell size={19} />
            <Avatar p={examples[0]} size={31} />
          </div>
          <div className="phone-feature">
            <div className="side-by">
              <b>
                <CircleCheck size={15} strokeWidth={2.8} /> {tr('FINAL SCORE')}
              </b>
              <span>{tr('Court 2')}</span>
            </div>
            <div className="phone-teams">
              {[0, 1].map((i) => (
                <div className={'side-by ph-team team' + i} key={i}>
                  <Stack g={club} list={recent.slots.slice(i * 2, i * 2 + 2)} size={33} />
                  <b>{names(club, recent.slots.slice(i * 2, i * 2 + 2))}</b>
                  {recent.score!.sets.map((s, j) => (
                    <strong className={s[i] > s[1 - i] ? 'won' : ''} key={j}>
                      {s[i]}
                    </strong>
                  ))}
                </div>
              ))}
            </div>
            <div className="ph-reactions">
              <span>🔥 4</span>
              <span>👏 2</span>
              <span>😮‍💨 1</span>
            </div>
          </div>
          <div className="phone-row">
            <Trophy size={18} />
            {tr('Leaderboard')}
          </div>
          <div className="phone-table">
            {table.slice(0, 5).map((s, i) => (
              <div key={s.id}>
                <small>{i + 1}</small>
                <Avatar p={player(club, s.id)} size={29} />
                <b>{name(club, s.id)}</b>
                <FormDots values={s.form} />
                <b>{s.rate}%</b>
              </div>
            ))}
          </div>
          <div className="ph-nav">
            <House />
            <CalendarDays />
            <i>
              <Plus />
            </i>
            <ChartNoAxesColumn />
            <Users />
          </div>
          <div className="ph-end" />
        </div>
      </div>
    </div>
  )
}
export function Exhibition({ paused }: { paused: boolean }) {
  return (
    <div className="exhibit" aria-label={tr('Thursday Club demo')}>
      <div className="court-paint" aria-hidden="true">
        <svg viewBox="0 0 1100 1000" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="courtFill" x1="0" y1="1" x2="1" y2="0">
              <stop stopColor={backdrop.edge} />
              <stop offset=".42" stopColor={backdrop.inside} />
              <stop offset=".75" stopColor={backdrop.paint} />
              <stop offset="1" stopColor={backdrop.gleam} />
            </linearGradient>
            <pattern id="fineNet" width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M8 0H0V8" stroke={backdrop.grid} fill="none" />
            </pattern>
          </defs>
          <g transform="rotate(25 570 500)">
            <path d="M139-150 H935 V1400 H139Z" fill="url(#courtFill)" />
            <path
              d="M182 -320V1500 M899 -200V1500 M186 100H899 M186 826H899 M540 58V876"
              stroke={backdrop.net}
              opacity=".76"
              strokeWidth="4"
              fill="none"
            />
            <path fill={backdrop.shadow} d="M137 470H940V555H137Z" opacity=".45" />
            <path fill={backdrop.lip} d="M137 403H940V475H137Z" />
            <path d="M137 403H940V475H137Z" fill="url(#fineNet)" />
            <path d="M137 403H940" stroke={paint.white} strokeWidth="6" />
            <path d="M139-150V1250M934-150V1250" stroke={backdrop.accent} strokeWidth="9" />
          </g>
        </svg>
      </div>
      <div className="velocity" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="hero-mobile">
        <Phone paused={paused} />
      </div>
      <div className="streak-sticker" aria-hidden="true">
        <div>
          <Flame strokeWidth={2.5} />
          <span>
            {tr('7 WIN')}
            <br />
            {tr('STREAK!')}
          </span>
        </div>
      </div>
      <div className="points-sticker">
        <span>
          <Avatar p={examples[1]} size={43} />
          <Check size={16} />
        </span>
        <div>
          {tr('Exact score!')}
          <strong>{tr('+5 PTS')}</strong>
        </div>
        <Zap size={26} fill="currentColor" />
      </div>
      <div className="flight" aria-hidden="true">
        <Ball size={215} />
      </div>
    </div>
  )
}
