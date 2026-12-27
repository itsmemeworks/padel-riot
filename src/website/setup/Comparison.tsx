// The same app either way. Who looks after it is the only question.
import { useId } from 'react'
import { tr } from '../../language'
import { terms } from '../launch'

/** What's asked, then the answer with us, then on your own server. */
const differences = () => [
  [tr('Best for'), tr('Everyone'), tr('Someone who already looks after a server')],
  [
    tr('Squad storage'),
    tr('We look after it. Keep every match and all your stats.'),
    tr('You set the limit'),
  ],
  [tr('Cost'), terms.short(), tr('Free. Your hosting provider may charge for heavy use.')],
  [
    tr('Getting started'),
    tr('Name your squad and invite your mates'),
    tr('Four steps on your own server or Cloudflare account'),
  ],
  [tr('Updates and backups'), tr('We do them'), tr('You do them')],
  [tr('Help'), tr('Message us in the app'), tr('Ask the community on GitHub')],
  [tr('Squads'), tr('Any size, and you can join more than one'), tr('One squad of 4 to 16 players')],
]

export function Comparison() {
  const id = useId()
  return (
    <section className="su-compare" aria-labelledby={id}>
      <div>
        <h2 id={id}>{tr('What’s the difference?')}</h2>
        <a className="rw-btn" href="#hosting">
          {tr('Let us run it')}
        </a>
      </div>
      <table aria-labelledby={id}>
        <thead>
          <tr>
            <td />
            <th scope="col">{tr('With us')}</th>
            <th scope="col">{tr('Run it yourself')}</th>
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
        </tbody>
      </table>
    </section>
  )
}
