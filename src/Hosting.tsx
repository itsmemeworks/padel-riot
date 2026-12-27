import { quantity } from './quantities'
import { locale, tr } from './language'
import { useState } from 'react'
import {
  CalendarRange,
  Trash2,
  Clock,
  Crown,
  Download,
  FileSpreadsheet,
  HardDrive,
  Check,
  Image,
  MessageSquare,
  FileCheck2,
  Palette,
  BellRing,
} from 'lucide-react'
import { archiveSize, active } from './display'
import { currentCup } from '../shared/rotation'
import { reviewIsCurrent, ruleTotals } from '../shared/run-club'
import type { StoragePreview } from '../shared/protocol'
import { HostRelease } from './HostUpdate'
import { useClub } from './context'
import { download } from './ui'
import { ShareUsage } from './Plan'
import { cloud } from './edition'
import { SettingsBlock, SettingsFoot, SettingTitle } from './SettingList'
import { exportCSV } from '../shared/csv'

function fileSize(amount: number) {
  if (!amount) return '0 KB'
  const formatter = new Intl.NumberFormat(locale(), { maximumFractionDigits: 2 })
  return amount < 1000
    ? '<1 KB'
    : amount < 1000000
      ? formatter.format(amount / 1000) + ' KB'
      : formatter.format(amount / 1000000) + ' MB'
}

