import { Play, Share2 } from 'lucide-react'
import { useState, useMemo, type CSSProperties, type MouseEvent } from 'react'
import { useClub } from './context'
import { localTime, player, name, upcoming, pretty, startLabel } from './display'
import { tr, language } from './language'
import { useHonours } from './ClubMedal'
import { BackTitle, PageName, HeaderTools } from './StatsDesk'
import { Select, Tabs } from './ui'
import { WrappedExcuses } from './Excuses'
import { YearShow } from './YearShow'
import { WrappedProof } from './WrappedProof'
import { edition, wordsFor, facts, periodLabel, type Fact } from './wrapped-year'
import ball from '../design/assets/ball.webp'
import './wrapped-night.css'

const covers = [
  'lime',
  'pink',
  'violet',
  'booked-amber',
  'court',
  'lilac',
  'mint',
  'pair-green',
  'pink',
  'violet',
  'lime',
  'court',
]
function Fan({ items, play, year }: { items: Fact[]; play: (e: MouseEvent) => void; year: string }) {
  const cards = Array.from(
    new Set(
      [items[0], items.find((f) => f.key === 'pair'), items[1], ...items].filter((f): f is Fact => !!f),
    ),
  ).slice(0, 3)
  return (
    <button
      type="button"
      className="wrap-fan"
      aria-label={[tr('Play {0}', year), ...cards.map((item) => item.amount + ' ' + item.heading)].join(
        '. ',
      )}
      onClick={play}
    >
      <span>
        {cards.map((item, i) => (
          <span
            key={item.key}
            aria-hidden
            className="wrap-leaf"
            data-order={i}
            data-dark={item.inverse}
            style={
              {
                '--leaf': item.sky,
                '--mark': item.inverse ? 'var(--pr-c-lime)' : 'var(--pr-c-night)',
              } as CSSProperties
            }
          >
            <b
              style={
                {
                  '--len': Math.max(3, item.amount.length + (item.amount.includes('%') ? 1 : 0)),
                } as CSSProperties
              }
            >
              {item.amount}
            </b>
            <span> {item.heading} </span>
          </span>
        ))}
        <span className="fan-play">
          <Play size={34} fill="currentColor" aria-hidden />
        </span>
      </span>
    </button>
  )
}
function Empty({ period, goBack, year }: { period: string; goBack?: () => void; year: string }) {
  const { go, g, me, now } = useClub()
  const next = upcoming(g).find(
    (m) =>
      m.starts > now &&
      !m.cancelled &&
      m.day.startsWith(period + '-') &&
      (m.slots.includes(me) || !m.slots.length),
  )
  const need = g.games.find(
    (m) =>
      !m.cancelled &&
      m.day.startsWith(period + '-') &&
      m.starts <= now &&
      m.slots.includes(me) &&
      !m.score,
  )
  const m = need ?? next
  return (
    <div className="wrap-empty">
      <div className="q-col">
        <h1 className="night-title">{tr('{0}’s still empty.', periodLabel(period, false))}</h1>
        <p className="night-lead">
          {tr('Wrapped needs one agreed result.')}
          {m ? ' ' + pretty(m.day) + ' · ' + startLabel(m) : ''}
        </p>
      </div>
      <div className="wrap-blank">
        <img src={ball} alt="" />
      </div>
      <div className="q-col">
        <button
          type="button"
          className="btn primary"
          onClick={() => go(m ? 'match/' + m.id : 'matches')}
        >
          {m ? tr('View match') : tr('Matches')}
        </button>
        {goBack && (
          <button type="button" className="btn soft" onClick={goBack}>
            {tr('Play {0} instead', year)}
          </button>
        )}
      </div>
    </div>
  )
}

