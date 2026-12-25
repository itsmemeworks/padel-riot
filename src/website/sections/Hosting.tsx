import { Check } from 'lucide-react'
import { tr } from '../../language'
import { useLive } from '../director'
import { terms } from '../launch'
import { NameSquad } from './NameSquad'
import { Scene, Title } from './Scene'

/** One offer and one thing to do. Running it yourself has a page of its own. */
export function Hosting() {
  return (
    <Scene id="hosting">
      <div className="rw-copy">
        <Title id="hosting" text={terms.offer()} em={5} />
        <NameSquad live={useLive('hosting')} always />
        <div className="rw-offer">
          <p>{terms.after()}</p>
          <ul>
            {[tr('No card needed'), tr('Nothing to set up'), tr('Works on everyone’s phone')].map(
              (text) => (
                <li key={text}>
                  <Check size={20} strokeWidth={3} aria-hidden="true" />
                  {text}
                </li>
              ),
            )}
          </ul>
        </div>
        <a className="rw-link rw-own" href="#install">
          {tr('Or host it yourself')}
        </a>
      </div>
    </Scene>
  )
}
