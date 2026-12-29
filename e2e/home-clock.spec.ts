import { expect } from '@playwright/test'
import { it } from './intercepted'
import { playerColours } from '../shared/avatars'
import { HOUR, localTime, name } from '../shared/model'
import { playedNight } from './review-night'
import { picture } from './readability'

it('Home names only the remaining voters after agreement', async ({ page }) => {
  const n = await playedNight(page)
  try {
    n.h.advance(38 * HOUR)
    await n.post()
    const group = (await n.four[0].get()).board!.group
    const m = await n.read()
    await n.visit('', n.four[1])
    const agree = page.getByRole('button', { name: 'That’s right', exact: true })
    await expect(agree).toBeVisible()
    await picture(page, 'before-vote')
    await agree.click()
    await expect(agree).toHaveCount(0)
    await picture(page, 'after-vote')
    const waiting = page.locator('h1.night-shout')
    await expect
      .soft(waiting)
      .toHaveText('Waiting for ' + name(group, m.slots[2]) + ' and ' + name(group, m.slots[3]))
    await n.approve(2)
    await page.reload()
    await expect(page.locator('.night-hook')).toBeVisible()
    await picture(page, 'one-left')
    await expect(waiting).toHaveText('Waiting for ' + name(group, m.slots[3]))
  } finally {
    await n.close()
  }
})

it('Home and Match show the fixture-zone finish time while play is underway', async ({ page }) => {
  const n = await playedNight(page)
  try {
    const game = await n.read()
    const end = game.starts + 60000 * game.minutes
    const until = 'Until ' + localTime(end, game.timeZone).time
    n.h.advance(game.starts + 10000 - n.h.rt.now!())
    await page.clock.setFixedTime(new Date(n.h.rt.now!()))
    const match = 'match/' + n.game
    for (const route of [match, '']) {
      await n.visit(route)
      const add = page.getByRole('button', { name: 'Add the score', exact: true }).first()
      await expect(add).toBeVisible()
      await picture(page, route ? 'match-on-court' : 'home-on-court')
      await expect.soft(page.locator('h1.night-title')).toHaveText('On court. Phones away.')
      await expect.soft(page.locator('body')).toContainText(until)
      if (!route) {
        await add.click()
        await expect.soft(page).toHaveURL(/\/score$/)
      }
    }
    n.h.advance(end + 1000 - n.h.rt.now!())
    await page.clock.setFixedTime(new Date(n.h.rt.now!()))
    await page.reload()
    await n.visit('')
    await expect(page.getByText('So, who won?', { exact: true })).toBeVisible()
    await picture(page, 'home-after-play')
  } finally {
    await n.close()
  }
})

it('Day match headers keep their racket visible and matching initials retain a dark edge', async ({
  page,
}) => {
  const n = await playedNight(page)
  try {
    const game = await n.read()
    n.h.advance(game.starts + 15000 - n.h.rt.now!())
    await page.clock.setFixedTime(new Date(n.h.rt.now!()))
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ colorScheme: 'light' })
    await n.visit('', n.members[0])
    const root = page.locator('.app.club')
    const logo = page.locator('.squad-racket').first()
    const badge = page.locator('.account-btn .avatar')
    await expect(root).toHaveAttribute('data-moment', 'court')
    await expect(logo).toBeVisible()
    await expect(badge).toBeVisible()
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      await expect
        .poll(() => root.evaluate((el) => el.classList.contains('day')))
        .toBe(colorScheme === 'light')
      await picture(page, 'court-header-' + colorScheme)
      const failures = await logo.evaluate((el, day) => {
        const app = el.closest<HTMLElement>('.app')!
        const stage = app.dataset.moment!
        const missed: string[] = []
        for (const kind of [
          'find',
          'replies',
          'five',
          'teams',
          'court',
          'draw',
          'agree',
          'loss',
          'work',
        ]) {
          app.dataset.moment = kind
          const dark = !day || kind === 'court' || kind === 'draw'
          if (
            !getComputedStyle(el).backgroundImage.includes(
              dark ? 'racket-on-dark.svg' : 'racket-on-light.svg',
            )
          )
            missed.push(kind)
        }
        app.dataset.moment = stage
        return missed
      }, colorScheme === 'light')
      expect.soft(failures).toEqual([])
      const missing = await badge.evaluate((el, colours) => {
        const resolve = document.createElement('span')
        resolve.style.color = 'var(--pr-c-night)'
        el.appendChild(resolve)
        const ring = getComputedStyle(resolve).color
        resolve.remove()
        const old = el.getAttribute('style')
        const host = el.parentElement!
        const fill = host.style.backgroundColor
        const missed: number[] = []
        for (const value of colours) {
          const colour = '#' + value.toString(16).padStart(6, '0')
          host.style.backgroundColor = colour
          const node = el as HTMLElement
          node.style.backgroundColor = colour
          node.style.setProperty('--person', colour)
          const shadow = getComputedStyle(node).boxShadow
          if (!shadow.includes(ring) || !shadow.includes('2px')) missed.push(value)
        }
        if (old !== null) el.setAttribute('style', old)
        host.style.backgroundColor = fill
        return missed
      }, playerColours)
      expect.soft(missing).toEqual([])
      await root.evaluate((el) => {
        ;(el as HTMLElement).dataset.moment = 'agree'
      })
      await picture(page, 'lime-header-' + colorScheme)
      await root.evaluate((el) => {
        ;(el as HTMLElement).dataset.moment = 'court'
      })
    }
  } finally {
    await n.close()
  }
})
