import {
  CalendarDays,
  ChartNoAxesColumn,
  Flame,
  Gauge,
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
import { terms } from '../launch'
import { Scene, Title } from './Scene'

const included = () =>
  [
    [CalendarDays, tr('Find a time'), '#find-time'],
    [Shuffle, tr('Fair rotation'), '#draw'],
    [Users, tr('Team draws'), '#teams'],
    [ChartNoAxesColumn, tr('Head-to-head'), '#numbers'],
    [Zap, tr('Prediction league'), '#picks'],
    [MessagesSquare, tr('Match chat'), '#chat'],
    [Share2, tr('WhatsApp preview'), '#match-day'],
    [Gauge, tr('Ranking replay'), '#replay'],
    [Trophy, tr('Season cups'), '#cup'],
    [Medal, tr('Achievements'), '#demo/achievements/p0'],
    [Flame, tr('Wrapped'), '#demo/wrapped'],
    [Palette, tr('Squad style'), '#demo/style'],
    [ChartNoAxesColumn, tr('Overall scores'), '#demo/stats'],
    [Users, tr('Team matchups'), '#demo/stats/teams'],
    [Gauge, tr('Who’s carrying who?'), '#demo/stats/carry'],
    [Medal, tr('Squad records'), '#demo/stats/records'],
  ] as const

/** The whole app, whoever runs it. */
export function Plans() {
  return (
    <Scene id="plans">
      <div className="rw-long">
        <Title id="plans" text={tr('Everything’s included.')} em={8} />
        <p className="rw-terms">{terms.short()}</p>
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
      </div>
    </Scene>
  )
}
