import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { cloudSite, upstream } from '../../../shared/source'
import { sitePrefix, sourceUrl } from '../../edition'
import { languageQuery, tr } from '../../language'
import { terms } from '../launch'
import { StoreButtons } from '../StoreButtons'
import { PlayApp, StartFree } from './Hero'
import { Included } from './Included'
import { Scene, Title } from './Scene'

const bits = () => [
  [tr('Two courts for eight'), tr('One set of replies, two scores.')],
  [tr('Reserves step in'), tr('Someone’s calf goes, next in line gets the nod.')],
  [tr('Old results'), tr('Bring them with you. Even the bad ones.')],
  [tr('Your catchphrases'), tr('Add the group’s own, sound clips included.')],
  [tr('Your colours'), tr('A badge and a look for the squad.')],
  [tr('Ten languages'), tr('Play in Spanish, reply in Swedish.')],
  [tr('Nothing to install'), tr('It works in any browser too. Handy for Nico.')],
  [tr('Same time next week?'), tr('Ask before the second beer. Everyone says yes.')],
]
export const questions = (): [string, ReactNode][] => [
  [
    tr('What is Padel Riot?'),
    tr(
      'An app for groups of 4 to 16 mates who play padel together. It finds a night that works, draws the teams, gets everyone to agree the score and keeps the table. It works in any browser.',
    ),
  ],
  [
    tr('What happens after the first month?'),
    <>
      {tr('Nothing is charged automatically. You choose whether to carry on.')}{' '}
      {tr(
        'It’s £1.49 per player a month. Joining, organising and adding bookings stay free. You only need a pass to record a match you played in, and one pass covers all your squads.',
      )}
    </>,
  ],
  [
    tr('Which version should I pick?'),
    <>
      {tr(
        'Start with us. It’s free for a month and there’s nothing to set up. If someone in your group already looks after a server, they can run it for nothing. It’s the same app.',
      )}{' '}
      <a className="rw-link" href="#hosting">
        {tr('Start free')}
      </a>
    </>,
  ],
  [
    tr('Is running it yourself really free?'),
    <>
      {tr(
        'Yes. The software is free and open source, with no subscription. You look after updates and backups, and your hosting provider may charge if you go over its limits.',
      )}{' '}
      <a className="rw-link" href="#install">
        {tr('How it works')}
      </a>
    </>,
  ],
  [
    tr('Do the apps work with our own server?'),
    tr('Yes. Type in your server’s address when you sign in. It’s the same app, with no subscription.'),
  ],
  [
    tr('Does it book the court?'),
    tr(
      'No. Book wherever you like, then share the booking here or type it in. Nothing goes back to Playtomic.',
    ),
  ],
  [tr('Can strangers join?'), tr('No. It’s invite only, and your organiser lets each person in.')],
  [
    tr('Do we all need to install the app?'),
    tr(
      'No. Open your invite in a browser, pick a nickname and ask to join. Your organiser approves you. Checking the four digits privately is optional.',
    ),
  ],
  [
    tr('What if nobody can do Thursday?'),
    tr(
      'Open Matches → Find a game. Pick a week and let everyone tap their free mornings, afternoons and evenings. You’ll see which times work for four and who’s still to reply. Once you book a court, everyone confirms the exact time.',
    ),
  ],
  [
    tr('What happens if eleven people say yes?'),
    tr(
      'Check you’ve got the right date. On one court, four play and seven are reserves. Book two courts for a friendly and eight play, with three on standby. Choose rotation or a random draw.',
    ),
  ],
  [
    tr('Can we draw the teams again?'),
    tr(
      'You can watch it again. You’ll still be playing with Finn. If someone actually drops out, the next reserve takes their place and the other three keep theirs.',
    ),
  ],
  [
    tr('Can we argue about the score?'),
    tr(
      'Best done while you can still remember who served. All four players can approve the score or suggest a correction. An unchallenged score counts after 12 hours. A correction pauses the clock until all four agree.',
    ),
  ],
  [tr('We’re all intermediate. Is that OK?'), tr('Everyone is. That’s what the table’s for.')],
  [tr('Will it fix my bandeja?'), tr('No. It will keep an accurate record of the results, though.')],
  [
    tr('Who can see our results?'),
    tr(
      'Only approved squad members can see results. Anyone with a valid invite, even a forwarded one, can see the squad and organiser names, player count and the day of the next match if known. If photos are on, they can also see current players’ photos.',
    ),
  ],
]

function Footer() {
  return (
    <footer className="rw-foot-links">
      <a href="#top" aria-label={tr('Padel Riot home')}>
        <img src={sitePrefix + '/wordmark-line-on-dark.svg'} width="150" alt="" loading="lazy" />
      </a>
      <nav aria-label={tr('More')}>
        <div>
          <a href="#find-time">{tr('How it works')}</a>
          <a href="#apps">{tr('The apps')}</a>
          <a href="#stats">{tr('Stats')}</a>
          <a href="#why">{tr('Why we made it')}</a>
          <a href="#faq">{tr('FAQs')}</a>
          <a href="#hosting">{tr('Pricing')}</a>
          <a href="#demo">{tr('Try the full demo')}</a>
          <a href="#demo/admin">{tr('Try admin')}</a>
        </div>
        <div>
          <a href="#install">{tr('Self-host')}</a>
          {sourceUrl && (
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
              {tr('Source code')}
            </a>
          )}
          <a href={upstream + '/blob/main/CONTRIBUTING.md'} target="_blank" rel="noreferrer">
            {tr('Contribute')}
          </a>
          <a href={cloudSite + 'about.html' + languageQuery()} rel="noreferrer">
            {tr('Privacy')}
          </a>
          <a href={cloudSite + 'about.html' + languageQuery() + '#contact'} rel="noreferrer">
            {tr('Contact')}
          </a>
        </div>
      </nav>
      <p>{tr('Sample players, scores and courts. The excuses are real.')}</p>
    </footer>
  )
}

export function Rest() {
  return (
    <Scene id="faq" anchor="more">
      <div className="rw-long">
        <Included />
        <Title id="faq" text={tr('And the bits you’d miss.')} em={5} />
        <ul className="rw-bits">
          {bits().map(([title, text]) => (
            <li key={title}>
              <h3>{title}</h3>
              {text}
            </li>
          ))}
        </ul>
        <div id="faq" className="rw-faq">
          <Title id="questions" text={tr('Quick answers.')} em={8} />
          <div>
            {questions().map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <Plus size={24} aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
        <div className="rw-row">
          <StartFree />
          <PlayApp />
        </div>
        <p className="rw-terms">{terms.short()}</p>
        <StoreButtons />
        <Footer />
      </div>
    </Scene>
  )
}
