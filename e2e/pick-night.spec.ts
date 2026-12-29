import { expect, type Page } from '@playwright/test'
import { it } from './intercepted'
import { picture } from './readability'
import { make } from '../test/host'
import { HOUR, localTime } from '../shared/model'

async function selection(
  page: Page,
  n: number,
  run: (ctx: {
    path: string
    operations: { type: string; mode?: string; cutoff?: number; partner?: string }[]
    locked: () => Promise<string>
  }) => Promise<void>,
) {
  const host = make(':memory:', Math.max(8, n))
  try {
    host.advance(Date.now() - host.rt.now!())
    const { admin, group, members } = await host.squad(n, true)
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          ...localTime(Date.now() + 36 * HOUR),
          venue: 'Harbour Padel',
          court: 'Lime',
          minutes: 90,
          link: '',
        },
        secondCourt: n > 8 ? 'Pink' : undefined,
      })
    ).game!
    for (const c of members) await c.act({ type: 'answer', game, yes: true })
    const operations: { type: string }[] = []
    await page.route('**/api/riot**', async (r) => {
      const req = r.request(),
        url = new URL(req.url())
      if (url.searchParams.has('wait')) {
        await new Promise((ok) => setTimeout(ok, 240))
        return r.fulfill({ json: { unchanged: true } })
      }
      const op = req.method() === 'POST' ? req.postDataJSON() : undefined
      const json = await admin.hit(op, url.search)
      await r.fulfill({ json })
      if (op?.action) operations.push(op.action)
    })
    const path = '/#s/' + group + '/match/' + game
    const locked = async () => {
      await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
      return (await admin.get()).board!.group.games.find((m) => m.id === game)!.records[0].id
    }
    await run({ path, operations, locked })
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    host.db.close()
  }
}
it('Escape dismisses the draw confirmation only, with the original reserve settings intact', async ({
  page,
}) => {
  await selection(page, 5, async ({ path, operations }) => {
    await page.goto(path + '/pick')
    const sheet = page.getByRole('dialog', { name: 'Who sits out?', exact: true })
    await sheet.getByRole('button', { name: 'Random', exact: true }).click()
    await sheet.getByRole('button', { name: 'Draw at random' }).click()
    const question = page.getByRole('dialog', { name: 'Draw it at random?' })
    await expect(question).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(question).toHaveCount(0)
    await expect(sheet).toBeVisible({ timeout: 1400 })
    await expect(sheet.getByRole('button', { name: 'Random', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await sheet.getByRole('button', { name: /If someone drops out/ }).click()
    const rules = page.getByRole('dialog', { name: 'If someone drops out', exact: true })
    await rules.getByRole('radio', { name: /Ask the reserves/ }).click()
    await rules.getByRole('button', { name: 'An hour before' }).click()
    await rules.getByRole('button', { name: 'Keep these' }).click()
    await sheet.getByRole('button', { name: 'Draw at random' }).click()
    await question.getByRole('button', { name: 'Draw it', exact: true }).click()
    await expect
      .poll(() => operations.filter((a) => a.type === 'lock'))
      .toMatchObject([{ mode: 'lottery', cutoff: 60 }])
    await expect(page).toHaveURL(new RegExp('/match/[^/]+$'))
  })
})
it('manual pairs work with two presses, keyboard and dragging, then lock only once', async ({
  page,
}) => {
  await selection(page, 4, async ({ path, operations, locked }) => {
    await locked()
    await page.goto(path + '/pick')
    await page.getByRole('button', { name: 'You pick', exact: true }).click()
    const avatars = page.locator('.swap-court button[data-seat]')
    const list = () =>
      avatars.evaluateAll((els) => els.map((button) => button.getAttribute('data-seat')!))
    const original = await expect.poll(list).toHaveLength(4).then(list)
    const changes = [original[0], original[2], original[1], original[3]]
    await avatars.nth(1).focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowRight')
    await expect(avatars.nth(2)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect.poll(list).toEqual(changes)
    await avatars.nth(1).click()
    await avatars.nth(2).click()
    await expect.poll(list).toEqual(original)
    await avatars.nth(1).dragTo(avatars.nth(2))
    await expect.poll(list).toEqual(changes)
    await page.getByRole('button', { name: 'Lock these pairs', exact: true }).click()
    await expect
      .poll(() => operations.filter((a) => a.type === 'pair'))
      .toMatchObject([{ partner: original[2] }])
    await expect(page).toHaveURL(new RegExp('/match/[^/]+$'))
  })
})

for (const n of [8, 9]) {
  it(
    (n === 8 ? 'Social eight' : 'Two courts') + ' keeps the right number of players at double text',
    async ({ page }) => {
      await selection(page, n, async ({ path, operations }) => {
        await page.goto(path + '/pick')
        await page.locator('dialog.pick-sheet').waitFor()
        await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
        const dialog = page.locator('dialog.pick-sheet')
        if (n === 8) await dialog.getByRole('button', { name: 'Social eight' }).click()
        await expect(dialog.locator('.pick-faces .person-link')).toHaveCount(8)
        const action = dialog.getByRole('button', {
          name: n === 8 ? 'Lock all eight' : 'Fill both courts',
        })
        await action.scrollIntoViewIfNeeded()
        await expect(action).toBeInViewport()
        expect(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(1)
        await action.click()
        await expect
          .poll(() => operations.filter((a) => a.type === 'lock'))
          .toMatchObject([{ mode: n === 8 ? 'mix' : 'rotation' }])
        await expect(page).toHaveURL(new RegExp('/match/[^/]+$'))
      })
    },
  )
}
it('Day and Night both keep the players and team button clear of navigation', async ({ page }) => {
  await selection(page, 4, async ({ path, locked }) => {
    await locked()
    for (const dark of [false, true]) {
      await page.addInitScript((v) => localStorage.setItem('riot:dark', v ? '1' : '0'), dark)
      await page.goto('about:blank')
      await page.goto(path + '/pick')
      const cta = page.locator('.pair-submit button')
      await expect(cta).toBeVisible()
      const test = await cta.evaluate((el) => {
        const style = getComputedStyle(el)
        const r = el.getBoundingClientRect()
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
        const expected = document.createElement('span')
        expected.style.color = 'var(--pr-c-lime)'
        el.appendChild(expected)
        const lime = getComputedStyle(expected).color
        expected.remove()
        const scroll = document.documentElement.scrollWidth - innerWidth
        return { lime: style.backgroundColor === lime, covered: !el.contains(top), scroll }
      })
      expect(test).toEqual({ lime: true, covered: false, scroll: 0 })
    }
  })
})
it('pick history has a link for each signed record, a download and no way to redraw', async ({
  page,
}) => {
  await selection(page, 5, async ({ path, locked, operations }) => {
    const history = path.replace('/match/', '/receipts/')
    await page.goto(history)
    await expect(page.locator('.pick-log h1')).toHaveText('Nothing picked yet.')
    const id = await locked()
    await page.reload()
    const open = page.getByRole('button', { name: 'Just tell me', exact: true })
    const record = page.getByRole('button', { name: 'Record', exact: true })
    await expect(open).toBeVisible()
    await expect(record).toHaveCount(0)
    await picture(page, 'history-concealed')
    await open.click()
    await expect(record).toBeVisible({ timeout: 1500 })
    await expect(page).toHaveURL(history)
    await picture(page, 'history-revealed')
    await record.click()
    await expect(page).toHaveURL(history + '/' + id)
    await expect(page.locator('.pick-sign')).toContainText('Nothing’s been changed since.')
    await expect(page.locator('.pick-facts')).toContainText('Who pressed it')
    await expect(page.locator('.pick-facts')).toContainText('Reserves')
    await expect(page.locator('.pick-entry .pick-run')).toHaveCount(5)
    await page.getByRole('button', { name: 'Watch it back' }).click()
    await expect(page.locator('dialog.stage-draw')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('dialog.stage-draw')).toHaveCount(0)
    await page.goBack()
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download the records' }).click()
    expect((await download).suggestedFilename()).toEqual('pick-records.json')
    expect(operations.filter((a) => ['pair', 'lock'].includes(a.type))).toEqual([])
  })
})

it('a direct record stays open through replay and Back when the viewing marker cannot be saved', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    const save = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('riot.draw.viewed/')) {
        Reflect.set(window, 'deniedMarker', true)
        throw new DOMException('Unavailable', 'QuotaExceededError')
      }
      save.call(this, key, value)
    }
  })
  await selection(page, 5, async ({ path, locked, operations }) => {
    const history = path.replace('/match/', '/receipts/')
    const ticket = history + '/' + (await locked())
    await page.goto(ticket)
    const open = page.getByRole('button', { name: 'Just tell me' })
    const detail = page.locator('.pick-entry')
    const record = page.getByRole('button', { name: 'Record', exact: true })
    await expect(open).toBeVisible()
    await expect(detail).toHaveCount(0)
    await open.click()
    await expect(detail).toBeVisible({ timeout: 1500 })
    await expect(page).toHaveURL(ticket)
    expect(await page.evaluate(() => Reflect.get(window, 'deniedMarker'))).toBe(true)
    await expect(page.locator('.pick-sign')).toContainText('Nothing’s been changed since.')
    await picture(page, 'direct-record')
    await page.locator('.match-topbar').getByRole('button', { name: 'Back' }).click()
    await expect(page).toHaveURL(history)
    await record.click()
    await expect(page).toHaveURL(ticket)
    await page.getByRole('button', { name: 'Watch it back' }).click()
    await expect(page.locator('dialog.stage-draw')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('dialog.stage-draw')).toHaveCount(0)
    await expect(detail).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL(history)
    await expect(record).toBeVisible()
    await picture(page, 'returned-records')
    await page.reload()
    await expect(open).toBeVisible()
    await expect(record).toHaveCount(0)
    expect(operations.filter((a) => ['pair', 'lock'].includes(a.type))).toEqual([])
  })
})

