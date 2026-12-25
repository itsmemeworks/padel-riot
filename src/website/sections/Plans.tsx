import {
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  Cloud,
  Flame,
  Gauge,
  Medal,
  MessagesSquare,
  Palette,
  Play,
  Server,
  Share2,
  Shuffle,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { upstream } from '../../../shared/source'
import { GitHubMark } from '../../GitHubMark'
import { tr } from '../../language'
import { Choice } from '../kit'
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
const hosting = () => [
  [tr('Squad size'), tr('No squad size limit'), tr('4–16 players')],
  [
    tr('Squad storage'),
    tr(
      '16 MB per squad. At 90%, new photos, chat and imports pause. You can still book and save scores.',
    ),
    tr('You set the limit'),
  ],
  [tr('Membership'), tr('Play in multiple squads'), tr('One squad per installation')],
  [tr('Hosting'), tr('We run it for you'), tr('Your Cloudflare account')],
  [tr('Upgrades'), tr('Unlimited, installed automatically'), tr('You install each release')],
  [tr('Backups'), tr('Managed by Padel Riot'), tr('You manage and restore them')],
  [tr('Support'), tr('Private support and replies in the app'), 'GitHub Discussions'],
  [
    tr('After the first month'),
    tr('£1.49 a month per player across linked squads'),
    tr('No Padel Riot subscription.'),
  ],
]
const features = () => [
  tr('Find a time'),
  tr('Playtomic imports, bookings and availability'),
  tr('Sit-out rotation and live team draws'),
  tr('Two courts, reserves and standby'),
  tr('Balanced pairs and Social eight'),
  tr('Match chat, reactions and predictions'),
  tr('Score approval and corrections'),
  tr('WhatsApp scorecards and rematches'),
  tr('Partner stats, form and head-to-head'),
  tr('Cups, achievements and Wrapped'),
  tr('Device linking and match alerts'),
  tr('Squad colours, logo and sounds'),
  tr('Match history and CSV export'),
]

function Comparison() {
  const [table, show] = useState<'hosting' | 'features'>('hosting')
  const name = table === 'features' ? tr('Match features') : tr('Hosting')
  return (
    <div className="rw-compare">
      <div className="rw-compare-top">
        <h3>{tr('Compare plans')}</h3>
        <Choice
          name={tr('Compare plans')}
          value={table}
          set={show}
          items={[
            ['hosting', tr('Hosting')],
            ['features', tr('Match features')],
          ]}
        />
      </div>
      <table aria-label={name}>
        <thead>
          <tr>
            <th scope="col">{name}</th>
            <th scope="col">
              <Cloud size={18} aria-hidden="true" /> Cloud
            </th>
            <th scope="col">
              <Server size={18} aria-hidden="true" /> {tr('Self-host')}
            </th>
          </tr>
        </thead>
        <tbody>
          {table === 'hosting'
            ? hosting().map(([label, managed, own]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{managed}</td>
                  <td>{own}</td>
                </tr>
              ))
            : features().map((label) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>
                    <Check role="img" aria-label={tr('Included in both')} size={20} />
                  </td>
                  <td>
                    <Check role="img" aria-label={tr('Included in both')} size={20} />
                  </td>
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  )
}

/** Everything someone weighing up the two plans still wants to know. */
export function Plans() {
  return (
    <Scene id="plans">
      <div className="rw-long">
        <Title id="plans" text={tr('Included in both')} em={9} />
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
        <Comparison />
        <div className="rw-self">
          <div>
            <h3>{tr('Free self-hosting')}</h3>
            <p>
              {tr('Deploy one squad in your Cloudflare account. Your data stays there.')}{' '}
              {tr('You manage updates and backups.')}
            </p>
            <p>
              {tr('The software is free. Your provider’s usage limits and charges apply.')}{' '}
              <a
                className="rw-link"
                href="https://developers.cloudflare.com/workers/platform/pricing/"
                target="_blank"
                rel="noreferrer"
              >
                {tr('Cloudflare usage limits')}
              </a>
            </p>
          </div>
          <div className="rw-row">
            <a className="rw-btn" href="#install">
              <Cloud size={19} aria-hidden="true" /> {tr('Deploy to Cloudflare')}
            </a>
            <a className="rw-btn soft" href="#install/practice">
              <Play size={18} aria-hidden="true" /> {tr('Practise first')}
            </a>
            <a className="rw-btn soft" href={upstream} target="_blank" rel="noreferrer">
              <GitHubMark /> {tr('View on GitHub')}
            </a>
            <a
              className="rw-btn soft"
              href={upstream + '/discussions/5'}
              target="_blank"
              rel="noreferrer"
            >
              <MessagesSquare size={19} aria-hidden="true" /> {tr('Join the discussion')}
            </a>
          </div>
        </div>
      </div>
    </Scene>
  )
}
