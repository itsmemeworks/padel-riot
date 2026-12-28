import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { button } from './entry'
import { picture, contrast } from './readability'

for (const profile of [false, true]) {
  it(
    (profile ? 'A profile' : 'Squad settings') + ' can keep either version of a racing two-device edit',
    async ({ page }) => {
      const host = make()
      try {
        host.advance(Date.now() - host.rt.now!())
        const { admin, group } = await host.squad(4, true)
        const second = host.client()
        const token = (await admin.post({ op: 'issue', kind: 'link' })).token!.value
        await second.post({ op: 'device', group, token })
        let replacement = ''
        const saved = async () => {
          const { board } = await admin.get()
          return profile ? board!.group.players.find((p) => p.id === board!.me)!.name : board!.group.name
        }
        await page.route('**/api/riot**', async (route) => {
          const req = route.request(),
            url = new URL(req.url())
          if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
          const body = req.method() === 'POST' ? req.postDataJSON() : undefined
          let status = 200
          if (replacement && body?.action?.type === (profile ? 'profile' : 'prefs')) {
            const latest = (await admin.get()).board!.group.settings
            await admin.act(
              profile
                ? { type: 'profile', name: replacement, alias: 'Vamos', courtName: 'Liv' }
                : {
                    type: 'prefs',
                    name: replacement,
                    settings: { ...latest, photos: true, history: true },
                  },
            )
            replacement = ''
            if (!profile || body.action.before) status = 409
          }
          await route.fulfill({ status, json: await second.hit(body, url.search, status) })
        })
        await page.goto('/#s/' + group + (profile ? '/account/profile' : '/admin/setup'))
        const box = page.locator(profile ? '.card-editor' : '.admin-basic')
        const input = box.locator('input').first()
        const save = button(page, profile ? 'Save your card' : 'Save for everyone')
        for (const keep of [true, false]) {
          const typed = keep ? 'My first idea' : 'My second idea'
          const theirs = keep ? 'Other device' : 'Other version'
          const original = await saved()
          await input.fill(typed)
          await expect(input).toBeFocused()
          await expect(input).toHaveValue(typed)
          await expect(button(page, 'Keep theirs')).toHaveCount(0)
          expect(await saved()).toBe(original)
          replacement = theirs
          if (keep) await save.press('Enter')
          else await save.click()
          await expect.poll(saved).toBe(theirs)
          const choices = box.getByRole('group', { name: /Another device saved changes/ })
          const mine = button(page, 'Save mine')
          const other = button(page, 'Keep theirs')
          await expect(choices).toBeFocused()
          await expect(choices.locator('.setting-alert')).toBeInViewport({ ratio: 1 })
          for (const action of [mine, other]) {
            await expect(action).toBeEnabled()
            await expect(action).toBeInViewport({ ratio: 1 })
          }
          await expect(input).toHaveValue(typed)
          await picture(page, keep ? 'first-conflict' : 'second-conflict')
          const revised = typed + ' again'
          if (keep) await other.press('Enter')
          else {
            // Further editing must not return focus to the warning or touch the other version.
            await input.fill(revised)
            await expect(input).toBeFocused()
            await expect(input).toHaveValue(revised)
            expect(await saved()).toBe(theirs)
            await mine.click()
          }
          await expect(input).toHaveValue(keep ? theirs : revised)
          await expect.poll(saved).toBe(keep ? theirs : revised)
          await expect(button(page, 'Keep theirs')).toHaveCount(0)
          await picture(page, keep ? 'kept' : 'saved')
        }
        const live = (await admin.get()).board!
        if (profile) expect(live.group.players.find((p) => p.id === live.me)?.alias).toBe('Vamos')
        else expect(live.group.settings).toMatchObject({ photos: true, history: true })
      } finally {
        await page.unrouteAll({ behavior: 'wait' })
        host.db.close()
      }
    },
  )
}

it('A refused photo is explained and focused within the current crop', async ({ page }) => {
  const host = make()
  try {
    host.advance(Date.now() - host.rt.now!())
    const { admin, group, members } = await host.squad(4, true)
    const g = (await admin.get()).board!.group
    const player = (await members[1].get()).board!.me
    await admin.act({ type: 'prefs', name: g.name, settings: { ...g.settings, photos: true } })
    await admin.act({ type: 'restrict', player, limited: true })
    await page.route('**/api/riot**', async (route) => {
      const req = route.request(),
        url = new URL(req.url())
      if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      const body = req.method() === 'POST' ? req.postDataJSON() : undefined
      const status = body?.action?.type === 'profile' ? 400 : 200
      await route.fulfill({ status, json: await members[1].hit(body, url.search, status) })
    })
    await page.goto('/#s/' + group + '/account/photo')
    const dialog = page.getByRole('dialog')
    const png = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 240
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = '#f68764'
      ctx.fillRect(0, 0, 240, 240)
      ctx.fillStyle = '#141f59'
      ctx.fillRect(30, 80, 180, 80)
      return canvas.toDataURL().split(',')[1]
    })
    const fixture = { name: 'court.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }
    await dialog.locator('input[type=file]').setInputFiles(fixture)
    await button(page, 'Use this photo').click()
    const alert = dialog.getByRole('alert')
    await expect.soft(alert).toHaveText('Posting is paused for this profile.', { timeout: 2500 })
    await picture(page, 'paused-crop')
    await expect(alert).toBeFocused()
    await expect(alert).toBeInViewport({ ratio: 1 })
    await expect(dialog.locator('canvas')).toBeVisible()
    await dialog.locator('input[type=file]').setInputFiles(fixture)
    await expect(alert).toHaveCount(0)
    await expect(dialog.locator('canvas')).toBeFocused()
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    host.db.close()
  }
})

