import { test, expect, type Page } from '@playwright/test'
import { players, fits } from './match-players'
import { picture } from './readability'

async function tap(page: Page, x: number, y: number) {
  if (test.info().project.use.hasTouch) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
}

for (const mode of ['landing', 'large text', 'long names']) {
  test('the welcome court opens the chosen profile after ' + mode, async ({ page, browser }) => {
    const s = await players(browser, page, 5)
    try {
      const large = mode !== 'landing'
      const long = mode === 'long names'
      const names = long
        ? ['Maya', 'Willow', 'WWWWWW', 'Summer', 'Xavier']
        : ['Maya', 'Finn', 'Jay', 'Zoe', 'Ruby']
      if (long) {
        for (const [i, name] of names.entries())
          await s.act(i, { type: 'profile', name, courtName: name, alias: i === 0 ? 'Game on' : '' })
      }
      const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
      for (const i of [1, 2, 3, 4]) await s.act(i, { type: 'answer', game, yes: true })
      const replies = async () => (await s.get()).group.games.find((m) => m.id === game)!.answers
      const initial = await replies()
      expect(initial[s.roster[0]]).toBeUndefined()
      await page.setViewportSize(large ? { width: 320, height: 700 } : { width: 390, height: 844 })
      await page.emulateMedia({ reducedMotion: large ? 'reduce' : 'no-preference' })
      if (!large) {
        await page.addInitScript(() => {
          const phases = new Set<string>()
          new MutationObserver(() => {
            const flow = document.querySelector<HTMLElement>('.gate-arrival .door-flow')
            const phase = flow?.dataset.stage
            if (!flow || !phase || phase === '3') return
            phases.add(phase)
            const root = document.documentElement.dataset
            root.intro = [...phases].join(',')
            for (const el of flow.querySelectorAll<HTMLButtonElement>('.door-court button:enabled')) {
              if (el.closest('[inert]')) continue
              if (el.tabIndex >= 0 || getComputedStyle(el).pointerEvents !== 'none') root.early = phase
            }
          }).observe(document, { subtree: true, childList: true, attributeFilter: ['data-stage'] })
        })
      }
      await page.goto(s.paths + 'start')
      const flow = page.locator('.gate-arrival .door-flow')
      await expect(flow).toHaveAttribute('data-stage', '3')
      if (large)
        await page.evaluate(() =>
          document.documentElement.style.setProperty('font-size', '200%', 'important'),
        )
      else {
        await expect(page.locator('html')).toHaveAttribute('data-intro', '0,1,2')
        expect.soft(await page.locator('html').getAttribute('data-early')).toBeNull()
      }
      const court = flow.locator('.door-court')
      const centre = court.locator('.arrival-you')
      await expect(court.locator('button')).toHaveCount(5)
      if (long) await expect(centre).toContainText('Game on')
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      await centre.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await fits(page)
      if (long) {
        const bottom = await flow
          .locator('.door-story')
          .evaluate((el) => el.getBoundingClientRect().bottom)
        const bubble = centre.getByText('Game on')
        await expect(bubble).toBeInViewport({ ratio: 1 })
        expect
          .soft(await bubble.evaluate((el) => el.getBoundingClientRect().top))
          .toBeGreaterThan(bottom)
      }
      await picture(page, long ? 'long' : large ? 'large' : 'landed')
      if (large) {
        const bottom = await flow.locator('.landing-booking').boundingBox()
        const first = await flow.locator('.rsvp button').first().boundingBox()
        expect.soft(first!.y).toBeGreaterThanOrEqual(bottom!.y + bottom!.height)
      }
      const blocked = await court.evaluate((root) => {
        const centre = [...root.querySelectorAll('.arrival-you > span')].map((el) =>
          el.getBoundingClientRect(),
        )
        return [...root.querySelectorAll('.court-tag, .court-disc')].flatMap((el) => {
          const a = el.getBoundingClientRect()
          const overlaps = centre.some(
            (b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom,
          )
          return overlaps ? [el.textContent] : []
        })
      })
      expect.soft(blocked, 'every name and face clears the arriving player').toEqual([])
      for (const [i, name] of names.entries()) {
        const button = court.getByRole('button', { name, exact: true })
        await expect(button).toBeEnabled()
        await button.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
        const target = await button.evaluate((el) => {
          const r = el.getBoundingClientRect()
          const x = (r.left + r.right) / 2
          const y = (r.top + r.bottom) / 2
          return { x, y, hit: el.contains(document.elementFromPoint(x, y)) }
        })
        expect(target.hit, name).toBe(true)
        await tap(page, target.x, target.y)
        await expect(page.locator('.pass-identity h1')).toHaveText(name)
        expect(new URL(page.url()).hash).toBe('#s/' + s.group + '/player/' + s.roster[i])
        if (i === 1) await picture(page, 'selected')
        await page.goBack()
        await expect(flow).toHaveAttribute('data-stage', '3')
        await expect(flow.locator('.rsvp button[aria-pressed=false]')).toHaveCount(2)
      }
      expect(await replies()).toEqual(initial)
      const join = flow.getByRole('button', { name: /^I’m in for/ })
      if (test.info().project.use.hasTouch) await join.tap()
      else await join.click()
      await expect.poll(replies).toEqual({ ...initial, [s.roster[0]]: true })
    } finally {
      await s.cleanup()
    }
  })
}

test('enlarged translated replies leave the full booking and all player names readable', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 5)
  try {
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    for (const i of [1, 2, 3, 4]) await s.act(i, { type: 'answer', game, yes: true })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const [lang, width, height] of [
      ['de', 320, 568],
      ['pt', 390, 844],
    ] as const) {
      await page.setViewportSize({ width, height })
      const url = new URL(s.paths + 'start')
      url.searchParams.set('lang', lang)
      await page.goto(url.href)
      await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang))
      const flow = page.locator('.gate-arrival .door-flow')
      await expect(flow).toHaveAttribute('data-stage', '3')
      await page.evaluate(() =>
        document.documentElement.style.setProperty('font-size', '200%', 'important'),
      )
      const day = new Intl.DateTimeFormat(lang, { weekday: 'long', timeZone: 'UTC' }).format(
        new Date(s.booking.day + 'T12:00:00Z'),
      )
      const replies = flow.locator('.rsvp')
      await expect(replies.locator('button')).toHaveText(
        lang === 'de'
          ? ['Am ' + day + ' bin ich dabei', 'Ich kann nicht']
          : ['Contem comigo para ' + day, 'Não posso'],
      )
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      await replies.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await fits(page)
      await expect(replies).toBeInViewport({ ratio: 1 })
      const book = await flow.locator('.landing-booking').boundingBox()
      const reply = await replies.boundingBox()
      expect(reply!.y).toBeGreaterThanOrEqual(book!.y + book!.height)
      for (const button of await replies.locator('button').all()) {
        expect(
          await button.evaluate((el) => {
            const b = el.getBoundingClientRect()
            const range = document.createRange()
            range.selectNodeContents(el)
            const r = range.getBoundingClientRect()
            return (
              r.left >= b.left &&
              r.right <= b.right &&
              r.top >= b.top &&
              r.bottom <= b.bottom &&
              el.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2))
            )
          }),
        ).toBe(true)
      }
      await picture(page, 'answers-' + lang)
      const court = flow.locator('.door-court')
      await court.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await expect(court).toBeInViewport({ ratio: 1 })
      const area = await court.boundingBox()
      const dock = await replies.boundingBox()
      expect(dock!.y).toBeGreaterThanOrEqual(area!.y + area!.height)
      await picture(page, 'names-' + lang)
    }
    expect((await s.get()).group.games.find((m) => m.id === game)!.answers[s.roster[0]]).toBeUndefined()
  } finally {
    await s.cleanup()
  }
})
