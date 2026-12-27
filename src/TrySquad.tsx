import { quantity } from './quantities'
import { useState } from 'react'
import { Minus, Plus, Users } from 'lucide-react'
import { examples } from '../shared/demo'
import { localTime, active } from '../shared/model'
import { useClub } from './context'
import { Avatar, stash } from './ui'
import { tr } from './language'
import { SettingTitle, SettingsBlock, SettingsFoot } from './SettingList'
import { liveEntry, standalone } from './edition'

export default function TrySquad({ archive }: { archive: boolean }) {
  const { go, g, now, demo, decide } = useClub()
  const n = active(g).length
  const [size, set] = useState(Math.max(4, Math.min(16, n)))
  if (!demo) return null
  const added = g.games.some((m) => m.id.startsWith('decade-'))
  if (archive) {
    const years = new Map<string, number>()
    const yr = localTime(now, g.settings.timeZone).day.slice(0, 4)
    if (added)
      for (const m of g.games) {
        if (!m.id.startsWith('decade-')) continue
        const y = m.day.slice(0, 4)
        years.set(y, (years.get(y) ?? 0) + 1)
      }
    return (
      <section className="setting-series">
        <SettingTitle label={added ? tr('Ten years on court.') : tr('What would ten years look like?')}>
          {added
            ? tr('Ten years of evidence. Pick the year you remember being good.')
            : tr('Adds 944 older matches to the demo, so the stats have something to argue about.')}
        </SettingTitle>
        <p>{tr('Only the demo changes. Start it again and they’re gone.')}</p>
        {added ? (
          <SettingsBlock
            group={{
              items: [...years.keys()]
                .sort()
                .reverse()
                .map((y) => ({
                  key: y,
                  label: y,
                  value: quantity('{0} matches', years.get(y)!),
                  tap: () => {
                    stash('period:' + g.id, y === yr ? 'year' : y)
                    go('stats')
                  },
                })),
            }}
          />
        ) : (
          <SettingsFoot>
            <button type="button" className="btn primary decade-start" onClick={() => demo('decade')}>
              {tr('Add ten years')}
            </button>
          </SettingsFoot>
        )}
      </section>
    )
  }
  return (
    <section className="setting-series">
      <SettingTitle label={tr('Demo lab')}>
        {tr('A made-up squad on this device. Break it if you like.')}
      </SettingTitle>
      <div className="setting-demo">
        <div className="count-team">
          <b>{tr('How many of you?')}</b>
          <div>
            <button
              className="icon-btn"
              type="button"
              aria-label={tr('One fewer')}
              disabled={size <= 4}
              onClick={() => set(size - 1)}
            >
              <Minus />
            </button>
            <output aria-label={tr('Demo squad size')} aria-live="polite">
              {size}
            </output>
            <button
              className="icon-btn"
              type="button"
              aria-label={tr('One more')}
              disabled={size >= 16}
              onClick={() => set(size + 1)}
            >
              <Plus />
            </button>
          </div>
        </div>
        <div aria-hidden="true">
          {examples.slice(0, size).map((p) => (
            <Avatar p={p} size={40} key={p.id} decorative />
          ))}
        </div>
        <small>{tr('Four to sixteen. Changing it starts the demo again.')}</small>
      </div>
      {!standalone && (
        <SettingsBlock
          group={{
            items: [
              {
                key: 'start',
                label: tr('Start a real squad'),
                note: tr('The demo stays here if you want it back'),
                Icon: Users,
                href: liveEntry,
              },
            ],
          }}
        />
      )}
      <SettingsFoot>
        <button
          className="btn primary"
          type="button"
          onClick={async () => {
            if (await decide(tr('Start fresh demo'), tr('Reset the demo with {0} players?', size)))
              demo('reset', String(size))
          }}
        >
          {size === n ? tr('Start fresh demo') : tr('Start again with {0}', size)}
        </button>
      </SettingsFoot>
    </section>
  )
}
