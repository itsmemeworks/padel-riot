import { useState } from 'react'
import { useWidth } from './useWidth'
import {
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  Clock,
  Minus,
  Plus,
  Shuffle,
  Trophy,
} from 'lucide-react'
import { active, player } from './display'
import { useClub } from './context'
import { Avatar } from './ui'
import { tr, LanguagePicker, problemText } from './language'
import { ThemeSwitch } from './Theme'
import { liveEntry, standalone, showcase } from './edition'
import { NightCourt } from './NightCourt'
import { NightSheet } from './NightSheet'
import { examples } from '../shared/demo'
import type { DemoStart, practiceGame } from '../shared/practice'
import './demo-deck.css'

export type Panel = 'change' | 'leave' | 'reset'
type Open = (screen: Panel) => void
function short(p: ReturnType<typeof active>[number]) {
  return p.courtName || p.name
}

export function DemoPass({ show, panel, close }: { show: Open; panel?: Panel; close: () => void }) {
  const { g, me, go, demo } = useClub()
  const actor = player(g, me)!
  const roster = active(g)
  const [size, resize] = useState(roster.length)
  const next = showcase ? '#hosting' : standalone ? '#top' : '#create'
  const host = player(g, g.owner)
  return (
    <>
      <div data-theme="night" className="demo-bar demo-ribbon">
        <button className="demo-as" onClick={() => go('look')}>
          <Avatar p={actor} size={28} decorative />
          <b>{tr('Demo. You’re {0}.', short(actor))}</b>
        </button>
        <button
          className="demo-change"
          onClick={(e) => {
            e.currentTarget.focus({ preventScroll: true })
            resize(roster.length)
            show('change')
          }}
        >
          {tr('Change')}
        </button>
        <button
          className="demo-leave"
          onClick={(e) => {
            e.currentTarget.focus({ preventScroll: true })
            show('leave')
          }}
        >
          {tr('Leave')}
        </button>
      </div>
      {panel === 'leave' && (
        <NightSheet
          title={tr('Seen enough?')}
          close={close}
          kind="demo-end"
          foot={
            <>
              {(!standalone || showcase) && (
                <a className="btn primary" href={next}>
                  {tr('Start a squad')}
                </a>
              )}
              <a className={standalone && !showcase ? 'btn primary' : 'btn soft'} href={liveEntry}>
                {tr('Just leave')}
              </a>
            </>
          }
        >
          <NightCourt layout="partners" turf="blue" players={[null, null, null, null]} scale={2.1} />
          <p>
            {tr('This lot will be fine without you. Now do it with people who’ll actually answer back.')}
          </p>
        </NightSheet>
      )}
      {(panel === 'change' || panel === 'reset') && (
        <NightSheet
          kind="demo-pick"
          title={tr('Change the demo')}
          close={close}
          foot={
            <>
              <button
                className="btn primary"
                onClick={(e) => {
                  e.currentTarget.focus({ preventScroll: true })
                  show('reset')
                }}
              >
                {tr('Start again with {0} of you', size)}
              </button>
              <button className="btn soft" onClick={close}>
                {tr('Keep this one')}
              </button>
            </>
          }
        >
          <b>{tr('Play as')}</b>
          <div className="demo-people" role="group" aria-label={tr('Demo player')}>
            {roster.map((p) => (
              <button
                key={p.id}
                aria-label={tr('Play as {0}', short(p))}
                aria-pressed={p.id === me}
                onClick={() => {
                  close()
                  demo?.('switch', p.id)
                }}
              >
                <Avatar p={p} size={44} decorative />
                <b>{short(p)}</b>
              </button>
            ))}
          </div>
          {host && (
            <small>
              {short(host) === 'Maya'
                ? tr('Maya’s the organiser, so they get all the buttons.')
                : tr('{0} is the organiser.', short(host))}
            </small>
          )}
          <b>{tr('How many of you are there?')}</b>
          <div className="demo-size">
            <div>
              <button
                type="button"
                aria-label={tr('One fewer')}
                onClick={() => resize(size - 1)}
                disabled={size <= 4}
              >
                <Minus />
              </button>
              <output aria-label={tr('Demo squad size')} aria-live="polite">
                {size}
              </output>
              <button
                type="button"
                aria-label={tr('One more')}
                onClick={() => resize(size + 1)}
                disabled={size >= 16}
              >
                <Plus />
              </button>
            </div>
            <div aria-hidden="true">
              {examples.map((p, i) => (
                <i key={p.id} data-on={i < size} />
              ))}
            </div>
          </div>
          <small>{tr('From 4 to 16. A new size starts a fresh demo.')}</small>
          <div className="demo-prefs">
            <LanguagePicker />
            <ThemeSwitch />
          </div>
          {panel === 'reset' && (
            <NightSheet
              key="reset"
              title={tr('Start the demo again?')}
              close={() => show('change')}
              foot={
                <>
                  <button
                    className="btn primary danger"
                    onClick={() => {
                      close()
                      demo?.('reset', String(size))
                    }}
                  >
                    {tr('Start again')}
                  </button>
                  <button className="btn soft" onClick={() => show('change')}>
                    {tr('Keep playing')}
                  </button>
                </>
              }
            >
              <p>
                {tr(
                  'Anything you’ve changed in here goes back to how it was. Your real squads aren’t touched.',
                )}
              </p>
            </NightSheet>
          )}
        </NightSheet>
      )}
    </>
  )
}

