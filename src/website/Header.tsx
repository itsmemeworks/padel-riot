import { Menu, Volume2, VolumeX, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cloudSite, upstream } from '../../shared/source'
import { sitePrefix } from '../edition'
import { GitHubMark } from '../GitHubMark'
import { LanguagePicker, tr } from '../language'
import { hostedLink } from '../siteSamples'
import { useShown, useSolid } from './director'
import { SCENES } from './scenes'
import { StartFree } from './sections/Hero'
import { pock, setSound, useSound } from './sfx'

const links = () => [
  ['#why', tr('Why we made it')],
  ['#apps', tr('The apps')],
  ['#stats', tr('Stats')],
  ['#hosting', tr('Pricing')],
  ['#faq', tr('Questions')],
]

function Sound() {
  const on = useSound()
  return (
    <button
      type="button"
      className="rw-tool"
      aria-label={on ? tr('Sound on') : tr('Sound off')}
      aria-pressed={on}
      onClick={() => {
        setSound(!on)
        pock()
      }}
    >
      {on ? <Volume2 size={22} aria-hidden="true" /> : <VolumeX size={22} aria-hidden="true" />}
    </button>
  )
}
const GitHub = () => (
  <a className="rw-tool" href={upstream} target="_blank" rel="noreferrer" aria-label="GitHub">
    <GitHubMark />
    <span aria-hidden="true">GitHub</span>
  </a>
)
const OpenApp = () => (
  <a className="rw-enter app-link" href={hostedLink(cloudSite, 'app')} rel="noreferrer">
    {tr('Open app')}
  </a>
)

/** A native disclosure opens while the scripts or a language are still on their way. */
function SmallMenu({ initiallyOpen }: { initiallyOpen: boolean }) {
  const [open, setOpen] = useState(initiallyOpen)
  const box = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false)
    }
    addEventListener('pointerdown', outside)
    return () => removeEventListener('pointerdown', outside)
  }, [open])
  return (
    <details
      className="rw-menu"
      ref={box}
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        setOpen(false)
        event.currentTarget.querySelector('summary')?.focus()
      }}
    >
      <summary
        role="button"
        aria-label={tr('Navigation')}
        aria-expanded={typeof document === 'undefined' ? undefined : open}
      >
        <Menu size={24} aria-hidden="true" />
        <X size={24} aria-hidden="true" />
      </summary>
      <div className="rw-menu-panel">
        <nav aria-label={tr('Website')} onClick={() => setOpen(false)}>
          {links().map(([to, text]) => (
            <a key={to} href={to}>
              {text}
            </a>
          ))}
        </nav>
        <div className="rw-menu-tools">
          <LanguagePicker full />
          <GitHub />
          <OpenApp />
        </div>
      </div>
    </details>
  )
}

export function Header({ menuOpen }: { menuOpen: boolean }) {
  const shown = useShown()
  const solid = useSolid()
  const dark = SCENES.find((s) => s.id === shown)?.dark
  return (
    <header
      className={'rw-header' + (dark ? ' rw-dark' : '') + (solid ? ' rw-solid' : '')}
      data-sky={SCENES.find((s) => s.id === shown)?.sky}
      data-scene-now={shown}
    >
      <div className="rw-bar public-nav">
        <a className="rw-brand" href="#top" aria-label={tr('Padel Riot home')}>
          {/* Both colours stay loaded, so the change-over never blinks. */}
          <img className="on-light" src={sitePrefix + '/wordmark-line-on-light.svg'} alt="" />
          <img className="on-dark" src={sitePrefix + '/wordmark-line-on-dark.svg'} alt="" />
          <img className="on-light rw-badge" src={sitePrefix + '/racket-on-light.svg'} alt="" />
          <img className="on-dark rw-badge" src={sitePrefix + '/racket-on-dark.svg'} alt="" />
        </a>
        <nav className="rw-links" aria-label={tr('Website')}>
          {links().map(([to, text]) => (
            <a key={to} href={to}>
              {text}
            </a>
          ))}
        </nav>
        <div className="rw-head-tools">
          <LanguagePicker />
          <GitHub />
          <Sound />
          <OpenApp />
        </div>
        <StartFree className="rw-start" />
        <SmallMenu initiallyOpen={menuOpen} />
      </div>
    </header>
  )
}
