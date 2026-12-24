import { tr } from './language'
import { standalone, deployment, showcase } from './edition'
import { Plus } from 'lucide-react'

const faqs = () => [
  [
    tr('Do we all need to install the app?'),
    tr(
      'No. Open the invite on a phone or laptop and choose a nickname. Your organiser checks your code and lets you in. You can add Padel Riot to your home screen for quicker access.',
    ),
  ],
  [
    tr('What if nobody can do Thursday?'),
    tr(
      'Open Matches → Find a game. Pick a week and let everyone tap their free mornings, afternoons and evenings. You’ll see which times work for four and who’s still to reply. Once you book a court, everyone confirms the exact time.',
    ),
  ],
  [
    tr('How do we book a court?'),
    tr(
      'Book as usual. In Playtomic, choose Share → Share externally and copy the whole message. A private link alone can leave out the time and score. You can also use a calendar file, read the time from a screenshot or enter it yourself. Nothing syncs back to Playtomic.',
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
  [
    tr('Who can see our results?'),
    standalone && !showcase
      ? tr(
          'This demo uses fictional players. Changes stay in this browser. Reset the demo under My account before handing the device to anyone else.',
        )
      : tr(
          'Only approved squad members can see results. Anyone with a valid invite, even a forwarded one, can see the squad and organiser names, player count and the day of the next match if known. If photos are on, they can also see current players’ photos.',
        ),
  ],
  [
    tr('Can I run my own version?'),
    standalone && !showcase
      ? tr(
          'Yes. One organiser names the squad and the rest join by invite. Try it here with sample players.',
        )
      : deployment
        ? tr(
            'Yes. Deploy a copy to your Cloudflare account and open the organiser setup. Your friends only need an invite.',
          )
        : tr(
            'Yes. A single organiser can host the squad on Cloudflare. Try a practice run to see how setup and invites work.',
          ),
  ],
]
export function FAQ() {
  return (
    <section className="frame faq arrive" id="faq">
      <h2>
        {tr('Quick')} <em>{tr('answers.')}</em>
      </h2>
      <div>
        {faqs().map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus />
            </summary>
            <p>
              {a}
              {q === tr('Can I run my own version?') && (
                <>
                  {' '}
                  <a className="faq-link" href={standalone && !showcase ? '#demo/setup' : '#install'}>
                    {standalone && !showcase ? tr('Try organiser setup') : tr('Set up on Cloudflare')}
                  </a>
                </>
              )}
            </p>
          </details>
        ))}
      </div>
    </section>
  )
}

// A local what-if based on the same confirmed matches and targets as the
// interactive demo. It never writes to a squad or awards a badge.
