import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { showcase } from './edition'
import { tr } from './language'

export function SiteLinks({ close }: { close?: () => void }) {
  return (
    <nav aria-label={tr('Website')} onClick={close}>
      <a href="#draw">{tr('The draws')}</a>
      <a href="#find-time">{tr('Find a time')}</a>
      <a href="#numbers">{tr('Rivalries')}</a>
      <a href="#replay">{tr('Replay')}</a>
      <a href="#cup">{tr('The Cup')}</a>
      {showcase && <a href="#hosting">{tr('Pricing')}</a>}
      <a href="#faq">{tr('FAQs')}</a>
    </nav>
  )
}

// A native disclosure can be opened while the script or locale is still downloading.
export function SiteMenu({ initiallyOpen = false }: { initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(initiallyOpen)
  return (
    <details
      className="site-menu"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false)
          event.currentTarget.querySelector('summary')?.focus()
        }
      }}
    >
      <summary
        className="hamburger icon-btn"
        role="button"
        aria-label={tr('Navigation')}
        aria-expanded={typeof document === 'undefined' ? undefined : open}
      >
        <Menu aria-hidden />
        <X aria-hidden />
      </summary>
      <SiteLinks close={() => setOpen(false)} />
    </details>
  )
}
