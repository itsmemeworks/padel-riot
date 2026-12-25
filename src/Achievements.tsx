import { StatCard } from './StatCard'
import { PlayerLink } from './PlayerLink'
import { tr, phrase } from './language'
import { useState } from 'react'
import { ChevronRight, Pin, PinOff, Medal } from 'lucide-react'
import { name, player, pretty } from './display.js'
import { targets } from '../shared/stats.js'
import { BadgeArt } from './Prizes'
import { Page } from './Club'
import { useClub } from './context'
import { Avatar, Stack, Tabs, Select, Meter, Burst } from './ui.js'

export function Achievements({ id, badge }: { id: string; badge?: string }) {
  const { g, me, go, now, move, busy } = useClub()
  const who = player(g, id) ? id : me
  const key = 'badges:' + g.id + ':' + who
  const [tab, setTab] = useState(() => {
    try {
      return sessionStorage.getItem(key) || 'all'
    } catch {
      return 'all'
    }
  })
  const set = (v: string) => {
    setTab(v)
    try {
      sessionStorage.setItem(key, v)
    } catch {}
  }
  const goals = targets(g, who, now),
    earned = goals.filter((t) => t.earned).length
  const [category, filter] = useState(() => {
    try {
      return sessionStorage.getItem(key + ':category') || ''
    } catch {
      return ''
    }
  })
  const display = goals
    .map((item, i) => ({ ...item, i }))
    .filter(
      (t) =>
        (!category || t.family === category) &&
        (tab === 'all' || (tab === 'earned' ? t.earned : !t.earned)),
    )
    .sort((a, b) =>
      tab === 'earned'
        ? (b.day ?? '').localeCompare(a.day ?? '')
        : Number(a.earned) - Number(b.earned) ||
          Number(b.key === player(g, who)?.pin) - Number(a.key === player(g, who)?.pin),
    )
  const item = goals[Number(badge)]
  if (item) {
    const pinned = player(g, who)?.pin === item.key
    const holders = g.players.filter((p) => targets(g, p.id, now)[Number(badge)].earned).map((p) => p.id)
    return (
      <Page title={tr('Badge details')}>
        <section className="card stack narrow">
          <div className="badge-hero">
            <div className={'badge-emblem ' + (item.earned ? 'earned' : '')}>
              <BadgeArt index={item.art} />
            </div>
            <h2>{tr(item.title)}</h2>
            <p>{tr(item.desc, item.target)}</p>
            {item.earned && <Burst />}
          </div>
          <div className="side-by">
            <b>
              <PlayerLink id={who} />
            </b>
            <span>
              {Math.min(item.count, item.target)} / {item.target}
            </span>
          </div>
          <Meter value={item.fraction} />
          {!item.earned && who === me && (
            <button
              className="btn primary"
              disabled={busy}
              onClick={() =>
                move(
                  { type: 'pinBadge', key: pinned ? '' : item.key },
                  pinned ? tr('Unpinned') : tr('Pinned'),
                )
              }
            >
              {pinned ? <PinOff /> : <Pin />}
              {pinned ? tr('Unpin') : tr('Pin to Home')}
            </button>
          )}
          {item.game && (
            <button type="button" className="btn soft" onClick={() => go('match/' + item.game)}>
              <Medal />
              {tr('Earned')} · {pretty(item.day!)}
              <ChevronRight />
            </button>
          )}
          {item.partner && (
            <div className="side-by">
              <small>{tr('Best so far')}</small>
              <PlayerLink id={item.partner} size={28} />
            </div>
          )}
          {!!item.remaining?.length && (
            <div className="side-by">
              <small>{tr('Still to go')}</small>
              <Stack profiles g={g} list={item.remaining} />
            </div>
          )}
          {item.best > item.count && !item.earned && (
            <p>
              {tr('Best so far')} · {item.best}
            </p>
          )}
          <div className="side-by">
            <b>{holders.length ? tr('Earned by') : tr('No one’s earned this yet.')}</b>
            <Stack profiles g={g} list={holders} />
          </div>
          {item.earned && (
            <StatCard
              ids={[who]}
              subject={tr('Achievements')}
              figure={tr(item.title)}
              detail={tr(item.desc, item.target)}
              text={tr(
                '{0} · {1} earned {2}! {3}',
                g.name,
                name(g, who),
                tr(item.title),
                tr(item.desc, item.target),
              )}
            />
          )}
        </section>
      </Page>
    )
  }
  return (
    <Page
      title={tr('Achievements')}
      subtitle={phrase('{0} · All confirmed matches', <PlayerLink id={who} />)}
      action={
        <span className="flag">
          {earned} / {goals.length}
        </span>
      }
    >
      <div className="badge-people">
        {g.players
          .filter((p) => !p.retired)
          .map((p) => (
            <button
              type="button"
              key={p.id}
              aria-pressed={who === p.id}
              onClick={() => go('achievements/' + p.id)}
            >
              <Avatar p={p} size={36} />
              <span>{p.courtName ?? p.name}</span>
            </button>
          ))}
      </div>
      <div className="toolbar">
        <Tabs
          label={tr('Show badges')}
          options={[
            ['all', tr('All')],
            ['chasing', tr('Chasing')],
            ['earned', tr('Earned')],
          ]}
          value={tab}
          onChange={set}
        />
        <Select
          label={tr('Category')}
          value={category}
          options={[
            ['', tr('All categories')],
            ...[...new Set(goals.map((b) => b.family))].map((s) => [s, tr(s)] as const),
          ]}
          onChange={(v) => {
            filter(v)
            try {
              sessionStorage.setItem(key + ':category', v)
            } catch {}
          }}
        />
      </div>
      <div className="badge-grid">
        {display.map((t) => {
          return (
            <button
              key={t.i}
              onClick={() => go('achievements/' + who + '/' + t.i)}
              className="card badge-box touch"
            >
              <div className={'badge-emblem ' + (t.earned ? 'earned' : '')}>
                <BadgeArt index={t.art} />
              </div>
              <div>
                <b>
                  {!t.earned && player(g, who)?.pin === t.key && (
                    <Pin size={16} aria-label={tr('Pinned')} />
                  )}{' '}
                  {tr(t.title)}
                </b>
                <p>{tr(t.desc, t.target)}</p>
                <div className="flex">
                  <Meter value={t.fraction} />
                  <small>{t.earned ? tr('Earned') : t.count + ' / ' + t.target}</small>
                </div>
              </div>
            </button>
          )
        })}
        {!display.length && <p>{tr('No badges in this view yet.')}</p>}
      </div>
    </Page>
  )
}
