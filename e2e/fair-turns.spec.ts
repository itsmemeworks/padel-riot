import { test, expect } from '@playwright/test'
import { parseScore } from '../shared/csv'
import { shift } from '../shared/model'
import { players, fits } from './match-players'
import { picture } from './readability'

test('rotation counts matches since a rest even when imported games include absences', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    // Maya played all six. Ruby missed the first, third and fifth. Nobody
    // recorded an actual rest in the imported history.
    const absent = [4, 1, 4, 2, 4, 3]
    const counts = [6, 5, 5, 5, 3]
    await s.act(0, {
      type: 'history',
      rows: absent.map((skip, i) => ({
        booking: { ...s.booking, day: shift(s.booking.day, i - 22) },
        slots: s.roster.filter((_, j) => j !== skip),
        score: parseScore('6-3 6-4'),
      })),
    })
    const open = async (days: number) => {
      const game = (
        await s.act(0, { type: 'book', booking: { ...s.booking, day: shift(s.booking.day, days) } })
      ).game!
      for (let i = 0; i < 5; i++) await s.act(i, { type: 'answer', game, yes: true })
      return game
    }
    const game = await open(0)
    await s.via(0, '')
    const hero = page.locator('.night-hook').first()
    await expect(hero).toBeVisible()
    await picture(page, 'five')
    expect.soft(await hero.innerText()).toMatch(/six since a rest/i)
    await page.goto(s.paths + 'match/' + game)
    const people = page.locator('.match-roll')
    await expect(people).toBeVisible()
    await people.scrollIntoViewIfNeeded()
    await picture(page, 'people')
    for (let i = 0; i < counts.length; i++) {
      const entry = people.locator('[data-form-player="' + s.roster[i] + '"]')
      expect.soft(await entry.innerText()).toContain(counts[i] + ' since a rest')
    }
    await page.goto(s.paths + 'matches/rotation')
    const order = page.locator('.turn-order')
    await expect(order).toBeVisible()
    await picture(page, 'order')
    const translated: Record<string, string> = {
      en: 'since a rest',
      es: 'desde el último descanso',
      it: 'dall’ultima pausa',
      fr: 'depuis la dernière pause',
      pt: 'desde a última pausa',
      nl: 'sinds de laatste rustbeurt',
      de: 'seit der letzten Pause',
      sv: 'sedan senaste vilan',
      da: 'siden sidste pause',
      fi: 'edellisen levon jälkeen',
    }
    for (const [lang, copy] of Object.entries(translated)) {
      if (lang !== 'en') {
        await page.evaluate((code) => localStorage.setItem('riot:language', code), lang)
        await page.reload()
        await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang))
      }
      await expect(order).toBeVisible()
      const lines = await order.locator('.grow small').allTextContents()
      expect.soft(lines, lang).toEqual(counts.map((count) => count + ' ' + copy))
      await fits(page)
      if (['de', 'fi'].includes(lang)) await picture(page, 'order-' + lang)
    }
    await page.evaluate(() => localStorage.setItem('riot:language', 'en'))
    await page.reload()
    await page.goto(s.paths + 'match/' + game + '/pick')
    const draw = page.locator('.pick-sheet')
    await expect(draw).toBeVisible()
    await picture(page, 'pick')
    expect.soft(await draw.innerText()).toMatch(/matches since a rest/i)
    expect.soft(await draw.locator('.pick-run strong').allTextContents()).toEqual(counts.map(String))
    await page.goto('about:blank')
    await s.act(0, { type: 'lock', game, mode: 'rotation', friendly: true })
    const locked = (await s.get()).group.games.find((m) => m.id === game)!
    expect(locked.rested).toEqual([s.roster[0]])
    await open(6)
    await page.goto(s.paths + 'matches/rotation')
    await expect(order).toBeVisible()
    expect
      .soft(await order.locator('.grow small').allTextContents())
      .toEqual(['6 since a rest', '6 since a rest', '6 since a rest', '4 since a rest', 'Sat out last'])
    await picture(page, 'after-rest')
  } finally {
    await s.cleanup()
  }
})
