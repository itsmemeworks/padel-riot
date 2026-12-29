import { test, expect, type Page } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { localTime, name } from '../shared/model'
import { yearCalls } from '../test/season-calls'
import { highlights } from '../shared/highlights'
import { fits, players } from './match-players'
import { picture } from './readability'

const story = (page: Page) => page.locator('dialog.wrap-show')
const key = (page: Page, name: string) => story(page).getByRole('button', { name, exact: true })
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

test('a personal year, a club year and a month all follow the confirmed chapter book', async ({
  page,
}) => {
  const { group, me, now } = makeDemo()
  const year = group.games.find((m) => m.score)!.day.slice(0, 4)
  await page.goto('/#demo/wrapped')
  const play = page.locator('.play-year')
  const menu = page.locator('.wrap-year select')
  if (await menu.count()) await menu.selectOption(year)
  for (const who of [me, undefined]) {
    if (!who) await page.locator('.wrap-choice button').last().click()
    const expected = highlights(group, year, who, now)
    await play.click()
    const dlg = story(page)
    await expect(dlg).toBeVisible()
    await expect(key(page, 'Pause')).toHaveCount(0)
    for (const f of expected) {
      await expect(dlg.locator('[data-chapter]')).toHaveAttribute('data-chapter', f.title)
      await expect(dlg.locator('[data-chapter]')).toHaveAttribute('data-figure', f.figure)
      await expect(dlg.locator('.wrap-graphic')).toBeVisible()
      const dims = await dlg.locator('.wrap-total').evaluate((n) => [n.scrollWidth, n.clientWidth])
      expect(dims[0]).toBeLessThanOrEqual(dims[1] + 1)
      await fits(page)
      await page.keyboard.press('ArrowRight')
    }
    await expect(dlg.locator('.wrap-facts button')).toHaveCount(expected.length)
    await dlg.locator('.wrap-facts button').nth(1).click()
    await expect(dlg.locator('[data-chapter]')).toHaveAttribute('data-chapter', expected[1].title)
    await page.keyboard.press('ArrowLeft')
    await expect(dlg.locator('[data-chapter]')).toHaveAttribute('data-chapter', expected[0].title)
    await key(page, 'Close').click()
    await expect(dlg).toHaveCount(0)
  }
  const month = page.locator('.wrap-month[data-playable=true]').first()
  const period = await month.getAttribute('data-period')
  await month.click()
  const expected = highlights(group, period!, undefined, now)
  await expect(story(page).locator('[data-chapter]')).toHaveAttribute('data-figure', expected[0].figure)
  await page.keyboard.press('Escape')
  await expect(month).toBeFocused()
})
test('automatic playback holds, pauses for share and resumes on the same frame. No real names or photos cross the privacy switches', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#demo/wrapped')
  await page.locator('.wrap-choice button').last().click()
  await page.locator('.play-year').click()
  const dlg = story(page),
    frame = dlg.locator('[data-chapter]')
  await expect(key(page, 'Pause')).toBeVisible()
  await page.waitForTimeout(420)
  await expect(frame).toHaveAttribute('data-chapter', 'Squad matches')
  const advance = await dlg
    .locator('.wrap-progress span')
    .first()
    .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)
  expect(advance).toBeGreaterThan(0)
  expect(advance).toBeLessThan(0.55)
  await page.keyboard.press('Space')
  await expect(key(page, 'Play')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(frame).toHaveAttribute('data-chapter', 'Most wins')
  const last = await frame.getAttribute('data-chapter')
  await key(page, 'Share').click()
  const sheet = page.locator('.wrap-proof')
  await expect(sheet.locator('.wrap-options [aria-pressed=true]')).toHaveCount(1)
  const alt = sheet.locator('.q-print img')
  await expect(alt).toHaveAttribute('alt', /Jay/)
  await sheet.getByRole('switch', { name: /Names/ }).click()
  await expect(alt).not.toHaveAttribute('alt', /Jay|Thursday Club/)
  await expect(alt).toHaveAttribute('alt', /Player [1-8]/)
  await expect(sheet.getByRole('switch', { name: /Faces/ })).toHaveAttribute('aria-checked', 'false')
  await sheet.locator('.wrap-options button').first().click()
  await expect(alt).toHaveAttribute('alt', /96 matches/)
  await expect(alt).not.toHaveAttribute('alt', /Maya|Jay|Max|Thursday Club/)
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await expect(frame).toHaveAttribute('data-chapter', last!)
  await expect(key(page, 'Play')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dlg).toHaveCount(0)
})
test('no pretend score, cold percentages, play or export on a first year with no results', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 1)
  try {
    await s.via(0, 'wrapped')
    await expect(page.locator('.wrap-empty')).toBeVisible()
    await expect(page.locator('.play-year')).toHaveCount(0)
    await expect(page.locator('.wrap-empty')).not.toContainText('%')
    await expect(page.locator('.wrap-fan')).toHaveCount(0)
    await expect(page.locator('.screen-tools button')).toHaveCount(0)
    await fits(page)
  } finally {
    await s.cleanup()
  }
})
test('in reduced motion a full frame stays up for reading and a keyboard can step through without a timer', async ({
  page,
}) => {
  await page.goto('/#demo/wrapped')
  await page.locator('.play-year').click()
  const dlg = story(page)
  const frame = dlg.locator('[data-chapter]')
  await expect(frame).toHaveAttribute('data-chapter', 'Your matches')
  await expect(key(page, 'Next')).toBeVisible()
  await page.waitForTimeout(4800)
  await expect(frame).toHaveAttribute('data-chapter', 'Your matches')
  await key(page, 'Next').click()
  await expect(frame).toHaveAttribute('data-chapter', 'Win rate')
  await page.keyboard.press('Escape')
  await expect(page.locator('.play-year')).toBeFocused()
})

