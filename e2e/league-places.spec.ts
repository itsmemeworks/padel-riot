import { test, expect } from '@playwright/test'
import { players } from './match-players'
import { picture } from './readability'
import { parseScore } from '../shared/csv'
import { shift } from '../shared/model'

for (const leaver of [false, true])
  test(
    'league places stay consistent after ' + (leaver ? 'retirement' : 'a first win'),
    async ({ page, browser }) => {
      const s = await players(browser, page, 6)
      try {
        const [maya, finn, jay, zoe, ruby, liv] = s.roster
        const recent = leaver ? 5 : 1
        const rows = Array.from({ length: 10 + recent }, (_, i) => ({
          booking: { ...s.booking, day: shift(s.booking.day, -25 + i) },
          slots:
            i >= 10
              ? [liv, leaver ? ruby : finn, jay, zoe]
              : [maya, ...[finn, jay, zoe].slice(i % 3), ...[finn, jay, zoe].slice(0, i % 3)],
          score: parseScore(i === 0 || i === 3 ? '3-6 4-6' : '6-3 6-4'),
        }))
        await s.act(0, { type: 'history', rows })
        if (leaver) await s.act(0, { type: 'retire', player: ruby })
        const position = leaver ? 2 : 1
        const place = leaver ? '2nd' : '1st'
        await s.via(0, '')
        const mark = page.locator('.league-mark')
        await expect(mark).toContainText('#' + position)
        await mark.scrollIntoViewIfNeeded()
        await picture(page, 'home-league')
        await mark.click()
        const lane = page.locator('.lane[aria-description=Maya]')
        await expect(lane).toBeVisible()
        await picture(page, 'race')
        expect.soft(await lane.getAttribute('data-place')).toBe(String(position))
        expect.soft(await page.locator('body').innerText()).not.toMatch(/too early to call/i)
        if (!leaver)
          expect.soft(await page.locator('.lane[data-played="1"]').getAttribute('data-place')).toBeNull()
        await page.getByRole('button', { name: 'Table', exact: true }).click()
        const table = page.getByRole('table', { name: 'Overall scores' })
        await expect(table).toBeVisible()
        await picture(page, 'table')
        const row = table
          .getByRole('row')
          .filter({ hasText: /Maya|You/ })
          .first()
        expect.soft(await row.locator('td').first().innerText()).toBe(String(position))
        await page.goto(s.paths + 'player/' + maya)
        const card = page.locator('.pass-figures b').first()
        await expect(card).toBeVisible()
        await picture(page, 'player')
        expect.soft(await card.innerText()).toBe(place)
        const share = page.getByRole('button', { name: 'Share', exact: true })
        const tools = page.locator('#screen-tools > .screen-tools')
        await expect(tools).toHaveCount(1)
        await expect(share).toHaveCount(1)
        await share.click()
        const image = page.getByRole('dialog').locator('.q-print img')
        await expect(image).toBeVisible()
        await picture(page, 'shared-card')
        expect.soft(await image.getAttribute('alt')).toContain(place)
        await page.keyboard.press('Escape')
        await expect(image).toHaveCount(0)
        await page.getByRole('banner').getByRole('button', { name: 'Back', exact: true }).click()
        await expect(table).toBeVisible()
        await expect(page.getByRole('button', { name: 'Table', exact: true })).toHaveAttribute(
          'aria-pressed',
          'true',
        )
        await expect(tools).toHaveCount(1)
        await expect(share).toHaveCount(1)
        await share.click()
        await expect(image).toHaveAttribute('alt', new RegExp('#' + position + '\\b'))
      } finally {
        await s.cleanup()
      }
    },
  )

