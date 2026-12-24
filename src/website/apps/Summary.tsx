// Home after the match: the score, what it changed and telling the group.
import { Share } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { tr } from '../../language'
import { foursome } from '../court'
import { label, rate } from '../league'
import { useLook, usePhone, useScene, useShot } from './context'
import { pairRecord, scoreLine } from './evening'
import { paintScore } from './HomeScreens'
import { Card, Sheet, Shout } from './pieces'
import { nth, points, resultLines } from './words'

export function Summary() {
  const { evening, send, full } = usePhone()
  const { numbers } = evening
  const done = evening.done!
  const [us, them] = evening.teams!
  const { court } = useScene('summary', (world, timers) => {
    world.stand(foursome(us, them))
    paintScore(world, done.sets.at(-1)!)
    // Finn's phone is out of sight in the full-screen app, but not his opinion.
    const asked = evening.notes.some((n) => n.news.kind === 'score' && !n.news.answered)
    if (full && asked) timers.after(1600, () => send({ type: 'answer', right: false }))
  })
  useLook(done.won ? 'day' : 'sunset')
  useShot({ w: 26 })
  const together = pairRecord(evening, us)
  const change = rate(numbers.record.maya) - rate(done.before.record.maya)
  const [mine, theirs] = numbers.against[done.rival]
  const lines = resultLines(evening).slice(0, evening.said)
  const latest = lines.length > 1 ? lines.at(-1)!.by : null
  useEffect(() => {
    if (latest) court.jump(latest, 11)
  }, [court, latest])
  return (
    <>
      <Shout
        title={evening.told ? tr('Sent') : done.won ? tr('You took it') : tr('They took it')}
        sub={evening.told ? tr('Let the complaints begin.') : scoreLine(done.sets)}
      />
      <Sheet>
        {evening.told ? (
          <div className="rw-m-result-chat" aria-live="polite">
            {lines.map(({ by, text, args }, i) => (
              <p key={i} className={i ? '' : 'me'}>
                {i > 0 && <b>{label(by)}</b>}
                {tr(text, ...args)}
              </p>
            ))}
          </div>
        ) : (
          <Card title={tr('What it changed')}>
            <dl className="rw-m-changes">
              <Change name={tr('Your win rate')} good={change >= 0}>
                {points(change, true)}
              </Change>
              <Change name={tr('You and {0}', label(us[1]))} good>
                {tr('{0} of {1}', ...together)}
              </Change>
              <Change name={tr('You v {0}', label(done.rival))} good={mine >= theirs}>
                {mine}–{theirs}
              </Change>
              <Change name={tr('Your rank')} good={done.rank <= done.rankBefore}>
                {nth(done.rank)}
              </Change>
            </dl>
          </Card>
        )}
        <div className="rw-acts">
          <button
            type="button"
            className="rw-btn"
            onClick={() => send({ type: evening.told ? 'again' : 'tell' })}
          >
            {!evening.told && <Share size={20} aria-hidden="true" />}
            {evening.told ? tr('Same time Thursday') : tr('Tell the group')}
          </button>
          {!evening.told && (
            <button type="button" className="rw-btn soft" onClick={() => send({ type: 'again' })}>
              {tr('Again')}
            </button>
          )}
        </div>
      </Sheet>
    </>
  )
}
function Change({ name, good, children }: { name: string; good: boolean; children: ReactNode }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd className={good ? '' : 'bad'}>{children}</dd>
    </div>
  )
}
