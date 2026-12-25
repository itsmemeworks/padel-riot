import {
  CalendarDays,
  ChartNoAxesColumn,
  Cloud,
  Flame,
  Gauge,
  Medal,
  MessagesSquare,
  Palette,
  Play,
  Share2,
  Shuffle,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import { upstream } from '../../../shared/source'
import { GitHubMark } from '../../GitHubMark'
import { tr } from '../../language'
import { terms } from '../launch'
import { StartFree } from './Hero'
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
/** What's asked, then the answer with us, then on your own server. */
const differences = () => [
  [tr('Best for'), tr('Everyone'), tr('Someone who already looks after a server')],
  [tr('Cost'), terms.short(), tr('Free. Your hosting provider may charge for heavy use.')],
  [
    tr('Squad storage'),
    tr('We look after it. Keep every match and all your stats.'),
    tr('You set the limit'),
  ],
  [
    tr('Getting started'),
    tr('Name your squad and invite your mates'),
    tr('Set it up in your own Cloudflare account'),
  ],
  [tr('Updates and backups'), tr('We do them'), tr('You do them')],
  [tr('Help'), tr('Message us in the app'), tr('Ask the community on GitHub')],
  [tr('Squads'), tr('Any size, and you can join more than one'), tr('One squad of 4 to 16 players')],
]

function Comparison() {
  return (
    <div className="rw-compare">
      <div className="rw-compare-top">
        <Title id="plans" text={tr('What’s the difference?')} em={6} />
        <p>{tr('It’s the same app. The only question is who looks after it.')}</p>
      </div>
      <table aria-labelledby="plans-title">
        <thead>
          <tr>
            <td />
            <th scope="col">{tr('With us')}</th>
            <th scope="col">{tr('On your own server')}</th>
          </tr>
        </thead>
        <tbody>
          {differences().map(([label, us, own]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{us}</td>
              <td>{own}</td>
            </tr>
          ))}
          <tr>
            <td />
            <td>
              <StartFree />
            </td>
            <td>
              <a className="rw-link" href="#install">
                {tr('Set it up')}
              </a>
            </td>
          </tr>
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
        <Comparison />
        <h3>{tr('Every feature, either way')}</h3>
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
        <div className="rw-self">
          <div>
            <h3>{tr('Run it yourself')}</h3>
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
