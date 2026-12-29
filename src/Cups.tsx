import { useRef, useState, type ReactNode } from 'react'
import {
  ChartNoAxesColumnIncreasing,
  Check,
  ChevronDown,
  Gavel,
  History,
  ListChecks,
  Play,
  Plus,
  Share2,
  Trophy,
} from 'lucide-react'
import { active, type Cup, type ID, names } from './display'
import { cupGames, currentCup } from '../shared/rotation'
import { cupRows } from '../shared/stats'
import { cupDays, replayTable } from '../shared/cup-desk'
import { cupStory, seasons } from '../shared/cup-race'
import { useClub } from './context'
import { useWidth } from './useWidth'
import { unopened } from './matchReveal'
import { tr, phrase } from './language'
import { Row } from './FirstHome'
import { word } from './DrawWords'
import { Tabs } from './ui'
import { NightSheet } from './NightSheet'
import { PlayerLink } from './PlayerLink'
import { CupIntro, CupForm, CupPreview, CupOrganiser, CupRules } from './CupPreview'
import { CupArt, CupProgress, SeasonCap, SeasonBoard } from './SeasonBoard'
import { outlookTitle, CupRace, OutcomePick, ForecastLink } from './SeasonOutlook'
import { CupSchedule, CupLog, CupCalls } from './SeasonMatches'
import { CupTitles } from './SeasonEnd'
import { CupFinish } from './CupStory'
import { CupShare } from './CupShare'
import './league.css'
import './season-desk.css'
export { CupForm } from './CupPreview'

export function Cups({ id, panel }: { id?: string; panel?: string }) {
  const { g, admin, me, now } = useClub()
  const live = currentCup(g, now)
  if (id === 'preview') return <CupPreview />
  if (id === 'start' && !live && admin && active(g).length >= 4) return <CupForm page />
  if (!g.cups.length) return <CupIntro />
  const cup = g.cups.find((c) => c.id === id) ?? live ?? g.cups[0]
  return <CupDesk key={[cup.id, me, panel].join(':')} c={cup} panel={panel} live={live} />
}

