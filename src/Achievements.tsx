import { quantity } from './quantities'
import { useState, useEffect, useRef } from 'react'
import { Pin, PinOff, Share2 } from 'lucide-react'
import { tr, phrase } from './language'
import { useClub } from './context'
import { player, name, pretty } from './display'
import { type Badge, nextTarget } from '../shared/badges'
import { useWidth } from './useWidth'
import { useHonours, Medal, families, rarity, rareName } from './ClubMedal'
import { BackTitle, PageName, HeaderTools, GameRows } from './StatsDesk'
import { Avatar, Stack, Tabs } from './ui'
import { NightSheet } from './NightSheet'
import { PlayerLink } from './PlayerLink'
import { StatProof, type Answer } from './StatProof'
import './wall.css'

type Owners = ReturnType<typeof useHonours>['owners']
type Grouped = { family: string; all: Badge[]; shown: Badge[] }
const count = (goals: Badge[]) => goals.filter((t) => t.earned).length

export function badgeAnswer(id: string, t: Badge, holders: number): Answer {
  return {
    kind: 'badge',
    title: tr(t.title),
    focus: { type: 'medal', index: t.art, holders },
    group: [id],
    words: (f) =>
      tr('{0} · {1} earned {2}! {3}', tr('Badges'), f(id), tr(t.title), tr(t.desc, t.target)),
    fact: tr(t.desc, t.target),
  }
}

function leftToDo(t: Badge) {
  const n = t.target - t.count
  if (t.key.startsWith('nemesis-') && n === 1 && t.partner)
    return phrase('Beat {0} once more.', <PlayerLink id={t.partner} />)
  if (t.key.startsWith('decidersRun-') && n === 1)
    return tr('Win one more deciding set, without losing one first.')
  return t.target === 1 ? tr('Just the once will do.') : tr('{0} to go.', n)
}
function Dots({ n }: { n: number }) {
  return (
    <span className="wall-rare">
      <span data-count={n} aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <i key={i} data-on={i <= n} />
        ))}
      </span>
      {rareName(n)}
    </span>
  )
}

function MedalDetail({
  t,
  owners,
  who,
  share,
  open,
}: {
  t: Badge
  owners: Owners
  who: string
  share: () => void
  open: (id: string, index: number) => void
}) {
  const { g, me, busy, move } = useClub()
  const got = owners[t.art],
    earned = t.earned,
    mine = me === who
  const source = g.games.find((m) => m.id === t.game)
  const pin = player(g, who)?.pin || ''
  const pinned = pin === t.key
  const [undo, offer] = useState<{ before: string; after: string }>()
  async function change(key: string, reverse = false) {
    if (busy) return
    const reply = await move({ type: 'pinBadge', key })
    if (reply && !reply.error) offer(reverse ? undefined : { before: pin, after: key })
  }
  return (
    <article className="q-col medal-detail" data-key={t.key}>
      <header className="q-col">
        <Medal goal={t} holders={got.length} size={168} />
        <h2 className="night-number">{tr(t.title)}</h2>
        <p>{tr(t.desc, t.target)}</p>
      </header>
      {earned ? (
        <div className="q-line spread">
          <b>
            {mine
              ? tr('Yours since {0}', pretty(t.day!))
              : phrase('{0}’s since {1}', <PlayerLink inSentence id={who} />, pretty(t.day!))}
          </b>
          <small>{tr(t.family)}</small>
        </div>
      ) : (
        <div className="medal-progress">
          <div className="q-line spread">
            <span>
              <b className="night-number">{t.count}</b> <b>{tr('of {0}', t.target)}</b>
            </span>
            <small>{tr(t.family)}</small>
          </div>
          <div className="wall-track" aria-hidden>
            <i style={{ width: t.fraction * 100 + '%' }} />
          </div>
          <p>
            {leftToDo(t)} {t.best > t.count && tr('Best so far, {0}.', t.best)}
          </p>
        </div>
      )}
      {t.partner && (!t.key.startsWith('nemesis-') || t.target - t.count !== 1) && (
        <div className="q-line spread">
          <small>{tr('Best so far')}</small>
          <PlayerLink id={t.partner} size={30} />
        </div>
      )}
      {!!t.remaining?.length && !earned && (
        <div className="q-line spread">
          <small>{tr('Still to go')}</small>
          <Stack g={g} list={t.remaining} profiles />
        </div>
      )}
      <div className="q-line spread wall-owners">
        <Dots n={rarity(got.length)} />
        <Stack g={g} list={got.slice(0, 5).map((n) => n.id)} size={30} profiles />
      </div>
      {got.length ? (
        <p className="wall-note">
          {phrase(
            '{0} first, on {1}.',
            <PlayerLink id={got[0].id}>{me === got[0].id ? tr('You') : name(g, got[0].id)}</PlayerLink>,
            pretty(got[0].day!),
          )}{' '}
          {got.length > 1 &&
            phrase(
              'Then {0}.',
              <>
                {got.slice(1).map(({ id }, i) => (
                  <PlayerLink key={id} id={id} separator={i < got.length - 2 ? ', ' : ''}>
                    {id === me ? tr('you') : name(g, id)}
                  </PlayerLink>
                ))}
              </>,
            )}
        </p>
      ) : (
        <p className="wall-note">{tr('Nobody’s earned this one. Somebody will be unbearable.')}</p>
      )}
      {source && <GameRows games={[source]} markViewer />}
      {mine ? (
        earned ? (
          <button type="button" className="btn primary" onClick={share}>
            <Share2 />
            {tr('Show it off')}
          </button>
        ) : (
          <>
            <button
              type="button"
              className={pinned ? 'btn soft' : 'btn primary'}
              disabled={busy}
              onClick={() => change(pinned ? '' : t.key)}
            >
              {pinned ? <PinOff /> : <Pin />}
              {pinned ? tr('Stop chasing it') : tr('Chase this one')}
            </button>
            {undo && pin === undo.after && (
              <div className="q-line spread wall-undo">
                <small role="status">
                  {pinned ? tr('{0} is on your Home now', tr(t.title)) : tr('Unpinned')}
                </small>
                <button
                  type="button"
                  disabled={busy}
                  className="q-text"
                  onClick={() => change(undo.before, true)}
                >
                  {tr('Undo')}
                </button>
              </div>
            )}
          </>
        )
      ) : (
        <button className="btn soft" type="button" onClick={() => open(me, t.art)}>
          {tr('See how close you are')}
        </button>
      )}
    </article>
  )
}

