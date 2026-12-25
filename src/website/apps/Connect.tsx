// Which server the squad lives on. Same app either way.
import { useEffect, useState } from 'react'
import { tr } from '../../language'
import { BLUE, Choice } from '../kit'
import { NAMES, SEASON } from '../league'
import { cheer, pock } from '../sfx'
import { useLook, usePhone, useScene, useShot, useTimers } from './context'
import type { Server } from './evening'
import { CLAY } from './looks'
import { Sheet, Shout } from './pieces'
import { circle } from './TabScreens'

export const ADDRESS = 'padel.ourclub.example'
export const hosts = () =>
  [
    ['cloud', tr('Our Cloud')],
    ['own', tr('Your own server')],
  ] as const

export function Connect() {
  const { evening, send, world, live } = usePhone()
  const own = evening.server === 'own'
  const [address, setAddress] = useState(world.still ? ADDRESS : '')
  const [stage, setStage] = useState<'ask' | 'looking' | 'found'>('ask')
  const typing = useTimers()
  const { court, timers } = useScene('connect', circle)
  useLook('dusk', { turf: own ? CLAY : BLUE })
  useShot({ w: 26 })

  // Type the address for them, unless they'd rather.
  useEffect(() => {
    if (!own || !live || world.still) return
    ;[...ADDRESS].forEach((_, i) =>
      typing.after(500 + i * 42, () =>
        setAddress((now) => (now === ADDRESS.slice(0, i) ? ADDRESS.slice(0, i + 1) : now)),
      ),
    )
    return typing.stop
  }, [own, live, world, typing])

  function join() {
    if (stage !== 'ask') return
    typing.stop()
    setStage('looking')
    NAMES.forEach((n, i) =>
      timers.after(i * 60, () => {
        court.jump(n, 10)
        pock(0.8 + i * 0.08)
      }),
    )
    timers.after(700, () => {
      setStage('found')
      cheer()
      court.rain(30)
      send({ type: 'joined' })
    })
    timers.after(2300, () => send({ type: 'tab', tab: 'home' }))
  }
  return (
    <>
      <Shout
        title={stage === 'found' ? tr('There they are') : tr('Find your squad')}
        sub={
          stage === 'found'
            ? tr('Eight players, {0} matches, same old excuses.', SEASON.length)
            : own
              ? tr('Pop in your server’s address.')
              : tr('Yours is on Padel Riot Cloud.')
        }
      />
      <Sheet>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            join()
          }}
        >
          <div className="rw-m-card rw-m-connect">
            <Choice<Server>
              name={tr('Where’s your squad?')}
              value={evening.server}
              set={(server) => {
                if (stage !== 'ask') return
                pock(1.1)
                send({ type: 'connect', server })
              }}
              items={hosts()}
            />
            {own ? (
              <label>
                {tr('Server address')}
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={ADDRESS}
                  maxLength={60}
                  inputMode="url"
                  enterKeyHint="go"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                />
              </label>
            ) : (
              <p>{tr('First month free. Then only the four on court need a pass.')}</p>
            )}
          </div>
          <div className="rw-acts">
            <button type="submit" className="rw-btn" aria-disabled={stage !== 'ask' || undefined}>
              {stage === 'ask' ? tr('Connect') : tr('Looking…')}
            </button>
          </div>
        </form>
      </Sheet>
    </>
  )
}
