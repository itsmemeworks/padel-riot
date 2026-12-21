import { useState } from 'react'
import { CalendarCheck, ChartNoAxesCombined, MessageCircle, Shuffle, Trophy } from 'lucide-react'
import { tr } from './language'

// The same stories appear during setup and when a new member is approved.
export function highlights() {
  return [
    [
      CalendarCheck,
      tr('Fair rotation'),
      tr('Paste a Playtomic booking. Everyone taps in or out and you can see who’s due a rest.'),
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
      tr('React in match chat. All four players can approve the score or suggest a correction.'),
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
      <div aria-live="polite" aria-atomic="true">
        <p key={current}>{description}</p>
      </div>
    </section>
  )
}
