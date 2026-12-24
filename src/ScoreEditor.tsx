import { PlayerNames } from './PlayerLink'
import { draft, saveDraft } from './scoreDraft'
import { problemText, tr, phrase } from './language'
import { useState } from 'react'
import { Plus } from 'lucide-react'
import { type Score, type ID, scoreError, scoreLine } from './display.js'
import { useClub } from './context'
import { Stack, Toggle } from './ui.js'

// The same seven choices in each row. Match tie-breaks use manual entry.
const wonSets: [number, number][] = [0, 1, 2, 3, 4, 5, 6].map((low) => [low < 5 ? 6 : 7, low])
const shortcuts = [...wonSets, ...wonSets.map(([high, low]) => [low, high])].map(([a, b]) => ({
  a,
  b,
  title: a + '–' + b,
}))

export function ScoreEditor({
  storage,
  slots,
  initial,
  label,
  onSubmit,
}: {
  storage?: string
  slots: ID[]
  initial?: Score
  label: string
  onSubmit: (score: Score) => void
}) {
  const { g, busy } = useClub()
  const [restored, restoredNotice] = useState(() => draft(storage))
  const [unavailable, failed] = useState(false)
  const [dirty, mark] = useState(false)
  const [s, update] = useState<Score>(
    restored ||
      initial || {
        sets: [
          [0, 0],
          [0, 0],
        ],
        timed: false,
        tiebreak: false,
      },
  )
  function set(next: Score) {
    restoredNotice(undefined)
    mark(true)
    update(next)
    failed(!saveDraft(storage, next))
  }
  const err = problemText(scoreError(s))
  function value(i: number, j: number, v: number) {
    const next = structuredClone(s)
    next.sets[i][j] = Math.min(99, Math.max(0, v))
    set(next)
  }
  return (
    <div className="stack score-editor">
      {restored && (
        <div className="hint" role="status">
          {tr('Draft restored on this device')}
          <button
            type="button"
            className="plain"
            onClick={() => {
              update(
                initial ?? {
                  sets: [
                    [0, 0],
                    [0, 0],
                  ],
                  timed: false,
                  tiebreak: false,
                },
              )
              saveDraft(storage)
              restoredNotice(undefined)
            }}
          >
            {tr('Discard draft')}
          </button>
        </div>
      )}
      {unavailable && (
        <p className="error" role="alert">
          {tr('Keep this screen open. This device could not save your draft.')}
        </p>
      )}
      <div className="teams">
        {[0, 1].map((t) => (
          <div key={t}>
            <Stack profiles g={g} list={slots.slice(t * 2, t * 2 + 2)} size={36} />
            <b>{<PlayerNames ids={slots.slice(t * 2, t * 2 + 2)} />}</b>
          </div>
        ))}
      </div>
      {s.sets.map((row, i) => (
        <div className="set-edit" key={i}>
          <div className="side-by">
            <b>{phrase('Set {0}', i + 1)}</b>
            {i > 0 && i === s.sets.length - 1 && (
              <button
                className="plain"
                type="button"
                onClick={() => set({ ...s, sets: s.sets.slice(0, -1), tiebreak: false })}
              >
                {tr('Remove set')}
              </button>
            )}
          </div>
          <div className="score-inputs">
            {row.map((v, j) => (
              <div key={j}>
                <button
                  type="button"
                  aria-label={tr('Decrease {0} in set {1}', j ? 'B' : 'A', i + 1)}
                  disabled={!v}
                  onClick={() => value(i, j, v - 1)}
                >
                  −
                </button>
                <input
                  aria-label={tr('Set {0} {1}', i + 1, j ? 'B' : 'A')}
                  inputMode="numeric"
                  type="text"
                  pattern="[0-9]*"
                  value={v}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => {
                    const n = e.target.value
                    if (/^\d{0,2}$/.test(n)) value(i, j, Number(n))
                  }}
                />
                <button
                  type="button"
                  aria-label={tr('Increase {0} in set {1}', j ? 'B' : 'A', i + 1)}
                  onClick={() => value(i, j, v + 1)}
                >
                  +
                </button>
              </div>
            ))}
          </div>
          {!(s.tiebreak && i === 2) && (
            <div className="quick-sets">
              {shortcuts.map(({ title, a, b }) => (
                <button
                  key={title}
                  type="button"
                  aria-label={tr('Set {0} {1}', i + 1, title)}
                  aria-pressed={row[0] === a && row[1] === b}
                  onClick={(event) => {
                    const next = event.currentTarget.closest('.set-edit')?.nextElementSibling
                    const copy = structuredClone(s)
                    copy.sets[i] = [a, b]
                    set(copy)
                    if (next?.matches('.set-edit') && copy.sets[i + 1]?.every((v) => v === 0)) {
                      const nav = document
                        .querySelector('.club-header .tab-bar')
                        ?.getBoundingClientRect()
                      const bottom = nav && nav.top > innerHeight / 2 ? nav.top : innerHeight
                      if (next.getBoundingClientRect().bottom > bottom)
                        next.scrollIntoView({ block: 'center', behavior: 'instant' })
                    }
                  }}
                >
                  {title}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
      {s.sets.length < 3 ? (
        <button
          type="button"
          className="btn soft compact"
          onClick={() => set({ ...s, sets: [...s.sets, [0, 0]] })}
        >
          <Plus />
          {tr('Add set')}
        </button>
      ) : (
        <Toggle on={s.tiebreak} onChange={(v) => set({ ...s, tiebreak: v, timed: false })}>
          {tr('Match tie-break')}
          <small>{tr('Third set to 10, win by two.')}</small>
        </Toggle>
      )}
      {!s.tiebreak && (
        <Toggle on={s.timed} onChange={(v) => set({ ...s, timed: v })}>
          {tr('Timed finish')}
          <small>{tr('Count the unfinished final set as it stands.')}</small>
        </Toggle>
      )}
      {storage && dirty && !unavailable && (
        <small role="status">{tr('Draft saved on this device')}</small>
      )}
      <div className={err ? 'send-score' : 'send-score ready'}>
        <div className={err ? 'hint' : 'score-readback'} aria-live="polite">
          {err || phrase('Final score · {0}', <span>{scoreLine(s)}</span>)}
        </div>
        <button
          className="btn primary"
          type="button"
          disabled={!!err || busy || slots.length !== 4 || new Set(slots).size !== 4}
          onClick={() => onSubmit(s)}
        >
          {label}
        </button>
      </div>
    </div>
  )
}
