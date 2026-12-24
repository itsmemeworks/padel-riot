// Same group, any phone: Maya's iPhone and Finn's Android, linked to each
// other. On a real phone these are a preview, and the app opens full screen.
import { ArrowUpRight } from 'lucide-react'
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { tr } from '../../language'
import { director } from '../director'
import { Choice } from '../kit'
import { terms } from '../launch'
import { onLine, say } from '../match'
import { Title } from '../sections/Scene'
import { pock } from '../sfx'
import { StoreButtons } from '../StoreButtons'
import { useStage } from '../world/current'
import { hosts } from './Connect'
import { fresh, reduce, type Server } from './evening'
import { Finn } from './Finn'
import { FullApp } from './FullApp'
import { Phone } from './Phone'
import { PhoneCamera } from './phoneWorld'
import { PREVIEW, onPlay, playApp } from './play'
import { resultLines } from './words'

const watchPreview = (f: () => void) => {
  const query = matchMedia(PREVIEW)
  query.addEventListener('change', f)
  return () => query.removeEventListener('change', f)
}
const usePreview = () =>
  useSyncExternalStore(
    watchPreview,
    () => matchMedia(PREVIEW).matches,
    () => false,
  )

/** Outside sizes at scale 1, frame included. apps.css has the same ones. */
const IPHONE = { w: 426, h: 880 }
const ANDROID = { w: 398, h: 832 }
const GAP = 22

/** The phones take whatever room the words leave. */
function useScale(preview: boolean) {
  const root = useRef<HTMLDivElement>(null)
  const words = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const box = root.current!
    const copy = words.current!
    const fit = () => {
      const beside = getComputedStyle(box).flexDirection === 'row'
      const gap = parseFloat(getComputedStyle(box).gap) || 0
      const w = box.clientWidth - (beside ? copy.offsetWidth + gap : 0)
      const h = box.clientHeight - (beside ? 0 : copy.offsetHeight + gap)
      const both = Math.min(w / (IPHONE.w + GAP + ANDROID.w), h / IPHONE.h)
      // The preview shows one phone properly and lets the other peek in.
      const peek = beside ? 0.62 : Math.min((w - 102) / IPHONE.w, Math.max(0.5, h / IPHONE.h))
      const s = preview ? peek : Math.max(0.55, Math.min(1.15, both))
      box.style.setProperty('--s', s.toFixed(4))
    }
    fit()
    const sizes = new ResizeObserver(fit)
    sizes.observe(box)
    sizes.observe(copy)
    return () => sizes.disconnect()
  }, [preview])
  return { root, words }
}

export function Apps({ live }: { live: boolean }) {
  const [evening, send] = useReducer(reduce, undefined, () => fresh())
  const [camera] = useState(() => new PhoneCamera())
  const [opened, setOpened] = useState<{ from: HTMLElement | null } | null>(null)
  const preview = usePreview()
  const stage = useStage()
  const { root, words } = useScale(preview)
  const screen = useRef<HTMLDivElement>(null)

  useEffect(
    () =>
      onPlay((from) => {
        director.pause()
        setOpened({ from })
      }),
    [],
  )
  // Ask the page to draw the court behind Maya's screen as well.
  useEffect(() => {
    director.phone({
      element: () => screen.current,
      view: (rect, dt) => camera.view(rect, dt, stage.size(), stage.still),
    })
    return () => director.phone(null)
  }, [camera, stage])

  // Chat from the page and from Maya's phone reaches Finn's.
  useEffect(() => onLine((line) => send({ type: 'line', line })), [])
  // Telling the group, one message at a time, whatever screen is showing.
  const { told, said, banner } = evening
  const speak = useEffectEvent(() => {
    const next = resultLines(evening)[said]
    say(next.by, next.text, false, next.args)
    pock(said ? 0.9 : 1.3)
    send({ type: 'said' })
  })
  useEffect(() => {
    if (!told || said > 2) return
    const id = setTimeout(() => speak(), said ? 950 : 150)
    return () => clearTimeout(id)
  }, [told, said])
  useEffect(() => {
    if (!banner) return
    const id = setTimeout(() => {
      send({ type: 'hush', id: banner.id })
      if (banner.what === 'cage') send({ type: 'fine' })
    }, 3600)
    return () => clearTimeout(id)
  }, [banner])

  function closed() {
    send({ type: 'settle' })
    setOpened(null)
  }
  const here = live && !opened
  return (
    <div className="rw-apps" ref={root}>
      <div className="rw-copy rw-apps-copy" ref={words}>
        <Title id="apps" text={tr('Same group. Any phone.')} />
        <p>
          {tr(
            'Tap either one. What you do on Maya’s iPhone turns up on Finn’s Android. So does the blame.',
          )}
        </p>
        <div className="rw-where-lives">
          <Choice<Server>
            name={tr('Where your squad lives')}
            value={evening.server}
            set={(server) => {
              pock(1.1)
              send({ type: 'connect', server })
            }}
            items={hosts()}
          />
          <p className="rw-say" aria-live="polite">
            {evening.server === 'own'
              ? tr('Your server, your data and no subscription. Same app.')
              : terms.short()}
          </p>
        </div>
        <button type="button" className="rw-btn rw-open-app" onClick={(e) => playApp(e.currentTarget)}>
          {tr('Open the app')}
        </button>
        {/* Without room for the line underneath, the buttons answer for themselves. */}
        <StoreButtons note={!preview} />
        <a className="rw-full-demo" href="#demo">
          {tr('Try the full demo')}
          <ArrowUpRight size={18} strokeWidth={2.6} aria-hidden="true" />
        </a>
      </div>
      <div className="rw-duo">
        <div className="rw-device ios">
          <div className="rw-frame" inert={preview}>
            <i className="rw-keys" aria-hidden="true" />
            <div className="rw-screen" ref={screen}>
              <Phone evening={evening} send={send} live={here} camera={camera} />
            </div>
          </div>
        </div>
        <div className="rw-device droid">
          <div className="rw-frame" inert={preview}>
            <i className="rw-keys" aria-hidden="true" />
            <div className="rw-screen">
              <Finn evening={evening} send={send} live={here} />
            </div>
          </div>
        </div>
        {preview && (
          <button
            type="button"
            className="rw-cover"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => playApp()}
          />
        )}
      </div>
      {opened && (
        <FullApp evening={evening} send={send} camera={camera} from={opened.from} onClosed={closed} />
      )}
    </div>
  )
}
