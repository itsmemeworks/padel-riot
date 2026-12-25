import { Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cloudSite } from '../../shared/source'
import { sitePrefix } from '../edition'
import { LanguagePicker, tr } from '../language'
import { hostedLink } from '../siteSamples'
import { useShown, useSolid } from './director'
import { SCENES } from './scenes'
import { StartFree } from './sections/Hero'

/** What it does comes first. How it came about can wait. */
const links = () => [
  ['#find-time', tr('How it works')],
  ['#apps', tr('The apps')],
  ['#stats', tr('Stats')],
  ['#why', tr('Why we made it')],
  ['#faq', tr('Questions')],
]

/** For people who already have a squad. */
const SignIn = () => (
  <a className="rw-enter app-link" href={hostedLink(cloudSite, 'app')} rel="noreferrer">
    {tr('Sign in')}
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
          <SignIn />
          <StartFree picked={() => setOpen(false)} />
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
          <SignIn />
        </div>
        <StartFree className="rw-start" />
        <SmallMenu initiallyOpen={menuOpen} />
      </div>
    </header>
  )
}