test('level players share places and claims throughout the league', async ({ page, browser }) => {
  const s = await players(browser, page, 4)
  try {
    const rows = Array.from({ length: 12 }, (_, i) => ({
      booking: { ...s.booking, day: shift(s.booking.day, -130 + i * 10) },
      slots: s.roster,
      score: parseScore(Math.floor(i / 3) % 2 ? '3-6 4-6' : '6-3 6-4'),
    }))
    await s.act(0, { type: 'history', rows })
    await s.via(0, '')
    const standings = page.locator('.home-league .night-row')
    await expect(standings).toHaveCount(4)
    expect
      .soft(await standings.locator('> .night-number:first-child').allTextContents())
      .toEqual(['1', '1', '1', '1'])
    await page.goto(s.paths + 'stats')
    const lanes = page.locator('.lane')
    await expect(lanes).toHaveCount(4)
    await picture(page, 'league-level')
    expect
      .soft(await page.locator('body').innerText())
      .not.toMatch(/0.0 points|over Jay|you’re top|’s top\./i)
    expect.soft(await page.locator('body').innerText()).toMatch(/4 share the lead/i)
    expect.soft(await lanes.locator('> .night-number').allTextContents()).toEqual(['1', '1', '1', '1'])
    expect
      .soft(
        new Set(await lanes.evaluateAll((list) => list.map((el) => el.getBoundingClientRect().top)))
          .size,
      )
      .toBe(4)
    const tiles = page.locator('.q-suggestions')
    await tiles.scrollIntoViewIfNeeded()
    await picture(page, 'level-tiles')
    expect.soft(await tiles.innerText()).toMatch(/level/i)
    expect.soft(await tiles.innerText()).toMatch(/4 share the record/i)
    await page.getByRole('button', { name: 'Table', exact: true }).click()
    const grid = page.locator('.q-units tbody tr')
    await expect(grid).toHaveCount(4)
    await picture(page, 'level-table')
    expect.soft(await grid.locator('td:first-child').allTextContents()).toEqual(['1', '1', '1', '1'])
    await page.getByRole('button', { name: 'Share', exact: true }).click()
    const image = page.locator('.q-print img')
    await expect(image).toBeVisible()
    await picture(page, 'level-share')
    expect.soft((await image.getAttribute('alt'))?.match(/#1/g)).toHaveLength(4)
    await page.goto(s.paths + 'stats/months')
    await expect(page.locator('button[data-month]').first()).toBeVisible()
    await picture(page, 'level-months')
    expect.soft(await page.locator('body').innerText()).toMatch(/tied for most months/i)
    await page.goto(s.paths + 'stats/records')
    await expect(page.getByText('Longest winning run', { exact: true }).first()).toBeVisible()
    await picture(page, 'level-records')
  } finally {
    await s.cleanup()
  }
})

test('the league on Home and Stats uses the same decimal in every language', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 4)
  try {
    const rows = Array.from({ length: 7 }, (_, i) => ({
      booking: { ...s.booking, day: shift(s.booking.day, -30 + i) },
      slots: s.roster,
      score: parseScore(i < 4 ? '6-4 6-3' : '4-6 3-6'),
    }))
    await s.act(0, { type: 'history', rows })
    await s.via(0, '')
    for (const lang of ['de', 'fi', 'es', 'it', 'fr', 'pt', 'nl', 'da', 'sv', 'en']) {
      await page.evaluate((code) => localStorage.setItem('riot:language', code), lang)
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang))
      const entry = page.locator('.home-league .night-row[aria-current=true] .night-number').last()
      await expect(entry).toBeVisible()
      const printed = await entry.innerText()
      if (lang === 'de' || lang === 'fi') {
        await entry.scrollIntoViewIfNeeded()
        await picture(page, 'home-' + lang)
      }
      await page.goto(s.paths + 'stats')
      const lane = page.locator('.lane[aria-description=Maya] .lane-info strong')
      await expect(lane).toBeVisible()
      expect.soft(printed, lang).toBe((await lane.innerText()).replace('%', '').trim())
      if (lang === 'de' || lang === 'fi') await picture(page, 'league-' + lang)
      await page.goto(s.paths)
    }
  } finally {
    await s.cleanup()
  }
})

test('an organiser alone sees empty lanes until they start the pretend race', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 1)
  try {
    await s.via(0, 'stats')
    const lanes = page.locator('.first-race')
    await expect(lanes).toBeVisible()
    await picture(page, 'solo')
    expect.soft(await lanes.innerText()).not.toMatch(/Jay|Finn|Zoe/)
    expect.soft(await lanes.getByRole('button', { disabled: true }).count()).toBe(3)
    await page.getByRole('button', { name: 'Run a pretend season' }).click()
    await expect(page.locator('.pretend-label')).toBeVisible()
    await picture(page, 'pretend')
    await page.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(page.locator('.pretend-label')).toHaveCount(0)
    expect.soft(await lanes.innerText()).not.toMatch(/Jay|Finn|Zoe/)
  } finally {
    await s.cleanup()
  }
})