it('Saving and unavailable profile and phrase actions remain distinct in either theme', async ({
  page,
}) => {
  const host = make()
  let resume: (() => void) | undefined
  let disconnected = false
  try {
    host.advance(Date.now() - host.rt.now!())
    const { admin, group } = await host.squad(4, true)
    await page.route('**/api/riot**', async (route) => {
      const req = route.request(),
        url = new URL(req.url())
      if (disconnected) return route.abort('internetdisconnected')
      if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      const body = req.method() === 'POST' ? req.postDataJSON() : undefined
      if (body?.action?.type === 'profile')
        await new Promise<void>((resolve) => {
          resume = resolve
        })
      await route.fulfill({ json: await admin.hit(body, url.search) })
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      const profile = '/#s/' + group + '/account/profile'
      await page.goto(profile)
      const card = page.locator('.card-editor .setting-foot .primary')
      const bg = () => card.evaluate((el) => getComputedStyle(el).backgroundColor)
      await expect(card).toBeEnabled()
      await picture(page, colorScheme + '-ready')
      const ready = await bg()
      // Intercepted responses can still bypass browser offline emulation.
      // Pause the fixture transport too, so the next poll cannot reconnect.
      disconnected = true
      await page.context().setOffline(true)
      await expect(card).toBeDisabled()
      await picture(page, colorScheme + '-offline')
      await expect
        .soft(page.locator('.card-editor .setting-foot'))
        .toContainText('offline', { timeout: 700 })
      const off = await bg()
      expect.soft(off).not.toBe(ready)
      disconnected = false
      await page.context().setOffline(false)
      await page.reload()
      await expect(card).toBeEnabled()
      await card.click()
      await expect(card).toBeDisabled()
      await picture(page, colorScheme + '-saving')
      await expect.soft(card).toHaveText('Saving…', { timeout: 700 })
      expect.soft(await bg()).not.toBe(off)
      expect.soft(await bg()).not.toBe(ready)
      expect.soft(await contrast(card)).toBeGreaterThanOrEqual(4.5)
      await expect.poll(() => !!resume).toBe(true)
      resume?.()
      resume = undefined
      await expect(card).toBeEnabled()
      await page.goto('/#s/' + group + '/account/phrases')
      const say = page.locator('#say-0')
      const phrases = button(page, 'Save your phrases')
      await say.fill('Well played')
      await expect(phrases).toBeDisabled()
      await picture(page, colorScheme + '-long-phrase')
      await expect
        .soft(phrases)
        .toHaveAccessibleDescription(/at most two words and ten characters/, { timeout: 700 })
      await say.fill('Great lob')
      await expect(phrases).toBeEnabled()
    }
  } finally {
    resume?.()
    await page.context().setOffline(false)
    await page.unrouteAll({ behavior: 'wait' })
    host.db.close()
  }
})

for (const width of [320, 390]) {
  it('A saved profile leaves both editors usable at ' + width, async ({ page }) => {
    const host = make()
    try {
      host.advance(Date.now() - host.rt.now!())
      const { admin, group } = await host.squad(4, true)
      await page.route('**/api/riot**', async (route) => {
        const req = route.request()
        const url = new URL(req.url())
        if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
        const body = req.method() === 'POST' ? req.postDataJSON() : undefined
        await route.fulfill({ json: await admin.hit(body, url.search) })
      })
      await page.setViewportSize({ width, height: width === 320 ? 640 : 844 })
      await page.emulateMedia({ colorScheme: width === 320 ? 'light' : 'dark', reducedMotion: 'reduce' })
      const toast = page.locator('.one-message .toast')
      const clear = async (screen: string) => {
        await expect(toast).toHaveText('Profile saved')
        await toast.focus()
        const panel = page.locator('.setting-foot')
        await panel.scrollIntoViewIfNeeded()
        await page.evaluate(
          () =>
            new Promise<void>((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            ),
        )
        await picture(page, screen + '-saved-' + width)
        const clearance = await panel.evaluate((footer) => {
          const box = footer.getBoundingClientRect()
          const popup = document.querySelector('.one-message .toast')!.getBoundingClientRect()
          return Math.max(box.top - popup.bottom, popup.top - box.bottom)
        })
        console.log(screen, width, 'save panel clearance', clearance)
        await expect(toast).toBeInViewport({ ratio: 1 })
        await expect(panel).toBeInViewport({ ratio: 1 })
        expect.soft(clearance).toBeGreaterThanOrEqual(0)
      }
      await page.goto('/#s/' + group + '/account/profile')
      await button(page, 'Save your card').click()
      await clear('card')
      await button(page, 'Change them').click()
      await page.locator('#say-0').fill('Well played')
      await expect(button(page, 'Save your phrases')).toBeDisabled()
      await clear('phrases')
    } finally {
      await page.unrouteAll({ behavior: 'wait' })
      host.db.close()
    }
  })
}
