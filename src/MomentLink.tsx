import { paint, milestone } from './design'
import { ArrowUpRight } from 'lucide-react'
import { useClub } from './context'

type Scene = 'wrapped' | 'badges' | 'cup'

// The cards, rosette and trophy can move independently of the label and
// hit area. All three still read as distinct shapes with motion switched off.
export function MomentArt({ scene }: { scene: Scene }) {
  return (
    <svg className={'moment-art art-' + scene} aria-hidden="true" viewBox="0 0 104 90" fill="none">
      {scene === 'wrapped' ? (
        <g stroke="var(--surface)" strokeWidth="2.5" strokeLinejoin="round">
          <g transform="rotate(-17 51 63)">
            <rect
              className="story-left"
              x="16"
              y="17"
              width="47"
              height="60"
              rx="8"
              fill={milestone.book}
            />
          </g>
          <g transform="rotate(17 53 63)">
            <rect
              className="story-right"
              x="41"
              y="17"
              width="47"
              height="60"
              rx="8"
              fill="var(--lime)"
            />
          </g>
          <g className="story-cover">
            <rect
              x="28"
              y="9"
              width="48"
              height="64"
              rx="8"
              fill={'var(--kit-face, ' + milestone.cover + ')'}
            />
            <path d="M36 18h9m3 0h9m3 0h8" stroke={paint.white} strokeWidth="2" strokeLinecap="round" />
            <path d="M57 26 38 46h12l-4 15 20-22H54z" fill={paint.white} stroke={paint.white} />
          </g>
        </g>
      ) : scene === 'badges' ? (
        <g className="award-mark">
          <path fill={milestone.ribbon} d="m35 47 20 8-15 29-6-12-14 2z" />
          <path fill={milestone.ribbonLight} d="m69 47-20 8 15 29 6-12 14 2z" />
          <path
            d="m52 6 8 5 10 1 4 8 7 6-1 10 1 9-7 6-4 9-10 1-8 5-8-5-10-1-4-9-7-6 1-9-1-10 7-6 4-8 10-1z"
            fill={milestone.coin}
          />
          <circle cx="52" cy="36" r="22" fill={milestone.coinEdge} />
          <path d="m52 20 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill={milestone.star} />
        </g>
      ) : (
        <g className="award-mark" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M31 23H14c0 20 9 25 23 25m36-25h17c0 20-9 25-23 25"
            stroke={milestone.cup}
            strokeWidth="6"
          />
          <path d="M47 50h10v15l10 5H37l10-5z" fill={milestone.cupShade} />
          <path d="M28 13h48c0 28-5 44-24 44S28 41 28 13" fill={milestone.cupLight} />
          <path d="M37 23c1 12 3 17 7 20" stroke={milestone.cupEdge} strokeWidth="5" />
          <rect
            x="29"
            y="69"
            width="46"
            height="11"
            rx="3"
            fill={'var(--kit-face, ' + milestone.court + ')'}
          />
        </g>
      )}
      <g fill="var(--accent)">
        <path className="glint" d="M87 1q0 10 10 10-10 0-10 10 0-10-10-10 10 0 10-10" />
        <path className="glint" d="M9 43q0 7 7 7-7 0-7 7 0-7-7-7 7 0 7-7" />
      </g>
    </svg>
  )
}

export function MomentLink({
  scene,
  title,
  detail,
  to,
}: {
  scene: Scene
  title: string
  detail: string
  to: string
}) {
  const { go } = useClub()
  return (
    <button className="card poster-link touch" onClick={() => go(to)}>
      <MomentArt scene={scene} />
      <span className="moment-copy">
        <b>{title}</b>
        <span>{detail}</span>
      </span>
      <ArrowUpRight className="moment-arrow" aria-hidden="true" />
    </button>
  )
}
