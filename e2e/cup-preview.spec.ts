import { it } from './intercepted'
import { test, expect, type Page } from '@playwright/test'
import { make } from '../test/host'
import { languages } from '../src/language'

async function localSquad(page: Page, size: number, viewer: number) {
  const h = make()
  h.advance(Date.now() - h.rt.now!())
  const { admin, members, group } = await h.squad(size)
  const actor = members[viewer]
  const snapshot = async () => {
    const { board } = await admin.get()
    const { games, cups, notices, players } = board!.group
    return { games, cups, notices, players, revision: board!.revision }
  }
  const initial = await snapshot()
  const writes: string[] = []
  await page.route('**/api/riot**', async (route) => {
    const req = route.request(),
      url = new URL(req.url())
    if (req.method() === 'POST') writes.push(req.postDataJSON().op)
    if (
      url.searchParams.has('wait') &&
      Number(url.searchParams.get('rev')) === (await h.rt.store.revision(group))
    )
      return route.fulfill({ json: { unchanged: true } })
    await route.fulfill({
      json: await actor.hit(req.method() === 'POST' ? req.postDataJSON() : undefined, url.search),
    })
  })
  const home = '/#s/' + group
  return {
    home,
    initial,
    snapshot,
    admin,
    writes,
    async close() {
      await page.goto('about:blank')
      await page.unrouteAll({ behavior: 'wait' })
      h.db.close()
    },
  }
}

it('a member in a two-player squad can follow a Cup and inspect the organiser without saving results', async ({
  page,
}) => {
  const s = await localSquad(page, 2, 1)
  try {
    await page.goto(s.home + '/cups')
    const preview = page.locator('.cup-preview:visible')
    const owner = page.locator('.cup-official:visible')
    await expect(owner).toContainText('2 more players needed')
    await expect(owner.locator('.admin-mark')).toBeVisible()
    await expect(owner.locator('.person-link')).toContainText('Liv')
    await expect(preview.locator('tbody tr')).toHaveCount(4)
    await expect(preview.locator('tbody .cup-space')).toHaveCount(2)
    await expect(preview.locator('tbody .person-link')).toHaveCount(2)
    await expect(preview.locator('tbody .admin-mark')).toHaveCount(1)
    await expect(page.getByRole('button', { name: /Start (Mini|Full) Cup|Invite players/ })).toHaveCount(
      0,
    )
    await preview.getByRole('button', { name: 'Next match' }).click()
    await expect(preview).toContainText('Match 3 of 4')
    await expect(preview.locator('td small')).toHaveText(['+1', '+1', '+1', '+1'])
    await preview.getByRole('button', { name: 'Previous' }).click()
    await preview.getByRole('button', { name: 'Full Cup' }).click()
    await expect(preview).toContainText('Match 2 of 12')
    await preview.getByRole('button', { name: 'Final table' }).click()
    await expect(preview.locator('.cup-celebration')).toContainText('wins the Cup!')
    await expect(preview.locator('tbody td:nth-child(3)')).toHaveText(Array(4).fill('12'))
    for (const link of [
      owner.locator('.person-link'),
      preview.locator('.cup-score .person-link').first(),
      preview.locator('tbody .person-link').first(),
      preview.locator('.cup-celebration .person-link'),
    ]) {
      await link.click()
      await expect(page).toHaveURL(/\/player\//)
      await expect(page.locator('.player-title')).toBeVisible()
      await page.getByRole('button', { name: 'Back', exact: true }).click()
      await expect(preview).toContainText('Match 12 of 12')
    }
    await preview.getByRole('button', { name: 'Replay' }).click()
    await expect(preview).toContainText('Match 1 of 12')
    await expect(page.locator('button button')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    )
    expect(s.writes).toEqual([])
    expect(await s.snapshot()).toEqual(s.initial)
  } finally {
    await s.close()
  }
})

it('an organiser gets the right next action before and after four players join', async ({ page }) => {
  for (const count of [1, 3, 4]) {
    const s = await localSquad(page, count, 0)
    try {
      await page.goto(s.home + '/cups')
      const official = page.locator('.cup-official:visible')
      await expect(official).toContainText('Squad admin · You')
      const start = page.getByRole('button', { name: 'Start Mini Cup' })
      if (count < 4) {
        await expect(start).toHaveCount(0)
        await expect(official).toContainText(
          count === 1 ? '3 more players needed' : '1 more player needed',
        )
        await official.getByRole('button', { name: 'Invite players' }).click()
        await expect(page).toHaveURL(/\/invite$/)
      } else {
        await page.getByLabel('Cup name').fill('Club Open')
        await page.locator('.cup-preview .seg button').last().click()
        await page.locator('.cup-preview tbody .person-link').first().click()
        await page.getByRole('button', { name: 'Back', exact: true }).click()
        await expect(page.getByLabel('Cup name')).toHaveValue('Club Open')
        await expect(start).toBeEnabled()
        expect(s.writes).toEqual([])
        await start.click()
        await expect(page.locator('.cup-banner')).toContainText('Club Open')
        await expect(page.locator('.cup-preview')).toHaveCount(0)
        await expect(page.locator('.cup-banner')).toContainText('0 of 4 matches')
        await expect(official.locator('.admin-mark')).toHaveCount(1)
        await expect(page.locator('.cup-board .admin-mark')).toHaveCount(1)
        await expect(page.locator('.cup-page button.rank-row')).toHaveCount(4)
        expect((await s.snapshot()).cups).toHaveLength(1)
      }
    } finally {
      await s.close()
    }
  }
})

test('the demo Cup fits small phones in every language and respects reduced motion', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/cups')
  const preview = page.locator('.cup-preview')
  await expect(preview).toBeVisible()
  await preview.getByRole('button', { name: 'Full Cup', exact: true }).click()
  await preview.getByRole('button', { name: 'Final table' }).click()
  await expect(preview.locator('.cup-celebration')).toBeVisible()
  for (const lang of Object.keys(languages)) {
    await page.locator('.language-control select').first().selectOption(lang)
    await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang + '(-|$)', 'i'))
    const issue = await page.evaluate(async () => {
      await document.fonts.ready
      return [
        ...document.querySelectorAll(
          'html,.demo-bar,.cup-preview,.cup-actions,.cup-preview-head,.cup-official,.cup-score,.cup-chart,.cup-page .card button',
        ),
      ]
        .filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 2)
        .map((e) => e.className)
    })
    expect(issue, lang).toEqual([])
    await expect(page.locator('.cup-preview .burst')).toHaveCount(0)
  }
})