it.describe('Compact record buttons', () => {
  it.use({ locale: 'de-DE', hasTouch: true, isMobile: false })
  it('German pick records wrap both actions at double text on a narrow phone', async ({ page }) => {
    await selection(page, 5, async ({ path, locked }) => {
      await locked()
      await page.setViewportSize({ width: 320, height: 680 })
      await page.addInitScript(() => {
        localStorage.setItem('riot:language', 'de')
        localStorage.setItem('riot:quiet', '1')
        document.addEventListener('DOMContentLoaded', () =>
          document.documentElement.style.setProperty('font-size', '200%', 'important'),
        )
      })
      const history = path.replace('/match/', '/receipts/')
      await page.goto(history)
      const open = page.getByRole('button', { name: 'Sag’s mir gleich', exact: true })
      await expect(open).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('lang', /^de/)
      await expect(page.locator('.pick-line-actions')).toHaveCount(0)
      await open.click()
      await expect(page.locator('.pick-line-actions')).toBeVisible({ timeout: 1500 })
      await expect(page).toHaveURL(history)
      await page.evaluate(async () => {
        document.documentElement.style.setProperty('font-size', '200%', 'important')
        await document.fonts.ready
      })
      await expect(page.locator('.pick-line-actions > div button')).toHaveCount(2)
      await expect(page.locator('.match-topbar')).toContainText('Auswahlverlauf')
      await picture(page, 'record-de-320')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
      const title = page.locator('.match-topbar b')
      const layout = await title.evaluate((el) => {
        const range = document.createRange()
        range.selectNodeContents(el)
        const lines = Array.from(range.getClientRects()).filter((r) => r.width > 0)
        return {
          lines: lines.length,
          font: parseFloat(getComputedStyle(el).fontSize),
          back: el.previousElementSibling!.getBoundingClientRect().width,
        }
      })
      expect(layout.font).toBeGreaterThanOrEqual(32)
      expect(layout.back).toBeGreaterThanOrEqual(44)
      expect.soft(layout.lines).toBe(1)
      for (const action of await page.locator('.pick-line-actions > div button').all()) {
        await action.click({ trial: true })
        await expect(action).toBeInViewport({ ratio: 1 })
      }
      const save = page.getByRole('button', { name: 'Einträge herunterladen', exact: true })
      await save.click({ trial: true })
      await expect(save).toBeInViewport({ ratio: 1 })
      const wordLines = await save.evaluate((button) => {
        const it = document.createTreeWalker(button, NodeFilter.SHOW_TEXT)
        const word = 'herunterladen'
        for (let node = it.nextNode(); node; node = it.nextNode()) {
          const start = node.textContent!.indexOf(word)
          if (start < 0) continue
          const range = document.createRange()
          range.setStart(node, start)
          range.setEnd(node, start + word.length)
          return Array.from(range.getClientRects()).filter((r) => r.width > 0).length
        }
        return 0
      })
      expect.soft(wordLines).toBe(1)
      await picture(page, 'record-actions-de-320')
    })
  })
})
