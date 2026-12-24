import { tr } from './language'
import { useState } from 'react'
import { upstream, cloudSite } from '../shared/source'
import { GitHubMark } from './GitHubMark'
import {
  ChevronRight,
  Cloud,
  Server,
  CalendarDays,
  Gauge,
  Medal,
  Palette,
  Share2,
  ChartNoAxesColumn,
  Check,
  Flame,
  MessagesSquare,
  Play,
  Shuffle,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import { hostedLink } from './siteSamples'

function PlanComparison() {
  const [gameplay, setGame] = useState(false)
  const hosting = [
    [tr('Squad size'), tr('No squad size limit'), tr('4–16 players')],
    [tr('Membership'), tr('Play in multiple squads'), tr('One squad per installation')],
    [tr('Hosting'), tr('We run it for you'), tr('Your Cloudflare account')],
    [tr('Upgrades'), tr('Unlimited, installed automatically'), tr('You install each release')],
    [tr('Backups'), tr('Managed by Padel Riot'), tr('You manage and restore them')],
    [tr('Support'), tr('Private support and replies in the app'), 'GitHub Discussions'],
    [
      tr('After the beta'),
      tr('£1.49 a month per player across linked squads'),
      tr('No Padel Riot subscription.'),
    ],
  ] as const
  const features = [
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
  return (
    <section className="plan-comparison" aria-labelledby="compare-title">
      <div className="comparison-top">
        <h3 id="compare-title">{tr('Compare plans')}</h3>
        <div role="group" aria-label={tr('Compare plans')}>
          <button type="button" aria-pressed={!gameplay} onClick={() => setGame(false)}>
            {tr('Hosting')}
          </button>
          <button type="button" aria-pressed={gameplay} onClick={() => setGame(true)}>
            {tr('Match features')}
          </button>
        </div>
      </div>
      <table aria-label={gameplay ? tr('Match features') : tr('Hosting')}>
        <thead>
          <tr>
            <th scope="col">{gameplay ? tr('Match features') : tr('Hosting')}</th>
            <th scope="col">
              <Cloud size={18} aria-hidden="true" /> Cloud
            </th>
            <th scope="col">
              <Server size={18} aria-hidden="true" /> {tr('Self-host')}
            </th>
          </tr>
        </thead>
        <tbody>
          {gameplay
            ? features.map((label) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {['cloud', 'own'].map((type) => (
                    <td key={type}>
                      <Check role="img" aria-label={tr('Included in both')} size={20} />
                    </td>
                  ))}
                </tr>
              ))
            : hosting.map(([label, managed, own]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{managed}</td>
                  <td>{own}</td>
                </tr>
              ))}
        </tbody>
      </table>
    </section>
  )
}
export function Hosting() {
  const included = [
    [CalendarDays, tr('Find a time'), '#find-time'],
    [Shuffle, tr('Fair rotation'), '#draw'],
    [Users, tr('Team draws'), '#teams'],
    [ChartNoAxesColumn, tr('Head-to-head'), '#numbers'],
    [Zap, tr('Prediction league'), '#picks'],
    [MessagesSquare, tr('Match chat'), '#demo/chat/next'],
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
  return (
    <section className="frame hosting arrive" id="hosting" aria-labelledby="hosting-heading">
      <div className="plan-heading">
        <div className="label">
          <Server /> {tr('Hosting & pricing')}
        </div>
        <h2 id="hosting-heading">
          {tr('Your squad.')} <em>{tr('Your call.')}</em>
        </h2>
      </div>
      <div className="host-choices">
        <article className="host-future">
          <header>
            <Cloud aria-hidden="true" />
            <h3>Padel Riot Cloud</h3>
            <span>{tr('Free beta')}</span>
          </header>
          <div className="host-price">
            <strong>{tr('£0')}</strong>
            <p>
              {tr('Free beta. No automatic charges.')}
              <br />
              {tr('No card needed')}
            </p>
          </div>
          <ul>
            <li>
              <Check />
              {tr('We host your squad and handle updates. No Cloudflare account needed.')}
            </li>
            <li>
              <Check />
              {tr('No squad size limit')}
            </li>
            <li>
              <Check />
              {tr('Private support and replies in the app')}
            </li>
          </ul>
          <div className="host-terms-box">
            <strong>{tr('After the beta, £1.49 per player per month.')}</strong>
            <p>
              {tr(
                'Setup and bookings stay free. Each of the four on court needs their own pass to record results. One pass covers the whole month.',
              )}
            </p>
            <p>
              {tr(
                'Each squad starts with 16 MB. We reserve the last 10% for matches. At 90%, new photos, chat messages and imports pause. You can still book and confirm scores.',
              )}
            </p>
          </div>
          <div className="plan-links">
            <a className="btn primary tall" href={hostedLink(cloudSite, 'create')} rel="noreferrer">
              {tr('Create a squad')} <ChevronRight size={18} />
            </a>
          </div>
        </article>
        <article className="self-choice">
          <header>
            <Server aria-hidden="true" />
            <h3>{tr('Free self-hosting')}</h3>
            <span>{tr('Open source')}</span>
          </header>
          <div className="host-price">
            <strong>{tr('£0')}</strong>
            <p>
              {tr('No Padel Riot subscription.')}
              <br />
              {tr('4–16 players')}
            </p>
          </div>
          <ul>
            <li>
              <Check />
              {tr('Deploy one squad in your Cloudflare account. Your data stays there.')}
            </li>
            <li>
              <Check />
              {tr('You manage updates and backups.')}
            </li>
          </ul>
          <div className="host-terms-box">
            <p>
              {tr('The software is free. Your provider’s usage limits and charges apply.')}{' '}
              <a
                href="https://developers.cloudflare.com/workers/platform/pricing/"
                rel="noreferrer"
                target="_blank"
              >
                {tr('Cloudflare usage limits')}
              </a>
            </p>
          </div>
          <div className="plan-links install-routes">
            <a className="btn tall" href={upstream} target="_blank" rel="noreferrer">
              <GitHubMark /> {tr('View on GitHub')}
            </a>
            <a className="btn tall setup-cloudflare" href="#install">
              <Cloud size={19} />
              {tr('Deploy to Cloudflare')}
            </a>
          </div>
        </article>
      </div>
      <details className="site-fold plan-examples">
        <summary>
          {tr('Included in both')} <ChevronRight aria-hidden />
        </summary>
        <div className="plan-included">
          <div>
            {included.map(([Icon, label, url]) => (
              <a key={label} href={url}>
                <Icon size={17} />
                {label}
              </a>
            ))}
          </div>
        </div>
      </details>
      <details className="site-fold plan-more">
        <summary>
          {tr('Compare plans')} <ChevronRight aria-hidden />
        </summary>
        <PlanComparison />
      </details>
      <div className="project-links">
        <a className="project-link host-rehearsal" href="#install/practice">
          <Play size={18} /> {tr('Practise first')}
        </a>
        <a className="project-link" href={upstream + '/discussions/5'} target="_blank" rel="noreferrer">
          <MessagesSquare size={20} aria-hidden="true" /> {tr('Join the discussion')}
        </a>
      </div>
    </section>
  )
}
