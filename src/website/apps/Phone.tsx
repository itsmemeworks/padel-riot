// Maya's phone. The same app sits in a frame on the page and fills the screen
// on a real phone: only the court's size and who moves its camera change.
import { ChartColumn, House, LayoutGrid, Users, Volume2, VolumeX, X } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Dispatch,
  type ReactNode,
} from 'react'
import { tr } from '../../language'
import { sitePrefix } from '../../edition'
import { WorldContext } from '../kit'
import { pock, setSound, useSound } from '../sfx'
import { useStage } from '../world/current'
import type { View } from '../world/types'
import { Connect, ADDRESS } from './Connect'
import { PhoneContext, type Phone as PhoneValue, type Shot } from './context'
import { Draw } from './DrawScreen'
import type { Action, Evening, Tab } from './evening'
import { Home, Ready, Score } from './HomeScreens'
import { flatOf, isDark, type Look } from './looks'
import { Moments } from './Moments'
import { PhoneCamera, SCREEN, phoneWorld } from './phoneWorld'
import { Summary } from './Summary'
import { Everything, FeatureScreen, Rivals, Table } from './TabScreens'
import { bannerText } from './words'

const tabs = (): [Tab, string, typeof House][] => [
  ['home', tr('Home'), House],
  ['table', tr('Table'), ChartColumn],
  ['rivals', tr('Rivals'), Users],
  ['everything', tr('Everything'), LayoutGrid],
]

function screenFor(e: Evening): [key: string, screen: ReactNode, bare?: boolean] {
  if (e.connecting) return ['connect', <Connect />]
  if (e.feature) return ['feature-' + e.feature, <FeatureScreen key={e.feature} id={e.feature} />]
  if (e.tab === 'table') return ['table', <Table />]
  if (e.tab === 'rivals') return ['rivals', <Rivals />]
  if (e.tab === 'everything') return ['everything', <Everything />]
  // A round of its own for each match, so nothing said last time hangs about.
  const key = e.step + e.round
  switch (e.step) {
    case 'home':
      return [key, <Home key={key} />]
    case 'draw':
      return [key, <Draw key={key} />, true]
    case 'ready':
      return [key, <Ready key={key} />]
    case 'score':
      return [key, <Score key={key} />, true]
    case 'moments':
      return [key, <Moments key={key} />, true]
    case 'summary':
      return [key, <Summary key={key} />]
  }
}

/** Frame a shot in the room between the words and the sheet. */
function frame(phone: HTMLElement, shot: Shot, [w, h]: readonly [number, number]): View {
  const { w: across, tall, lit, talk, ...rest } = shot
  const { el = 0.62, az = 1.5708 } = shot
  const words = phone.querySelector<HTMLElement>('.rw-m-shout-words')
  const sheet = phone.querySelector<HTMLElement>('[data-sheet]')
  const beside = sheet && sheet.offsetLeft > w * 0.3
  const right = beside ? sheet.offsetLeft : w
  const end = sheet && !beside ? sheet.offsetTop : h
  // Room for a player's speech bubble, so it never sits on the title.
  const start = words ? words.offsetTop + words.offsetHeight + (talk ? 40 : 10) : 0
  const room = Math.max(90, end - start)
  // Metres above and below the middle of the court, as the camera sees them.
  const deep = (5.8 * Math.abs(Math.sin(az)) + 9 * Math.abs(Math.cos(az))) * Math.sin(el)
  const half = (tall ?? 11.5 * Math.sin(el) + 6) / 2
  const up = lit ? deep + 9 * Math.cos(el) : half
  const down = lit ? deep + 1.4 : half
  const perMetre = Math.min(right / across, room / (up + down))
  return {
    ...rest,
    az,
    el,
    w: w / perMetre,
    sx: right / 2 / w - 0.5,
    sy: (start + (room + (up - down) * perMetre) / 2) / h - 0.5,
  }
}

