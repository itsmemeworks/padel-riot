import { useState } from 'react'
import { Check, ChevronLeft, Circle, FastForward, Play, RotateCcw, Trophy, UserPlus } from 'lucide-react'
import { active, type Cup, type ID, name } from './display'
import { currentCup } from '../shared/rotation'
import { seasonLines, seasonPace } from '../shared/cup-desk'
import { useClub } from './context'
import { tr, phrase } from './language'
import { PlayerLink } from './PlayerLink'
import { Tabs, Share } from './ui'
import { firstNight } from './first-night'
import { Fragment } from 'react'
import { cupSample } from './cupSample'
import { NightSheet } from './NightSheet'
import { CupArt, SeasonPlayer, SeasonBoard, CupProgress, SeasonCap } from './SeasonBoard'

export function CupOrganiser() {
  const { g, admin } = useClub()
  return (
    <section className="night-panel cup-official cup-official-name">
      <PlayerLink
        id={g.owner}
        size={44}
        showForm
        caption={tr('Organiser') + (admin ? ' ' + tr('· You') : '')}
      >
        {tr('{0} runs the Cup', name(g, g.owner))}
      </PlayerLink>
      <small>{tr('The organiser starts it and can end it')}</small>
    </section>
  )
}

export function CupRules({ full = false }: { full?: boolean }) {
  return (
    <div className="night-panel season-rules">
      <div>
        <b className="night-number">3</b>
        {tr('A win. A draw is one.')}
      </div>
      <div>
        <b className="night-number">{full ? 12 : 4}</b>
        {tr('Matches each, whoever you’re with.')}
      </div>
      <div>
        <b className="night-number">1</b>
        {tr('Cup. Yours, not your partner’s.')}
      </div>
      <small>{tr('Level on points? Sets decide it, then games. Still level, you share it.')}</small>
    </div>
  )
}

