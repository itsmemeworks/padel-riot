import {
  CalendarDays,
  ChartNoAxesColumn,
  Flame,
  Gauge,
  MapPin,
  Medal,
  MessagesSquare,
  Palette,
  Share2,
  Shuffle,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import { tr } from '../../language'
import { Title } from './Scene'

const included = () =>
  [
    [CalendarDays, tr('Find a time'), '#find-time'],
    [MessagesSquare, tr('Match chat'), '#chat'],
    [MapPin, tr('Any court, any app'), '#any-court'],
    [Shuffle, tr('Fair rotation'), '#draw'],
    [Users, tr('Team draws'), '#teams'],
    [Zap, tr('Prediction league'), '#picks'],
    [Share2, tr('WhatsApp preview'), '#match-day'],
    [ChartNoAxesColumn, tr('Head-to-head'), '#numbers'],
    [Gauge, tr('Ranking replay'), '#replay'],
    [Trophy, tr('Season cups'), '#cup'],
    [Medal, tr('Achievements'), '#demo/achievements/p0'],
    [Flame, tr('Wrapped'), '#demo/wrapped'],
    [Palette, tr('Squad style'), '#demo/style'],
    [Users, tr('Team matchups'), '#demo/stats/teams'],
    [Gauge, tr('Who’s carrying who?'), '#demo/stats/carry'],
    [Medal, tr('Squad records'), '#demo/stats/records'],
  ] as const

/** The whole app at a glance. Each one opens where you can try it. */
export function Included() {
  return (
    <>
      <Title id="included" text={tr('Everything’s included.')} em={12} />
      <ul className="rw-included">
        {included().map(([Icon, label, to]) => (
          <li key={label}>
            <a href={to}>
              <Icon size={19} aria-hidden="true" />
              {label}
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}
