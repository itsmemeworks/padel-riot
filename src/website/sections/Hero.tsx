import { useEffect } from 'react'
import { cloudSite } from '../../../shared/source'
import { tr } from '../../language'
import { hostedLink } from '../../siteSamples'
import { playApp } from '../apps/play'
import { foursome, rally, SPOT } from '../court'
import { useLive } from '../director'
import { useRun, useWorld } from '../kit'
import { terms } from '../launch'
import type { Pair } from '../league'
import { thud } from '../sfx'
import { Scene } from './Scene'

const US: Pair = ['maya', 'ruby']
const THEM: Pair = ['zoe', 'liv']

export function PlayApp({ soft = true }: { soft?: boolean }) {
  return (
    <a
      className={'rw-btn' + (soft ? ' soft' : '')}
      href="#apps"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        playApp(event.currentTarget)
      }}
    >
      {tr('Play the app')}
    </a>
  )
}
export function StartFree({ className = '' }: { className?: string }) {
  return (
    <a
      className={'rw-btn new-squad ' + className}
      href={hostedLink(cloudSite, 'create')}
      rel="noreferrer"
    >
      {tr('Start free')}
    </a>
  )
}

export function Hero() {
  const live = useLive('top')
  const world = useWorld()
  const run = useRun()
  useEffect(() => {
    if (!live) return
    world.stand(foursome(US, THEM))
    if (world.still) {
      for (const n of US) world.says(n, tr('Yours!'), 1e9)
      return
    }
    // A decent rally, then one down the middle.
    const point = () => {
      rally(world, US, THEM)
      run.later(() => {
        const [x, z] = SPOT.d
        world.play(null)
        world.fly([x, 1.2, z], [0, 0.3, 7.7], 950, 3.4, () => {
          world.fly([0, 0.3, 7.7], [0.6, 0.3, 10.4], 520, 1.5)
          thud()
        })
        US.forEach((n, i) => run.later(() => world.says(n, tr('Yours!'), 2300), 420 + i * 160))
      }, 5200)
      run.later(() => {
        world.says(THEM[1], tr('Vamos!'), 2200)
        world.jump(THEM[1], 14)
      }, 6700)
      run.later(point, 9400)
    }
    run.later(point, 900)
    return run.stop
  }, [live, world, run])
  return (
    <Scene id="top" className="rw-hero">
      <div className="rw-copy">
        <h1 id="top-title" className="rw-title" tabIndex={-1}>
          <span>{tr('Mine! Yours!')}</span> <span>{tr('Ours.')}</span>
        </h1>
        <p>
          {tr(
            'A private padel league for your mates. Find a night, draw the teams and settle who’s best. Ideally with someone who’ll talk you out of that smash.',
          )}
        </p>
        <div className="rw-row">
          <StartFree />
          <PlayApp />
        </div>
        <p className="rw-fine">
          {terms.hero()}
          <br />
          <a className="rw-link" href="#demo">
            {tr('Try the full demo')}
          </a>
        </p>
      </div>
    </Scene>
  )
}
