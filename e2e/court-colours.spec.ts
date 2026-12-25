import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const local = createRequire(import.meta.url)

for (const [title, route, sample] of [
  ['home and the next match', '/#demo', '.night-hook .night-lead'],
  ['partner and rival stats', '/#demo/player/p0', '.profile-standouts > div > b'],
])
  test('every squad theme keeps ' + title + ' legible', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(route)
    await page.locator(sample).first().waitFor()
    await page.evaluate(readFileSync(local.resolve('axe-core/axe.min.js'), 'utf8'))
    const issues: string[] = []
    for (const style of ['riot', 'electric', 'clay', 'mint', 'violet']) {
      for (const day of [false, true]) {
        const results = await page.evaluate(
          async ({ style, day, sample }) => {
            const app = document.querySelector<HTMLElement>('.app.club')!
            if (style === 'riot') delete app.dataset.palette
            else app.dataset.palette = style
            app.classList.toggle('day', day)
            document.documentElement.dataset.theme = day ? 'day' : 'night'
            await document.fonts.ready
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
            const axe = await (window as any).axe.run(app, { runOnly: ['color-contrast'] })
            const heading = app.querySelector<HTMLElement>(sample)!
            const ink = getComputedStyle(heading).color
            const bg = getComputedStyle(
              sample.includes('night-lead') ? app : heading.parentElement!,
            ).backgroundColor
            function light(css: string) {
              const [r, g, b] = [...css.matchAll(/[\d.]+/g)].slice(0, 3).map(([component]) => {
                const v = Number(component) / 255
                return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
              })
              return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05
            }
            const a = light(ink),
              b = light(bg)
            const found: string[] = axe.violations.flatMap((v: any) =>
              v.nodes.map((n: any) => n.target.join(' ') + ' ' + n.failureSummary),
            )
            if (Math.max(a, b) / Math.min(a, b) < 4.5) found.push(sample + ' ' + ink + ' on ' + bg)
            return found
          },
          { style, day, sample },
        )
        issues.push(...results.map((hit) => style + ' ' + (day ? 'light' : 'dark') + ' ' + hit))
      }
    }
    expect(issues).toEqual([])
  })

test('the Cup and scoring surfaces keep their light lettering and lime action in Day', async ({
  page,
}) => {
  await page.goto('/#demo')
  await page.locator('.app.club').waitFor()
  for (const moment of ['draw', 'court']) {
    const contrast = await page.evaluate((moment) => {
      const theme = document.createElement('section')
      theme.dataset.theme = 'day'
      const sky = document.createElement('div')
      sky.dataset.moment = moment
      theme.appendChild(sky)
      document.body.appendChild(theme)
      const style = getComputedStyle(sky)
      const same = (a: string, b: string) =>
        style.getPropertyValue('--pr-' + a).trim() === style.getPropertyValue('--pr-c-' + b).trim()
      const value = {
        headline: same('headline', 'chalk'),
        body: same('ink', 'chalk'),
        button: same('go', 'lime'),
        text: same('on-go', 'night'),
      }
      theme.remove()
      return value
    }, moment)
    expect(contrast, moment).toEqual({ headline: true, body: true, button: true, text: true })
  }
})
