import { locale, tr } from './language'
import { useState, type FormEvent } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Download,
  FlaskConical,
  RefreshCw,
  Settings2,
  UserPlus,
} from 'lucide-react'
import { name, ids } from './display.js'
import { currentCup } from '../shared/rotation.js'
import { MomentLink } from './MomentLink'
import { exportCSV } from '../shared/csv.js'
import { useClub } from './context'
import { useSaveSettings } from './useSaveSettings'
import { Toggle, download } from './ui.js'
import { Page } from './Club'
import { PlayerLink } from './PlayerLink'
import { SettingsFields } from './SettingsFields'
import { cloud } from './edition'
import { CupForm } from './Cups'
import { ConfirmRequests, StyleLink } from './SquadAccess'
import { Reports } from './Safety'
import { Hosting } from './Hosting'
import { MemberControls } from './MemberControls'

function Order() {
  const { g, move, busy } = useClub(),
    [order, arrange] = useState(g.order)
  const shift = (i: number, n: number) => {
    const next = [...order]
    ;[next[i], next[n]] = [next[n], next[i]]
    arrange(next)
  }
  return (
    <section className="card stack">
      <h2>
        <RefreshCw />
        {tr('Starting order')}
      </h2>
      <p>
        {tr(
          'The first person rests first when availability and match history are tied. Real turns always take priority.',
        )}
      </p>
      <div>
        {order.map((id, i) => (
          <div key={id} className="person-row sort-row">
            <small>{i + 1}</small>
            <PlayerLink id={id} size={30} faceOnly />
            <b>
              <PlayerLink id={id} />
            </b>
            <button
              className="icon-btn"
              disabled={i === 0}
              aria-label={tr('Move {0} up', name(g, id))}
              onClick={() => shift(i, i - 1)}
            >
              <ChevronUp />
            </button>
            <button
              className="icon-btn"
              disabled={i === order.length - 1}
              aria-label={tr('Move {0} down', name(g, id))}
              onClick={() => shift(i, i + 1)}
            >
              <ChevronDown />
            </button>
          </div>
        ))}
      </div>
      <div className="button-row">
        <button className="btn soft" onClick={() => arrange(ids(g))}>
          {tr('Reset')}
        </button>
        <button
          className="btn primary"
          disabled={busy || order.join() === g.order.join()}
          onClick={() => move({ type: 'order', order }, tr('Starting order saved'))}
        >
          {tr('Save order')}
        </button>
      </div>
    </section>
  )
}
export function Organiser() {
  const save = useSaveSettings()
  const { decide, g, now, go, busy, demo, games } = useClub()
  const [s, update] = useState(g.settings),
    [title, setTitle] = useState(g.name)
  const c = currentCup(g, now)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (
      ((g.settings.photos && !s.photos) || (g.settings.chat && !s.chat)) &&
      !(await decide(
        tr('Save settings'),
        tr('Turning off photos or chat permanently removes that content for the squad. Continue?'),
      ))
    )
      return
    await save(title, s, tr('Squad settings saved'))
  }
  return (
    <Page
      title={tr('Organiser panel')}
      subtitle={g.name}
      action={
        <button className="btn primary" onClick={() => go('invite')}>
          <UserPlus />
          {tr('Invite')}
        </button>
      }
    >
      <div className="stack">
        <div className="split">
          <div className="stack">
            <ConfirmRequests />
            <MemberControls />
            <Reports />
            <StyleLink />
            <form className="card stack" onSubmit={submit}>
              <h2>
                <Settings2 />
                {tr('Squad settings')}
              </h2>
              <label>
                {tr('Squad name')}
                <input
                  required
                  maxLength={42}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <SettingsFields settings={s} update={update} limit={cloud && !demo ? 0 : 16} />
              <Toggle on={s.history} onChange={(history) => update({ ...s, history })}>
                {tr('Let everyone add past results')}
                <small>
                  {s.history
                    ? tr('All players can add and import history.')
                    : tr('Only you can add or import past results.')}
                </small>
              </Toggle>
              <button className="btn primary" disabled={busy}>
                {tr('Save settings')}
              </button>
            </form>
          </div>
          <aside className="stack">
            {demo && (
              <a href="#demo/setup" className="btn soft">
                <FlaskConical /> {tr('Try organiser setup')}
              </a>
            )}
            <Order key={g.order.join()} />
            {c ? (
              <MomentLink scene="cup" title={c.title} detail={tr('View or manage season')} to="cups" />
            ) : (
              <CupForm />
            )}
            <section className="card stack">
              <h2>
                <Download />
                {tr('Match history')}
              </h2>
              <div className="archive-count">
                <strong>{games.length.toLocaleString(locale())}</strong>
                <span>
                  {games.length === 1 ? tr('confirmed match') : tr('confirmed matches')}
                  {games.length > 0 && (
                    <small>
                      {games.at(-1)!.day.substring(0, 4) === games[0].day.substring(0, 4)
                        ? games[0].day.substring(0, 4)
                        : games.at(-1)!.day.substring(0, 4) + ' – ' + games[0].day.substring(0, 4)}
                    </small>
                  )}
                </span>
              </div>
              {!!games.length && (
                <button className="plain" onClick={() => go('matches/results')}>
                  {tr('Browse results')}
                </button>
              )}
              <div className="button-row">
                <button className="btn soft" onClick={() => go('history')}>
                  {tr('Add results')}
                </button>
                <button
                  className="btn ghost"
                  disabled={!games.length}
                  onClick={() => download(exportCSV(g, games), 'confirmed-results.csv', 'text/csv')}
                >
                  {tr('Export CSV')}
                </button>
              </div>
            </section>
          </aside>
        </div>
        <Hosting />
      </div>
    </Page>
  )
}
