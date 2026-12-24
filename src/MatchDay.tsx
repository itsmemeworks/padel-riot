import { useRef, useState, useEffect } from 'react'
import {
  CalendarCheck,
  CheckCheck,
  ChevronRight,
  MessageCircle,
  Repeat,
  Search,
  Send,
} from 'lucide-react'
import type { Group, Game } from '../shared/model'
import { Toggle } from './ui'
import { CardColours } from './CardStyle'
import './scorecard.css'
import { useVisible } from './Theatre'
import { tr } from './language'
import { useResultArt } from './useCardArt'

export function MatchDay({ g, m }: { g: Group; m: Game }) {
  const [personal, toggle] = useState(true)
  const [night, setNight] = useState(false)
  const preview = useRef<HTMLDivElement>(null)
  const visible = useVisible(preview)
  const [seen, reveal] = useState(false)
  useEffect(() => {
    if (visible) reveal(true)
  }, [visible])
  const { art, text } = useResultArt(g, m, personal, seen, night)
  const share = '#demo/match/' + m.id + (personal ? '/share' : '/share-anon') + (night ? '-night' : '')
  const links = [
    [
      CalendarCheck,
      'Playtomic',
      tr('Paste the full share message or read the time from a screenshot.'),
      '#demo/book',
    ],
    [
      MessageCircle,
      tr('Match chat'),
      tr('Sort lifts, find a fourth and see who’s read the plan.'),
      '#demo/chat/next',
    ],
    [
      CheckCheck,
      tr('Final score'),
      tr('All four can approve or correct it. No objections in 12 hours? It counts.'),
      '#demo/match/review',
    ],
    [
      Search,
      tr('Find that 7–6'),
      tr('Search by player, club, date or score. Settle it before the rematch.'),
      '#demo/matches/results',
    ],
    [
      Repeat,
      tr('Same time next week?'),
      tr('Reuse the details and get fresh replies.'),
      '#demo/rematch/' + m.id,
    ],
  ] as const
  return (
    <section className="match-proof" id="match-day" aria-labelledby="proof-head">
      <div className="frame feature arrive">
        <div className="sell">
          <div className="label">
            <Send aria-hidden="true" />
            {tr('WhatsApp preview')}
          </div>
          <h2 id="proof-head">
            {tr('Won the decider?')} <em>{tr('Send proof.')}</em>
          </h2>
          <p>
            {tr(
              'Pick a colour, add your catchphrase and send the score. Chats and booking links stay private.',
            )}
          </p>
          <details className="site-fold proof-steps">
            <summary>
              {tr('How it works')} <ChevronRight aria-hidden />
            </summary>
            <div className="match-steps">
              {links.map(([Icon, title, body, link]) => (
                <a key={link} href={link}>
                  <Icon aria-hidden="true" />
                  <span>
                    <b>{title}</b>
                    <small>{body}</small>
                  </span>
                  <ChevronRight aria-hidden="true" />
                </a>
              ))}
            </div>
          </details>
        </div>
        <div className="match-print" ref={preview}>
          <a className="paper-card" href={share} aria-busy={seen && !art}>
            {art?.url ? (
              <img src={art.url} width={1080} height={1080} alt={text} />
            ) : (
              <span>{text}</span>
            )}
          </a>
          <div className="paper-options">
            <CardColours night={night} setNight={setNight} />
            <Toggle on={personal} onChange={toggle} disabled={typeof document === 'undefined'}>
              {tr('Names and avatars')}
            </Toggle>
            <a className="btn primary compact" href={share}>
              {tr('Share card')} <ChevronRight aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
