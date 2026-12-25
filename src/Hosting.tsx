import { locale, tr, phrase } from './language'
import { useState } from 'react'
import { Database, CalendarRange, KeyRound, Server } from 'lucide-react'
import { archiveSize } from './display.js'
import type { StoragePreview } from '../shared/protocol'
import { HostRelease } from './HostUpdate'
import { useClub } from './context'
import { Select } from './ui.js'
import { ShareUsage, CloudTerms, stepView } from './Plan'
import { cloud } from './edition'

function fileSize(amount: number) {
  if (!amount) return '0 KB'
  if (amount < 1000) return '<1 KB'
  return amount < 1000000
    ? Math.round(amount / 1000).toLocaleString(locale()) + ' KB'
    : (amount / 1000000).toLocaleString(locale(), { maximumFractionDigits: 1 }) + ' MB'
}
function Retention() {
  const { g, board, send, busy } = useClub()
  const current = g.retainDays ?? 0
  const [days, setDays] = useState(String(current))
  const [summary, show] = useState<StoragePreview>()
  const options: [string, string][] = [
    ['0', tr('Keep all chats')],
    ['365', tr('Keep one year')],
    ['90', tr('Keep 90 days')],
  ]
  const pending =
    !!summary &&
    summary.revision === board.revision &&
    board.now <= summary.cutoff + Number(days) * 86400000 + 300000
  const prepare = async () => {
    const result = await send({ op: 'storage', days: Number(days) })
    show(result?.storage)
  }
  const apply = async () => {
    if (!pending) return
    await send({ op: 'storage', days: Number(days), apply: summary }, tr('Chat settings saved'))
    show(undefined)
  }
  return (
    <details>
      <summary>
        {tr('Chat retention')} · {options.find((o) => o[0] === String(current))?.[1]}
      </summary>
      <div className="stack retention-settings">
        <Select
          label={tr('Chat retention')}
          value={days}
          onChange={(x) => {
            setDays(x)
            show(undefined)
          }}
          options={options}
        />
        <small>
          {days === '0'
            ? tr('Keeps all remaining chats. Deleted chats cannot be restored.')
            : tr(
                'Removes entire chats for confirmed matches after this period without a new message. Checked now and daily when someone posts. Scores and draw records stay.',
              )}
        </small>
        {pending ? (
          <div className="stack hint warn">
            <b>
              {cloud
                ? phrase('Chats marked for deletion · {0}', summary.count)
                : phrase(
                    'Chats marked for deletion · {0} ({1})',
                    summary.count,
                    fileSize(summary.bytes),
                  )}
            </b>
            {days !== '0' && <span>{tr('This permanently deletes the chats for everyone.')}</span>}
            <button
              className={days === '0' ? 'btn primary' : 'btn danger'}
              onClick={apply}
              disabled={busy}
            >
              {tr('Confirm chat settings')}
            </button>
            <button className="btn soft" disabled={busy} onClick={() => show(undefined)}>
              {tr('Cancel')}
            </button>
          </div>
        ) : (
          Number(days) !== current && (
            <>
              {summary && <small>{tr('Review the chat settings again.')}</small>}
              <button className="btn soft" onClick={prepare} disabled={busy}>
                {tr('Review changes')}
              </button>
            </>
          )
        )}
      </div>
    </details>
  )
}
function Storage() {
  const { board, g } = useClub()
  const cost = !cloud && board.space
  if (!cost) return null
  const parts = [
    [tr('Matches'), cost.gameBytes],
    [tr('Draw records'), cost.receiptBytes],
    [tr('Match chat'), cost.chatBytes],
    [tr('Photos'), cost.photoBytes],
    [tr('Squad style'), cost.styleBytes ?? 0],
  ] as const
  const total = archiveSize(cost)
  const budget = board.archiveBudget
  const near = budget && total >= budget * 0.8
  return (
    <section className="card stack archive-storage">
      <div className="card-head">
        <h2>
          <Database /> {tr('Squad storage')}
        </h2>
        <strong>{fileSize(total)}</strong>
      </div>
      {budget && (
        <div className={near ? 'hint warn budget-warn' : 'side-by'}>
          <b>{phrase('{0}% of {1} allocated', Math.floor((100 * total) / budget), fileSize(budget))}</b>
          {near ? (
            <span>
              {phrase(
                '{0} Ask the host for more room. Scores and reviews can still be saved while the database has space.',
                total >= budget * 0.9
                  ? tr('Photo, chat and import space is limited.')
                  : tr('Getting close to the space reserved for matches.'),
              )}
            </span>
          ) : (
            <small>{tr('10% reserved for matches')}</small>
          )}
        </div>
      )}
      <div className="size-chart" aria-hidden="true">
        {parts.map(([label, n], i) => (
          <i key={label} data-part={i} style={{ width: (100 * n) / (total || 1) + '%' }} />
        ))}
      </div>
      <dl>
        {parts.map(([label, n], i) => (
          <div key={label}>
            <dt>
              <i data-part={i} />
              {label}
            </dt>
            <dd>{fileSize(n)}</dd>
          </div>
        ))}
      </dl>
      <small>
        {tr(
          'Sizes show saved data across every season. Your host’s database also stores account details and indexes. A CSV or backup leaves storage unchanged.',
        )}
      </small>
      {g.settings.chat && <Retention key={g.id + '-' + g.retainDays} />}
      <details>
        <summary>{tr('How can I make more room?')}</summary>
        <p>
          {tr(
            'Ask your host to increase storage first. Players can remove their own photos. Turning off chat or photos in Squad settings permanently clears that content for everyone. Results and draw records stay put.',
          )}
        </p>
      </details>
    </section>
  )
}
export function Decade() {
  const { demo, g, go } = useClub()
  if (!demo) return null
  const added = g.games.some((m) => m.id.startsWith('decade-'))
  return (
    <section className="decade-preview stack">
      <h2>
        <CalendarRange /> {added ? tr('Ten years on court') : tr('Try a decade')}
      </h2>
      <p>
        {added
          ? tr('Ten years of evidence. Pick the year you remember being good.')
          : tr(
              'Add 944 earlier matches to the demo. Plenty of time to settle a rivalry. Or keep it going.',
            )}
      </p>
      <button className="btn soft" onClick={() => (added ? go('matches/results') : demo('decade'))}>
        {added ? tr('Browse by year') : tr('Add ten years of results')}
      </button>
    </section>
  )
}