function remembered(key: string, options: string[]) {
  try {
    const s = sessionStorage.getItem(key)
    if (s && options.includes(s)) return s
  } catch {}
  return options[0]
}

export function Achievements({ id, badge }: { id: string; badge?: string }) {
  const { g, me } = useClub()
  const who = player(g, id)?.id ?? me
  return <Wall key={who} who={who} badge={badge} />
}

function Wall({ who, badge }: { who: string; badge?: string }) {
  const { g, me, back, go } = useClub()
  const { badges, owners } = useHonours(who)
  const wide = useWidth(768)
  const mine = who === me
  const code = name(g, who)
  const pref = 'badges:' + g.id + ':' + who
  const [tab, switchTab] = useState(() => remembered(pref, ['all', 'earned', 'want']))
  const [fam, setFamily] = useState(() => remembered(pref + ':category', ['', ...families]))
  const [poster, show] = useState<Answer>()
  const panel = useRef<HTMLElement>(null)
  const reset = (s: string, f: string) => {
    switchTab(s)
    setFamily(f)
    try {
      sessionStorage.setItem(pref, s)
      sessionStorage.setItem(pref + ':category', f)
    } catch {}
  }
  const pin = player(g, who)?.pin
  const found = badge !== undefined && /^(0|[1-9]\d*)$/.test(badge) ? badges[Number(badge)] : undefined
  const earned = count(badges),
    total = badges.length,
    head = nextTarget(badges, mine ? pin : undefined)
  const groups: Grouped[] = families
    .filter((f) => !fam || fam === f)
    .map((family) => {
      const all = badges.filter((t) => t.family === family)
      return {
        family,
        all,
        shown: all
          .filter((t) => tab === 'all' || t.earned === (tab === 'earned'))
          .sort(
            (a, b) =>
              Number(b.earned) - Number(a.earned) ||
              (a.earned ? owners[a.art].length - owners[b.art].length : b.fraction - a.fraction),
          ),
      }
    })
    .filter((f) => f.shown.length)
  const current =
    found ?? (tab === 'all' && !fam ? head : undefined) ?? groups[0]?.shown[0] ?? head ?? badges[0]
  const open = (id: string, index: number) => {
    if (id !== who || index !== found?.art) go('achievements/' + id + '/' + index)
  }
  const changeFilter = (next: string, f: string) => {
    reset(next, f)
    if (found) go('achievements/' + who)
  }
  useEffect(() => {
    if (wide && panel.current) panel.current.scrollTop = 0
  }, [wide, current?.art])
  const summary: Answer = {
    kind: 'badge',
    group: [who],
    title: (f) => tr('{0}’s badges', f(who)),
    focus: { type: 'wall', earned: badges.map((b) => b.earned) },
    fact: tr('{0} of {1} badges', earned, total),
    words: (f) => tr('{0} has {1} of {2}.', f(who), earned, total),
  }
  const share = () =>
    show(current.earned ? badgeAnswer(who, current, owners[current.art].length) : summary)
  const detail = (
    <MedalDetail key={current.key} t={current} owners={owners} who={who} share={share} open={open} />
  )
  const legend = (
    <section className="night-panel q-col wall-legend">
      <b>{tr('How rare')}</b>
      {[4, 3, 2, 1].map((n) => {
        const num = badges.filter(
          (t) => n === rarity(owners[t.art].length) && (n === 4 || t.earned),
        ).length
        return (
          <div key={n} className="q-line spread">
            <Dots n={n} />
            <small>
              {n === 4
                ? tr('{0} left to be first', num)
                : mine
                  ? tr('you have {0}', num)
                  : quantity('{0} earned', num)}
            </small>
          </div>
        )
      })}
      <p className="wall-note">{tr('Badges count agreed results from every season.')}</p>
    </section>
  )
  return (
    <div className="wall q-col">
      <PageName>
        <BackTitle>{mine ? tr('Badges') : tr('{0}’s badges', code)}</BackTitle>
      </PageName>
      <HeaderTools>
        <button type="button" className="q-tool" aria-label={tr('Share')} onClick={share}>
          <Share2 size={18} />
        </button>
      </HeaderTools>
      <h1 className="night-title">
        {mine
          ? tr('{0} down. {1} to go.', earned, total - earned)
          : tr('{0} has {1} of {2}.', code, earned, total)}
      </h1>
      <div className="wall-faces" role="group" aria-label={tr('Whose numbers?')}>
        {g.players
          .filter((p) => !p.retired || p.id === who)
          .map((p) => (
            <button
              type="button"
              key={p.id}
              aria-pressed={p.id === who}
              onClick={() => {
                if (p.id !== who) go('achievements/' + p.id)
              }}
            >
              <Avatar size={40} p={p} decorative />
              {p.id === me ? tr('You') : name(g, p.id)}
            </button>
          ))}
      </div>
      <div className="wall-columns">
        <div className="q-col">
          {!wide && head && (
            <button
              className="night-panel wall-target"
              type="button"
              onClick={() => open(who, head.art)}
            >
              <Medal goal={head} holders={owners[head.art].length} size={92} />
              <span>
                <b>
                  {mine && pin === head.key
                    ? tr('You’re chasing')
                    : mine
                      ? tr('Closest to you')
                      : tr('Closest for {0}', code)}
                </b>
                <span className="night-number">{tr(head.title)}</span>
                <span>
                  {head.partner && head.key.startsWith('nemesis-') && head.target - head.count === 1
                    ? tr('Beat {0} once more.', name(g, head.partner))
                    : leftToDo(head)}
                </span>
                <b>{tr('{0} of {1}', head.count, head.target)}</b>
              </span>
            </button>
          )}
          <div className="wall-pick">
            <Tabs
              label={tr('Show badges')}
              options={[
                ['all', tr('All')],
                ['earned', tr('Earned')],
                ['want', tr('To get')],
              ]}
              value={tab}
              onChange={(v) => changeFilter(v, fam)}
            />
            <div className="wall-families" role="group" aria-label={tr('Family')}>
              {['', ...families].map((f) => (
                <button
                  type="button"
                  className="q-chip"
                  key={f}
                  aria-pressed={fam === f}
                  onClick={() => changeFilter(tab, f)}
                >
                  {f ? tr(f) : tr('Every family')}
                </button>
              ))}
            </div>
          </div>
          {groups.length === 0 && (
            <div className="night-panel q-col">
              <b>{tab === 'want' ? tr('Nothing left in this family') : tr('None of these yet')}</b>
              <p>
                {tab === 'want'
                  ? tr('All of them earned. Pick another family.')
                  : tr('Everybody starts with an empty wall.')}
              </p>
              <button type="button" className="btn soft" onClick={() => changeFilter('all', '')}>
                {tr('Show all {0}', total)}
              </button>
            </div>
          )}
          {groups.map(({ family, all, shown }) => (
            <section className="wall-family" key={family}>
              <div className="q-line spread">
                <h2 className="night-number">{tr(family)}</h2>
                <b>{tr('{0} of {1}', count(all), all.length)}</b>
              </div>
              <div className="night-panel wall-shelf">
                {shown.map((t) => (
                  <button
                    type="button"
                    key={t.key}
                    className="wall-medal"
                    aria-pressed={current === t && (wide || !!found)}
                    data-key={t.key}
                    onClick={() => open(who, t.art)}
                  >
                    <Medal goal={t} holders={owners[t.art].length} size={62} pips={t.earned} />
                    <span>{tr(t.title)}</span>
                    <span className="sr-only">
                      {t.earned
                        ? tr('Earned') + ' · ' + rareName(rarity(owners[t.art].length))
                        : t.count + ' / ' + t.target}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
        {wide ? (
          <aside className="wall-side q-col">
            <section ref={panel} aria-label={tr('Badge details')} className="night-panel wall-scroll">
              {detail}
            </section>
            {legend}
          </aside>
        ) : (
          legend
        )}
      </div>
      {!wide && found && (
        <NightSheet title={tr('Badge details')} close={back} kind="wall-sheet">
          {detail}
        </NightSheet>
      )}
      {poster && <StatProof scope={tr('All time')} answer={poster} close={() => show(undefined)} />}
    </div>
  )
}