test('every holder shares the same league claim on the squad card', async ({ page, browser }) => {
  const s = await players(browser, page, 4)
  try {
    const [maya, finn, jay, zoe] = s.roster
    const match = (n: number, slots = s.roster) => ({
      booking: { ...s.booking, day: shift(s.booking.day, n - 20) },
      slots,
      score: parseScore(n < 3 ? '3-6 4-6' : '6-3 6-4'),
    })
    const visit = async (index: number, wins: number, caption: string) => {
      await s.via(0, 'squad/' + s.roster[index])
      const card = page.locator('.club-person:visible')
      const person = ['Maya', 'Finn', 'Jay', 'Zoe'][index]
      await expect(card.locator('h2')).toHaveText(person)
      await expect(card.locator('.club-victories strong')).toHaveText(String(wins))
      const claim = card.getByText(caption, { exact: true })
      await expect(claim).toBeInViewport({ ratio: 1 })
      await expect
        .poll(() =>
          claim.evaluate((el) => {
            const r = el.getBoundingClientRect()
            return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
          }),
        )
        .toBe(true)
      await picture(page, 'squad-' + person + '-' + wins)
    }
    await s.act(0, { type: 'history', rows: Array.from({ length: 6 }, (_, i) => match(i)) })
    for (let i = 0; i < 4; i++) await visit(i, 3, '4 share the lead.')
    await s.act(0, { type: 'history', rows: [match(6)] })
    await page.reload()
    for (let i = 0; i < 2; i++) await visit(i, 4, '2 share the lead.')
    // Keep the browser session but stop the old page polling during import.
    // A live poll could mark the badge seen just before a reload.
    await page.goto('about:blank')
    await s.act(0, { type: 'history', rows: [match(7, [maya, jay, finn, zoe])] })
    await s.via(0, 'squad/' + maya)
    await expect(page.locator('.club-person:visible h2')).toHaveText('Maya')
    const badge = page.locator('dialog.medal-moment')
    if (page.viewportSize()!.width >= 768) {
      await expect(badge).toBeVisible()
      await picture(page, 'holder-badge')
      await badge.getByRole('button', { name: 'Close', exact: true }).click()
      await expect(badge).toHaveCount(0)
    }
    await visit(0, 5, 'Top of the table. Will bring it up.')
  } finally {
    await s.cleanup()
  }
})

for (const n of [3, 5, 6, 7])
  test('personal and squad claims after ' + n + ' meetings', async ({ page, browser }) => {
    const s = await players(browser, page, 7)
    try {
      const [maya, finn, jay, zoe, ruby, liv, max] = s.roster
      const rows = [
        [jay, zoe],
        [ruby, jay],
        [liv, ruby],
        [zoe, liv],
        [jay, zoe],
        [max, zoe],
        [jay, zoe],
      ]
        .slice(0, n)
        .map(([mate, other], i) => ({
          booking: { ...s.booking, day: shift(s.booking.day, -16 + i) },
          slots: [maya, mate, finn, other],
          score: parseScore([1, 2, 5].includes(i) ? '6-3 6-4' : '3-6 4-6'),
        }))
      await s.act(0, { type: 'history', rows })
      await s.via(0, 'player/' + maya)
      await expect(page.locator('.player-page')).toBeVisible()
      const people = page.locator('.player-sections button').filter({ hasText: 'People' })
      if (await people.count()) await people.click()
      const top = page.locator('.player-main')
      await expect(top).toBeVisible()
      await page.locator('.connections button').filter({ hasText: 'Other side' }).first().click()
      await expect(top).toHaveAttribute('data-opponent', finn)
      await expect(top.locator('small').first()).toHaveText(
        n < 5 ? 'Early days' : n === 6 ? 'Other side' : 'Hates seeing',
      )
      await top.scrollIntoViewIfNeeded()
      await picture(page, 'rival-' + n)
      await page.goto(s.paths + 'squad/' + maya)
      await expect(page.locator('.club-victories')).toBeVisible()
      const facts = page.locator('.club-fact')
      await expect(facts).toHaveCount(n === 7 ? 2 : n === 5 ? 1 : 0)
      if (n === 5 || n === 7) {
        const rival = facts.filter({ hasText: 'Would rather not play' })
        await expect(rival).toContainText('Finn')
        await expect(rival.locator('strong')).toHaveText(n === 5 ? '2–3' : '3–4')
        await rival.scrollIntoViewIfNeeded()
      }
      if (n === 7) await expect(facts.filter({ hasText: 'Best with' })).toContainText('Jay')
      await picture(page, 'squad-' + n)
    } finally {
      await s.cleanup()
    }
  })

