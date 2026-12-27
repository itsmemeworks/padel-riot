import { quantity } from './quantities'
import { avatarTint } from './design'
import { useMemo, useState, type CSSProperties } from 'react'
import { ArrowLeftRight, ArrowUp } from 'lucide-react'
import { type Game, player, name, names } from './display'
import { side } from '../shared/rotation'
import { carry, duos, record, outcome, type Stats as Line } from '../shared/stats'
import { partnerships } from '../shared/season'
import { useClub } from './context'
import { tr } from './language'
import { Avatar, FormDots, Stack, Tabs } from './ui'
import { NightCourt } from './NightCourt'
import { PlayerLink } from './PlayerLink'
import { StatsPage, GameRows, Faces, useBook, useLeagueAnswers } from './StatsDesk'
import type { Answer } from './StatProof'
import { Matrix, both, useSelection, useBoxWidth, useReturnToAnswer } from './Meetings'

const pairing = (a: string, b: string, r: Line) =>
  !r.total
    ? tr('{0} and {1}. Never tried it.', a, b)
    : r.total < 3
      ? tr('{0} and {1}. Too soon.', a, b)
      : r.rate >= 75
        ? tr('{0} and {1}. Unfair.', a, b)
        : r.rate >= 55
          ? tr('{0} and {1}. It works.', a, b)
          : r.rate >= 45
            ? tr('{0} and {1}. A coin toss.', a, b)
            : tr('{0} and {1}. Stay friends.', a, b)
