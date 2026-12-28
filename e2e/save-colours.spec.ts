import { expect, type Locator } from '@playwright/test'
import { make } from '../test/host'
import { it } from './intercepted'
import { contrast } from './readability'

// Hold any colour transition at the instant the label changes. A screenshot
// with animations disabled would go directly to the completed appearance.
async function observe(save: Locator) {
  await save.evaluate(async (el) => {
    await Promise.allSettled(el.getAnimations().map((a) => a.finished))
    new MutationObserver(() => {
      for (const a of el.getAnimations()) {
        if ('transitionProperty' in a && a.transitionProperty !== 'transform') a.pause()
      }
    }).observe(el, { attributes: true, attributeFilter: ['aria-busy'] })
  })
}

async function readable(save: Locator, label: string) {
  const transitioning = await save.evaluate((el) =>
    el.getAnimations().some((a) => a.playState === 'paused'),
  )
  const values = []
  for (const point of transitioning ? [0, 0.25, 0.5, 0.75, 1] : [0]) {
    await save.evaluate((el, at) => {
      for (const a of el.getAnimations()) {
        if (a.playState === 'paused') a.currentTime = at * Number(a.effect?.getTiming().duration)
      }
    }, point)
    if (point === 0 && it.info().config.metadata.screenshots) {
      await save.page().screenshot({ path: it.info().outputPath(label + '.png') })
    }
    values.push(await contrast(save))
  }
  console.log('Save foreground', label, values.join(' '))
  expect.soft(Math.min(...values), label).toBeGreaterThanOrEqual(4.5)
  await save.evaluate((el) => el.getAnimations().forEach((a) => a.finish()))
}

for (const editor of ['card', 'squad']) {
  it('The ' + editor + ' save stays readable when the label changes', async ({ page }) => {
    const host = make()
    let resume: (() => void) | undefined
    try {
      host.advance(Date.now() - host.rt.now!())
      const { admin, group } = await host.squad(4, true)
      await page.route('**/api/riot**', async (route) => {
        const req = route.request()
        const url = new URL(req.url())
        if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
        const body = req.method() === 'POST' ? req.postDataJSON() : undefined
        if (body?.action?.type === (editor === 'card' ? 'profile' : 'prefs'))
          await new Promise<void>((done) => {
            resume = done
          })
        await route.fulfill({ json: await admin.hit(body, url.search) })
      })
      const path = editor === 'card' ? '/account/profile' : '/admin/setup'
      const save = page.locator('.setting-foot .btn.primary')
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme, reducedMotion: 'no-preference' })
        await page.goto('/#s/' + group + path)
        await expect(save).toBeEnabled()
        await expect(page.locator('html')).toHaveAttribute(
          'data-theme',
          colorScheme === 'light' ? 'day' : 'night',
        )
        await save.scrollIntoViewIfNeeded()
        await observe(save)
        await save.press('Enter')
        await expect.poll(() => !!resume).toBe(true)
        await expect(save).toHaveText('Saving…')
        await expect(save).toBeDisabled()
        await readable(save, editor + '-' + colorScheme + '-pending')
        resume?.()
        resume = undefined
        await expect(save).toBeEnabled()
        await expect(save).toHaveText(editor === 'card' ? 'Save your card' : 'Save for everyone')
        await readable(save, editor + '-' + colorScheme + '-returned')
      }
    } finally {
      resume?.()
      await page.unrouteAll({ behavior: 'wait' })
      host.db.close()
    }
  })
}
