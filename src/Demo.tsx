import { tr } from './language'
import { useEffect, useState, useRef } from 'react'
import { type Board, localTime, active, deviceZone, wallAt, hasFour } from './display.js'
import { simulateReplies, makeDemo, simulateCup, addDecade } from '../shared/demo.js'
import { move } from '../shared/schema.js'
import { change, boardFor } from '../shared/play.js'
import { stash } from './ui.js'
import { goto } from './navigation'
import Club from './Club'
import { showcase } from './edition'
import { PracticeSetup } from './PracticeSetup'
import { practiceGame, type DemoStart } from '../shared/practice'
import { DemoDeck, DemoPass, type Panel } from './DemoDeck'
import type { DemoTool, Run } from './context'
const roomKey = 'demo-v1'
const demoLoad = () => {
  try {
    const stored = JSON.parse(stash(roomKey) || 'null')
    if (
      stored &&
      stored.board.group.id === 'sample' &&
      stored.day === localTime(Date.now(), stored.board.group.settings.timeZone).day
    )
      return stored.board as Board
  } catch {}
  return makeDemo(Date.now(), 8, deviceZone())
}
export function Demo({ path }: { path: string }) {
  const [board, setBoard] = useState(demoLoad),
    [now, setNow] = useState(Date.now)
  const [generation, reset] = useState(0)
  const [panel, show] = useState<Panel>()
  useEffect(() => {
    show(undefined)
  }, [path])
  const b = useRef(board)
  const [resetUndo, keep] = useState<import('./context').ClubProps['resetUndo']>()
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(id)
  }, [])
  const save = (next: Board) => {
    keep(undefined)
    b.current = next
    setBoard(next)
    setNow(Date.now())
    stash(
      roomKey,
      JSON.stringify({ day: localTime(Date.now(), next.group.settings.timeZone).day, board: next }),
    )
  }
  const sample = (kind: DemoStart) => {
    const next = structuredClone(b.current)
    const activity = practiceGame(next.group, next.me, kind, Date.now())
    if (!activity.saved) {
      next.revision++
      save(next)
    }
    return activity
  }
  const run: Run = async (body) => {
    if (body.op !== 'action') throw new Error(tr('This action needs a live squad.'))
    const action = move.safeParse(body.action)
    if (!action.success) throw new Error(tr('Check the fields and try again.'))
    const next = structuredClone(b.current)
    const result = change(next.group, next.me, action.data)
    next.revision++
    save(next)
    return {
      game: result.game,
      ...(action.data.type === 'ask' ? { board: next } : {}),
      windowId: result.windowId,
      drawId: result.draw?.id,
      importBatch: result.importBatch,
    }
  }
  const demo: DemoTool = (cmd, id) => {
    const next = structuredClone(b.current),
      g = next.group
    if (cmd === 'switch') {
      if (g.players.some((p) => p.id === id && !p.retired)) next.me = id!
    }
    if (cmd === 'reset') {
      const fresh = makeDemo(Date.now(), Number(id) || 8, deviceZone())
      if (active(fresh.group).some((p) => p.id === next.me)) fresh.me = next.me
      // The sample matches have changed. No one earned a badge for resizing the demo.
      const badges = fresh.group.players.map((player) => {
        const key = 'earned:sample:' + player.id
        const earned = stash(key)
        stash(key, null)
        return { key, earned }
      })
      reset((n) => n + 1)
      save(fresh)
      // Local only, and only until the next write to this demo.
      keep({
        discard: () => keep(undefined),
        restore: () => {
          if (b.current !== fresh) return
          for (const { key, earned } of badges) stash(key, earned)
          reset((n) => n + 1)
          save(next)
          goto('demo/home')
        },
      })
      goto('demo')
      return
    }
    if (cmd === 'replies' && id) simulateReplies(g, next.me, id, Date.now())
    if (cmd === 'decade') addDecade(g)
    if (cmd === 'cup' || cmd === 'round') simulateCup(g, Date.now(), cmd === 'cup')
    const m = g.games.find((m) => m.id === id)
    if (m && cmd === 'approve' && m.review && !m.review.acceptedAt) {
      for (const p of m.slots)
        if (!m.review.acceptedAt)
          change(g, p, {
            type: 'approve',
            game: m.id,
            round: m.review.change?.at || m.review.at,
            change: !!m.review.change,
          })
    }
    if (cmd === 'play') {
      // A deep link to an early score must not assign an empty player ID.
      if (!m || m.cancelled || m.score || !m.paired || !hasFour(m)) return
      const starts = Math.floor(Date.now() / 60000) * 60000 - 60000
      Object.assign(m, { later: false }, wallAt(starts, m.timeZone), { starts })
      next.me = m.slots[0]
    }
    if (m && cmd === 'rsvp') {
      for (const p of active(g))
        if (m.answers[p.id] === undefined) change(g, p.id, { type: 'answer', game: m.id, yes: true })
    }
    next.revision++
    save(next)
  }
  if (!showcase && path === 'setup') return <PracticeSetup />
  const view = { ...board, group: boardFor(board.group, board.me, now), now }
  return (
    <Club
      resetUndo={resetUndo}
      key={generation}
      board={view}
      path={path === 'home' ? '' : path || 'look'}
      demoBar={<DemoPass panel={panel} show={show} close={() => show(undefined)} />}
      demoIntro={<DemoDeck sample={sample} options={() => show('change')} />}
      run={run}
      demo={demo}
      status="demo"
    />
  )
}