type Partnership = ReturnType<typeof partnerships>[number]
type Lift = Pick<Partnership, 'a' | 'b' | 'liftA' | 'liftB' | 'enough' | 'carrier'> & { pair: Line }
const signed = (x: number) => (x > 0 ? '+' + x : String(x).replace('-', '−'))
const gains = (c: Lift) => (c.a.id === c.carrier ? c.b : c.a)
function verdict(c: Lift, who: (id: string) => string, me?: string) {
  if (!c.enough) return tr('Not enough to go on')
  const leader = c.carrier
  if (!leader) return tr('Too close to call')
  const other = gains(c).id
  if (leader === me) return tr('You’re carrying {0}', who(other))
  if (other === me) return tr('{0}’s carrying you', who(leader))
  return tr('{0}’s carrying {1}', who(leader), who(other))
}
function Shift({ c }: { c: Lift }) {
  const { g, me } = useClub()
  return (
    <div className="pair-lift">
      <b>{tr('Together {0}%', c.pair.rate)}</b>
      {[c.a, c.b].map((p, i) => {
        const dx = i ? c.liftB : c.liftA
        const start = Math.min(c.pair.rate, p.rate)
        return (
          <div key={p.id}>
            <div className="shift-rail" aria-hidden>
              <i style={{ left: start + '%', width: Math.abs(dx) + '%' }} data-rise={dx >= 0} />
              <span style={{ left: p.rate + '%' }} />
              <b style={{ left: c.pair.rate + '%' }}>
                <Avatar p={player(g, p.id)} decorative size={36} />
              </b>
            </div>
            <span>
              <b data-rise={dx >= 0}>{signed(dx)}</b>
              <small>{tr('{0} {1}% apart', p.id === me ? tr('You') : name(g, p.id), p.rate)}</small>
            </span>
          </div>
        )
      })}
    </div>
  )
}
function Overlap({ c }: { c: Lift }) {
  const { g, me } = useClub()
  return (
    <div className="night-panel q-col">
      <div className="q-line spread">
        <strong>{verdict(c, (i) => name(g, i), me)}</strong>
        {c.pair.total < 5 && <span className="q-label">{tr('Early days')}</span>}
      </div>
      {c.enough ? (
        <Shift c={c} />
      ) : (
        <p className="q-note">
          {[c.a.id, c.b.id].includes(me)
            ? tr(
                'It takes three matches together and three each with somebody else. You’ve had {0} together.',
                c.pair.total,
              )
            : tr(
                'It takes three matches together and three each with somebody else. They’ve had {0} together.',
                c.pair.total,
              )}
        </p>
      )}
    </div>
  )
}
const foe = (m: Game, a: string) => m.slots.filter((id) => side(m, a) !== side(m, id)).sort()
function Details({ a, b }: { a: string; b: string }) {
  const { games } = useBook()
  const { g, me, go } = useClub()
  const [against, set] = useState('')
  const [mode, choose] = useState('all')
  const { c, choices } = useMemo(() => {
    const { apartA, apartB, ...fixed } = carry(games, a, b)
    const groups = new Map<string, string[]>()
    const rivals = new Map<string, Game[]>()
    for (const m of fixed.pair.played) {
      const pair = foe(m, a)
      const key = pair.join('/')
      groups.set(key, pair)
      const series = rivals.get(key) ?? []
      series.push(m)
      rivals.set(key, series)
    }
    return {
      c: { ...fixed, a: apartA, b: apartB },
      choices: [...groups]
        .map(([key, ids]) => ({ key, ids, r: record(rivals.get(key)!, a) }))
        .sort((x, y) => y.r.total - x.r.total),
    }
  }, [games, a, b])
  const pair = c.pair
  const other = choices.find((x) => x.key === against)
  const r = other?.r ?? pair
  const all = games.filter(
    (m) =>
      m.slots.includes(a) &&
      m.slots.includes(b) &&
      (mode === 'all' || (mode === 'with') === (side(m, a) === side(m, b))) &&
      (!other || (side(m, a) === side(m, b) && foe(m, a).join('/') === other.key)),
  )
  const ids = [a, b, ...(other?.ids ?? ['', ''])]
  return (
    <div className="q-col q-pair-report">
      <div
        className="duo-pitch"
        role="group"
        aria-label={
          names(g, [a, b]) +
          ' ' +
          (r.total ? r.wins + '–' + r.losses : tr('Fresh pairing')) +
          (other ? ' ' + names(g, other.ids) : '')
        }
      >
        <NightCourt
          camera="side"
          layout="wall"
          moment="court"
          scale={2}
          players={ids.map((id) => player(g, id) ?? null)}
          paint={r.total ? [r.wins, r.losses] : undefined}
          select={(p) => go('player/' + p.id)}
        />
      </div>
      {choices.length > 1 && (
        <div role="group" className="foes" aria-label={tr('Against which pair?')}>
          <button type="button" className="q-chip" aria-pressed={!other} onClick={() => set('')}>
            {tr('Against anyone')}
          </button>
          {choices.map((t) => (
            <button
              type="button"
              className="q-chip"
              key={t.key}
              aria-pressed={other === t}
              onClick={() => {
                set(t.key)
                if (mode === 'against') choose('with')
              }}
            >
              {names(g, t.ids)} {t.r.wins}–{t.r.losses}
            </button>
          ))}
        </div>
      )}
      {pair.total ? (
        <>
          <Overlap c={c} />
          <div className="night-panel q-col">
            <div className="q-line spread">
              <b>{tr('Last five together')}</b>
              <FormDots values={pair.form} />
            </div>
            <div className="q-trio">
              {[
                [tr('Sets'), pair.setsFor + '–' + pair.setsAgainst],
                [tr('Games'), pair.gamesFor + '–' + pair.gamesAgainst],
                [tr('Best run'), pair.peak],
              ].map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  <b className="night-number">{v}</b>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="night-panel">
          <b>{tr('Fresh pairing')}</b>
          <p className="q-note">{tr('They’ve never been drawn on the same side. One day.')}</p>
        </div>
      )}
      <b>
        {[a, b].includes(me)
          ? tr('Every time you’ve shared a court')
          : tr('Every time they’ve shared a court')}
      </b>
      <Tabs
        label={tr('Show')}
        value={mode}
        onChange={(v) => {
          choose(v)
          if (v === 'against') set('')
        }}
        options={[
          ['all', tr('All')],
          ['with', tr('Same side')],
          ['against', tr('Opposite')],
        ]}
      />
      <div className="night-panel">
        {all.length ? (
          <GameRows
            key={mode + '/' + against}
            games={all}
            first={3}
            note={(m) => (
              <small>
                {outcome(m, a) === 'D'
                  ? tr('Draw')
                  : tr(
                      '{0} won',
                      names(
                        g,
                        m.slots
                          .slice(outcome(m, a) === 'W' ? side(m, a) * 2 : (1 - side(m, a)) * 2)
                          .slice(0, 2),
                      ),
                    )}
              </small>
            )}
          />
        ) : (
          <p>{tr('None. It’ll happen.')}</p>
        )}
      </div>
    </div>
  )
}
type PickTeam = (v: [string, string]) => void
function Most({
  rows,
  initial,
  choose,
  a,
  b,
}: {
  rows: ReturnType<typeof duos>
  initial: number
  choose: PickTeam
  a?: string
  b?: string
}) {
  const [limit, set] = useState(initial)
  const { g } = useClub()
  return (
    <div className="q-col">
      <b>{tr('Most wins together')}</b>
      <div className="night-panel flush k-list">
        {rows.slice(0, limit).map((r) => {
          const list = both(r.id, r.partner)
          return (
            <button
              type="button"
              key={r.id + '/' + r.partner}
              aria-pressed={!!a && !!b && list.includes(a) && list.includes(b)}
              onClick={() => choose(list)}
            >
              <small>{rows.findIndex((q) => q.wins === r.wins) + 1}</small>
              <Stack g={g} list={list} size={29} />
              <span>
                <b>{names(g, list)}</b>
                {r.total < 5 ? (
                  <small>{quantity('Only {0} matches', r.total)}</small>
                ) : (
                  <FormDots values={r.form} />
                )}
              </span>
              <span className="k-right">
                <b className="night-number">{r.wins}</b>
                <small>{tr('from {0}', r.total)}</small>
              </span>
            </button>
          )
        })}
        {rows.length > limit && (
          <button type="button" className="q-text" onClick={() => set(rows.length)}>
            {tr('Show all {0} pairs', rows.length)}
          </button>
        )}
      </div>
    </div>
  )
}
function pairProof(a: string, b: string, r: Line): Answer | undefined {
  return r.total
    ? {
        kind: 'pair',
        title: (who) => pairing(who(a), who(b), r),
        words: (who) =>
          pairing(who(a), who(b), r) +
          ' ' +
          quantity('{0} wins from {1} on the same side.', r.wins, r.total),
        group: [a, b],
        focus: { type: 'pair', scores: [r.wins, r.losses] },
        fact: quantity('{0} wins from {1} on the same side.', r.wins, r.total),
      }
    : undefined
}
export function PairStory() {
  const selected = useSelection()
  const { g, me, go } = useClub()
  const { games, members } = useBook()
  const { a, b } = selected
  const rows = useMemo(() => duos(members, games), [games, members])
  const r = record(games, a, b)
  const other = record(games, a, b, 'against')
  const who = (id: string) => (id === me ? tr('You') : name(g, id))
  const jump: PickTeam = (v) => go('stats/pair/' + v.join('/'))
  return (
    <StatsPage
      view="pair"
      on="pairs"
      title={pairing(who(a), who(b), r)}
      lead={r.total ? quantity('{0} wins from {1} on the same side.', r.wins, r.total) : undefined}
      share={pairProof(a, b, r)}
      tools={
        b && (
          <button type="button" className="q-chip" onClick={() => go('stats/rivals/' + a + '/' + b)}>
            <ArrowLeftRight size={17} />
            {other.total
              ? tr('Against each other {0}', other.wins + '–' + other.losses)
              : tr('Against each other')}
          </button>
        )
      }
      empty={!games.length || !b}
    >
      <div className="q-split couple">
        <Details key={[a, b].join('/')} a={a} b={b} />
        <div className="q-col">
          <div className="night-panel q-col">
            <b className="q-note">{tr('Same person, different partner')}</b>
            <Faces
              ids={selected.ids.filter((i) => i !== a)}
              selected={b}
              pick={(id) => jump(both(a, id))}
              detail
            />
          </div>
          <Most rows={rows} a={a} b={b} choose={jump} initial={12} />
        </div>
      </div>
    </StatsPage>
  )
}
export function BestPairs() {
  const { pick, explicit, a: x, b: y } = useSelection()
  const { g, go } = useClub()
  const { games, members } = useBook()
  const [ref, w] = useBoxWidth()
  const pairs = useMemo(() => duos(members, games), [games, members])
  const { pairs: eligible } = useLeagueAnswers()
  const best = eligible[0]
  const tied = eligible.filter((r) => r.wins === best.wins && r.total === best.total).length
  const [a, b] = !explicit && best ? [best.id, best.partner] : [x, y]
  const r = record(games, a, b)
  const h =
    tied > 1
      ? tr('{0} pairs share the lead.', tied)
      : best
        ? tr('{0} and {1}. Break them up.', name(g, best.id), name(g, best.partner))
        : tr('Nobody’s settled yet.')
  const lead = best
    ? quantity(
        '{0} wins from {1} together. The best rate of any pair with five matches.',
        best.wins,
        best.total,
      )
    : tr('It takes five matches together to top this one.')
  const phone = w < 700
  const scroll = useReturnToAnswer()
  const choose: PickTeam = (v) => {
    if (phone) go('stats/pair/' + v.join('/'))
    else {
      pick(v)
      if (w < 1050) scroll('.pair-readout')
    }
  }
  return (
    <div ref={ref} className="q-host">
      <StatsPage
        view="pairs"
        title={h}
        lead={lead}
        share={pairProof(a, b, r)}
        empty={!games.length || !b}
      >
        <div className="q-split best-pairs">
          <Matrix together selected={phone ? undefined : both(a, b)} pick={choose} />
          <Most a={a} b={b} rows={pairs} choose={choose} initial={phone ? 5 : 8} />
          {!phone && (
            <div className="pair-readout q-col" aria-live="polite">
              <h2 className="night-ticket">{pairing(name(g, a), name(g, b), r)}</h2>
              {r.total > 0 && (
                <p className="q-note">
                  {quantity('{0} wins from {1} on the same side.', r.wins, r.total)}
                </p>
              )}
              <Details key={a + '/' + b} a={a} b={b} />
            </div>
          )}
        </div>
      </StatsPage>
    </div>
  )
}

function Difference({ c }: { c: Partnership }) {
  const { g, me } = useClub()
  const id = gains(c).id
  const x = c.carrier!
  const partner = player(g, x)
  const before = gains(c).rate
  const after = c.pair.rate
  const label = x === me ? tr('you') : name(g, x)
  return (
    <div
      className="lift-plot"
      role="group"
      aria-label={tr('{0} wins {1}% without {2} and {3}% with', name(g, id), before, name(g, x), after)}
    >
      <div
        className="lift-scale"
        style={{ '--partner': avatarTint(partner?.colour ?? partner?.avatar) } as CSSProperties}
      >
        {[before, after].map((v, i) => (
          <div
            key={i}
            data-full={v === 100 || undefined}
            style={{ '--ratio': Math.max(25, v) / 100 } as CSSProperties}
          >
            <PlayerLink id={id} faceOnly size={62} />
            <b className="night-number">{v}%</b>
            {i === 1 && <PlayerLink id={x} faceOnly size={55} />}
          </div>
        ))}
        <span className="night-number">
          +{after - before}
          <ArrowUp size={34} strokeWidth={3} />
        </span>
      </div>
      <div>
        <b>{tr('Without {0}', label)}</b>
        <b>{tr('With {0}', label)}</b>
      </div>
    </div>
  )
}
export function Carriers() {
  const { g, me, go } = useClub()
  const { games, members } = useBook()
  const [filter, who] = useState('')
  const [sel, pick] = useState('')
  const { calls, fine, low } = useMemo(() => {
    const list = partnerships(members, games).filter((c) => !filter || [c.a.id, c.b.id].includes(filter))
    return {
      calls: list
        .filter((c) => !!c.carrier)
        .sort((x, y) => Math.max(y.liftA, y.liftB) - Math.max(x.liftA, x.liftB)),
      fine: list.filter((c) => c.enough && !c.carrier),
      low: list.filter((c) => !c.enough),
    }
  }, [members, games, filter])
  const id = (c: Partnership) => c.a.id + '/' + c.b.id
  const top = calls.find((c) => id(c) === sel) ?? calls[0]
  const nameOf = (id: string) => name(g, id)
  const title = top ? verdict(top, nameOf, me) + '.' : tr('Nobody’s carrying anybody.')
  const leader = top?.carrier
  const lift = top && gains(top)
  const more = (c: Partnership) => go('stats/pair/' + id(c))
  const up = useReturnToAnswer()
  const rows = (list: Partnership[]) =>
    list.map((c) => {
      const gainer = gains(c)
      return (
        <button
          type="button"
          key={id(c)}
          aria-pressed={c === top}
          onClick={() => {
            if (!c.carrier) return more(c)
            pick(id(c))
            if (window.innerWidth < 1000) up()
          }}
        >
          <Stack size={34} g={g} list={[c.a.id, c.b.id]} />
          <span>
            <b>{c.carrier ? verdict(c, nameOf, me) : names(g, [c.a.id, c.b.id])}</b>
            <small>
              {c.carrier
                ? tr('{0}% without, {1}% with', gainer.rate, c.pair.rate)
                : c.enough
                  ? tr('{0}% together', c.pair.rate)
                  : tr('Only {0} together. Ask again after three.', c.pair.total)}
            </small>
          </span>
          {c.carrier && (
            <b className="night-number" data-rise>
              +{c.pair.rate - gainer.rate}
            </b>
          )}
        </button>
      )
    })
  const sub =
    top && leader && lift
      ? tr(
          '{0} wins {1}% without {2}, and {3}% with. From {4} matches.',
          lift.id === me ? tr('You') : nameOf(lift.id),
          lift.rate,
          leader === me ? tr('you') : nameOf(leader),
          top.pair.rate,
          top.pair.total,
        )
      : undefined
  const share: Answer | undefined =
    top && leader && lift
      ? {
          kind: 'carry',
          title: (who) => verdict(top, who),
          words: (who) =>
            verdict(top, who) + '. ' + tr('{0}% without, {1}% with', lift.rate, top.pair.rate),
          group: [lift.id, leader],
          focus: { type: 'carry', scores: [lift.rate, top.pair.rate] },
          fact: tr('{0}% without, {1}% with', lift.rate, top.pair.rate),
        }
      : undefined
  return (
    <StatsPage view="carry" title={title} lead={sub} empty={!games.length} share={share}>
      <div className="q-split q-carriers">
        <div className="q-col">
          {top ? (
            <>
              <Difference c={top} />
              <div className="night-panel q-col">
                <div className="q-line spread">
                  <b>{tr('Both sides of it')}</b>
                  <button type="button" className="q-text" onClick={() => more(top)}>
                    {tr('Full report')}
                  </button>
                </div>
                <Shift c={top} />
              </div>
            </>
          ) : (
            <div className="night-panel q-col">
              <b>{tr('All square')}</b>
              <p>{tr('No partnership here lifts one of you ten points clear of the other.')}</p>
            </div>
          )}
          <p className="q-note">
            {tr(
              'We compare how often each of you wins together and apart. If one gains at least ten points, and at least ten more than the other, their partner gets the credit. Three matches together and three apart, or no verdict.',
            )}
          </p>
        </div>
        <div className="q-col">
          <b>{tr('Pick somebody')}</b>
          <Faces
            all
            ids={members.map((p) => p.id)}
            selected={filter}
            pick={(v) => {
              who(v)
              pick('')
            }}
            detail
          />
          <div className="night-panel flush k-list">{rows(calls)}</div>
          {fine.length > 0 && (
            <details className="night-panel k-list">
              <summary>
                {tr('Too close to call')} · {quantity('{0} pairs pulling their weight', fine.length)}
              </summary>
              {rows(fine)}
            </details>
          )}
          {low.length > 0 && (
            <details className="night-panel k-list">
              <summary>
                {tr('Not enough to go on')} · {low.length}
              </summary>
              {rows(low)}
            </details>
          )}
        </div>
      </div>
    </StatsPage>
  )
}
