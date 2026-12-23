import { useRef, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { call, distinctPhrases, extraPhrases, tidyPhrase } from '../shared/identity.js'
import type { Player } from '../shared/model'
import { tr } from './language'

export function useCatchphrases(player: Player) {
  // Keep the baseline from when editing started. Live updates must never
  // silently replace an unsaved favourite on a linked device.
  const [before, baseline] = useState(() => [player.alias ?? '', ...(player.phrases ?? [])])
  const [draft, set] = useState(before)
  const wrap = useRef<HTMLDivElement>(null)
  const [alias, ...values] = draft.map(tidyPhrase)
  const extras = values.filter(Boolean)
  const used = [alias, ...extras].filter(Boolean)
  const valid = distinctPhrases(used) && used.every((v) => call.safeParse(v).success)
  const onSave = () => {
    const lines = [alias, ...extras]
    baseline(lines)
    set((old) => (old === draft ? lines : old))
  }
  const fields = (
    <div className="player-sayings" ref={wrap}>
      <label htmlFor="say-0">
        {tr('Catchphrase')} <small>{tr('Optional · Two words, ten characters')}</small>
      </label>
      {draft.map((v, i) => (
        <div className="saying-row" key={i}>
          <input
            id={'say-' + i}
            aria-label={i ? tr('Catchphrase') + ' ' + (i + 1) : undefined}
            maxLength={10}
            value={v}
            placeholder={tr('Game on')}
            aria-invalid={!!v.trim() && !call.safeParse(tidyPhrase(v)).success}
            onChange={(e) => set(draft.map((old, j) => (i === j ? e.target.value : old)))}
          />
          {i > 0 && (
            <button
              type="button"
              className="icon-btn"
              aria-label={tr('Remove catchphrase') + ' ' + (i + 1)}
              onClick={() => set(draft.filter((_, j) => i !== j))}
            >
              <X size={17} />
            </button>
          )}
        </div>
      ))}
      {!valid && (
        <span className="sayings-error" role="alert">
          {tr('Use up to eight different catchphrases, each with at most two words and ten characters.')}
        </span>
      )}
      <div className="flex">
        {values.length < extraPhrases && (
          <button
            className="plain"
            type="button"
            onClick={() => {
              const next = draft.findIndex((v) => !v.trim())
              if (next < 0) set([...draft, ''])
              requestAnimationFrame(() =>
                wrap.current?.querySelectorAll('input')[next < 0 ? draft.length : next]?.focus(),
              )
            }}
          >
            <Plus size={16} />
            {tr('Add catchphrase')}
          </button>
        )}
        <small>
          {used.length} / {extraPhrases + 1}
        </small>
      </div>
      <small>{tr('Your squad can use these in chat and as reactions.')}</small>
    </div>
  )
  return { fields, valid, onSave, payload: { alias, phrases: { before, values: extras } } }
}