test('the personal line describes only the sides the two have played', async ({ page, browser }) => {
  const s = await players(browser, page, 7)
  try {
    const [maya, finn, jay, zoe, ruby, liv, max] = s.roster
    const match = (n: number, slots: string[]) => ({
      booking: { ...s.booking, day: shift(s.booking.day, n - 20) },
      slots,
      score: parseScore('6-3 6-4'),
    })
    await s.act(0, {
      type: 'history',
      rows: [match(0, [maya, finn, jay, zoe]), match(1, [zoe, ruby, liv, max])],
    })
    const visit = async (id: string, name: string, line?: string) => {
      await s.via(0, 'squad/' + id)
      const card = page.locator('.club-person:visible')
      await expect(card.locator('h2')).toHaveText(name)
      const note = card.locator('.club-about')
      if (!line) {
        await expect(note).toHaveCount(0)
        return
      }
      await expect(note.locator('b')).toHaveText('You two')
      expect.soft(await note.locator('small').innerText()).toBe(line)
      await picture(page, 'relationship-' + name + (line.includes(',') ? '-both' : ''))
    }
    await visit(maya, 'Maya')
    await visit(ruby, 'Ruby')
    await visit(finn, 'Finn', 'Together 1 of 1')
    await visit(jay, 'Jay', 'Head-to-head 1–0')
    await s.act(0, { type: 'history', rows: [match(2, [maya, jay, finn, zoe])] })
    await page.reload()
    await visit(finn, 'Finn', '1 of 1 together, 1–0 against')
  } finally {
    await s.cleanup()
  }
})

test('one shared result uses singular copy in the match preview', async ({ page, browser }) => {
  const s = await players(browser, page, 4)
  try {
    await page.setViewportSize({ width: 1440, height: 900 })
    await s.act(0, {
      type: 'history',
      rows: [
        {
          booking: { ...s.booking, day: shift(s.booking.day, -15) },
          slots: s.roster,
          score: parseScore('6-4 6-3'),
        },
      ],
    })
    await s.via(0, 'matches/results')
    for (const [lang, one] of [
      ['en', '1 win from 1 together.'],
      ['fr', '1 victoire sur 1 ensemble.'],
      ['es', '1 victoria en 1 juntos.'],
      ['pt', '1 vitória em 1 juntos.'],
      ['it', '1 vittoria su 1 insieme.'],
    ]) {
      await page.evaluate((code) => localStorage.setItem('riot:language', code), lang)
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang))
      const preview = page.locator('aside.night-brief')
      await expect(preview).toBeVisible()
      await picture(page, 'single-partnership-' + lang)
      expect.soft(await preview.innerText(), lang).toContain(one)
    }
  } finally {
    await s.cleanup()
  }
})

test('current and replayed standings address the viewer in second place', async ({ page, browser }) => {
  const s = await players(browser, page, 4)
  try {
    const [maya, finn, jay, zoe] = s.roster
    const rows = Array.from({ length: 8 }, (_, i) => ({
      booking: { ...s.booking, day: shift(s.booking.day, -24 + i) },
      slots: i < 5 ? [finn, maya, jay, zoe] : i < 7 ? [finn, jay, maya, zoe] : [finn, zoe, maya, jay],
      score: parseScore('6-4 6-3'),
    }))
    await s.act(0, { type: 'history', rows })
    await page.addInitScript(() => localStorage.setItem('riot:language', 'de'))
    await s.via(0, 'stats')
    await expect(page.locator('html')).toHaveAttribute('lang', /^de/)
    const lead = page.locator('.q-heading .night-lead')
    const scrub = page.locator('.q-race').getByRole('slider')
    const me = page.locator('.lane[aria-description=Maya]')
    await expect(scrub).toHaveValue('8')
    await expect(me).toHaveAttribute('data-place', '2')
    await picture(page, 'lead-today')
    expect.soft(await lead.innerText()).toBe('37,5 Punkte vor dir. Die Siegquote entscheidet.')
    await scrub.press('ArrowLeft')
    await expect(scrub).toHaveValue('7')
    await expect(me).toHaveAttribute('data-place', '2')
    await lead.scrollIntoViewIfNeeded()
    await picture(page, 'lead-then')
    const earlier = await lead.innerText()
    expect.soft(earlier).not.toContain('..')
    expect.soft(earlier).toMatch(/^Nach Spiel 7 .*Finn lag 28,6 Punkte vor dir\.$/)
    const spectator = await s.via(2, 'stats')
    const other = spectator.locator('.q-heading .night-lead')
    await expect(other).toHaveText('37.5 points clear of Maya. Win rate decides it.')
    await spectator.locator('.q-race').getByRole('slider').press('ArrowLeft')
    await expect(other).toContainText('Finn was 28.6 points ahead of Maya.')
  } finally {
    await s.cleanup()
  }
})