test('the finished Wrapped picture holds under a circular colour change', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#demo/wrapped')
  await page.locator('.play-year').click()
  const dlg = story(page)
  await expect(key(page, 'Pause')).toBeVisible()
  const playback = await dlg.evaluate(async (node) => {
    const scene = () => node.querySelector<HTMLElement>(':scope > .wrap-scene')!
    const frame = () => scene().querySelector<HTMLElement>('[data-frame]')!
    const original = frame().dataset.frame
    const start = performance.now()
    const tick = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    const samples: Array<{ at: number; balls: number }> = []
    const masks = new Set<string>(),
      colours = new Set<string>()
    let before = 0,
      after = 0,
      lastUncovered = 0,
      duration = 0
    function filled(root: Element) {
      const canvas = root.querySelector('canvas')!
      if (!canvas) return 0
      const stamp = document.createElement('canvas')
      stamp.width = 84
      stamp.height = 60
      const ctx = stamp.getContext('2d')!
      ctx.drawImage(canvas, 0, 0, 84, 60)
      const area = ctx.getImageData(0, 0, 84, 60).data
      let count = 0
      for (let i = 3; i < area.length; i += 4) if (area[i] > 120) count++
      return count
    }
    while (frame().dataset.frame === original && performance.now() - start < 6500) {
      const elapsed = performance.now() - start
      if (elapsed >= 1400 && elapsed - (samples.at(-1)?.at ?? 0) >= 80) {
        samples.push({ at: Math.round(elapsed), balls: filled(scene()) })
      }
      await tick()
    }
    const changed = performance.now()
    while (performance.now() - changed < 1000) {
      const css = getComputedStyle(scene())
      colours.add(getComputedStyle(node).backgroundColor)
      if (css.clipPath.startsWith('circle(')) {
        masks.add(css.clipPath)
        const layer = node.querySelector('[aria-hidden=true].wrap-previous')
        if (layer) {
          const value = filled(layer)
          before ||= value
          after = value
        }
        const animation = scene()
          .getAnimations()
          .find((a) => 'animationName' in a && a.animationName === 'wrap-splash')
        duration = Number(animation?.effect?.getTiming().duration)
        // A long animation can still finish covering the screen in its first few frames.
        // Check the actual clipped area before the previous chapter is removed.
        const sceneBox = scene().getBoundingClientRect()
        const exposed = [sceneBox.left + 3, sceneBox.right - 3].some((x) =>
          [sceneBox.top + 3, sceneBox.bottom - 3].some(
            (y) => !scene().contains(document.elementFromPoint(x, y)),
          ),
        )
        if (exposed) lastUncovered = Number(animation?.currentTime)
      }
      await tick()
    }
    return {
      samples,
      original,
      changed: frame().dataset.frame,
      transitionColours: [...colours],
      masks: masks.size,
      lastUncovered,
      before,
      after,
      duration,
    }
  })
  console.log('Wrapped transition', JSON.stringify(playback))
  expect(playback.changed).not.toBe(playback.original)
  const areas = playback.samples.map((sample) => sample.balls)
  expect.soft(Math.min(...areas)).toBeGreaterThan(100)
  expect.soft(Math.max(...areas) - Math.min(...areas)).toBeLessThanOrEqual(2)
  expect.soft(playback.transitionColours).toHaveLength(1)
  expect.soft(playback.masks).toBeGreaterThan(2)
  expect.soft(playback.duration).toBe(650)
  expect.soft(playback.lastUncovered).toBeGreaterThan(520)
  expect.soft(playback.before).toBe(areas[0])
  expect.soft(playback.after).toBe(playback.before)
  await expect(dlg.locator('.wrap-previous canvas')).toHaveCount(0)
  await key(page, 'Pause').click()
  await page.keyboard.press('ArrowRight')
  await expect(key(page, 'Play')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dlg).toHaveCount(0)
})