export function Wrapped() {
  const { g, me, now, path, go, back, games } = useClub()
  const { badges, owners } = useHonours(me)
  const [, section, key, mode] = path.split('/')
  const here = localTime(now, g.settings.timeZone).day.slice(0, 7)
  const official = games.filter((m) => m.starts <= now)
  const years = [...new Set([here.slice(0, 4), ...official.map((m) => m.day.slice(0, 4))])]
    .sort()
    .reverse()
  const first = official.find((m) => m.slots.includes(me)) ?? official[0]
  const initial = first?.day.slice(0, 4) ?? years[0]
  const [chosen, set] = useState(initial)
  const [team, view] = useState(mode === 'club')
  const [identity, change] = useState({ names: true, faces: true })
  const [manual, pause] = useState(false)
  const [at, step] = useState(0)
  const explicit =
    key && /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(key) && years.includes(key.slice(0, 4)) ? key : ''
  const club = mode === 'club' || (!mode && team)
  const who = club ? undefined : me
  const year = explicit.slice(0, 4) || (years.includes(chosen) ? chosen : initial)
  const period = explicit || year
  const amount = official.length
  const annual = useMemo(() => edition(g, year, now, who), [g, year, amount, who])
  const current = useMemo(
    () => (period === year ? annual : edition(g, period, now, who)),
    [annual, period],
  )
  const common = { identity, change, badges, owners: owners.map((row) => row.length) }
  const list = facts(g, annual, (id) => name(g, id), badges, common.owners)
  const audience = club ? 'club' : 'you'
  const open = (part: string, action = 'play') => go('wrapped/' + action + '/' + part + '/' + audience)
  function begin(part: string, e: MouseEvent) {
    pause(e.detail === 0)
    step(0)
    open(part)
  }
  const button = (e: MouseEvent) => begin(year, e)
  const months = Array.from(
    { length: year === here.slice(0, 4) ? Number(here.slice(5)) : 12 },
    (_, i) => year + '-' + String(i + 1).padStart(2, '0'),
  ).reverse()
  const done = current.chapters.length > 0
  const blank = section && !done && explicit
  const fan = list.length > 0
  const viewStory = section === 'play' && done
  const header = (
    <PageName>
      <BackTitle>{tr('Wrapped')}</BackTitle>
    </PageName>
  )
  if (!player(g, me)) return null
  if (blank)
    return (
      <div className="wrapped-stage">
        {header}
        <Empty
          period={period}
          year={year}
          goBack={
            fan
              ? () => {
                  step(0)
                  open(year)
                }
              : undefined
          }
        />
      </div>
    )
  const factsCount = wordsFor(list.length)
  return (
    <div className="wrapped-stage q-col">
      {header}
      <HeaderTools>
        {fan && (
          <button
            type="button"
            className="q-tool"
            aria-label={tr('Share')}
            onClick={() => open(year, 'share')}
          >
            <Share2 size={19} />
          </button>
        )}
      </HeaderTools>
      <div className="wrap-selector q-line spread">
        <div className="wrap-choice">
          <Tabs
            label={tr('Whose Wrapped?')}
            value={audience}
            options={[
              ['you', language() === 'en' ? tr('Yours') : tr('Your Wrapped')],
              ['club', tr('Everybody’s')],
            ]}
            onChange={(v) => {
              view(v === 'club')
              step(0)
            }}
          />
        </div>
        {years.length > 1 && (
          <div className="wrap-year">
            <Select
              label={tr('Year')}
              value={year}
              options={years.map((v) => [v, v] as const)}
              onChange={(v) => {
                set(v)
                step(0)
              }}
            />
          </div>
        )}
      </div>
      {fan ? (
        <section className="wrap-top">
          <div className="q-col">
            <h1 className="night-shout">
              {club ? tr('Our {0}. All of it.', year) : tr('Your {0}. Sit down.', year)}
            </h1>
            <p className="night-lead">
              {list.length < 7
                ? tr('{0} facts in under a minute.', factsCount)
                : club
                  ? tr('{0} facts, about a minute. Best on the big telly.', factsCount)
                  : tr('{0} facts, about a minute. One of them’s flattering.', factsCount)}
            </p>
          </div>
          <Fan items={list} play={button} year={year} />
          <button type="button" className="btn primary play-year" onClick={button}>
            <Play />
            {tr('Play {0}', year)}
          </button>
        </section>
      ) : (
        <Empty period={year} year={year} />
      )}
      {fan && (
        <div className="wrap-index">
          <section className="q-col">
            <h2>{tr('A month at a time')}</h2>
            <div className="wrap-months">
              {months.map((m, i) => {
                const k = annual.games.filter((x) => x.day.startsWith(m + '-')).length,
                  hue = covers[i]
                return (
                  <button
                    type="button"
                    className="wrap-month"
                    key={m}
                    data-playable={k > 0}
                    data-period={m}
                    style={
                      {
                        '--leaf': k ? 'var(--pr-c-' + hue + ')' : 'var(--panel)',
                        '--mark':
                          k && ['violet', 'court'].includes(hue)
                            ? 'var(--pr-c-chalk)'
                            : 'var(--pr-c-night)',
                      } as CSSProperties
                    }
                    onClick={(e) => begin(m, e)}
                  >
                    <b>{periodLabel(m, false)}</b>
                    {k > 0 && <strong className="night-number">{k}</strong>}
                    <span>{!k ? tr('Nothing yet') : k === 1 ? tr('match') : tr('matches')}</span>
                  </button>
                )
              })}
            </div>
          </section>
          <WrappedExcuses games={annual.games} year={year} />
        </div>
      )}
      {viewStory && (
        <YearShow
          key={period + audience}
          book={current}
          {...common}
          close={back}
          manual={manual}
          at={at}
          step={step}
        />
      )}
      {section === 'share' && done && (
        <WrappedProof book={current} {...common} initial={-1} close={back} />
      )}
    </div>
  )
}
