import { useRef, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { call, distinctPhrases, extraPhrases, phraseKey, tidyPhrase } from '../shared/identity.js'
import type { Player } from '../shared/model'
import { tr } from './language'
import { SaveChanges, SettingTitle, SettingsFoot } from './SettingList'

export function Catchphrases({
  p,
  save,
  busy,
  saving,
}: {
  p: Player
  save: (alias: string, before: string[], values: string[]) => void
  busy: boolean
  saving: boolean
}) {
  const latest = [p.alias ?? '', ...(p.phrases ?? [])]
  const [before, remember] = useState(latest)
  const [draft, set] = useState(before)
  const current = JSON.stringify(latest)
  const original = JSON.stringify(before)
  const changed = original !== current
  const warning = changed && JSON.stringify(draft) !== original && JSON.stringify(draft) !== current
  function keep() {
    remember(latest)
    set(latest)
  }
  if (changed && !warning) keep()
  const wrap = useRef<HTMLDivElement>(null)
  const lines = draft.map(tidyPhrase)
  const [alias, ...rest] = lines
  const used = lines.filter(Boolean)
  const valid = used.every((x) => call.safeParse(x).success) && distinctPhrases(used)
  function focus(n: number) {
    requestAnimationFrame(() => wrap.current?.querySelectorAll('input')[n]?.focus())
  }
  function write(i: number, v: string) {
    set(draft.map((q, n) => (i === n ? v : q)))
  }
  return (
    <form
      className="setting-series"
      onSubmit={(event) => {
        event.preventDefault()
        if (valid && !busy) save(alias, warning ? latest : before, rest.filter(Boolean))
      }}
    >
      <SettingTitle label={tr('Things you say')}>
        {tr('Two words, ten characters. Yes, that’s tight.')}
      </SettingTitle>
      <div className="player-sayings" ref={wrap}>
        {draft.map((v, i) => {
          const clean = lines[i],
            key = phraseKey(v)
          const duplicate = !!key && lines.slice(0, i).some((line) => phraseKey(line) === key)
          const bad = !!clean && !call.safeParse(clean).success
          const suggestion = clean
            .split(' ')
            .slice(0, 2)
            .join(' ')
            .split(' ')
            .filter((_, n, all) => all.slice(0, n + 1).join(' ').length <= 10)
            .join(' ')
          const possible =
            bad &&
            suggestion &&
            call.safeParse(suggestion).success &&
            !lines.some((x) => phraseKey(x) === phraseKey(suggestion))
          const msg = duplicate
            ? tr('You’ve already got that one.')
            : bad
              ? tr('Two words, ten characters. Yes, that’s tight.')
              : ''
          return (
            <div key={i} className="phrase-line">
              {i < 2 && (
                <label htmlFor={'say-' + i}>
                  {i === 0 ? tr('On your card') : tr('For chat and reactions')}
                </label>
              )}
              <div className="phrase-box">
                <input
                  id={'say-' + i}
                  value={v}
                  placeholder={tr('Game on')}
                  aria-label={i ? tr('Catchphrase') + ' ' + (i + 1) : undefined}
                  aria-invalid={!!msg}
                  maxLength={64}
                  aria-describedby={'hint-phrase-' + i}
                  onChange={(e) => write(i, e.target.value)}
                />
                <small aria-hidden="true">{clean.length}/10</small>
                {i > 0 && (
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={tr('Remove {0}', v || String(i + 1))}
                    onClick={() => {
                      set(draft.filter((_, n) => n !== i))
                      focus(i - 1)
                    }}
                  >
                    <X />
                  </button>
                )}
              </div>
              <div id={'hint-phrase-' + i} aria-live="polite">
                {msg && <small>{msg}</small>}
                {possible && (
                  <button
                    className="plain"
                    type="button"
                    onClick={() => {
                      write(i, suggestion)
                      focus(i)
                    }}
                  >
                    {tr('Use “{0}”', suggestion)}
                  </button>
                )}
              </div>
            </div>
          )
        })}
        {rest.length >= extraPhrases ? (
          <p>{tr('That’s all eight. Take one out to add another.')}</p>
        ) : (
          <div className="phrase-actions">
            <button
              type="button"
              className="btn soft"
              onClick={() => {
                const missing = draft.findIndex((s, i) => i > 0 && !s.trim())
                if (missing === -1) set([...draft, ''])
                focus(missing === -1 ? draft.length : missing)
              }}
            >
              <Plus />
              {tr('Add another')}
            </button>
            <span>{tr('{0} of 8', used.length)}</span>
          </div>
        )}
      </div>
      <SettingsFoot>
        {warning && (
          <p role="status" className="setting-alert">
            {tr('Another device saved changes. Your edits are still here. Which version do you want?')}
          </p>
        )}
        <SaveChanges
          label={warning ? tr('Save mine') : tr('Save your phrases')}
          saving={saving}
          blocked={busy}
          invalid={
            !valid
              ? tr(
                  'Use up to eight different catchphrases, each with at most two words and ten characters.',
                )
              : undefined
          }
        />
        {warning && (
          <button type="button" className="btn soft" disabled={busy} onClick={keep}>
            {tr('Keep theirs')}
          </button>
        )}
      </SettingsFoot>
    </form>
  )
}