test('Wrapped skips a scoreless squad and shows shared predictions without borrowing a call count', async ({
  page,
}) => {
  // Compare the alias numbers painted on the exported picture with its spoken description.
  await page.addInitScript(() => {
    const pen = CanvasRenderingContext2D.prototype
    const paint = pen.fillText
    const labels = new WeakMap<HTMLCanvasElement, string[]>()
    pen.fillText = function (text, x, y, width) {
      if (this.canvas.width === 1080 && x === 0 && this.textAlign === 'center' && /^\d+$/.test(text)) {
        const row = labels.get(this.canvas) ?? []
        row.push(text)
        labels.set(this.canvas, row)
        document.documentElement.dataset.credit = row.join(',')
      }
      return paint.call(this, text, x, y, width)
    }
  })
  for (const tied of [false, true]) {
    const now = Date.now()
    const board = yearCalls(now, tied)
    const g = board.group
    const year = g.games[0].day.slice(0, 4)
    const seed = await page.addInitScript(
      (data) => localStorage.setItem('riot:demo-v1', data),
      JSON.stringify({ board, day: localTime(now, g.settings.timeZone).day }),
    )
    await page.goto('/#demo/wrapped')
    const menu = page.locator('.wrap-year select')
    if (await menu.count()) await menu.selectOption(year)
    await page.locator('.wrap-choice button').last().click()
    await page.locator('.play-year').click()
    const dlg = story(page)
    const frame = dlg.locator('[data-chapter]')
    await expect(frame).toHaveAttribute('data-chapter', 'Squad matches')
    await expect(frame).toHaveAttribute('data-figure', '6')
    const seen = []
    for (let i = 0; i < 18 && (await frame.count()); i++) {
      const title = await frame.getAttribute('data-chapter')
      if (title === 'Prediction points') {
        seen.push(await frame.getAttribute('data-figure'))
        expect(tied, 'a miss does not make a prediction winner').toBe(true)
        await expect(frame.locator('p')).toHaveText('3 shared the lead.')
        await expect(frame.locator('h2')).not.toContainText('knew')
        await expect(frame.locator('canvas.wrap-graphic')).toBeVisible()
        await picture(page, 'prediction-story')
        await key(page, 'Share').click()
        const sheet = page.locator('.wrap-proof')
        const poster = sheet.locator('.q-print img')
        await expect(poster).toHaveAttribute('alt', /3 shared the lead\./)
        await expect(poster).not.toHaveAttribute('alt', /right from|knew/)
        const winners = ['p1', 'p2', 'p4'].map((id) => new RegExp(name(g, id)))
        for (const who of winners) await expect(poster).toHaveAttribute('alt', who)
        await poster.evaluate((img: HTMLImageElement) => img.decode())
        await picture(page, 'prediction-story-named')
        await sheet.locator('.wrap-options button').first().click()
        for (const who of winners) await expect(poster).toHaveAttribute('alt', who)
        await poster.evaluate((img: HTMLImageElement) => img.decode())
        await picture(page, 'prediction-summary-named')
        await sheet.getByRole('switch', { name: /Names/ }).click()
        await expect(poster).toHaveAttribute('alt', /Player [1-6]/)
        for (const who of winners) await expect(poster).not.toHaveAttribute('alt', who)
        await expect(poster).toHaveAttribute('alt', /That was \d{4}\./)
        await poster.evaluate((img: HTMLImageElement) => img.decode())
        await picture(page, 'prediction-summary-numbers')
        const chapter = sheet.locator('.wrap-options button').filter({ hasText: '15 prediction points' })
        await chapter.click()
        await expect(chapter).toHaveAttribute('aria-pressed', 'true')
        await expect(poster).toHaveAttribute('alt', /3 shared the lead\./)
        for (const who of winners) await expect(poster).not.toHaveAttribute('alt', who)
        const spoken = await poster.getAttribute('alt')
        const ids = Array.from(spoken!.matchAll(/Player (\d+)/g), (m) => m[1])
        expect(new Set(ids).size).toBe(3)
        await expect(page.locator('html')).toHaveAttribute('data-credit', ids.join(','))
        await poster.evaluate((img: HTMLImageElement) => img.decode())
        await picture(page, 'prediction-story-numbers')
        await page.keyboard.press('Escape')
        await expect(sheet).toHaveCount(0)
      }
      await page.keyboard.press('ArrowRight')
    }
    await expect(dlg.locator('.wrap-facts')).toBeVisible()
    expect(seen).toEqual(tied ? ['15'] : [])
    await key(page, 'Close').click()
    await seed.dispose()
    await page.goto('about:blank')
  }
})

