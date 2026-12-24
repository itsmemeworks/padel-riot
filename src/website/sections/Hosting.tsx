import { Pencil } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { cloudSite, upstream } from '../../../shared/source'
import { GitHubMark } from '../../GitHubMark'
import { tr } from '../../language'
import { hostedLink } from '../../siteSamples'
import { useLive } from '../director'
import { CHALK, LIME, useRun, useWorld } from '../kit'
import { terms } from '../launch'
import { NAMES } from '../league'
import { cheer } from '../sfx'
import type { Places } from '../world/types'
import { Scene } from './Scene'

/** Everyone along the back glass, waiting to see what you call it. */
const lineUp = (named = false): Places =>
  Object.fromEntries(
    NAMES.map((n, i) => [n, [-7.6, 8.4 - i * 2.4, 0, named && n === 'maya' ? LIME : CHALK, 0.8]]),
  )

export function Hosting() {
  const live = useLive('hosting')
  const world = useWorld()
  const run = useRun()
  const [draft, write] = useState('')
  // Only ever painted on the sample court. It isn't sent or kept anywhere.
  const [squad, call] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const ready = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (!live) return
    world.stand(lineUp(), false)
    world.sign((squad || tr('Your name here')).toLocaleUpperCase(), squad ? LIME : undefined)
    return run.stop
    // Naming the squad paints the court itself, with more fuss.
  }, [live, world, run])
  function start() {
    const name = draft.trim() || 'The Net Cords'
    write(name)
    // The form makes way for the next step. Keep the keyboard with it.
    flushSync(() => call(name))
    ready.current?.focus({ preventScroll: true })
    cheer()
    if (!live) return
    world.sign(name.toLocaleUpperCase(), LIME)
    world.stand({})
    world.burst(0, 0, 0, 60)
    world.shake(1)
    world.rain(60)
    run.later(() => world.stand(lineUp(true)), 900)
  }
  function rename() {
    flushSync(() => call(''))
    field.current?.focus({ preventScroll: true })
    field.current?.select()
  }
  return (
    <Scene id="hosting">
      <div className="rw-copy">
        <h2 id="hosting-title" className="rw-title" tabIndex={-1}>
          <span>{tr('Your squad.')}</span> <span>{tr('Your call.')}</span>
        </h2>
        <div className="rw-plans">
          <article className="rw-plan rw-cloud">
            <h3>{tr('We run it')}</h3>
            <strong>{terms.offer()}</strong>
            <p>{terms.after()}</p>
            {squad ? (
              <div className="rw-named">
                <a
                  className="rw-btn rw-create"
                  href={hostedLink(cloudSite, 'create')}
                  rel="noreferrer"
                  ref={ready}
                >
                  {tr('Create it for real')}
                </a>
                <button type="button" aria-label={tr('Change the name')} onClick={rename}>
                  <Pencil size={20} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  start()
                }}
              >
                <input
                  ref={field}
                  maxLength={18}
                  aria-label={tr('Squad name')}
                  placeholder={tr('Name your squad')}
                  autoComplete="off"
                  enterKeyHint="go"
                  value={draft}
                  onChange={(event) => write(event.currentTarget.value)}
                />
                <button type="submit" className="rw-btn">
                  {tr('Start')}
                </button>
              </form>
            )}
            <p className="rw-say" aria-live="polite">
              {squad ? (
                tr('{0} is in. Only a sample, nothing’s been made yet.', squad)
              ) : (
                <>
                  {tr('Ready as soon as you’ve named it.')}{' '}
                  <a
                    className="rw-link rw-create"
                    href={hostedLink(cloudSite, 'create')}
                    rel="noreferrer"
                  >
                    {tr('Create a squad')}
                  </a>
                </>
              )}
            </p>
          </article>
          <article className="rw-plan rw-own">
            <h3>{tr('You run it')}</h3>
            <strong>{terms.own()}</strong>
            <p>
              {tr(
                'Same match features, open source and your data stays with you. Your host may charge for heavy use.',
              )}
            </p>
            <a className="rw-btn" href={upstream} target="_blank" rel="noreferrer">
              <GitHubMark /> {tr('Get the code')}
            </a>
          </article>
        </div>
      </div>
    </Scene>
  )
}
