// More room to argue: the group's numbers on an iPad and a desktop.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  BatteryFull,
  CalendarDays,
  ChartNoAxesColumn,
  House,
  Trophy,
  Users,
  Wifi,
  type LucideIcon,
} from 'lucide-react'
import { sitePrefix } from '../../edition'
import { tr } from '../../language'
import { Choice, Face, useWorld } from '../kit'
import { label, type Name } from '../league'
import { useLinked } from '../linked'
import { pock } from '../sfx'
import { Grid } from './Grid'
import { Pair } from './Pair'
import { Race } from './Race'
import { natural, recordOf, type StatsPair } from './data'
import { colourOf, pairLabel, verdict } from './words'

type Screen = 'pad' | 'desk'
const START: StatsPair = { a: 'maya', b: 'jay', together: false }

/** Where you are in the app. A picture of its menu, so none of it can be pressed. */
function Menu({ className }: { className: string }) {
  const places: [LucideIcon, string][] = [
    [House, tr('Home')],
    [CalendarDays, tr('Matches')],
    [Trophy, tr('Cup')],
    [ChartNoAxesColumn, tr('Stats')],
    [Users, tr('Squad')],
  ]
  return (
    <div className={className}>
      {places.map(([Icon, name]) => (
        <span key={name} data-here={Icon === ChartNoAxesColumn || undefined}>
          <Icon size={20} strokeWidth={2.2} />
          <span>{name}</span>
        </span>
      ))}
    </div>
  )
}

/** Says the chosen pair once, after the visitor has settled on it. */
function useAnnouncement(pair: StatsPair) {
  const [said, setSaid] = useState<StatsPair | null>(null)
  const first = useRef(pair)
  useEffect(() => {
    if (pair === first.current) return
    const id = setTimeout(() => setSaid(pair), 700)
    return () => clearTimeout(id)
  }, [pair])
  return said
}

export function Stats({ live }: { live: boolean }) {
  const { still } = useWorld()
  const linked = useLinked().pair
  const [pair, setPair] = useState<StatsPair>(linked ?? START)
  const [followed, setFollowed] = useState(linked)
  if (linked !== followed) {
    setFollowed(linked)
    if (linked) setPair(linked)
  }
  const [screen, setScreen] = useState<Screen>('desk')
  // Goes up when everything should land again: arriving, or another question.
  const [wave, setWave] = useState(0)
  const said = useAnnouncement(pair)

  const [arrived, setArrived] = useState(false)
  if (live && !arrived) {
    setArrived(true)
    setWave(wave + 1)
  }
  // On a tablet, start with the tablet.
  useEffect(() => {
    if (matchMedia('(pointer: coarse)').matches) setScreen('pad')
  }, [])

  const choose = (next: StatsPair) => {
    if (next.a === next.b) return
    if (next.a === pair.a && next.b === pair.b && next.together === pair.together) return
    const [won, lost] = recordOf(next)
    pock(won < lost ? 0.9 : 1.2)
    setPair(next)
  }
  const { a, b, together } = pair
  const pickRow = (n: Name) => choose({ ...pair, a: n, b: n === b ? natural(n, together) : b })
  const pickColumn = (n: Name) => choose({ ...pair, a: n === a ? natural(n, together) : a, b: n })
  const pickPlayer = (n: Name) => choose({ ...pair, a: n, b: natural(n, together) })

  const glass = useRef<HTMLDivElement>(null)
  const shown = useRef(screen)
  useEffect(() => {
    if (shown.current === screen) return
    shown.current = screen
    if (still) return
    const swap = glass.current?.animate(
      [
        { transform: 'scale(0.95)', opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 380, easing: 'cubic-bezier(.3, 1.5, .4, 1)' },
    )
    return () => swap?.cancel()
  }, [screen, still])

  const title = tr('More room to argue.')
  return (
    <div className="rw-stats" data-still={still || undefined}>
      <div className="rw-stats-head">
        {/* The size follows the length, so one line stays one line. */}
        <h2 style={{ '--letters': title.length } as CSSProperties}>{title}</h2>
        <p>{tr('Every pair of you, side by side, on iPad and desktop.')}</p>
        <Choice<Screen>
          name={tr('Screen')}
          value={screen}
          set={(next) => {
            pock(0.9)
            setScreen(next)
          }}
          items={[
            ['pad', 'iPad'],
            ['desk', tr('Desktop')],
          ]}
        />
      </div>
      <div className="rw-stats-tilt">
        <div className="rw-stats-glass" data-screen={screen} ref={glass}>
          <div className="rw-stats-window" aria-hidden="true">
            <i />
            <i />
            <i />
            <span>cloud.padelriot.app</span>
          </div>
          <div className="rw-stats-screen">
            <div className="rw-stats-side" aria-hidden="true">
              <img src={sitePrefix + '/wordmark-line-on-dark.svg'} alt="" width="136" height="34" />
              <Menu className="rw-stats-menu" />
              <p>{tr('Your squads')}</p>
              <span className="rw-stats-squad" data-here>
                <i>T</i>
                <span>The Thursday Club</span>
              </span>
              <span className="rw-stats-squad">
                <i>L</i>
                <span>Lunch Smashers</span>
              </span>
              <span className="rw-stats-squad" style={{ '--colour': colourOf('maya') } as CSSProperties}>
                <Face name="maya" />
                <span>{label('maya')}</span>
              </span>
            </div>
            <div className="rw-stats-page">
              <div className="rw-stats-status" aria-hidden="true">
                <span>18:42</span>
                <Menu className="rw-stats-tabs" />
                <span>
                  <Wifi size={16} strokeWidth={2.6} />
                  <BatteryFull size={22} strokeWidth={2.2} />
                </span>
              </div>
              <div className="rw-stats-dash">
                <Race pair={pair} pick={pickPlayer} arrived={arrived} />
                <Grid
                  pair={pair}
                  wave={wave}
                  pick={(x, y) => choose({ ...pair, a: x, b: y })}
                  pickRow={pickRow}
                  pickColumn={pickColumn}
                  setTogether={(next) => {
                    choose({ ...pair, together: next })
                    setWave(wave + 1)
                  }}
                />
                <Pair pair={pair} wave={wave} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="sr" aria-live="polite" aria-atomic="true">
        {said && (
          <>
            <span>{pairLabel(said)}.</span> <span>{verdict(said)}</span>
          </>
        )}
      </p>
    </div>
  )
}