function ChooseCup({ c }: { c: Cup }) {
  const { go, g, now } = useClub()
  const [show, set] = useState(false)
  const [which, mark] = useState(0)
  const ref = useRef<HTMLButtonElement>(null)
  const options = show ? seasons(g, now).items : []
  const toggle = () => {
    mark(g.cups.indexOf(c))
    set(!show)
  }
  const quit = () => {
    set(false)
    ref.current?.focus({ preventScroll: true })
  }
  const open = (id: ID) => {
    quit()
    if (c.id !== id) go('cups/' + id)
  }
  return (
    <div
      className="season-chooser"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set(false)
      }}
    >
      <button
        ref={ref}
        className="season-picker"
        aria-haspopup="listbox"
        aria-expanded={show}
        aria-controls={show ? 'season-menu' : undefined}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            toggle()
          }
        }}
      >
        <Trophy size={17} aria-hidden />
        {c.title}
        <ChevronDown size={16} aria-hidden />
      </button>
      {show && (
        <div
          className="night-panel season-menu"
          tabIndex={0}
          ref={(n) => {
            if (n && document.activeElement !== n) n.focus({ preventScroll: true })
          }}
          role="listbox"
          aria-label={tr('Which Cup?')}
          id="season-menu"
          aria-activedescendant={'season-' + which}
          onKeyDown={(e) => {
            const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
            if (e.key === 'Escape') quit()
            else if (e.key === 'Enter' || e.key === ' ') open(options[which].id)
            else if (step || e.key === 'Home' || e.key === 'End') {
              const index = step
                ? (which + options.length + step) % options.length
                : e.key === 'Home'
                  ? 0
                  : options.length - 1
              mark(index)
              document.getElementById('season-' + index)?.scrollIntoView({ block: 'nearest' })
            } else return
            e.preventDefault()
            e.stopPropagation()
          }}
        >
          {options.map((s, i) => (
            <div
              key={s.id}
              className="season-option"
              id={'season-' + i}
              role="option"
              aria-selected={s.id === c.id}
              data-at={i === which || undefined}
              onMouseMove={() => mark(i)}
              onClick={() => open(s.id)}
            >
              <span>
                <b>{s.title}</b>
                <small>
                  {s.winners.length
                    ? names(g, s.winners, ', ')
                    : s.endedEarly
                      ? tr('Nobody won this one.')
                      : tr('In play')}
                </small>
              </span>
              {s.id === c.id && <Check aria-hidden />}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function EndCup({ c, played, total }: { c: Cup; played: number; total: number }) {
  const { go, busy, move } = useClub()
  const [failed, warn] = useState(false)
  const close = () => go('cups/' + c.id)
  return (
    <NightSheet title={tr('End the {0} now?', c.title)} kind="season-sure" close={close}>
      <p>{tr('Nobody wins it, and it can’t be restarted.')}</p>
      <p>
        {tr('{0} of {1} played', played, total)}. {tr('Confirmed results still count in your stats.')}
      </p>
      <p>{tr('Unscored Cup matches become friendlies. Posted scores still need agreement.')}</p>
      {failed && <p role="alert">{tr('Check the Cup and try again.')}</p>}
      <div className="season-buttons">
        <button type="button" className="btn soft" data-focus-first disabled={busy} onClick={close}>
          {tr('Keep playing')}
        </button>
        <button
          className="btn season-end"
          disabled={busy}
          type="button"
          onClick={async () => {
            if (busy) return
            if (await move({ type: 'closeCup', cup: c.id }, tr('Season closed'))) close()
            else warn(true)
          }}
        >
          {tr('End it, no champion')}
        </button>
      </div>
    </NightSheet>
  )
}

function CupDesk({ c, panel, live }: { c: Cup; panel?: string; live?: Cup }) {
  const { g, now, me, go, admin, demo } = useClub()
  const wide = useWidth(1100)
  const root = 'cups/' + c.id
  const games = cupGames(g, c).sort((a, b) => a.starts - b.starts)
  const rows = cupRows(g, c, now)
  const story = cupStory(g, c, now, rows),
    preview = story?.preview
  const desk = cupDays(g, c, now, rows, story)
  const { played, total } = desk
  const on = live === c,
    complete = !!story?.awards
  const [ties, tie] = useState(true)
  const next = games.find((m) => m.id === preview?.fixture)
  const sealed = next && unopened(next, me, now)
  const forecast = preview && !sealed && (played > 0 || !!preview.fixture) ? preview : undefined
  const [what, set] = useState<{ signature: string; index: number }>()
  // When the season changes under us an old sample must never silently become a new one.
  const signature = JSON.stringify([
    played,
    forecast,
    desk.rows.map((r) => [r.id, r.points, r.setDiff, r.gameDiff]),
  ])
  const index = what?.signature === signature ? what.index : undefined
  const choice = index === undefined ? undefined : forecast?.scenarios[index]
  const chart = choice && forecast && index !== undefined ? replayTable(desk, forecast, index) : desk
  const [headline, lead] = outlookTitle(c, chart, me, forecast, index, next, panel === 'whatif')
  const cap = (
    <div className="season-flow season-head" aria-live="polite" aria-atomic>
      <h1 className="night-title">{headline}</h1>
      <p className="night-lead">{lead}</p>
    </div>
  )
  const progress = tr('{0} of {1} played', played, total)
  const table = (
    <SeasonBoard
      desk={chart}
      title={choice ? tr('If it finished {0}', choice.score) : progress}
      previous={choice ? desk : undefined}
      link={panel === 'whatif' ? undefined : root + '/table'}
      simulated={!!choice}
    />
  )
  const control = forecast && (
    <OutcomePick
      preview={forecast}
      current={index}
      pick={(i) => set(i === undefined ? undefined : { signature, index: i })}
    />
  )
  const jump = sealed ? (
    <button type="button" className="btn soft" onClick={() => go('match/' + next.id)}>
      {tr('Watch the draw')}
    </button>
  ) : (
    forecast && <ForecastLink root={root} next={next} example={forecast.sample} />
  )
  const example = forecast?.sample && <small className="season-example">{tr('Example teams')}</small>
  const share =
    played > 0 ? (
      <button
        type="button"
        className="icon-btn"
        aria-label={tr('Share Cup table')}
        onClick={() => go(root + '/share')}
      >
        <Share2 aria-hidden />
      </button>
    ) : null
  const add = on && games.length < total && (
    <button type="button" className="btn primary" onClick={() => go(admin ? root + '/book' : 'book')}>
      <Plus size={20} aria-hidden />
      {admin ? tr('Add a Cup night') : tr('Book')}
    </button>
  )
  const viewRace = story?.race && <CupRace desk={chart} root={root} />
  const instructions = <CupRules full={c.format === 'full'} />
  const schedule = (
    <CupSchedule
      c={c}
      games={games}
      live={on}
      total={total}
      played={played}
      book={add}
      compact={panel !== 'fixtures'}
    />
  )
  // Keep the active controls mounted across the desktop breakpoint.
  // A simulated race always belongs to the simulated table in this view.
  const side = panel === 'table' || panel === 'whatif' ? viewRace || schedule : table
  const sub = (body: ReactNode) => (
    <div className={'season-linked' + (wide ? ' with-panel' : '')}>
      <div className="season-page season-single">
        <SeasonCap title={c.title} home={root} />
        {body}
      </div>
      {wide && (
        <aside
          className="season-side"
          aria-label={
            panel === 'table' || panel === 'whatif'
              ? viewRace
                ? tr('Who can still win it')
                : tr('Matches')
              : tr('The table')
          }
        >
          {side}
        </aside>
      )}
    </div>
  )
  if (panel === 'decisions') return sub(<CupLog c={c} />)
  if (panel === 'calls') return sub(<CupCalls c={c} games={games} />)
  if (panel === 'fixtures') return sub(schedule)
  if (panel === 'titles') return sub(<CupTitles />)
  if (panel === 'table') {
    const second = desk.rows[1],
      top = desk.rows[0]
    const oneSet = second && top.points === second.points && top.setDiff - second.setDiff === 1
    return sub(
      <>
        <div className="season-board-label">
          <h1 className="night-title">
            {oneSet
              ? tr('Level on {0}. One set in it.', top.points)
              : ties
                ? tr('It comes down to sets.')
                : tr('The table')}
          </h1>
          {share}
        </div>
        <p className="night-lead">
          {ties
            ? tr('Level on points? Most sets up wins. Then most games up.')
            : tr('Three points for a win, one for a draw.')}
        </p>
        <div className="season-table-switch">
          <Tabs
            label={tr('The table')}
            value={ties ? 'ties' : 'marks'}
            options={[
              ['marks', tr('Matches')],
              ['ties', tr('Tie-breaks')],
            ]}
            onChange={(i) => tie(i === 'ties')}
          />
        </div>
        <SeasonBoard title={progress} tiebreaks={ties} controlled desk={desk} legend />
        {!wide && story?.race && (
          <button className="btn soft" onClick={() => go(root + '/race')}>
            {tr('Who can still win it')}
          </button>
        )}
      </>,
    )
  }
  if (panel === 'whatif' && forecast)
    return sub(
      <>
        {cap}
        {example}
        {control}
        {table}
        <small>{tr('Sample scores only. Your stats stay the same.')}</small>
        {next && (
          <button className="btn soft" onClick={() => go('match/' + next.id)}>
            {tr('View match')}
          </button>
        )}
      </>,
    )
  if (panel === 'race' && story?.race)
    return sub(
      <>
        <h1 className="night-title">
          {tr('{0} of you can still win.', word(desk.rows.length - desk.out.length))}
        </h1>
        <p className="night-lead">
          {phrase(
            'The line shows how far you’d get by winning the rest. Stop short of {0}’s {1} and you’re out.',
            <PlayerLink inSentence id={desk.rows[0].id} />,
            desk.rows[0].points,
          )}
        </p>
        <CupRace desk={desk} />
        <small>{tr('Out means it can’t be done, even winning every match left. We never guess.')}</small>
        {jump && <div className="season-foot">{jump}</div>}
      </>,
    )
  if (panel === 'share' && played) return <CupShare c={c} desk={desk} />
  if (story?.awards && (panel === 'champions' || panel === 'awards'))
    return <CupFinish c={c} desk={desk} awards={story.awards} panel={panel} />
  return (
    <div className="season-flow season-desk">
      <div className="season-top">
        <div className="season-flow">
          <ChooseCup c={c} />
          {cap}
          <CupProgress played={chart.played} total={total} />
        </div>
        <div className="season-gold">
          {share}
          <CupArt dim={!!c.endedEarly} />
        </div>
      </div>
      {control && (
        <>
          <div className="season-wide-play">
            {control}
            <div>
              {example}
              <button
                type="button"
                data-cup="whatif"
                className="season-line"
                onClick={() => go(root + '/whatif')}
              >
                {tr('What if?')}
              </button>
              <p>
                {tr(
                  'Press a result for the table, the race and the headline to move. None of it is real until you play.',
                )}
              </p>
            </div>
          </div>
          <div className="season-mobile-play">{jump}</div>
        </>
      )}
      {admin && !live && active(g).length >= 4 && <CupForm />}
      {complete && (
        <div className="season-buttons">
          <button type="button" className="btn primary" onClick={() => go(root + '/champions')}>
            <Trophy />
            {tr('Champions')}
          </button>
          <button type="button" className="btn soft" onClick={() => go(root + '/awards')}>
            {tr('Season awards')}
          </button>
        </div>
      )}
      <div className="season-columns" data-live={!!story?.race || undefined}>
        {table}
        {viewRace}
        <div className="season-flow">
          {on && !played && instructions}
          {schedule}
          {add}
        </div>
      </div>
      <div className="season-small-race">
        {story?.race && (
          <Row
            to={root + '/race'}
            icon={ChartNoAxesColumnIncreasing}
            title={tr('Who can still win it')}
          />
        )}
      </div>
      <div className="season-links">
        <Row icon={ListChecks} title={tr('Cup predictions')} to={root + '/calls'} />
        <Row
          icon={Gavel}
          title={tr('Decisions')}
          to={root + '/decisions'}
          detail={c.decisions?.length ? tr('{0} decisions', c.decisions.length) : undefined}
        />
        <Row icon={History} title={tr('Past winners')} to={root + '/titles'} />
      </div>
      <div className="season-links">
        <CupOrganiser />
        {on && admin && (
          <button className="plain season-line" type="button" onClick={() => go(root + '/end')}>
            {tr('End the Cup early')}
          </button>
        )}
        {demo && on && (
          <div className="night-panel season-flow season-demo">
            <strong>{tr('Demo controls')}</strong>
            <small>
              {tr(
                'Play a sample round or simulate every remaining match. Simulated results count in demo stats.',
              )}
            </small>
            <div className="season-buttons">
              <button type="button" className="btn primary" onClick={() => demo('round')}>
                <Play aria-hidden />
                {tr('Play one round')}
              </button>
              <button type="button" className="btn soft" onClick={() => demo('cup')}>
                {tr('Finish season')}
              </button>
            </div>
          </div>
        )}
      </div>
      {on && panel === 'end' && admin && <EndCup c={c} played={played} total={total} />}
    </div>
  )
}
