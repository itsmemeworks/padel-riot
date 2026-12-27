import { expect, test, type Page } from '@playwright/test'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { languages } from '../src/language'
import { fits } from './match-players'

const load = createRequire(import.meta.url)
async function accessible(page: Page) {
  if (!(await page.evaluate(() => !!(window as any).axe)))
    await page.evaluate(readFileSync(load.resolve('axe-core/axe.min.js'), 'utf8'))
  const issues = await page.evaluate(async () => {
    await document.fonts.ready
    const report = await (window as any).axe.run(document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
      },
    })
    return report.violations.flatMap((v: any) =>
      v.nodes.map((n: any) => [v.id, n.target.join(), n.failureSummary]),
    )
  })
  expect(issues).toEqual([])
}
async function onScreen(page: Page, stage: string) {
  await fits(page)
  const clipped = await page
    .locator(
      '.paint-choices button:visible, .find-save button:visible,.find-result:visible,.ask-dates button:visible,.find-mobile-tabs button:visible',
    )
    .evaluateAll((items) =>
      items.filter((el) => el.scrollWidth > el.clientWidth + 2).map((el) => el.textContent),
    )
  expect(clipped, stage).toEqual([])
}

test('a demo poll works in all ten languages, including narrow phones, without touching a real squad', async ({
  page,
}, info) => {
  test.setTimeout(120000)
  const writes: string[] = []
  page.on('request', (r) => {
    if (r.method() !== 'GET') writes.push(new URL(r.url()).pathname)
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 700 })
  for (const [i, code] of Object.keys(languages).entries()) {
    const word = (key: string) => (code === 'en' ? key : load('../src/locales/' + code + '.json')[key])
    await page.goto('/?lang=' + code + '#demo/find')
    await expect(page.locator('h1')).toHaveText(word('Which nights?'))
    await expect(page.locator('.find-cell')).toHaveCount(21)
    if (i % 2 === 1) {
      await page.evaluate(() => localStorage.setItem('riot:dark', '1'))
      await page.reload()
    }
    await page.locator('.ask-presets').last().locator('button').first().click()
    await expect(page.locator('.find-cell[aria-pressed=true]')).toHaveCount(7)
    await onScreen(page, code + ' create')
    if (i <= 1) await accessible(page)
    await page.locator('.find-save button').click()
    await page.getByRole('button', { name: word('Simulate replies') }).click()
    const first = page.locator('.find-result[data-choice]').first()
    await expect(first).toBeVisible()
    await expect(first).toContainText(word('Evening'), { ignoreCase: true })
    await expect(page.locator('.find-results .btn.primary')).toContainText(word('We’ve booked it'))
    await onScreen(page, code + ' results')
    if (i <= 1) await accessible(page)
    await page.evaluate(() => localStorage.clear())
  }
  expect(writes).toEqual([])
})
