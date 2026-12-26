import { useLayoutEffect, useRef, useState } from 'react'
import { KeyRound } from 'lucide-react'
import { tr } from './language'
import { liveEntry } from './edition'
import { Door, DoorTop, StartForm } from './Door'
import { useNames } from './Names'
import { NightCourt } from './NightCourt'
import { NightSheet } from './NightSheet'
import { defaults } from './SettingsFields'
import { FinishSetup } from './Setup'
import './own-server.css'

type Stage = 'name' | 'key' | 'invite' | 'knock' | 'in'

export function PracticeSetup({ exit = '#demo/admin' }: { exit?: string }) {
  const [take, again] = useState(0)
  return <Rehearsal key={take} exit={exit} reset={() => again(take + 1)} />
}

// Form controls are shared with creation. No credentials, clipboard, storage,
// actions, analytics or transport enter this practice run.
function Rehearsal({ exit, reset }: { exit: string; reset: () => void }) {
  const [squad, edit] = useState('The Lob Club')
  const names = useNames('Maya Fernandes')
  const [settings, apply] = useState({ ...defaults, venue: 'Riverside Padel' })
  const [stage, move] = useState<Stage>('name')
  const heading = useRef<HTMLHeadingElement>(null)
  const step = stage === 'name' ? 1 : stage === 'key' ? 2 : stage === 'invite' ? 3 : 4
  const strip = (
    <div className="practice-strip">
      <strong>{tr('Practice, step {0} of 4. None of it’s real.', step)}</strong>
      <a href={exit}>{tr('Leave')}</a>
    </div>
  )
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    if (stage !== 'key') heading.current?.focus({ preventScroll: true })
  }, [stage])
  if (stage === 'name')
    return (
      <StartForm
        demo
        exit={exit}
        practice={strip}
        names={names}
        squad={squad}
        busy={false}
        error=""
        clear={() => {}}
        type={edit}
        submit={(event) => {
          event.preventDefault()
          if (names.valid && squad.trim()) move('key')
        }}
      />
    )
  const admin = { id: 'practice-me', name: names.name.trim(), courtName: names.clean, colour: 0 }
  const friend = {
    id: 'practice-friend',
    name: [admin.name, admin.courtName].some((s) => s.toLowerCase() === 'finn') ? 'Ruby' : 'Finn',
    colour: 2,
  }
  const knock = stage === 'knock'
  const joined = stage === 'in'
  return (
    <Door
      kind="host-practice"
      moment={joined ? 'agree' : knock ? 'five' : 'find'}
      top={
        <>
          <DoorTop label={tr('Start a squad')} exit={exit} />
          {stage !== 'key' && strip}
        </>
      }
    >
      <div className="door-flow">
        <div className="door-story">
          <h1 tabIndex={-1} ref={heading} className="night-shout">
            {joined
              ? tr('{0}’s in. That’s two.', friend.name)
              : knock
                ? tr('{0}’s at the gate.', friend.name)
                : tr('One in. Three to go.')}
          </h1>
          <p className="night-lead">
            {joined
              ? tr('That’s all there is to it. Your real squad works the same way.')
              : knock
                ? tr('You’ll see this when somebody opens your invite. Nobody gets in without you.')
                : tr('It’s your court, {0}. Everyone who joins gets a coin on it.', names.clean)}
          </p>
        </div>
        <div className={'door-court' + (knock ? ' at-gate' : '')} aria-hidden>
          <NightCourt
            moment={joined ? 'agree' : knock ? 'five' : 'find'}
            layout={knock ? 'gate' : 'wall'}
            players={
              knock ? [admin, null, null, null, friend] : [admin, joined ? friend : null, null, null]
            }
            scale={knock ? 2.2 : 2.3}
            label={(p) => p.courtName || p.name}
            inscription={squad.trim()}
          />
        </div>
        <div className="door-form">
          {step === 3 && (
            <FinishSetup
              club={{ name: squad.trim(), admin: admin.name, courtName: names.clean, settings }}
              save={async (value) => {
                apply(value)
                return true
              }}
            />
          )}
        </div>
        <div className="door-dock">
          {joined ? (
            <>
              <a className="btn primary" href={exit === '#install' ? exit : liveEntry}>
                {tr('Do it for real')}
              </a>
              <button className="btn soft" onClick={reset}>
                {tr('Practise again')}
              </button>
              {exit !== '#install' && (
                <a className="plain" href="#demo/book">
                  {tr('Try a booking')}
                </a>
              )}
            </>
          ) : knock ? (
            <button className="btn primary" onClick={() => move('in')}>
              {tr('Let {0} in', friend.name)}
            </button>
          ) : (
            <button className="btn primary" onClick={() => move('knock')}>
              {tr('Pretend to send the invite')}
            </button>
          )}
        </div>
      </div>
      {stage === 'key' && (
        <NightSheet
          title={tr('Save your way back in')}
          close={() => move('name')}
          foot={
            <button className="btn primary" onClick={() => move('invite')}>
              {tr('Pretend it’s saved')}
            </button>
          }
        >
          {strip}
          <p>
            {tr(
              'There’s no password and no email here. If you lose every device, this private link brings your profile and your squad back.',
            )}
          </p>
          <div className="practice-key">
            <KeyRound />
            <span>
              <b>{tr('Private link for {0}', names.clean)}</b>
              <small>{tr('Hidden, in case somebody’s looking over your shoulder')}</small>
            </span>
          </div>
        </NightSheet>
      )}
    </Door>
  )
}