export function Hosting() {
  const { decide, board, g, busy, send, demo } = useClub()
  const [check, type] = useState('')
  return (
    <section aria-labelledby="hosting-title" className="stack">
      <h2 id="hosting-title">
        <Server aria-hidden="true" />
        {tr('Hosting')}
      </h2>
      {demo ? (
        <Decade />
      ) : (
        <div className="split">
          <div className="stack">
            {cloud ? (
              g.settings.chat && (
                <section className="card stack">
                  <Retention key={g.id + '-' + g.retainDays} />
                </section>
              )
            ) : (
              <Storage />
            )}
            {!cloud && board.usageSharing !== undefined && (
              <section className="card stack">
                <ShareUsage
                  enabled={board.usageSharing}
                  disabled={busy}
                  change={(enabled) => {
                    void send({ op: 'reporting', enabled }, tr('Usage preference saved'))
                  }}
                />
              </section>
            )}
          </div>
          <div className="stack">
            {!cloud && <HostRelease />}
            {cloud && (
              <section className="card stack">
                <h2>Padel Riot Cloud</h2>
                <p>
                  <CloudTerms />
                </p>
                <a className="btn soft" href="/about.html" onClick={() => stepView('price')}>
                  {tr('About Cloud')}
                </a>
              </section>
            )}
            <section className="card stack">
              <h2>
                <KeyRound />
                {tr('Recovery')}
              </h2>
              <p>
                {tr(
                  'Keep your organiser recovery link in a password manager. You can replace a lost link here.',
                )}
              </p>
              <button
                className="btn soft"
                onClick={async () => {
                  if (
                    await decide(
                      tr('Replace recovery link'),
                      tr('Replace the old recovery link? This cannot be undone.'),
                    )
                  )
                    void send({ op: 'issue', kind: 'recovery' })
                }}
              >
                {tr('New recovery link')}
              </button>
            </section>
            <details className="card danger-zone">
              <summary>{tr('Delete squad')}</summary>
              <div className="stack">
                <p>
                  {tr(
                    'This permanently removes the squad and all its live results, messages, device sessions and photos. Save any results you need first.',
                  )}
                </p>
                <label>
                  {phrase('Type “{0}” to confirm', g.name)}
                  <input value={check} autoComplete="off" onChange={(e) => type(e.target.value)} />
                </label>
                <button
                  className="btn negative"
                  disabled={busy || check !== g.name}
                  onClick={async () => {
                    if (
                      await decide(
                        tr('Delete this squad'),
                        tr('Permanently delete {0} for everyone?', g.name),
                        true,
                      )
                    )
                      void send({ op: 'delete', confirm: check })
                  }}
                >
                  {tr('Delete this squad')}
                </button>
              </div>
            </details>
          </div>
        </div>
      )}
    </section>
  )
}