// Choosing the duration is a read. Only apply the exact preview last seen, never a revised count.
export function Retention() {
  const { board, g, send, busy, now, status } = useClub()
  const [days, pick] = useState<number>(g.retainDays ?? 0)
  const [sample, show] = useState<StoragePreview>()
  const [waiting, wait] = useState(false)
  const [error, fail] = useState('')
  const options = [
    { n: 0, label: tr('Keep all chats') },
    { n: 365, label: tr('Keep one year') },
    { n: 90, label: tr('Keep 90 days') },
  ]
  const locked = busy || waiting || status === 'offline'
  const outdated = sample && !reviewIsCurrent(sample, board.revision, now, days)
  const summary = outdated ? undefined : sample
  const total = ruleTotals(g).threads
  async function read(n: number) {
    if (locked) return
    show(undefined)
    fail('')
    pick(n)
    wait(true)
    try {
      const reply = await send({ op: 'storage', days: n })
      if (reply?.storage) show(reply.storage)
      else fail(tr('Couldn’t count the chats. Try again.'))
    } finally {
      wait(false)
    }
  }
  async function submit() {
    if (locked || !summary) return
    wait(true)
    fail('')
    try {
      const result = await send({ op: 'storage', days, apply: summary }, tr('Chat settings saved'))
      show(undefined)
      if (!result) fail(tr('Check the latest settings before trying again.'))
    } finally {
      wait(false)
    }
  }
  return (
    <section className="setting-series review-chats">
      <SettingTitle label={tr('How long do you keep chat?')}>
        {tr('Choosing one doesn’t delete anything. You’ll see exactly what goes first.')}
      </SettingTitle>
      <div className="settings-box" role="group" aria-label={tr('Chat retention')}>
        {options.map(({ n, label }) => (
          <button
            key={n}
            className="setting-line"
            type="button"
            onClick={() => read(n)}
            disabled={locked}
            aria-pressed={n === days}
          >
            <Clock className="setting-arrow" />
            <span className="setting-name">
              <b>{label}</b>
            </span>
            {n === days && <Check aria-hidden />}
          </button>
        ))}
      </div>
      <p>
        {days
          ? tr(
              'Removes entire chats for confirmed matches after this period without a new message. Checked now and daily when someone posts. Scores and draw records stay.',
            )
          : tr('Keeps all remaining chats. Deleted chats cannot be restored.')}
      </p>
      {waiting && <p role="status">{tr('Checking…')}</p>}
      {error && <p role="alert">{error}</p>}
      {outdated && (
        <p className="rules-warning" role="alert">
          {tr('Somebody’s posted since we counted. Take another look before you decide.')}
        </p>
      )}
      {summary && (
        <div className="settings-box review-amount" role="status">
          <b>
            {summary.count
              ? tr(
                  'Chats to delete {0} · Chats to keep {1}',
                  summary.count,
                  Math.max(0, total - summary.count),
                )
              : tr('Nothing goes today.')}
          </b>
          {summary.count > 0 && <small>{tr('This can’t be undone.')}</small>}
          {!cloud && summary.count > 0 && (
            <small>{tr('Space freed: {0}', fileSize(summary.bytes))}</small>
          )}
        </div>
      )}
      <SettingsFoot>
        {summary ? (
          <button
            type="button"
            className={'btn ' + (summary.count ? 'negative' : 'primary')}
            disabled={locked || (!summary.count && days === (g.retainDays ?? 0))}
            onClick={submit}
          >
            {summary.count ? quantity('Delete {0} chats', summary.count) : tr('Save')}
          </button>
        ) : (
          <button type="button" className="btn soft" onClick={() => read(days)} disabled={locked}>
            {tr('Count the chats')}
          </button>
        )}
      </SettingsFoot>
    </section>
  )
}
export function Storage() {
  const { board, g, go } = useClub()
  const cost = !cloud && board.space
  if (!cost) return null
  const total = archiveSize(cost),
    budget = board.archiveBudget
  const fill = budget ? total / budget : 0
  const part = [
    [tr('Matches'), cost.gameBytes, CalendarRange],
    [tr('Draw records'), cost.receiptBytes, FileCheck2],
    [tr('Match chat'), cost.chatBytes, MessageSquare],
    [tr('Photos'), cost.photoBytes, Image],
    [tr('Squad style'), cost.styleBytes ?? 0, Palette],
  ] as const
  return (
    <section className="setting-series archive-storage">
      <SettingTitle
        label={
          fill >= 0.9
            ? tr('Nearly out of room.')
            : fill >= 0.8
              ? tr('Getting full.')
              : budget
                ? tr('Plenty of room.')
                : tr('Storage')
        }
      >
        {fill >= 0.9
          ? tr(
              'New photos, chat, old results and style changes are on hold. Matches and scores still save.',
            )
          : fill >= 0.8
            ? tr('At 90% new photos and chat stop. Matches and scores keep going.')
            : budget
              ? tr('Nothing to do here.')
              : tr('No limit set by your host')}
      </SettingTitle>
      <section className="settings-box storage-card">
        <div className="capacity-caption">
          <HardDrive aria-hidden />
          <b>{budget ? tr('{0} of {1}', fileSize(total), fileSize(budget)) : fileSize(total)}</b>
          {!!budget && <strong>{Math.floor(fill * 100)}%</strong>}
        </div>
        {!!budget && (
          <>
            <div
              className="storage-dial"
              data-warning={fill >= 0.8}
              role="meter"
              aria-label={tr('Squad storage')}
              aria-valuenow={Math.min(100, Math.floor(fill * 100))}
              aria-valuetext={tr('{0} of {1}', fileSize(total), fileSize(budget))}
            >
              <i style={{ width: Math.min(100, fill * 100) + '%' }} />
            </div>
            <small>{tr('The last 10% is kept for matches and scores')}</small>
          </>
        )}
      </section>
      {g.settings.chat && fill >= 0.8 && (
        <button type="button" className="btn primary" onClick={() => go('admin/storage/retention')}>
          {tr('Clear out old chat')}
        </button>
      )}
      <SettingsBlock
        group={{
          items: part.map(([label, n, Icon]) => ({ label, key: label, Icon, value: fileSize(n) })),
        }}
      />
      {g.settings.chat && fill < 0.8 && (
        <SettingsBlock
          group={{
            items: [
              {
                key: 'retention',
                label: tr('How long you keep chat'),
                Icon: Clock,
                to: 'admin/storage/retention',
                value: g.retainDays ? tr('{0} days', g.retainDays) : tr('All of it'),
              },
            ],
          }}
        />
      )}
      <p>{tr('Saving a spreadsheet or removing somebody doesn’t free up space.')}</p>
      <p>
        {tr(
          'Ask your host to increase storage first. Players can remove their own photos. Turning off chat or photos in Squad settings permanently clears that content for everyone. Results and draw records stay put.',
        )}
      </p>
    </section>
  )
}
export function YourServer() {
  const { board, busy, status, send } = useClub()
  if (cloud) return null
  return (
    <section className="setting-series">
      <SettingTitle label={tr('Your server')}>
        {tr('Your squad lives here, so backups and updates are down to whoever runs it.')}
      </SettingTitle>
      <HostRelease />
      {board.usageSharing !== undefined && (
        <>
          <h2>{tr('Helping us out')}</h2>
          <div className="settings-box">
            <ShareUsage
              enabled={board.usageSharing}
              disabled={busy || status === 'offline'}
              change={(enabled) => void send({ op: 'reporting', enabled }, tr('Usage preference saved'))}
            />
          </div>
        </>
      )}
    </section>
  )
}

