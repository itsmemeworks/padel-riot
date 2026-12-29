import { expect } from '@playwright/test'
import { it } from './intercepted'
import { checkLabel, contrast, picture } from './readability'
import { make } from '../test/host'
import { HOUR, localTime, shortName } from '../shared/model'
import { parseScore } from '../shared/csv'

const spoonLabels = {
  en: ['Wooden spoon', '{0} takes the spoon'],
  es: ['Cuchara de madera', '{0} se lleva la cuchara'],
  it: ['Cucchiaio di legno', 'Il cucchiaio va a {0}'],
  fr: ['Cuillère de bois', 'La cuillère pour {0}'],
  pt: ['Colher de pau', 'A colher vai para {0}'],
  nl: ['Houten lepel', 'De lepel gaat naar {0}'],
  de: ['Holzlöffel', '{0} holt den Löffel'],
  sv: ['Träsleven', '{0} tar skeden'],
  da: ['Træskeen', '{0} får skeen'],
  fi: ['Puulusikka', '{0} vie lusikan'],
} as const

for (const scenario of ['One champion', 'Joint champions', 'A sole spoon holder']) {
  const joint = scenario === 'Joint champions'
  const sole = scenario === 'A sole spoon holder'
  it(scenario + ' can be revisited from the result, Home and Inbox', async ({ page }) => {
    const h = make()
    try {
      h.advance(Date.now() - h.rt.now!() - 96 * HOUR)
      const { members, admin, group } = await h.squad(4, true)
      const { board } = await admin.act({ type: 'cup', title: 'Midwinter', format: 'mini' })
      const cup = board!.group.cups[0].id
      const owner = board!.me
      const rest = board!.group.players.filter((p) => p.id !== owner)
      for (let i = 0; i < 4; i++) {
        const game = (
          await admin.act({
            type: 'book',
            booking: {
              ...localTime(h.rt.now!() + 22 * HOUR),
              minutes: 60,
              venue: 'Harbour Padel',
              court: '1',
              link: '',
            },
          })
        ).game!
        for (const p of members) await p.act({ type: 'answer', game, yes: true })
        const lock = await admin.act({ type: 'lock', game, mode: 'rotation', friendly: false })
        const slots = lock.board!.group.games.find((m) => m.id === game)!.slots
        // Four wins with three partners give two joint last places.
        // Rotate only two partners to leave a single last place.
        const mate = rest[i % (sole ? 2 : 3)].id
        const partner =
          slots[0] === owner
            ? mate
            : slots[0] === mate
              ? owner
              : slots.find((id) => id !== slots[0] && id !== owner && id !== mate)!
        const pair = await admin.act({ type: 'pair', game, partner })
        const match = pair.board!.group.games.find((m) => m.id === game)!
        expect(match.cup).toBe(cup)
        h.advance(24 * HOUR)
        const text = joint ? '6-4 4-6' : match.slots.indexOf(owner) < 2 ? '6-3 6-4' : '3-6 4-6'
        const score = await admin.act({ type: 'score', game, score: parseScore(text) })
        const round = score.board!.group.games.find((m) => m.id === game)!.review!.at
        for (const p of members.slice(1)) await p.act({ type: 'approve', game, round, change: false })
        if (i < 3) for (const p of members) await p.act({ type: 'revealResult', game, round })
      }
      await page.emulateMedia({ reducedMotion: 'reduce' })
      let player = admin
      await page.route('**/api/riot**', async (route) => {
        const req = route.request(),
          url = new URL(req.url())
        if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
        const json = await player.hit(
          req.method() === 'POST' ? req.postDataJSON() : undefined,
          url.search,
        )
        await route.fulfill({ json })
      })
      const home = '/#s/' + group
      const finish = page.locator('.result-night')
      const ceremony = page.locator('.champion-room[data-done=true]')
      const hook = page.locator('.night-hook')
      const view = page.getByRole('button', { name: 'Watch the ceremony', exact: true })
      const checkCeremony = async () => {
        await expect(page).toHaveURL(new RegExp('/cups/' + cup + '/champions$'))
        await expect(ceremony).toBeVisible()
        await expect(page.locator('.medal-moment[open]')).toHaveCount(0)
        await expect(ceremony.locator('.champion-rain')).toHaveCount(0)
        await expect(ceremony.locator('.champion-coins .person-link')).toHaveCount(joint ? 4 : 1)
      }
      const checkSpoon = async (lang: keyof typeof spoonLabels) => {
        const spoon = ceremony.locator('.champion-spoon')
        if (joint) {
          await expect(spoon).toHaveCount(0)
          return
        }
        const labels = spoon.locator('.person-link .player-label')
        await expect(labels).toHaveCount(sole ? 1 : 2)
        const names = await labels.allTextContents()
        expect([...names].sort()).toEqual(
          rest
            .slice(sole ? 2 : 1)
            .map(shortName)
            .sort(),
        )
        const [groupLabel, one] = spoonLabels[lang]
        const words = sole ? one.replace('{0}', names[0]) : groupLabel + ' · ' + names.join(', ')
        expect.soft(await spoon.locator('b').textContent(), lang).toBe(words)
        await spoon.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
        await expect(spoon).toBeInViewport({ ratio: 1 })
        await picture(page, (sole ? 'one-spoon-' : 'shared-spoon-') + lang)
      }
      for (const [index, member] of members.entries()) {
        player = member
        const colorScheme = index % 2 ? 'dark' : 'light'
        await page.emulateMedia({ reducedMotion: 'reduce', colorScheme })
        await page.goto(home)
        await expect(finish).toBeVisible()
        if (index === 0) await picture(page, 'result')
        if (joint && index < 2) {
          const point = finish.locator('.finish-run').filter({ hasText: 'In the Cup' })
          await expect(point).toContainText('point each')
          await point.scrollIntoViewIfNeeded()
          await expect(point).toBeInViewport({ ratio: 1 })
          for (const part of ['strong', 'b', 'div']) {
            const ratio = await contrast(point.locator(part))
            console.log(colorScheme, 'Cup point', part, ratio.toFixed(2))
            expect.soft(ratio).toBeGreaterThanOrEqual(4.5)
          }
          await picture(page, 'point-' + colorScheme)
        }
        const primary = finish.locator('footer .btn.primary')
        await expect.soft(primary).toHaveText('Watch the ceremony')
        if (await primary.filter({ hasText: 'Watch the ceremony' }).isVisible()) {
          await primary.click()
          await checkCeremony()
          if (index === 0) {
            await picture(page, 'ceremony')
            await checkSpoon('en')
          }
          await ceremony.getByRole('button', { name: 'Close', exact: true }).click()
        } else await finish.getByRole('button', { name: 'Close', exact: true }).click()
        await expect(finish).toHaveCount(0)
        await expect(hook).toBeVisible()
        if (index === 0) await picture(page, 'home')
        await expect.soft(hook).toContainText('Midwinter')
        await expect.soft(hook.locator('h1')).toContainText(joint ? 'Joint champions' : 'Liv takes it.')
        if (joint && index < 2) {
          const stage = page.locator('.night-home')
          for (const name of ['Got it', 'Find a night', 'Ask who’s free']) {
            const action = stage.getByRole('button', { name, exact: true })
            await checkLabel(action, 'Cup Home ' + colorScheme + ' ' + name)
          }
        }
        if (await view.isVisible()) {
          await view.click()
          await checkCeremony()
          await page.goBack()
          await expect(page.locator('.champion-room')).toHaveCount(0)
          await page.getByRole('button', { name: 'Got it', exact: true }).click()
          await expect(view).toHaveCount(0)
          await page.reload()
          await expect(hook).toBeVisible()
          await expect(view).toHaveCount(0)
        }
        await page.goto(home + '/inbox')
        const notice = page
          .locator('button.mail-info')
          .filter({ hasText: joint ? 'Joint champions' : 'Cup champion' })
        await expect(page.locator('.mail-feed')).toBeVisible()
        await expect(notice).toHaveCount(1)
        await expect(notice).toContainText('Midwinter')
        const winners = joint ? board!.group.players.map(shortName) : ['Liv']
        for (const winner of winners) await expect(notice).toContainText(winner)
        if (index === 0) {
          await notice.evaluate((n) => n.scrollIntoView({ block: 'center', behavior: 'instant' }))
          await expect(notice).toBeInViewport({ ratio: 1 })
          await picture(page, 'inbox')
        }
        await notice.click()
        await checkCeremony()
        if (index === 0 && !joint && page.viewportSize()!.width >= 1000) {
          for (const lang of Object.keys(spoonLabels) as (keyof typeof spoonLabels)[]) {
            if (lang === 'en') continue
            await page.evaluate((l) => localStorage.setItem('riot:language', l), lang)
            await page.reload()
            await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang))
            await checkCeremony()
            await checkSpoon(lang)
          }
          await page.evaluate(() => localStorage.setItem('riot:language', 'en'))
        }
        await page.goto('about:blank')
      }
    } finally {
      await page.unrouteAll({ behavior: 'wait' })
      h.db.close()
    }
  })
}
