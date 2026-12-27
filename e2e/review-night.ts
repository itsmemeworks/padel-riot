import { type Page } from '@playwright/test'
import { make } from '../test/host'
import { HOUR, localTime } from '../shared/model'
import { parseScore } from '../shared/csv'
import type { Reply } from '../shared/protocol'

// A live score round needs to start in the future (so everybody can reply)
// and end in the past. Keep the application clock and the SQLite clock together.
export async function playedNight(
  page: Page,
  size = 4,
  inspect?: (reply: Reply) => void,
  cup = false,
) {
  const h = make(':memory:', Math.max(size, 8))
  const close = async () => {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
  try {
    h.advance(Date.now() - h.rt.now!() - 38 * HOUR)
    const { members, admin, group } = await h.squad(size, true)
    if (cup) await admin.act({ type: 'cup', title: 'Midwinter', format: 'mini' })
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          ...localTime(h.rt.now!() + 36 * HOUR),
          venue: 'Harbour Padel',
          court: '2',
          minutes: 90,
          link: '',
        },
      })
    ).game!
    for (const member of members) await member.act({ type: 'answer', game, yes: true })
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: !cup })
    await admin.act({ type: 'pair', game })
    const read = async () => (await admin.get()).board!.group.games.find((m) => m.id === game)!
    const current = await read()
    const roster = await Promise.all(members.map(async (m) => (await m.get()).board!.me))
    const four = current.slots.map((id) => members[roster.indexOf(id)])
    let visitor = four[0]
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.route('**/api/riot**', async (route) => {
      const req = route.request(),
        url = new URL(req.url())
      if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      const json = await visitor.hit(
        req.method() === 'POST' ? req.postDataJSON() : undefined,
        url.search,
      )
      inspect?.(json)
      await route.fulfill({ json })
    })
    const visit = async (path: string, member = four[0]) => {
      if (member !== visitor) await page.goto('about:blank')
      visitor = member
      await page.goto('/#s/' + group + '/' + path)
    }
    const post = (score = '6-3 6-4') => four[0].act({ type: 'score', game, score: parseScore(score) })
    const approve = async (index: number) =>
      four[index].act({ type: 'approve', game, round: (await read()).review!.at, change: false })
    const finish = async (score?: string) => {
      await post(score)
      for (let i = 1; i < 4; i++) await approve(i)
    }
    return { h, group, game, four, members, roster, read, visit, post, approve, finish, close }
  } catch (error) {
    await close()
    throw error
  }
}
