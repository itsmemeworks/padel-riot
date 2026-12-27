import { type APIRequestContext, expect, request, test, type Page, type Browser } from '@playwright/test'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import type { Reply } from '../shared/protocol'
import { localTime, shift } from '../shared/model'
import type { Action } from '../shared/schema'

// Use isolated cookie jars. Only open the browsers actually needed in the
// scene, even when there are nine people in the squad.
export async function players(browser: Browser, owner: Page, size: number) {
  // Each enrolment counts towards the same per-IP rate limit. Keep that
  // guard live, even for the busiest scenes, with a fresh per-test database.
  const worker = test.info().config.metadata.workerFixture
  const host = fork(
    worker ? 'scripts/riot-fixture.mjs' : 'build/server/node.js',
    worker ? [worker] : ['--dev', '--test'],
    {
      env: { ...process.env, PORT: '0', RIOT_USAGE: 'off' },
      stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
    },
  )
  try {
    const [{ origin, setup }] = (await once(host, 'message', {
      signal: AbortSignal.timeout(worker ? 50000 : 15000),
    })) as [{ origin: string; setup?: string }]
    if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) throw Error('Disposable host required')
    const actors: APIRequestContext[] = [owner.request]
    const opened: Page[] = []
    const send = async (i: number, data: object) => {
      const response = await actors[i].post(origin + '/api/riot', {
        data,
        headers: { origin, 'X-Riot': '1' },
      })
      const r = (await response.json()) as Reply
      expect(response.ok(), r.error).toBe(true)
      return r
    }
    const first = await send(0, {
      op: 'create',
      data: {
        ...(setup ? { setup } : {}),
        name: 'Nine Lobs',
        admin: 'Maya',
        courtName: 'Maya',
        settings: {
          capacity: Math.max(8, size),
          venue: 'Harbour',
          timeZone: 'Europe/London',
          chat: true,
          photos: true,
          history: false,
        },
      },
    })
    const group = first.board!.group.id
    const get = async (i = 0) => {
      const res = await actors[i].get(origin + '/api/riot?group=' + group)
      const r = (await res.json()) as Reply
      expect(res.ok(), r.error).toBe(true)
      return r.board!
    }
    const act = async (i: number, action: Action) =>
      send(i, { op: 'action', group, revision: (await get(i)).revision, action })
    const paths = origin + '/#s/' + group + '/'
    const via = async (i: number, part: string) => {
      const p =
        i === 0
          ? owner
          : await browser.newPage({
              storageState: await actors[i].storageState(),
              reducedMotion: 'reduce',
              locale: 'en-GB',
              timezoneId: 'Europe/London',
              viewport: owner.viewportSize()!,
            })
      if (i !== 0) opened.push(p)
      await p.emulateMedia({ reducedMotion: 'reduce' })
      await p.goto(paths + part)
      return p
    }
    const cleanup = async () => {
      try {
        await Promise.allSettled([
          ...opened.map((p) => p.close()),
          ...actors.slice(1).map((jar) => jar.dispose()),
        ])
      } finally {
        host.kill()
      }
    }
    try {
      const token = (await send(0, { op: 'issue', group, kind: 'invite' })).token!.value
      const roster = [first.board!.me]
      for (let i = 1; i < size; i++) {
        actors.push(await request.newContext())
        await send(i, {
          op: 'join',
          group,
          name: 'Mate ' + i,
          courtName: [
            'Maya',
            'Finn',
            'Jay',
            'Zoe',
            'Ruby',
            'Liv',
            'Max',
            'Ada',
            'Ray',
            'Bea',
            'Noor',
            'Kai',
          ][i],
          token,
        })
        const { pending } = await get()
        await send(0, { op: 'decide', group, id: pending[0].id, accept: true })
        roster.push((await get(i)).me)
      }
      const day = shift(localTime(Date.now(), 'Europe/London').day, 5)
      const booking = {
        day,
        time: '14:00',
        minutes: 90,
        venue: 'Harbour',
        court: 'West',
        timeZone: 'Europe/London',
        link: '',
      }
      const root = worker === 'cloud' ? '/open' : '/'
      const invitation = origin + root + '#join/' + group + '/' + token
      return { get, act, booking, via, cleanup, roster, paths, group, invitation }
    } catch (e) {
      await cleanup()
      throw e
    }
  } catch (e) {
    if (!host.killed) host.kill()
    throw e
  }
}

export const fits = async (p: Page) => {
  await expect
    .poll(() =>
      p.evaluate(
        () => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth,
      ),
    )
    .toBeLessThanOrEqual(1)
}
