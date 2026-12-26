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
    await page.getByRole('button', { name: 'Play a pretend Cup' }).click()
    const preview = page.locator('.pretend-season:visible')
    const button = (name: string) => preview.getByRole('button', { name, exact: true })
    await expect(preview.getByText('Pretend', { exact: true })).toBeVisible()
    await expect(preview.locator('tbody tr')).toHaveCount(4)
    await expect(preview.locator('tbody .league-guest')).toHaveCount(2)
    await expect(preview.locator('tbody .person-link')).toHaveCount(2)
    await expect(preview.locator('tbody .admin-mark')).toHaveCount(1)
    await expect(
      page.getByRole('button', { name: /Start a (Mini|Full) Cup|Invite players/ }),
    ).toHaveCount(0)
    await button('Play match 3').click()
    await expect(preview.locator('[data-result=D]')).toHaveCount(4)
    await button('Back one').click()
    await button('Full, 12 matches').click()
    await expect(button('Play match 3')).toBeVisible()
    await button('Skip to the end').click()
    await expect(preview.locator('h1')).toContainText('takes it')
    await expect(preview.locator('tbody .season-p')).toHaveText(Array(4).fill('12'))
    for (const link of [
      preview.locator('.season-lineup-score .person-link').first(),
      preview.locator('tbody .person-link').first(),
      preview.locator('tbody .person-link').filter({ hasText: 'Liv' }),
    ]) {
      await link.click()
      await expect(page).toHaveURL(/\/player\//)
      await expect(page.locator('main h1:visible').first()).toBeVisible()
      await page.getByRole('button', { name: 'Back', exact: true }).first().click()
      await expect(preview.locator('h1')).toContainText('takes it')
    }
    await button('Again').click()
    await expect(button('Play match 1')).toBeVisible()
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
      const start = page.getByRole('button', { name: 'Start a Cup', exact: true })
      if (count < 4) {
        await expect(start).toHaveCount(0)
        await page.getByRole('button', { name: /Invite (one|3) more/ }).click()
        await expect(page).toHaveURL(count === 1 ? /\/first\/send$/ : /\/invite$/)
      } else {
        await start.click()
        await page.getByLabel('Call it something').fill('Club Open')
        await page.locator('.season-people .person-link').first().click()
        await page.getByRole('button', { name: 'Back', exact: true }).first().click()
        await expect(page.getByLabel('Call it something')).toHaveValue('Club Open')
        await page.getByRole('button', { name: 'Start a Mini Cup' }).click()
        expect(s.writes).toEqual([])
        await page.getByRole('button', { name: 'Start it and tell everyone' }).click()
        await expect(page.locator('main')).toContainText('Club Open')
        await expect(page.locator('.pretend-season')).toHaveCount(0)
        await expect(page.locator('.season-board')).toContainText('0 of 4 played')
        await expect(page.locator('.season-board .admin-mark')).toHaveCount(1)
        await expect(page.locator('.season-board tbody tr')).toHaveCount(4)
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
  await page.goto('/#demo/cups/preview')
  const preview = page.locator('.pretend-season')
  await expect(preview).toBeVisible()
  await preview.getByRole('button', { name: /Full, / }).click()
  await preview.getByRole('button', { name: 'Skip to the end' }).click()
  await expect(preview.locator('h1')).toContainText('takes it')
  for (const lang of Object.keys(languages)) {
    await page.locator('.language-control select').first().selectOption(lang)
    await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang + '(-|$)', 'i'))
    const issue = await page.evaluate(async () => {
      await document.fonts.ready
      return [
        ...document.querySelectorAll(
          'html,.demo-bar,.season-flow,.season-lineup-score,.season-board,.season-buttons,.season-foot,.season-results,.season-board .season-who,.season-options',
        ),
      ]
        .filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 2)
        .map((e) => e.className)
    })
    expect(issue, lang).toEqual([])
    await expect(preview.locator('.burst')).toHaveCount(0)
    expect(
      await preview.locator('tbody').evaluate((el) => el.getAnimations({ subtree: true }).length),
    ).toBe(0)
  }
})
