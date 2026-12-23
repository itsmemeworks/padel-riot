import { paint, trophy, medalTiers } from './design'
import type { Honour } from '../shared/cup-race'
import { useId } from 'react'
import {
  Activity,
  Brain,
  Target,
  TrendingUp,
  TrendingDown,
  Utensils,
  Album,
  Armchair,
  ArrowLeftRight,
  Bird,
  Bomb,
  BrainCircuit,
  CalendarCheck,
  Castle,
  ChefHat,
  Clock3,
  Coffee,
  Copy,
  Croissant,
  Crosshair,
  Crown,
  Dice6,
  Dices,
  Donut,
  Drama,
  Droplets,
  Eye,
  Flag,
  Flame,
  Footprints,
  Gauge,
  Gem,
  Glasses,
  Globe,
  Hand,
  HandHelping,
  Handshake,
  HatGlasses,
  HeartHandshake,
  HeartPulse,
  Hexagon,
  History,
  House,
  KeyRound,
  Layers,
  Link,
  ListChecks,
  Medal,
  MicVocal,
  MoonStar,
  Mountain,
  Orbit,
  PanelsTopLeft,
  Plane,
  Repeat2,
  Rocket,
  ShieldCheck,
  ShieldHalf,
  Shuffle,
  Snowflake,
  Sparkles,
  Star,
  SunDim,
  Swords,
  TicketCheck,
  Timer,
  TimerReset,
  TrainFront,
  Trophy,
  Undo2,
  UserRoundCheck,
  Users,
  Waypoints,
  Wind,
  Zap,
} from 'lucide-react'
function Glint({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'}>
      <path
        className="gem"
        d="M0-14C1-3 4-1 12 0C3 2 1 4 0 14C-1 4-4 1-12 0C-4-1-1-3 0-14"
        fill={trophy.spark}
      />
    </g>
  )
}

