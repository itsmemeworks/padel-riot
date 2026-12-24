import { Play, Smartphone } from 'lucide-react'
import { useState } from 'react'
import { tr } from '../language'
import { stores } from './launch'

const shops = () =>
  [
    { id: 'apple', shop: 'App Store', device: tr('iPhone and iPad'), Icon: Smartphone },
    { id: 'google', shop: 'Google Play', device: tr('Android'), Icon: Play },
  ] as const

/**
 * Before launch day the buttons say when they open. Fill in launch.ts and they
 * become ordinary links. `note` adds the line about browsers underneath.
 */
export function StoreButtons({ note = false }: { note?: boolean }) {
  const [asked, ask] = useState<'apple' | 'google'>()
  return (
    <>
      <div className="rw-stores">
        {shops().map(({ id, shop, device, Icon }) => {
          const label = (
            <>
              <Icon
                size={24}
                strokeWidth={2.4}
                fill={id === 'google' ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span aria-live={note ? undefined : 'polite'}>
                {asked === id && !note ? tr('Opens at launch') : device}
                <b>{shop}</b>
              </span>
            </>
          )
          return stores[id] ? (
            <a key={id} href={stores[id]} target="_blank" rel="noreferrer">
              {label}
            </a>
          ) : (
            <button type="button" key={id} onClick={() => ask(id)}>
              {label}
            </button>
          )
        })}
      </div>
      {note && (
        <p className="rw-fine" aria-live="polite">
          {asked
            ? asked === 'apple'
              ? tr('This opens the App Store at launch.')
              : tr('This opens Google Play at launch.')
            : tr('Or use it in any browser.')}
        </p>
      )}
    </>
  )
}
