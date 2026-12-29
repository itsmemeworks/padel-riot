import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { button } from './entry'
import { picture } from './readability'

for (const profile of [false, true]) {
  it(
    (profile ? 'A profile' : 'Squad settings') + ' only confirms the submitted draft',
    async ({ page }) => {
      const host = make()
      let release: (() => void) | undefined
      const resume = () => {
        release?.()
        release = undefined
      }
      try {
        host.advance(Date.now() - host.rt.now!())
        const { admin, group } = await host.squad(4, true)
        const second = host.client()
        const token = (await admin.post({ op: 'issue', kind: 'link' })).token!.value
        await second.post({ op: 'device', group, token })
        const stored = async () => {
          const { board } = await admin.get()
          return profile ? board!.group.players.find((p) => p.id === board!.me)!.name : board!.group.name
        }
        let pause: 'conflict' | 'success' | undefined
        await page.route('**/api/riot**', async (route) => {
          const req = route.request(),
            url = new URL(req.url())
          if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
          const body = req.method() === 'POST' ? req.postDataJSON() : undefined
          let status = 200
          if (pause && body?.action?.type === (profile ? 'profile' : 'prefs')) {
            const conflict = pause === 'conflict'
            pause = undefined
            await new Promise<void>((done) => {
              release = done
            })
            if (conflict) {
              const settings = (await admin.get()).board!.group.settings
              await admin.act(
                profile
                  ? { type: 'profile', name: 'Other device', alias: 'Vamos', courtName: 'Liv' }
                  : { type: 'prefs', name: 'Other device', settings },
              )
              status = 409
            }
          }
          await route.fulfill({ status, json: await second.hit(body, url.search, status) })
        })
        // Count requested sound cues without producing audio on the host.
        if (!profile)
          await page.addInitScript(() => {
            const audio = new OfflineAudioContext(1, 1, 44100)
            const oscillator = audio.createOscillator.bind(audio)
            let starts = 0
            Object.defineProperty(audio, 'state', { value: 'running' })
            audio.createOscillator = () => {
              document.documentElement.dataset.starts = String(++starts)
              return oscillator()
            }
            Object.defineProperty(window, 'AudioContext', {
              value: function () {
                return audio
              },
            })
            localStorage.setItem('riot:sound', '1')
          })
        const cues = () => page.evaluate(() => Number(document.documentElement.dataset.starts ?? 0))
        await page.goto('/#s/' + group + (profile ? '/account/profile' : '/admin/setup'))
        const editor = page.locator(profile ? '.card-editor' : '.admin-basic')
        const input = editor.locator('input').first()
        const save = editor.locator('.setting-foot .btn.primary')
        const saved = page
          .locator('.one-message .toast')
          .filter({ hasText: profile ? 'Profile saved' : 'Saved for everyone' })
        const keep = button(page, 'Keep theirs')
        const label = profile ? 'Save your card' : 'Save for everyone'
        const submit = async (name: string) => {
          await input.fill(name)
          await save.press('Enter')
          await expect(saved).toBeVisible()
          expect(await stored()).toBe(name)
        }
        await submit('First draft')
        const initial = await cues()
        if (!profile) expect(initial).toBeGreaterThan(0)
        await input.fill('Still editing')
        // Check now. Waiting for the old confirmation to time out would mask the bug.
        expect.soft(await saved.count(), 'new draft').toBe(0)
        pause = 'conflict'
        await save.press('Enter')
        await expect.poll(() => !!release).toBe(true)
        await expect(save).toHaveText('Saving…')
        await expect(save).toBeDisabled()
        expect.soft(await saved.count(), 'saving').toBe(0)
        await picture(page, 'pending')
        resume()
        await expect(keep).toBeEnabled()
        await expect(input).toHaveValue('Still editing')
        expect(await stored()).toBe('Other device')
        expect.soft(await saved.count(), 'conflict').toBe(0)
        await picture(page, 'conflict')
        await keep.press('Enter')
        await expect(input).toHaveValue('Other device')
        expect(await cues()).toBe(initial)

        // On the second attempt the new draft equals the last stored value.
        for (const state of ['overtaken', 'reverted']) {
          expect(await stored()).toBe(state === 'overtaken' ? 'Other device' : 'Newer draft')
          const before = await cues()
          pause = 'success'
          await input.fill('Submitted')
          await save.press('Enter')
          await expect.poll(() => !!release).toBe(true)
          await input.fill('Newer draft')
          resume()
          await expect(save).toBeEnabled()
          await expect(input).toHaveValue('Newer draft')
          await expect(input).toBeFocused()
          expect(await stored()).toBe('Submitted')
          expect.soft(await saved.count(), 'overtaken save').toBe(0)
          expect.soft(await save.textContent()).toBe(label)
          expect.soft(await keep.count(), 'own response').toBe(0)
          expect.soft(await cues(), 'overtaken confirmation sound').toBe(before)
          await picture(page, state)
          await submit('Newer draft')
          expect(await cues()).toBe(before + initial)
        }
      } finally {
        resume()
        await page.unrouteAll({ behavior: 'wait' })
        host.db.close()
      }
    },
  )
}
