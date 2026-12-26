import { useRef, useState } from 'react'
import { Ellipsis, Pencil, Share2, Shield, ImagePlus, ChevronRight } from 'lucide-react'
import { MemberSafety } from './Safety'
import { tr } from './language'
import { name, player, type Player } from './display'
import { IntroPhoto } from './Photo'
import { useClub } from './context'
import { Avatar, Ball, Tabs } from './ui'
import { useWidth } from './useWidth'
import { GameRows, HeaderTools, BackTitle, PageName, PopChoice, useBook, type Choice } from './StatsDesk'
import { type Answer, StatProof } from './StatProof'
import { type Stats, record } from '../shared/stats'
import {
  SeasonCard,
  place,
  Turnout,
  Finishes,
  Duel,
  People,
  NextMatch,
  Recent,
  whoColour,
} from './PlayerFigures'
import { Medal, useHonours } from './ClubMedal'
import { dec, rate } from './RaceTrack'
import './player-page.css'

function MedalShelf({ id, fresh }: { id: string; fresh: boolean }) {
  const { me, go, g } = useClub()
  const { badges, owners } = useHonours(id)
  const got = badges.filter((q) => q.earned).sort((a, b) => (b.day ?? '').localeCompare(a.day ?? ''))
  const chasing = badges.filter((q) => !q.earned).sort((a, b) => b.fraction - a.fraction)
  const first = fresh
    ? ['played-1', 'won-1', 'played-10'].map((k) => badges.find((q) => q.key === k)!)
    : [...got.slice(0, 3), ...chasing, ...got.slice(3)].slice(0, 6)
  const to = 'achievements/' + id
  return (
    <section className="night-panel q-col personal-badges">
      <b>{fresh ? tr('First ones up') : tr('{0} of {1} badges', got.length, badges.length)}</b>
      <div className={fresh ? 'player-steps' : 'medal-row'}>
        {first.map((b) => (
          <button
            key={b.key}
            type="button"
            aria-label={tr(b.title)}
            title={tr(b.title)}
            onClick={() => go(to + '/' + b.art)}
          >
            <Medal goal={b} holders={owners[b.art].length} size={fresh ? 40 : 58} />
            {fresh && (
              <span>
                <b>{tr(b.title)}</b>
                <small>{tr(b.desc, b.target)}</small>
              </span>
            )}
          </button>
        ))}
      </div>
      <button type="button" className="btn soft" onClick={() => go(to)}>
        {id === me ? tr('See your whole wall') : tr('See {0}’s whole wall', name(g, id))}
      </button>
    </section>
  )
}
function Others({ p }: { p: Player }) {
  const { g, me, go } = useClub(),
    { rows, members } = useBook()
  const list = rows.filter((v) => !player(g, v.id)?.retired || v.total)
  return (
    <div role="group" aria-label={tr('Pick somebody')} className="night-panel player-choose">
      {list.map((r, i) => {
        const q = members.find((t) => t.id === r.id)!
        return (
          <button
            type="button"
            aria-pressed={p.id === q.id}
            style={whoColour(q)}
            key={r.id}
            onClick={() => {
              if (p.id !== q.id) go('player/' + q.id)
            }}
          >
            <small>{r.total >= 5 ? i + 1 : '–'}</small>
            <Avatar p={q} size={31} decorative />
            <span>{q.id === me ? tr('You') : name(g, q.id)}</span>
            {!!r.total && <b>{r.rate}%</b>}
          </button>
        )
      })}
    </div>
  )
}
function PersonalFooter({ p, on }: { p: Player; on?: 'safety' | 'photo' }) {
  const { g, admin, me, go, demo } = useClub()
  const startup =
    admin && !demo && p.id !== me && !p.retired && !p.chosePhoto && !p.photo && g.settings.photos
  return (
    <div className="personal-actions">
      {p.id === me ? (
        <button type="button" className="q-text" onClick={() => go('account/profile')}>
          {tr('Edit your photo, name and phrases')}
        </button>
      ) : (
        !p.retired && (
          <div
            className="night-panel"
            ref={(node) => {
              if (on === 'safety' && node) {
                const details = node.querySelector('details')
                if (details) details.open = true
              }
            }}
          >
            <MemberSafety person={p} />
          </div>
        )
      )}
      {startup && (
        <details className="starter night-panel" open={on === 'photo' || undefined}>
          <summary>{tr('Starter photo')}</summary>
          <IntroPhoto p={p} />
        </details>
      )}
    </div>
  )
}
function CardBody({ p, r, fresh }: { p: Player; r: Stats; fresh: boolean }) {
  const { g, me, go, admin, demo } = useClub(),
    { label, rows, select, period } = useBook()
  const id = p.id,
    you = me === id,
    code = name(g, id)
  const [share, setShare] = useState(false)
  const [tool, request] = useState<'safety' | 'photo'>()
  const safety = useRef<HTMLDivElement>(null)
  const [tab, pick] = useState('form')
  const phone = !useWidth(768)
  const open = (task: 'safety' | 'photo') => {
    request(task)
    requestAnimationFrame(() => {
      const details = safety.current?.querySelector<HTMLDetailsElement>(
        task === 'safety' ? '.member-safety' : '.starter',
      )
      if (details) {
        details.open = true
        details.querySelector('summary')?.focus({ preventScroll: true })
        details.scrollIntoView({ block: 'center' })
      }
    })
  }
  const rank = rows.findIndex((q) => q.id === id) + 1
  const answer: Answer = {
    kind: 'player',
    group: [id],
    title: (f) => f(id),
    words: (f) => (r.total ? tr('{0} · {1} wins from {2}', f(id), r.wins, r.total) : f(id)),
    ...(r.total
      ? {
          focus: {
            type: 'player' as const,
            numbers: [
              [r.total < 5 ? '–' : place(rank), r.total < 5 ? tr('needs five') : tr('in the league')],
              [dec(rate(r.wins, r.total)) + '%', tr('won')],
              r.streak > 0
                ? [String(r.streak), tr('in a row')]
                : r.peak
                  ? [String(r.peak), tr('Best run')]
                  : [r.wins + '–' + r.losses, tr('won and lost')],
            ] as [string, string][],
          },
          entries: [
            {
              id,
              value: r.wins + '–' + r.losses,
              detail: tr('Best {0}W · Worst {1}L', r.peak, r.worst),
              ratio: r.wins / r.total,
            },
          ],
        }
      : {}),
  }
  const opts: Choice[] = [
    {
      key: 'share',
      title: you ? tr('Share your card') : tr('Share {0}’s card', code),
      icon: Share2,
      run: () => setShare(true),
    },
  ]
  if (you)
    opts.push({
      key: 'edit',
      title: tr('Edit your card'),
      icon: Pencil,
      run: () => go('account/profile'),
    })
  else if (!p.retired) {
    opts.push({ key: 'safety', title: tr('Block or report'), icon: Shield, run: () => open('safety') })
    if (admin && !demo && !p.chosePhoto && !p.photo && g.settings.photos)
      opts.push({ key: 'photo', title: tr('Starter photo'), icon: ImagePlus, run: () => open('photo') })
  }
  const card = <SeasonCard p={p} r={r} rank={rank} />
  const foot = (
    <div ref={safety}>
      <PersonalFooter p={p} on={tool} />
    </div>
  )
  const fallback = fresh ? (
    <section className="night-panel player-blank q-col">
      <h2 className="night-number">{tr('No history. No excuses.')}</h2>
      <p>
        {tr(
          'Form, partners and badges start with the first agreed result, and a league place after five.',
        )}
      </p>
      {!p.retired && (
        <button type="button" className="btn primary" onClick={() => go('find')}>
          {you ? tr('Find a time') : tr('Find a night for {0}', code)}
          <ChevronRight size={18} />
        </button>
      )}
    </section>
  ) : (
    <div className="night-panel q-col">
      <div className="q-line">
        <Ball size={44} />
        <div>
          <b>{label}</b>
          <p>{tr('No agreed results in this period.')}</p>
        </div>
      </div>
      <button className="btn primary" type="button" onClick={() => select('all')}>
        {tr('Show all time')}
      </button>
    </div>
  )
  const mine = r.total > 0
  const duel = !you && mine && <Duel id={id} />
  const shelf = <MedalShelf id={id} fresh={fresh} />
  const lately = (
    <section className="night-panel q-col">
      <b>{tr('Lately')}</b>
      <GameRows who={id} games={[...r.played].reverse()} first={4} />
    </section>
  )
  const figures = mine && <Recent r={r} />
  const plans = mine && <NextMatch r={r} />
  const scores = <Finishes r={r} />
  return (
    <div className="player-page q-col" style={whoColour(p)}>
      <PageName>
        <BackTitle>{phone ? (you ? tr('You') : code) : tr('Players')}</BackTitle>
      </PageName>
      <HeaderTools>
        <button className="q-tool" type="button" aria-label={tr('Share')} onClick={() => setShare(true)}>
          <Share2 size={18} />
        </button>
        <PopChoice trigger={<Ellipsis size={18} />} options={opts} label={tr('More')} edge />
      </HeaderTools>
      {share && <StatProof close={() => setShare(false)} answer={answer} scope={label} />}
      {phone ? (
        <>
          {card}
          {duel}
          {!mine ? (
            <>
              {fallback}
              {fresh && shelf}
            </>
          ) : (
            <>
              <div className="player-sections">
                <Tabs
                  label={tr('Show')}
                  value={tab}
                  onChange={pick}
                  options={[
                    ['form', tr('Form')],
                    ['people', tr('People')],
                    ['scores', tr('Scores')],
                    ['badges', tr('Badges')],
                  ]}
                />
              </div>
              <div key={period + '-' + tab} className="q-col">
                {tab === 'form' ? (
                  <>
                    {figures}
                    {plans}
                    <Turnout r={r} />
                    {lately}
                  </>
                ) : tab === 'scores' ? (
                  scores
                ) : tab === 'badges' ? (
                  shelf
                ) : (
                  <People id={id} />
                )}
              </div>
            </>
          )}
          {foot}
        </>
      ) : (
        <>
          <div className="player-data">
            <Others p={p} />
            <div className="q-col profile-left">
              {card}
              {duel}
              {figures}
              {plans}
              {!mine && (
                <>
                  {fallback}
                  {foot}
                </>
              )}
            </div>
            <div className="q-col profile-right">
              {mine && (
                <>
                  <People id={id} />
                  <Turnout r={r} />
                </>
              )}
              {(mine || fresh) && shelf}
            </div>
          </div>
          {mine && (
            <div className="q-split evidence-grid" key={period}>
              <section className="q-col">
                <b>{you ? tr('How you finish') : tr('How they finish')}</b>
                {scores}
              </section>
              <div className="q-col">
                {lately}
                {foot}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
export function PlayerPage({ id }: { id: string }) {
  const { g, games } = useClub(),
    book = useBook()
  const p = player(g, id)
  if (!p) return null
  return (
    <CardBody
      key={id}
      p={p}
      r={book.rows.find((r) => r.id === id) ?? record(book.games, id)}
      fresh={!games.some((m) => m.slots.includes(id))}
    />
  )
}