export function DeleteClub() {
  const { go, decide, busy, status, send, g, games, now } = useClub()
  const [check, type] = useState('')
  const [error, fail] = useState(false)
  const valid = check === g.name && check.length > 0 && status !== 'offline' && !busy
  const count = active(g).length,
    nights = g.games.filter((m) => !m.cancelled).length
  const cup = currentCup(g, now)
  async function remove() {
    if (!valid) return
    if (
      !(await decide(
        tr('Delete the squad'),
        tr(
          nights === 1
            ? count === 1
              ? '{0} match and {1} profile go now and can’t be brought back.'
              : '{0} match and {1} profiles go now and can’t be brought back.'
            : count === 1
              ? '{0} matches and {1} profile go now and can’t be brought back.'
              : '{0} matches and {1} profiles go now and can’t be brought back.',
          nights,
          count,
        ),
        true,
        tr('Keep the squad'),
      ))
    )
      return
    fail(!(await send({ op: 'delete', confirm: check })))
  }
  return (
    <section className="setting-series account-deletion">
      <SettingTitle label={tr('Delete {0}', g.name)} />
      <SettingsBlock
        group={{
          items: [
            count > 1 && {
              key: 'pass',
              label: tr('Just want to stop running it?'),
              note: tr('Hand it over and everyone keeps playing'),
              Icon: Crown,
              to: 'admin/handover',
            },
            !!games.length && {
              key: 'download',
              Icon: Download,
              label: tr('Save the results first'),
              note: tr('A spreadsheet. It can’t bring the squad back.'),
              tap: () => download(exportCSV(g, games), 'confirmed-results.csv', 'text/csv'),
            },
          ],
        }}
      />
      <SettingsBlock
        group={{
          title: tr('What goes'),
          items: [
            {
              key: 'nights',
              Icon: Trash2,
              label:
                nights === 1
                  ? tr('The match, result and draw')
                  : tr('All {0} matches, results and draws', nights),
            },
            { key: 'chat', Icon: MessageSquare, label: tr('Every chat, photo and phrase') },
            {
              key: 'table',
              Icon: CalendarRange,
              label: tr('The table, badges and past Cups.'),
              note: cup && tr('{0} ends here.', cup.title),
            },
            { key: 'all', Icon: BellRing, label: tr('Everyone’s way in'), value: count },
          ],
        }}
      />
      <SettingsBlock
        group={{
          title: tr('What stays'),
          items: [
            { key: 'people', Icon: Check, label: tr('Everyone’s profile in other squads') },
            { key: 'saved', Icon: FileSpreadsheet, label: tr('Any spreadsheet you’ve already saved') },
          ],
        }}
      />
      {cloud && (
        <p>{tr('This doesn’t cancel anybody’s pass. Each person does that where they bought it.')}</p>
      )}
      <label>
        {tr('Type “{0}” to confirm', g.name)}
        <input
          value={check}
          onChange={(e) => {
            type(e.target.value)
            fail(false)
          }}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      </label>
      {error && (
        <p role="alert">{tr('The squad hasn’t been deleted. Check your signal and try again.')}</p>
      )}
      <SettingsFoot>
        <button type="button" className="btn negative" disabled={!valid} onClick={remove}>
          {tr('Delete the squad')}
        </button>
        <button type="button" className="btn soft" disabled={busy} onClick={() => go('admin')}>
          {tr('Keep the squad')}
        </button>
      </SettingsFoot>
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