export function GoldCup() {
  const id = useId().replaceAll(':', '')
  const fill = 'url(#' + id + '-metal)'
  const bowl = 'M61 52 Q58 135 89 161 Q109 178 130 178 Q151 178 171 161 Q202 135 199 52Z'
  return (
    <div className="prize-cup" aria-hidden="true">
      <svg viewBox="0 0 260 260" fill="none">
        <defs>
          <linearGradient id={id + '-metal'} x1="0" y1="0" x2="1" y2=".14">
            <stop stopColor={trophy.edge} />
            <stop offset=".12" stopColor={trophy.foot} />
            <stop offset=".27" stopColor={trophy.gleam} />
            <stop offset=".36" stopColor={trophy.tint} />
            <stop offset=".51" stopColor={trophy.face} />
            <stop offset=".68" stopColor={trophy.light} />
            <stop offset=".83" stopColor={trophy.shadow} />
            <stop offset=".94" stopColor={trophy.coat} />
            <stop offset="1" stopColor={trophy.flare} />
          </linearGradient>
          <linearGradient id={id + '-rim'} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={trophy.rimLight} />
            <stop offset=".43" stopColor={trophy.rimFace} />
            <stop offset="1" stopColor={trophy.rimShade} />
          </linearGradient>
          <linearGradient id={id + '-pedestal'}>
            <stop stopColor={trophy.plinthEdge} />
            <stop offset=".28" stopColor={trophy.plinthLight} />
            <stop offset=".56" stopColor={trophy.plinthFace} />
            <stop offset="1" stopColor={trophy.plinthShadow} />
          </linearGradient>
          <clipPath id={id + '-mask'}>
            <path d={bowl} />
          </clipPath>
        </defs>
        <ellipse cx="130" cy="241" rx="78" ry="10" fill={trophy.ground} opacity=".4" />
        <g className="lift-cup">
          {[0, 1].map((i) => (
            <g key={i} transform={i ? 'translate(260 0) scale(-1 1)' : ''}>
              <path
                d="M77 73Q45 52 31 67Q22 80 36 108C50 134 72 117 84 143"
                stroke={trophy.handle}
                strokeWidth="17"
                strokeLinecap="round"
              />
              <path
                d="M77 70Q45 49 31 64Q22 77 36 105C50 131 72 114 84 140"
                stroke={fill}
                strokeWidth="15"
                strokeLinecap="round"
              />
              <path
                d="M75 64Q42 44 29 62Q19 78 38 106"
                stroke={trophy.handleEdge}
                strokeWidth="3.6"
                strokeLinecap="round"
              />
              <path
                d="M56 73Q39 99 29 142L45 132L55 148Q53 104 69 73Z"
                fill={i ? trophy.ribbonLeft : trophy.ribbonRight}
              />
              <path
                d="M56 73Q50 100 57 120L64 111L69 122L69 73Z"
                fill={i ? trophy.foldLeft : trophy.foldRight}
              />
            </g>
          ))}
          <path
            d="M115 164Q122 184 111 196L96 205H164L149 196Q138 184 145 164Z"
            fill={fill}
            stroke={trophy.base}
            strokeWidth="1.5"
          />
          <path
            d="M99 203H161Q166 203 169 210L177 232H83L91 210Q94 203 99 203Z"
            fill={'url(#' + id + '-pedestal)'}
            stroke={trophy.baseEdge}
            strokeWidth="2"
          />
          <rect x="94" y="199" width="72" height="9" rx="4.5" fill={fill} />
          <rect x="107" y="213" width="46" height="13" rx="3" fill={fill} />
          <path
            d="M114 217H146M120 221H140"
            stroke={trophy.plaque}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <rect x="77" y="230" width="106" height="10" rx="3" fill={fill} />
          <rect x="77" y="230" width="106" height="2" rx="1" fill={trophy.plaqueEdge} />
          <path d={bowl} fill={fill} stroke={trophy.bowl} strokeWidth="3" />
          <path
            d="M72 57Q70 170 132 172Q192 170 191 60"
            stroke={trophy.bowlEdge}
            strokeWidth="3"
            opacity=".66"
          />
          <path d="M89 59Q80 131 103 149Q94 97 105 60Z" fill={trophy.bowlLight} opacity=".54" />
          <path d="M161 55Q182 104 153 159Q193 141 184 55Z" fill={trophy.bowlShade} opacity=".22" />
          <rect x="52" y="42" width="156" height="20" rx="9" fill={'url(#' + id + '-rim)'} />
          <ellipse
            cx="130"
            cy="45"
            rx="76"
            ry="6"
            fill={trophy.top}
            stroke={trophy.topEdge}
            strokeWidth="3"
          />
          <path d="M61 46Q130 41 199 46Q130 53 61 46" fill={trophy.topShade} opacity=".56" />
          <circle
            cx="130"
            cy="109"
            r="35"
            fill={trophy.badge}
            stroke={trophy.badgeEdge}
            strokeWidth="2"
          />
          <circle
            cx="130"
            cy="108"
            r="30"
            fill={'url(#' + id + '-rim)'}
            stroke={trophy.badgeFace}
            strokeWidth="3"
          />
          <path
            d="M125 85H143L133 102H149L117 131L125 111H110Z"
            fill={trophy.badgeShade}
            stroke={trophy.badgeLight}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <g clipPath={'url(#' + id + '-mask)'}>
            <path d="M0 20H25L-64 190H-89Z" fill={paint.white} opacity=".52" className="shine-sweep" />
          </g>
          <Glint x={58} y={50} s={1.4} />
          <Glint x={174} y={127} />
          <Glint x={153} y={208} s={0.76} />
        </g>
        <Glint x={19} y={155} s={0.8} />
        <Glint x={217} y={182} />
        <Glint x={157} y={19} s={0.82} />
      </svg>
    </div>
  )
}

