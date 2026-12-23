import { trend } from './design'
import { useState } from 'react'
import { CalendarCheck, ChartNoAxesCombined, MessageCircle, Shuffle, Trophy } from 'lucide-react'
import { Avatar, Ball } from './ui'
import { BellRing, Check, Medal, Star, Timer } from 'lucide-react'
import type { Player } from './display'
import { tr } from './language'

// The same stories appear during setup and when a new member is approved.
export function highlights() {
  return [
    [
      CalendarCheck,
      tr('Fair rotation'),
      tr('Find a time or paste a Playtomic booking. Tap in or out and see who’s due a rest.'),
    ],
    [
      Shuffle,
      tr('Team draws'),
      tr(
        'Watch the draw live or replay it. Even from the bench, an exact prediction earns five points.',
      ),
    ],
    [
      MessageCircle,
      tr('Match chat'),
      tr('Chat as soon as a match is booked. Afterwards, all four can approve or correct the score.'),
    ],
    [
      ChartNoAxesCombined,
      tr('Live stats'),
      tr('Find your best partner, follow winning streaks and check who really leads your rivalry.'),
    ],
    [Trophy, tr('Season cups'), tr('Play a Cup, earn badges and share your monthly or yearly Wrapped.')],
  ] as const
}

export function FeatureTour({ start = 0 }: { start?: number }) {
  const [current, pick] = useState(start)
  const list = highlights()
  const [, title, description] = list[current]
  return (
    <section className="feature-tour" aria-label={tr('Inside Padel Riot')}>
      <div className="tour-top">
        <div className="tour-titles">
          <div>{tr('Inside Padel Riot')}</div>
          <strong>{title}</strong>
        </div>
        <div className="tour-controls">
          {list.map(([Icon, label], i) => (
            <button
              key={i}
              type="button"
              aria-label={label}
              title={label}
              aria-pressed={i === current}
              onClick={() => pick(i)}
            >
              <Icon aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
      <StoryArt
        key={current}
        scene={(['squad', 'draw', 'chat', 'stats', 'cup'] as const)[current]}
        compact
      />
      <div aria-live="polite" aria-atomic="true">
        <p key={current}>{description}</p>
      </div>
    </section>
  )
}

export function StoryArt({
  scene,
  compact = false,
  people = [],
}: {
  scene: string
  compact?: boolean
  people?: Player[]
}) {
  const face = (n: number, size = 45) => (
    <Avatar
      size={size}
      decorative
      p={people[n] ?? { name: '', id: 'sample' + n, avatar: [1, 3, 4, 2, 0][n] }}
    />
  )
  const v = (key: number) => (
    <span className={'float-face face-' + key} key={key}>
      {face(key)}
      {key === 0 && <Check />}
    </span>
  )
  return (
    <div className={'story-art art-' + scene + (compact ? ' mini' : '')} aria-hidden="true">
      <div className="story-scale">
        {scene === 'squad' && (
          <>
            <div className="story-court">
              <i />
              <i />
              <i />
            </div>
            {[0, 1, 2, 3].map(v)}
            <Ball size={35} className="story-ball" />
          </>
        )}
        {scene === 'draw' && (
          <>
            {[0, 2].map((i) => (
              <div className={'story-pair side-' + i} key={i}>
                <b>{i ? 'B' : 'A'}</b>
                <div>
                  {face(i, 53)}
                  {face(i + 1, 53)}
                </div>
              </div>
            ))}
            <i className="story-versus">VS</i>
          </>
        )}
        {scene === 'call' && (
          <div className="story-call">
            <div>
              {face(0, 37)}
              {face(1, 37)}
            </div>
            <b>2</b>
            <i>–</i>
            <b>1</b>
            <div>
              {face(2, 37)}
              {face(3, 37)}
            </div>
            <span>
              <Star /> +5
            </span>
          </div>
        )}
        {scene === 'chat' && (
          <>
            <div className="ticker left">
              {face(0, 41)}
              <div>{tr('Same time Thursday?')}</div>
            </div>
            <div className="ticker right">
              <div>
                {tr('I’m in')} <Check />
              </div>
              {face(1, 41)}
            </div>
            <span className="story-react">🔥 2</span>
          </>
        )}
        {scene === 'stats' && (
          <>
            <div className="story-board">
              <svg viewBox="0 0 264 109" fill="none">
                <path d="M0 30H264M0 58H264M0 86H264" stroke={trend.rule} strokeDasharray="4 5" />
                <path
                  className="story-line"
                  d="M2 87L37 75L72 80L112 46L154 58L193 34L208 39L240 15"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {face(0, 42)}
              <b>+12%</b>
            </div>
          </>
        )}
        {scene === 'cup' && (
          <>
            <div className="story-award">
              <Medal />
              <Trophy />
              <Star />
            </div>
            <div className="story-podium">
              {[2, 1, 3].map((n) => (
                <div key={n}>
                  {face(n - 1, 36)}
                  <b>{n}</b>
                </div>
              ))}
            </div>
          </>
        )}
        {scene === 'alert' && (
          <>
            <div className="story-alert">
              <i>
                <Timer />
              </i>
              <b>{tr('Next match')}</b>
              <strong>19:00</strong>
            </div>
            <div className="story-alert">
              <i>
                <BellRing />
              </i>
              <b>{tr('Teams are locked')}</b>
              <div>
                {face(0, 36)}
                {face(1, 36)}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