export function CupIntro() {
  const { g, go, admin, demo } = useClub()
  const roster = active(g),
    few = roster.length < 4,
    need = 4 - roster.length
  return (
    <div className="season-split season-intro">
      <div className="season-flow">
        <h1 className="night-shout">
          {few ? tr('Three of you. It takes four.') : tr('Somebody has to win it.')}
        </h1>
        <p className="night-lead">
          {few
            ? tr('One more in the squad and you can start a Cup.')
            : admin
              ? tr('You all change partners and keep your own points. The best of you takes the Cup.')
              : phrase(
                  '{0} starts it. Then you all change partners, and keep your own points.',
                  <PlayerLink id={g.owner} />,
                )}
        </p>
        <CupArt dim={few} />
        {few && (
          <div className="season-lineup">
            {roster.map((p) => (
              <PlayerLink key={p.id} id={p.id} faceOnly size={58} />
            ))}
            {Array.from({ length: need }, (_, i) => (
              <span key={i}>?</span>
            ))}
          </div>
        )}
      </div>
      <div className="season-flow">
        {admin &&
          (few ? (
            <button className="btn primary tall" onClick={() => go('invite')}>
              <UserPlus />
              {tr('Invite one more')}
            </button>
          ) : (
            <button className="btn primary tall" onClick={() => go('cups/start')}>
              <Trophy />
              {tr('Start a Cup')}
            </button>
          ))}
        <button className={admin ? 'btn soft' : 'btn primary tall'} onClick={() => go('cups/preview')}>
          <Play />
          {admin && !few ? tr('Play a pretend one first') : tr('Play a pretend one')}
        </button>
        <CupRules />
        {!admin && (
          <>
            <CupOrganiser />
            {demo && (
              <button className="btn soft" onClick={() => demo('switch', g.owner)}>
                {tr('Try as organiser')}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function Pace({ matches }: { matches: number }) {
  const { g, now } = useClub()
  const weeks = seasonPace(g.games, now, matches)
  if (!weeks) return null
  const duration =
    weeks === 1
      ? tr('About a week')
      : weeks <= 3
        ? tr('About {0} weeks', weeks)
        : weeks <= 5
          ? tr('About a month, the way you lot play')
          : weeks <= 12
            ? tr('Two or three months of it')
            : tr('About {0} months', Math.ceil((weeks * 7) / 30))
  return <small>{duration}</small>
}

export function CupForm({ page = false }: { page?: boolean }) {
  const { admin, g, now, go, move, busy } = useClub()
  const roster = active(g).map((p) => p.id),
    count = roster.length
  const [format, pick] = useState<Cup['format']>('mini')
  const [title, nameIt] = useState('')
  const [check, open] = useState<string>()
  const [failed, warn] = useState(false)
  const stamp = JSON.stringify(roster)
  const canStart = admin && count >= 4 && !currentCup(g, now)
  const matches = count * (format === 'full' ? 3 : 1),
    quota = format === 'full' ? 12 : 4
  const next = tr('Season {0}', g.cups.length + 1),
    label = title.trim() || next
  async function save() {
    if (!canStart || busy || stamp !== check) return
    warn(false)
    const ok = await move({ type: 'cup', format, title: label }, tr('Season started'))
    if (ok) go('cups')
    else warn(true)
  }
  if (!page)
    return (
      <button className="btn primary" onClick={() => go(canStart ? 'cups/start' : 'cups')}>
        <Trophy />
        {canStart ? tr('Start a Cup') : tr('The Cup')}
      </button>
    )
  if (!canStart) return <CupIntro />
  return (
    <div className="season-page season-form-page">
      <SeasonCap title={tr('Start a Cup')} />
      <form
        className="season-split"
        onSubmit={(e) => {
          e.preventDefault()
          warn(false)
          open(stamp)
        }}
      >
        <div className="season-flow">
          <h1 className="night-title">{tr('How long have you got?')}</h1>
          <div className="season-options" role="radiogroup" aria-label={tr('How long')}>
            {(['mini', 'full'] as const).map((k) => {
              const many = k === 'full',
                length = count * (many ? 3 : 1)
              return (
                <label key={k}>
                  <input type="radio" name="cup-mode" checked={k === format} onChange={() => pick(k)} />
                  <b>
                    {many ? tr('Full') : tr('Mini')}
                    {format === k ? <Check /> : <Circle />}
                  </b>
                  <strong className="night-shout">{length}</strong>
                  <b>{tr('matches in all')}</b>
                  <span>{many ? tr('Twelve each') : tr('Four each')}</span>
                  <Pace matches={length} />
                </label>
              )
            })}
          </div>
          <CupArt />
        </div>
        <div className="season-flow">
          <label htmlFor="season-name">{tr('Call it something')}</label>
          <input
            id="season-name"
            maxLength={42}
            placeholder={next}
            value={title}
            onChange={(e) => nameIt(e.target.value)}
            aria-describedby="season-limit"
          />
          <small id="season-limit">
            {tr('{0} of 42 characters. Leave it blank and we’ll name it.', title.length)}
          </small>
          <div className="night-panel">
            <div className="season-board-label">
              <b>{tr('Who’s in')}</b>
              <small>{tr('Everyone in the squad')}</small>
            </div>
            <div className="season-people">
              {roster.map((id) => (
                <PlayerLink key={id} faceOnly size={34} id={id} />
              ))}
            </div>
            <small>
              {tr(
                'This is fixed once you start. Anyone who joins later plays friendlies until the next Cup.',
              )}
            </small>
          </div>
          <CupRules full={format === 'full'} />
          {check && check !== stamp && (
            <p role="alert">{tr('The squad changed. Check who’s in before you start.')}</p>
          )}
          <div className="season-foot">
            <button className="btn primary tall" disabled={busy}>
              <Trophy />
              {busy
                ? tr('Starting')
                : format === 'mini'
                  ? tr('Start a Mini Cup')
                  : tr('Start a Full Cup')}
            </button>
          </div>
        </div>
      </form>
      {check === stamp && (
        <NightSheet title={tr('Start {0}?', label)} kind="season-sure" close={() => open(undefined)}>
          <p>
            {tr(
              'These {0} play it, and nobody can be added once it starts. {1} matches, {2} each.',
              count,
              matches,
              quota,
            )}
          </p>
          {failed && <p role="alert">{tr('Couldn’t start the Cup. Check the squad and try again.')}</p>}
          <div className="season-buttons">
            <button className="btn soft" onClick={() => open(undefined)} disabled={busy}>
              {tr('Not yet')}
            </button>
            <button className="btn primary" onClick={() => void save()} disabled={busy}>
              {busy ? tr('Starting') : tr('Start it and tell everyone')}
            </button>
          </div>
        </NightSheet>
      )}
    </div>
  )
}

export function CupPreview() {
  const { g, admin, go, now, board } = useClub()
  const [format, pick] = useState<Cup['format']>('mini')
  const [step, page] = useState(2)
  const roster = active(g).map((p) => p.id)
  const {
    guests: spaces,
    played,
    total,
    quota,
    rows,
    leaders,
    last,
    winner,
    roster: list,
  } = cupSample(roster, format, step)
  const slate = spaces.size ? firstNight(board).pencilled : []
  const guests = new Map(
    [...spaces].map(([id, n]) => [id, slate[n - 1] || tr('Open spot {0}', n)] as const),
  )
  const desk = { played, total, quota, roster: list, out: [], rows: seasonLines(rows, quota) }
  const end = played === total
  const label = (id: ID) => <SeasonPlayer key={id} id={id} slots={guests} />
  const leading = leaders.map((id, i) => (
    <Fragment key={id}>
      {i > 0 ? ' & ' : ''}
      {label(id)}
    </Fragment>
  ))
  const can = admin && roster.length >= 4 && !currentCup(g, now)
  return (
    <div className="season-page pretend-season">
      <SeasonCap title={tr('A pretend Cup')}>
        <span className="season-tag">{tr('Pretend')}</span>
      </SeasonCap>
      <div className="season-split">
        <div className="season-flow">
          <h1 className="night-title" aria-live="polite">
            {!played
              ? tr('Nought all round.')
              : end
                ? phrase('{0} takes it.', leading)
                : phrase('{0} leads after {1}.', label(rows[0].id), played)}
          </h1>
          <p className="night-lead">{tr('Your names, made-up scores. Nothing here counts.')}</p>
          <Tabs
            label={tr('How long')}
            value={format}
            options={[
              ['mini', tr('Mini, {0} matches', list.length)],
              ['full', tr('Full, {0} matches', 3 * list.length)],
            ]}
            onChange={(mode) => {
              if (mode !== format) {
                pick(mode)
                page(2)
              }
            }}
          />
          <CupProgress total={total} played={played} />
          {played > 0 && last && (
            <div className="night-panel">
              <b>{tr('Match {0}', played)}</b>
              {[0, 1].map((side) => (
                <div className="season-lineup-score" key={side} data-win={side === winner || undefined}>
                  <div>
                    {last.slots.slice(side * 2, side * 2 + 2).map((id) => (
                      <SeasonPlayer key={id} id={id} face={28} slots={guests} />
                    ))}
                  </div>
                  {last.score!.sets.map((set, index) => (
                    <b
                      key={index}
                      className="night-number"
                      data-win={set[side] > set[1 - side] || undefined}
                    >
                      {set[side]}
                    </b>
                  ))}
                </div>
              ))}
            </div>
          )}
          <div className="season-buttons">
            <button
              className="btn soft compact"
              disabled={played === 0}
              onClick={() => page(played - 1)}
            >
              <ChevronLeft />
              {tr('Back one')}
            </button>
            {!end && (
              <button className="btn soft compact" onClick={() => page(total)}>
                <FastForward />
                {tr('Skip to the end')}
              </button>
            )}
          </div>
          {end && <CupArt />}
        </div>
        <div className="season-flow">
          <SeasonBoard
            desk={desk}
            slots={guests}
            title={end ? tr('How it finished') : tr('The table')}
            pretend
          />
          {end && (
            <button className="btn soft" onClick={() => page(0)}>
              <RotateCcw />
              {tr('Again')}
            </button>
          )}
          <div className="season-foot">
            {!end ? (
              <button className="btn primary tall" onClick={() => page(played + 1)}>
                <Play />
                {tr('Play match {0}', played + 1)}
              </button>
            ) : can ? (
              <button className="btn primary tall" onClick={() => go('cups/start')}>
                {tr('Start a real one')}
              </button>
            ) : admin ? (
              <button
                className="btn primary tall"
                onClick={() => go(roster.length < 4 ? 'invite' : 'cups')}
              >
                {roster.length < 4 ? tr('Invite players') : tr('The Cup')}
              </button>
            ) : (
              <Share
                label={tr('Tell {0} you want one', name(g, g.owner))}
                text={tr('{0}, shall we start a Cup?', name(g, g.owner))}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
