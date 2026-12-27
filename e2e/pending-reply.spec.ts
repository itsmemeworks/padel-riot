import { setTimeout as delay } from 'node:timers/promises'
import { expect } from '@playwright/test'
import { it } from './intercepted'
import { players } from './match-players'
import { picture } from './readability'
import { playedNight } from './review-night'
import { HOUR } from '../shared/model'
import { targets } from '../shared/stats'

it('With a seven-second reply, the selected answer shows Sending within one second', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 3)
  try {
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    await s.act(0, { type: 'answer', game, yes: false })
    await page.addInitScript(() => localStorage.setItem('riot:first-yes', '1'))
    let count = 0
    await page.route('**/api/riot**', async (route) => {
      const r = route.request()
      if (r.method() !== 'POST' || r.postDataJSON().action?.type !== 'answer') return route.continue()
      count++
      await delay(7000)
      await route.continue()
    })
    await s.via(0, 'match/' + game)
    const choices = page.locator('.rsvp:visible')
    const yes = choices.locator('button').first(),
      no = choices.locator('button').last()
    await expect(no).toHaveAttribute('aria-pressed', 'true')
    await yes.click()
    await expect.soft(yes).toHaveText('Sending', { timeout: 960 })
    await picture(page, 'sending')
    await expect(yes).toBeDisabled()
    await expect(no).toBeDisabled()
    await expect(yes).toHaveAttribute('aria-pressed', 'false')
    await expect(no).toHaveAttribute('aria-pressed', 'true')
    await expect(yes).toHaveAttribute('aria-pressed', 'true', { timeout: 12500 })
    await expect(yes).toBeEnabled()
    await expect(yes).toHaveText('You’re in')
    await picture(page, 'recorded')
    expect(count).toBe(1)
    expect((await s.get()).group.games.find((x) => x.id === game)?.answers[s.roster[0]]).toBe(true)
  } finally {
    await s.cleanup()
  }
})

it('An earned badge waits through safety, support, pass and sign-out pages', async ({ page }) => {
  const n = await playedNight(page)
  try {
    n.h.advance(38 * HOUR)
    await n.finish()
    const member = n.members[1]
    await member.act({ type: 'revealResult', game: n.game, round: (await n.read()).review!.at })
    const key = 'riot:earned:' + n.group + ':' + n.roster[1]
    const board = (await member.get()).board!
    const seen = targets(board.group, board.me, board.now)
      .filter((badge) => badge.earned && badge.key !== 'played-1')
      .map((badge) => badge.key)
      .join(',')
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [key, seen])
    const hosted = it.info().config.metadata.edition === 'cloud'
    const badge = page.locator('dialog.medal-moment')
    for (const [path, label] of [
      ['squad/report-organiser', 'Please don’t put it in the squad chat.'],
      ['squad/safety/' + n.roster[0], 'Report the organiser'],
      hosted ? ['account/help', 'What do you need?'] : ['account/host', 'Your host runs this one.'],
      ['account/pass', hosted ? 'Your pass' : 'Nothing to pay here.'],
      ['account/sign-out', 'Sign out here?'],
    ]) {
      await n.visit(path, member)
      await expect(page.getByText(label, { exact: false }).first()).toBeVisible()
      // A live squad deliberately keeps polling. Allow the badge effect to
      // render after navigation without waiting for the host to go quiet.
      await page.evaluate(
        () =>
          new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
      )
      await picture(page, 'private-' + path.split('/')[1])
      await expect.soft(badge).toHaveCount(0, { timeout: 300 })
      expect.soft(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(seen)
    }
    await n.visit('home', member)
    await expect(badge).toBeVisible()
    await expect(badge.getByRole('heading')).toContainText('First serve')
    await picture(page, 'earned-after-exit')
    expect(await page.evaluate((k) => localStorage.getItem(k), key)).toContain('played-1')
    await page.keyboard.press('Escape')
    await expect(badge).toHaveCount(0)
    await n.visit('matches', member)
    await expect(badge).toHaveCount(0)
  } finally {
    await n.close()
  }
})