export function DemoDeck({
  sample,
  options,
}: {
  sample: (kind: DemoStart) => ReturnType<typeof practiceGame>
  options: () => void
}) {
  const { g, go, quiet, replay, toast, admin } = useClub()
  const roster = active(g)
  const wide = useWidth(700)
  const home = roster.slice(0, 4)
  const seats = roster.length >= 7 ? [roster[0], roster[1], roster[2], roster[6]] : home
  const start = (kind: DemoStart) => {
    if (kind === 'rest' && roster.length < 5) {
      options()
      return
    }
    try {
      const activity = sample(kind)
      if (activity.draw) replay(activity.draw)
      else go('match/' + activity.game + (kind === 'score' ? '/score' : ''))
    } catch (error) {
      toast(problemText((error as Error).message), true)
    }
  }
  const things = [
    [Shuffle, tr('Draw the teams'), tr('See who you’re stuck with'), () => start('teams')],
    [Clock, tr('Pick who sits out'), tr('Five of you, four places'), () => start('rest')],
    [Check, tr('Add a score'), tr('Two presses a set'), () => start('score')],
    [
      ChartNoAxesColumn,
      tr('Find out who’s carrying who'),
      tr('96 matches of evidence'),
      () => go('stats/carry'),
    ],
    [CalendarDays, tr('Find a night'), tr('Ask which evenings work'), () => go('find')],
    [
      Trophy,
      tr('Start a Cup'),
      tr('Everybody plays the same number'),
      () => go(admin ? 'cups/start' : 'cups'),
    ],
  ] as const
  return (
    <section className="demo-deck">
      <div className="demo-hero">
        <h1 className="night-shout">{tr('Borrow our mates.')}</h1>
        <p className="night-lead">
          {roster.length === 8
            ? tr('Eight made-up players and a whole season. Break anything you like.')
            : tr('{0} made-up players and a whole season. Break anything you like.', roster.length)}
        </p>
        <NightCourt
          moment="draw"
          camera={wide ? 'corner' : 'side'}
          scale={wide ? 2.1 * 0.82 : 2.1}
          layout="partners"
          players={seats}
          turf="clay"
          motion={!quiet}
        />
      </div>
      <div className="demo-things">
        <h2>{tr('Things to try')}</h2>
        <div className="demo-actions">
          {[0, 3].map((from) => (
            <div key={from}>
              {things.slice(from, from + 3).map(([Icon, text, note, tap]) => (
                <button key={text} onClick={tap}>
                  <span>
                    <Icon aria-hidden />
                  </span>
                  <span>
                    <b>{text}</b>
                    <small>{note}</small>
                  </span>
                  <ChevronRight aria-hidden />
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