test('restoring motion leaves the finished chapter in place until the next one', async ({ page }) => {
  await page.goto('/?lang=en#demo/wrapped')
  await page.locator('.play-year').click()
  const frame = story(page).locator(':scope > .wrap-scene [data-chapter]')
  const count = frame.locator('.wrap-total')
  await expect(frame).toHaveAttribute('data-chapter', 'Your matches')
  await expect(count).toHaveText(/\d+/)
  const finished = await count.innerText()
  await count.evaluate((el) => {
    const before = el.textContent
    new MutationObserver(() => {
      if (el.textContent !== before) el.dataset.rewound = 'true'
    }).observe(el, { childList: true, subtree: true, characterData: true })
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(key(page, 'Pause')).toBeVisible()
  await key(page, 'Pause').click()
  await expect(key(page, 'Play')).toBeVisible()
  expect(await count.getAttribute('data-rewound'), 'keep the number the player just read').toBeNull()
  await expect(count).toHaveText(finished)
  const names = await frame
    .locator('.wrap-item')
    .evaluate((el) => el.getAnimations().map((a) => ('animationName' in a ? a.animationName : '')))
  expect(names).not.toContain('unwind')
  await page.keyboard.press('ArrowRight')
  await expect(frame).toHaveAttribute('data-chapter', 'Win rate')
  await expect(story(page)).not.toHaveClass(/\bstill\b/)
  await expect(key(page, 'Play')).toBeVisible()
})
