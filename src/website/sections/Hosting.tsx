import { Check, Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cloudSite } from '../../../shared/source'
import { tr } from '../../language'
import { hostedLink } from '../../siteSamples'
import { useLive } from '../director'
import { CHALK, LIME, useRun, useWorld } from '../kit'
import { terms } from '../launch'
import { NAMES } from '../league'
import type { Places } from '../world/types'
import { Scene, Title } from './Scene'

/** Everyone along the back glass, waiting to see what you call it. */
const lineUp = (named = false): Places =>
  Object.fromEntries(
    NAMES.map((n, i) => [n, [-7.6, 8.4 - i * 2.4, 0, named && n === 'maya' ? LIME : CHALK, 0.8]]),
  )

/** One offer and one button. Running it yourself is there for whoever knows they want to. */
export function Hosting() {
  const live = useLive('hosting')
  const world = useWorld()
  const run = useRun()
  // Only ever painted on the sample court. It isn't sent or kept anywhere.
  const [squad, call] = useState('')
  const name = squad.trim()
  useEffect(() => {
    if (!live) return
    world.stand(lineUp(), false)
    return run.stop
  }, [live, world, run])
  useEffect(() => {
    if (live) world.sign((name || tr('Your name here')).toLocaleUpperCase(), name ? LIME : undefined)
  }, [live, world, name])
  function show() {
    if (!live || !name) return
    world.stand({})
    world.burst(0, 0, 0, 60)
    world.shake(1)
    world.rain(60)
    run.later(() => world.stand(lineUp(true)), 900)
  }
  return (
    <Scene id="hosting">
      <div className="rw-copy">
        <Title id="hosting" text={terms.offer()} em={5} />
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
          <a className="rw-btn rw-create" href={hostedLink(cloudSite, 'create')} rel="noreferrer">
            {tr('Start free')}
          </a>
        </div>
        <p className="rw-own">
          <b>{tr('Got a techie in the group?')}</b>{' '}
          {tr('They can run it on their own server, free for good.')}{' '}
          <a className="rw-link" href="#plans">
            {tr('How it works')}
          </a>
        </p>
      </div>
      <form
        className="rw-paint"
        onSubmit={(event) => {
          event.preventDefault()
          show()
        }}
      >
        <label>
          <Pencil size={18} aria-hidden="true" />
          <input
            maxLength={18}
            aria-label={tr('Squad name')}
            placeholder={tr('Try your squad’s name')}
            autoComplete="off"
            enterKeyHint="done"
            value={squad}
            onChange={(event) => call(event.currentTarget.value)}
          />
        </label>
      </form>
    </Scene>
  )
}