export function Phone({
  evening,
  send,
  live,
  full = false,
  camera,
  onClose,
}: {
  evening: Evening
  send: Dispatch<Action>
  live: boolean
  full?: boolean
  camera: PhoneCamera
  onClose?: () => void
}) {
  const stage = useStage()
  const sound = useSound()
  const root = useRef<HTMLDivElement>(null)
  const shot = useRef<Shot>({ w: 26 })
  const [look, setLook] = useState<Look>('day')
  const [spoken, announce] = useState('')
  const world = useMemo(() => (full ? stage : phoneWorld(stage, camera)), [stage, camera, full])

  const aim = useCallback(() => {
    if (!root.current) return
    if (full) stage.view(frame(root.current, shot.current, stage.size()))
    else camera.aim(frame(root.current, shot.current, SCREEN))
  }, [full, stage, camera])
  const shoot = useCallback(
    (next: Shot) => {
      shot.current = next
      aim()
    },
    [aim],
  )
  // New words, another language or a taller sheet: the court moves over.
  const sizes = useRef<ResizeObserver | null>(null)
  const watch = useCallback(
    (el: Element) => {
      sizes.current ??= new ResizeObserver(() => aim())
      const observer = sizes.current
      observer.observe(el)
      return () => observer.unobserve(el)
    },
    [aim],
  )
  useEffect(() => {
    aim()
    if (full) stage.onResize(aim)
    return () => {
      sizes.current?.disconnect()
      sizes.current = null
    }
  }, [aim, full, stage])

  const [key, screen, bare] = screenFor(evening)
  // If the button you pressed goes with its screen, the new title takes over.
  const inside = useRef(false)
  const seen = useRef(key)
  useLayoutEffect(() => {
    if (seen.current === key) return
    seen.current = key
    const lost = document.activeElement === document.body || document.activeElement === null
    if (inside.current && lost) root.current?.querySelector('h3')?.focus({ preventScroll: true })
  }, [key])

  const value = useMemo<PhoneValue>(
    () => ({ world, live, full, evening, send, shoot, setLook, announce, watch }),
    [world, live, full, evening, send, shoot, watch],
  )
  const dark = isDark(look)
  const { banner } = evening
  return (
    <PhoneContext value={value}>
      <WorldContext value={world}>
        <div
          ref={root}
          className={'rw-phone' + (full ? ' full' : '')}
          role="group"
          aria-label={tr('Padel Riot on Maya’s iPhone')}
          data-dark={dark}
          data-flat={!stage.live}
          data-bare={bare}
          data-nudge={evening.nudge && live}
          style={{ '--sky': flatOf(look) } as CSSProperties}
          onClick={() => send({ type: 'touched' })}
          onFocus={() => (inside.current = true)}
          onBlur={(e) => {
            if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) inside.current = false
          }}
        >
          {!full && (
            <div className="rw-m-status" aria-hidden="true">
              <span>6:12</span>
              <i />
            </div>
          )}
          <div className="rw-m-bar">
            <img src={`${sitePrefix}/racket-on-${dark ? 'dark' : 'light'}.svg`} alt="" />
            <button
              type="button"
              className="rw-m-where"
              onClick={() => {
                pock()
                send({ type: 'connect' })
              }}
            >
              <b>{tr('The Thursday Club')}</b>
              <span>{evening.joined === 'own' ? ADDRESS : 'Padel Riot Cloud'}</span>
              <span className="rw-sr">{tr('Change squad')}</span>
            </button>
            <button
              type="button"
              className="rw-m-round"
              aria-pressed={sound}
              aria-label={sound ? tr('Sound on') : tr('Sound off')}
              onClick={() => {
                setSound(!sound)
                pock()
              }}
            >
              {sound ? (
                <Volume2 size={21} aria-hidden="true" />
              ) : (
                <VolumeX size={21} aria-hidden="true" />
              )}
            </button>
            {onClose && (
              <button
                type="button"
                className="rw-m-round"
                aria-label={tr('Close the app')}
                onClick={onClose}
              >
                <X size={23} aria-hidden="true" />
              </button>
            )}
          </div>
          <div aria-live="polite">
            {banner && (
              <button
                key={banner.id}
                type="button"
                className="rw-m-banner"
                onClick={() => send({ type: 'open', feature: 'chat' })}
              >
                <img src={`${sitePrefix}/racket-on-dark.svg`} alt="" />
                <span>{bannerText(banner.what)}</span>
              </button>
            )}
          </div>
          {screen}
          {!bare && (
            <nav className="rw-m-tabs" aria-label={tr('App')}>
              {tabs().map(([tab, name, Icon]) => (
                <button
                  type="button"
                  key={tab}
                  aria-current={evening.tab === tab && !evening.connecting ? 'page' : undefined}
                  onClick={() => {
                    pock(1.1)
                    send({ type: 'tab', tab })
                  }}
                >
                  <Icon size={22} strokeWidth={2.4} aria-hidden="true" />
                  <span>{name}</span>
                </button>
              ))}
            </nav>
          )}
          <p className="rw-sr" aria-live="polite">
            {live ? spoken : ''}
          </p>
        </div>
      </WorldContext>
    </PhoneContext>
  )
}
