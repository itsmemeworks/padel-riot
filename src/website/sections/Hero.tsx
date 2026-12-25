import { useCallback, useEffect, useState } from 'react'
import { tr } from '../../language'
import { sitePrefix } from '../../edition'
import { playApp } from '../apps/play'
import { foursome, rally, SPOT, whirl } from '../court'
import { useLive } from '../director'
import { capitals } from '../features/words'
import { CHALK, LIME, useRun, useWorld } from '../kit'
import { label, pairLabel, type Name, type Pair } from '../league'
import { useStartLink } from '../squad'
import type { Places } from '../world/types'
import { NameSquad } from './NameSquad'
import { Scene } from './Scene'

const US: Pair = ['maya', 'ruby']
const THEM: Pair = ['zoe', 'liv']
const FOUR: Name[] = [...US, ...THEM]
/** Three have said yes, and Maya's corner is still empty. */
const waiting: Places = {
  ruby: [...SPOT.b, 0, CHALK],
  zoe: [...SPOT.c, 0, CHALK],
  liv: [...SPOT.d, 0, CHALK],
}
/** One game night, as the app tells it. */
const news = (beat: number) =>
  [
    tr('Three in. One more.'),
    tr('{0}’s in. It’s on.', label('maya')),
    tr('{0} v {1}', pairLabel(US), pairLabel(THEM)),
    tr('6–4. {0} goes top.', label('maya')),
  ][beat]

export function PlayApp({ className = 'rw-btn soft' }: { className?: string }) {
  return (
    <a
      className={className}
      href="#apps"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        playApp(event.currentTarget)
      }}
    >
      {tr('Try the app')}
    </a>
  )
}
export function StartFree({ className = '' }: { className?: string }) {
  return (
    <a className={'rw-btn new-squad ' + className} href={useStartLink()} rel="noreferrer">
      {tr('Start free')}
    </a>
  )
}

export function Hero() {
  const live = useLive('top')
  const world = useWorld()
  const run = useRun()
  const [beat, setBeat] = useState(0)
  /** Someone is naming their squad, so it's their court now. */
  const [named, setNamed] = useState(false)
  const take = useCallback(
    (on: boolean) => {
      // At once: another step of the show would put its players on top of the name.
      if (on) run.stop()
      setNamed(on)
    },
    [run],
  )
  useEffect(() => {
    if (!live || named) return
    if (world.still) {
      world.stand(foursome(US, THEM))
      world.paint('6', '4', LIME, CHALK)
      setBeat(3)
      return
    }
    // What the app does, acted out: the fourth says yes, the teams are drawn,
    // they play and the score goes up. Then it's next week.
    const night = () => {
      setBeat(0)
      world.paint(null, null)
      world.stand(waiting)
      run.later(() => {
        world.stand({ ...waiting, maya: [...SPOT.a, 0, CHALK] })
      }, 1500)
      run.later(() => {
        setBeat(1)
        world.shake(0.6)
        world.burst(SPOT.a[0], SPOT.a[1], 0, 24)
        world.paint(4, capitals(tr('In')), LIME, CHALK)
        for (const n of FOUR.slice(1)) world.jump(n, 9)
      }, 2050)
      run.later(() => world.paint(null, null), 4100)
      for (let turn = 0; turn < 5; turn++) run.later(() => whirl(world, FOUR, turn), 4200 + turn * 210)
      run.later(() => {
        for (const n of FOUR) world.hold(n, false)
        world.stand(foursome(US, THEM))
      }, 5300)
      run.later(() => {
        setBeat(2)
        world.shake(0.8)
      }, 5750)
      run.later(() => rally(world, US, THEM), 6600)
      // One down the middle, and they both leave it.
      run.later(() => {
        const [x, z] = SPOT.a
        world.play(null)
        world.fly([x, 1.2, z], [0, 0.3, -7.7], 950, 3.4, () => {
          world.fly([0, 0.3, -7.7], [0.6, 0.3, -10.4], 520, 1.5)
        })
        THEM.forEach((n, i) => run.later(() => world.says(n, tr('Yours!'), 1700), 420 + i * 160))
      }, 11200)
      run.later(() => {
        setBeat(3)
        world.paint(6, 4, LIME, CHALK)
        for (const n of US) world.jump(n, 14)
        world.spin('maya')
        world.burst(0, 7.7, 0, 60)
        world.shake(0.8)
      }, 13100)
      run.later(night, 17600)
    }
    run.later(night, 0)
    return run.stop
  }, [live, named, world, run])
  return (
    <Scene id="top" className="rw-hero">
      <div className="rw-copy">
        <h1 id="top-title" className="rw-title" tabIndex={-1}>
          <span>{tr('Your own')}</span> <span>{tr('padel league.')}</span>
        </h1>
        <p>{tr('The app that gets your mates on court, draws the teams and keeps score.')}</p>
        <NameSquad live={live} taken={take} />
        <PlayApp className="rw-link" />
      </div>
      {!named && (
        <p className="rw-news" aria-hidden="true">
          <span key={beat}>
            <img src={sitePrefix + '/racket-on-dark.svg'} alt="" />
            {news(beat)}
          </span>
        </p>
      )}
    </Scene>
  )
}