export function MedalArt({ icon: Icon = Flame, tier = 0 }: { icon?: typeof Flame; tier?: number }) {
  const id = useId().replaceAll(':', '')
  const a = medalTiers[tier % medalTiers.length]
  return (
    <div className="medal-art" aria-hidden="true">
      <svg viewBox="0 0 222 240">
        <defs>
          <linearGradient id={id + '-m1'} x1=".1" y1="0" x2=".92" y2="1">
            {a.map((c, i) => (
              <stop offset={i / 4} stopColor={c} key={c} />
            ))}
          </linearGradient>
          <linearGradient id={id + '-m2'} x1=".4" y1="1" x2=".71" y2="0">
            {[...a].reverse().map((c, i) => (
              <stop offset={i / 4} stopColor={c} key={c} />
            ))}
          </linearGradient>
          <path
            id={id + '-poly'}
            d="M99 11Q111 5 123 11L197 52Q210 59 210 73V159Q210 176 196 184L124 226Q111 233 98 226L26 184Q12 176 12 159V73Q12 59 25 52Z"
          />
        </defs>
        {[1, 0.95, 0.89, 0.82].map((s, i) => (
          <use
            key={i}
            href={'#' + id + '-poly'}
            transform={'translate(111 118) scale(' + s + ') translate(-111 -118)'}
            fill={'url(#' + id + (i % 2 ? '-m2)' : '-m1)')}
            stroke={i % 2 ? a[3] : a[0]}
            strokeWidth="2"
          />
        ))}
        <path d="M31 104L124 36L173 65L45 162L31 154Z" fill={paint.white} opacity=".11" />
        <path
          d="M61 168L111 197L161 168"
          stroke={a[0]}
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
        <Glint x={36} y={71} />
        <Glint x={180} y={147} s={0.7} />
        <Icon
          x={58}
          y={61}
          width={106}
          height={106}
          style={{ filter: 'drop-shadow(0 4px 0 ' + a[4] + '66)' }}
          fill={Icon === Flame ? trophy.flame : 'none'}
          color={a[0]}
          strokeWidth={2.1}
        />
      </svg>
    </div>
  )
}

// Stable catalogue positions are also used by deep links and the native icon sheet.
const artwork = [
  TicketCheck,
  Trophy,
  HeartPulse,
  Flame,
  CalendarCheck,
  Orbit,
  House,
  Donut,
  Swords,
  ShieldCheck,
  MoonStar,
  Handshake,
  Timer,
  HatGlasses,
  Crown,
  Zap,
  Eye,
  Gauge,
  Layers,
  Plane,
  Clock3,
  Star,
  Coffee,
  Medal,
  Armchair,
  TimerReset,
  Sparkles,
  Album,
  Copy,
  ChefHat,
  Footprints,
  PanelsTopLeft,
  Gem,
  Dice6,
  Rocket,
  Hand,
  Wind,
  Snowflake,
  MicVocal,
  Waypoints,
  Globe,
  ShieldHalf,
  Crosshair,
  Flag,
  SunDim,
  Activity,
  Dices,
  History,
  Drama,
  Undo2,
  Bird,
  HeartHandshake,
  Users,
  BrainCircuit,
  Droplets,
  TrainFront,
  Mountain,
  Croissant,
  HandHelping,
  Link,
  ListChecks,
  Bomb,
  ArrowLeftRight,
  Repeat2,
  Hexagon,
  UserRoundCheck,
  Shuffle,
  Glasses,
  KeyRound,
  Castle,
]
const finishes = [
  1, 2, 5, 0, 4, 3, 1, 5, 0, 1, 3, 4, 0, 3, 2, 0, 3, 1, 2, 1, 4, 2, 0, 4, 2, 3, 4, 1, 3, 2, 1, 4, 2, 0,
  5, 2, 0, 1, 3, 4, 3, 2, 4, 5, 0, 1, 3, 3, 5, 1, 4, 5, 1, 3, 4, 1, 2, 0, 5, 2, 1, 0, 3, 4, 5, 4, 3, 1,
  2, 2,
]
const cupIcons = {
  champion: Crown,
  second: Medal,
  pair: Handshake,
  calls: Brain,
  margin: Target,
  rise: TrendingUp,
  bottle: TrendingDown,
  spoon: Utensils,
}
const metal = { champion: 2, second: 1, pair: 3, calls: 4, margin: 0, rise: 4, bottle: 5, spoon: 0 }
export function CupMedal({ kind }: { kind: Honour['kind'] }) {
  return <MedalArt icon={cupIcons[kind]} tier={metal[kind]} />
}
export function BadgeArt({ index }: { index: number }) {
  return <MedalArt icon={artwork[index] ?? Trophy} tier={finishes[index] ?? 2} />
}
