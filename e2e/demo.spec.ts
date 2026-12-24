import { test, expect, type Page, type Locator } from '@playwright/test'
import { readFile } from 'node:fs/promises'
function btn(p: Page | Locator, name: string | RegExp) {
  return p.getByRole('button', { name, exact: typeof name === 'string' })
}
// The sample keeps all eight rows and pages columns to fit the screen.
async function everyPair(page: Page) {
  const table = page.locator('.heat-table')
  await expect(table.locator('tbody tr')).toHaveCount(8)
  const seen = new Set<string>()
  const columns = (await table.locator('thead th').count()) - 1
  const pages = Math.ceil(8 / columns)
  for (let i = 0; i < pages; i++) {
    for (const label of await table
      .locator('.heat-cell')
      .evaluateAll((buttons) => buttons.map((b) => b.getAttribute('aria-label'))))
      if (label) seen.add(label)
    if (pages > 1) await btn(page, 'Next columns').click()
  }
  expect(seen.size).toBe(56)
}
async function sample(page: Page, target: string) {
  const menu = btn(page, 'Navigation')
  if (page.viewportSize()!.width <= 740) await menu.click()
  await page
    .locator('.site-nav')
    .getByRole('navigation')
    .locator('a[href="#' + target + '"]')
    .click()
  await expect(page.locator('#' + target)).toBeVisible()
}

test('landing examples run independently of a live clubhouse', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const writes: string[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST') writes.push(r.url())
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Good mates.')
  await btn(page, 'Add a sample player').click()
  await expect(page.getByText('6 players', { exact: true })).toBeVisible()
  await btn(page, 'Draw sit-out').click()
  const arena = page.getByRole('dialog')
  await expect(arena).toHaveAccessibleName('Line-up draw')
  await btn(arena, 'Pause draw').click()
  await btn(arena, 'Resume draw').click()
  const draw = arena.locator('.draw-who.landed b')
  await expect(draw).toHaveCount(4)
  const before = await draw.allTextContents()
  const aspect = await arena
    .locator('.court-strip .avatar')
    .evaluateAll((people) => people.map((el) => [el.clientWidth, el.clientHeight]))
  expect(aspect.every(([w, h]) => w > 0 && w === h)).toBe(true)
  await btn(arena, 'Replay').click()
  await btn(arena, 'Skip animation').click()
  await expect(draw).toHaveCount(4)
  expect(await draw.allTextContents()).toEqual(before)
  await btn(arena, 'Draw teams').click()
  await expect(arena).toHaveAccessibleName('Team draw')
  const teams = arena.locator('.jersey.latched b')
  await expect(teams).toHaveCount(4)
  const picks = await teams.allTextContents()
  expect([...picks].sort()).toEqual([...before].sort())
  await btn(arena, 'Replay').click()
  await btn(arena, 'Skip animation').click()
  await expect(teams).toHaveCount(4)
  expect(await teams.allTextContents()).toEqual(picks)
  await btn(arena, 'Call the score').click()
  await expect(page.locator('.pick-face b')).toHaveText([
    picks.slice(0, 2).join(' & '),
    picks.slice(2).join(' & '),
  ])
  await expect(page.locator('.pick-box')).toBeInViewport()
  await btn(page, '2–1').click()
  await btn(page, 'Reveal the result').click()
  await expect(page.locator('.cast-sets b')).toHaveText([
    picks.slice(0, 2).join(' & '),
    picks.slice(2).join(' & '),
  ])
  // The replay finishes on its own. A scrolling touch viewport may still
  // be settling, so exercise the instant keyboard skip while it is on screen.
  await btn(page, 'Skip to result').press('Enter')
  const locked = await page.locator('.end-score span').textContent()
  await btn(page.locator('#picks'), 'Reset').click()
  await btn(page, '1–2').click()
  await btn(page, 'Reveal the result').click()
  await expect(page.locator('.end-score span')).toHaveText(locked!)
  await expect(page.locator('.sideline small')).toContainText('Match chat')
  const players = (await page.locator('.rival-next').innerText()).slice(4).trim().split(' vs ')
  await page.locator('.rival-next').click()
  await expect(page.locator('.heat-cell[aria-pressed="true"]')).toBeInViewport()
  await btn(page, 'Replay rivalry').click()
  await expect(btn(page, 'Pause rivalry')).toBeVisible()
  await expect(page.locator('.fight-person b')).toHaveText(players)
  await btn(page, 'Latest meeting').click()
  await expect(arena).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden')
  await btn(page, 'Reset example').click()
  const grid = page.locator('.heat-table')
  await everyPair(page)
  await btn(grid, /Maya against Jay,/).click()
  await expect(page.locator('.fight-person strong')).toHaveText(['11', '9'])
  if (await page.evaluate(() => matchMedia('(hover:hover)').matches)) {
    await btn(grid, /Jay against Ruby,/).hover()
    await expect(page.locator('.fight-person b')).toHaveText(['Jay', 'Ruby'])
    await expect(btn(grid, /Maya against Jay,/)).toHaveAttribute('aria-pressed', 'true')
    await page.mouse.move(1, 1)
    await expect(page.locator('.fight-person b')).toHaveText(['Maya', 'Jay'])
  }
  await btn(grid, /Jay against Ruby,/).click()
  await expect(page.locator('.fight-person strong')).toHaveText(['17', '5'])
  await btn(page, 'Partners').click()
  await btn(grid, /Maya with Jay,/).click()
  await expect(page.locator('.duet-score')).toContainText('11 wins together')
  await expect(page.locator('.lift-chart')).toContainText('Who’s carrying who?')
  await btn(page, 'Rivals').click()
  await btn(grid, /Maya against Jay,/).click()
  await expect(page.locator('.fight-person strong')).toHaveText(['11', '9'])
  const duel = page.getByRole('slider', { name: 'Meeting in rivalry history' })
  await btn(page, 'Replay rivalry').click()
  await expect(duel).not.toHaveValue('20')
  await btn(page, 'Pause rivalry').click()
  await duel.press('Home')
  await expect(duel).toHaveValue('1')
  const opening = await page.locator('.fight-person strong').allTextContents()
  expect(opening.map(Number).reduce((a, b) => a + b, 0)).toBe(1)
  await btn(page, 'Latest meeting').click()
  await expect(duel).toHaveValue('20')
  await expect(page.locator('.fight-person strong')).toHaveText(['11', '9'])
  await sample(page, 'replay')
  const race = page.locator('.race-board')
  await race.scrollIntoViewIfNeeded()
  const scrub = page.getByRole('slider', { name: 'Rankings after match' })
  await scrub.focus()
  await scrub.press('Home')
  await expect(scrub).toHaveValue('1')
  await btn(race, 'Play').click()
  await expect(scrub).not.toHaveValue('1')
  await btn(race, 'Pause').click()
  await btn(race, 'Go to latest match').click()
  await expect(scrub).toHaveValue('96')
  await btn(race, /Follow Jay/).click()
  await expect(page.locator('.star-line b')).toHaveText('Jay')
  await page.locator('.site-foot a[href="#picks"]').click()
  await btn(page, '2–1').click()
  await btn(page, 'Reveal the result').click()
  await expect(page.getByRole('group', { name: 'Prediction result' }).getByRole('status')).toContainText(
    'Bang on! +5 pts',
  )
  await sample(page, 'cup')
  await btn(page, 'Wrapped').click()
  await expect(page.locator('.end-poster')).toContainText('Maya & Jay')
  await sample(page, 'faq')
  await page.getByText('What happens if eleven people say yes?').click()
  await expect(page.getByText(/On one court, four play and seven are reserves/)).toBeVisible()
  await expect(page.getByText(/eight play, with three on standby/)).toBeVisible()
  await page.getByRole('link', { name: 'Try the demo' }).first().click()
  await expect(page.getByText('Ready, Maya?')).toBeVisible()
  expect(writes).toEqual([])
  expect(errors).toEqual([])
})
test('score correction pauses approval, all four agree, standings and recap update', async ({
  page,
}) => {
  await page.goto('/#demo/match/score')
  await btn(page, 'Set 1 6–3').click()
  await btn(page, 'Set 2 6–4').click()
  await btn(page, 'Send for approval').click()
  await btn(page, 'Suggest a different score').click()
  await btn(page, 'Set 2 7–5').click()
  await btn(page, 'Send correction').click()
  await expect(page.getByText(/Automatic approval is paused/)).toBeVisible()
  await btn(page, 'Demo · Agree on correction').click()
  const reveal = page.getByRole('dialog', { name: 'Score confirmed' })
  await expect(reveal).toContainText('7–5')
  await reveal.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByText('All four approved')).toBeVisible()
  await btn(page, 'Stats').click()
  await expect(page.locator('.metrics strong').first()).toHaveText('97')
  await btn(page, 'Wrapped').click()
  await btn(page, 'Yearly').click()
  await expect(page.locator('.story-sheet')).toBeVisible()
  const download = page.waitForEvent('download')
  await btn(page, 'Save card').click()
  const png = await readFile(await (await download).path())
  expect(png.subarray(1, 4).toString()).toBe('PNG')
  expect(png.readUInt32BE(16)).toBe(1080)
  expect(png.readUInt32BE(20)).toBe(1600)
})
test('starting a different sample squad never announces historical badges', async ({ page }) => {
  await page.goto('/#demo/settings')
  await page.getByLabel('Demo squad size').selectOption('5')
  const key = 'riot:earned:sample:p0'
  await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), key)).toMatch(/^[^,]+,/)
  await page.evaluate((k) => {
    localStorage.setItem(k, 'one-previous-badge')
    localStorage.setItem('riot:earned:live:p0', 'separate')
  }, key)
  await btn(page, 'Start fresh demo').click()
  await page
    .getByRole('alertdialog', { name: 'Start fresh demo' })
    .getByRole('button', { name: 'Start fresh demo', exact: true })
    .click()
  await expect(page.locator('.club-intro')).toHaveText('5 / 16 players')
  await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), key)).toMatch(/^[^,]+,/)
  await expect(page.locator('.unlock-note')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('riot:earned:live:p0'))).toBe('separate')
})

test('demo organiser completes both Cup formats with sixteen people and can switch roles', async ({
  page,
}) => {
  await page.goto('/#demo/settings')
  await page.getByLabel('Demo squad size').selectOption('16')
  await btn(page, 'Start fresh demo').click()
  await page
    .getByRole('alertdialog', { name: 'Start fresh demo' })
    .getByRole('button', { name: 'Start fresh demo', exact: true })
    .click()
  await expect(page.locator('.club-intro')).toHaveText('16 / 16 players')
  await btn(page, 'Squad').click()
  await btn(page, 'Organiser panel').click()
  await btn(page, 'Start Mini Cup').click()
  await btn(page, 'Play one round').click()
  await expect(page.getByText('1 of 16 matches')).toBeVisible()
  await btn(page, 'Finish season').click()
  await expect(page.getByText('16 of 16 matches')).toBeVisible()
  await expect(page.locator('.cup-banner')).toContainText('the Cup!')
  await btn(page, 'Full Cup').click()
  await btn(page, 'Start Full Cup').click()
  await btn(page, 'Finish season').click()
  await expect(page.getByText('48 of 48 matches')).toBeVisible()
  const games = await page.locator('.leader button.rank-row>span:nth-child(3)').allTextContents()
  expect(games).toEqual(Array(16).fill('12'))
  await page.getByLabel('Demo player').selectOption('p15')
  await btn(page, 'Squad').click()
  await expect(btn(page, 'Organiser panel')).toHaveCount(0)
  await btn(page, 'Matches').click()
  await expect(btn(page, 'Add past results')).toHaveCount(0)
})
test('profile preferences, nested navigation, private demo and dark/light themes', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/#demo')
  await btn(page, 'My account').click()
  await page.getByLabel(/Catchphrase/).fill('One two 3')
  await expect(btn(page, 'Save profile')).toBeDisabled()
  await page.getByLabel(/Catchphrase/).fill('Come on')
  await btn(page, 'Save profile').click()
  const darkMode = page.getByRole('switch', { name: 'Dark mode' })
  await expect(darkMode).toBeChecked()
  await darkMode.click()
  await expect(darkMode).not.toBeChecked()
  await expect(page.locator('.club.day')).toBeVisible()
  await btn(page, 'My devices').click()
  await btn(page, 'Back').click()
  await expect(page.getByRole('heading', { name: 'My account' })).toBeVisible()
  await btn(page, 'Stats').click()
  await btn(page, 'Badges').click()
  await page.locator('.badge-box').last().click()
  await expect(page.getByRole('heading', { name: 'Badge details' })).toBeVisible()
  await btn(page, 'Back').click()
  await expect(page.getByRole('heading', { name: 'Achievements' })).toBeVisible()
  await expect(page.locator('.badge-box').last()).toBeInViewport()
  await page.reload()
  await expect(page.locator('.club.day')).toBeVisible()
})
test('import preview rejects duplicates, then adds only after confirmation', async ({ page }) => {
  await page.goto('/#demo/history')
  const header =
    'Date,Time,Minutes,Venue,Court,Player A1,Player A2,Player B1,Player B2,Score,Timed,Playtomic'
  const match = '2020-03-01,10:45,90,Northside,3,Maya,Finn,Ruby,Jay,6-3 4-6 [10-8],no,'
  const csv = page.getByLabel('Or paste CSV')
  await csv.fill([header, match, match].join('\n'))
  await btn(page, 'Review results').click()
  await expect(page.getByRole('alert')).toContainText('Duplicate match')
  await csv.fill([header, match].join('\n'))
  await btn(page, 'Review results').click()
  await expect(page.getByText('Review 1 match')).toBeVisible()
  await btn(page, 'Confirm import').click()
  const rows = page.locator('.list-grid .result')
  const imported = rows.getByText('Imported', { exact: true })
  await expect(rows).toHaveCount(1)
  await expect(imported).toHaveCount(1)
  await expect(page.locator('.import-result')).toContainText('This import · 1 result')
  await expect(page.locator('.list-grid .result')).toContainText('2020')
  await btn(page, 'Show all results').click()
  await expect(page.locator('.archive-bar [role=status]')).toHaveText('1–24 of 97 results')
  await page.getByLabel('Score status').selectOption('imported')
  await expect(rows).toHaveCount(1)
  await expect(rows).toContainText('2020')
  await expect(imported).toHaveCount(1)
  await page.getByLabel('Score status').selectOption('confirmed')
  await page.getByLabel('Results year').selectOption('2020')
  await expect(rows).toHaveCount(1)
  await expect(imported).toHaveCount(1)
})

test('reduced motion gives immediate draws, stable results and no automatic replay', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await btn(page, 'Play the draw').click()
  const dialog = page.getByRole('dialog')
  const bench = dialog.locator('.bench-payoff')
  await expect(bench).toBeVisible({ timeout: 1500 })
  await expect(bench).toContainText('sits out!')
  const first = await bench.locator('.cinema-title').textContent()
  await btn(dialog, 'Draw teams').click()
  await expect(dialog.locator('.jersey.latched')).toHaveCount(4, { timeout: 1500 })
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await btn(page, 'Play the draw').click()
  await expect(bench.locator('.cinema-title')).toHaveText(first!)
  await btn(dialog, 'Close draw').click()
  await sample(page, 'replay')
  await page.locator('.sprint').scrollIntoViewIfNeeded()
  await expect(page.getByRole('slider', { name: 'Rankings after match' })).toHaveValue('96')
  await expect(page.locator('.phone-loop .film')).toHaveCount(0)
  await expect(btn(page, 'Pause highlights')).toBeHidden()
  await expect(btn(page, 'Pause page animations')).toBeHidden()
  await sample(page, 'cup')
  await btn(page, 'Badges').click()
  await expect(page.locator('.streak-poster .medal-art')).toBeVisible()
})
test('the grid supports keyboard selection and a second page of opponents', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/settings')
  await page.getByLabel('Demo squad size').selectOption('16')
  await btn(page, 'Start fresh demo').click()
  await page
    .getByRole('alertdialog', { name: 'Start fresh demo' })
    .getByRole('button', { name: 'Start fresh demo', exact: true })
    .click()
  await expect(page.locator('.club-intro')).toHaveText('16 / 16 players')
  await page.goto('/#demo/stats/rivals')
  await expect(page.locator('.heat-table tbody tr')).toHaveCount(16)
  const grid = page.locator('.heat-table')
  const first = btn(grid, /Maya against Finn,/)
  await first.focus()
  await first.press('ArrowUp')
  await expect(first).toBeFocused()
  await first.press('ArrowRight')
  await expect(btn(grid, /Maya against Jay,/)).toHaveAttribute('aria-pressed', 'true')
  const pages = Math.ceil(16 / ((await grid.locator('thead th').count()) - 1))
  for (let i = 1; i < pages; i++) await btn(page, 'Next columns').click()
  await btn(grid, /Maya against Val,/).click()
  await expect(page.locator('.fight-person b')).toHaveText(['Maya', 'Val'])
  await btn(page, 'Partners').click()
  await expect(page.locator('.fight-label')).toHaveText('Partner chemistry')
  for (let i = 1; i < pages; i++) await btn(page, 'Previous columns').click()
  await expect(btn(grid, /Maya with Jay,/)).toBeVisible()
})
test('the Thursday Club has a different chat for each rivalry and partnership', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#numbers')
  const grid = page.locator('.heat-table')
  const chat = page.getByRole('complementary', { name: 'Thursday Club sample chat' })
  await expect(chat).toContainText('Ten each, give or take.')
  const exchanges = new Set<string>()
  for (const mode of ['Rivals', 'Partners']) {
    await btn(page, mode).click()
    const names = await grid.locator('tbody th b').allTextContents()
    expect(names).toHaveLength(8)
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        const [a, b] = [names[i], names[j]]
        const relation = mode === 'Rivals' ? ' against ' : ' with '
        for (const [row, col] of [
          [a, b],
          [b, a],
        ]) {
          const square = btn(grid, new RegExp('^' + row + relation + col + ','))
          const count = (await grid.locator('thead th').count()) - 1
          for (let k = 1; k < Math.ceil(names.length / count) && !(await square.count()); k++)
            await btn(page, 'Next columns').click()
          await square.click()
          await expect(page.locator('.fight-person b')).toHaveText([row, col])
          const authors = await chat.locator('b').allTextContents()
          expect(authors.sort()).toEqual([a, b].sort())
          const messages = await chat.locator('.chat-exchange > div').allTextContents()
          expect(messages).toHaveLength(2)
          exchanges.add(messages.join(' '))
        }
      }
    }
  }
  expect(exchanges.size).toBe(56)
  await page.goto('/#demo/stats')
  await expect(page.locator('.app-section')).toBeVisible()
  await expect(chat).toHaveCount(0)
})

test('the sample bench remembers a reset, and four-player games never invent a fifth speaker', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#picks')
  const reply = page.locator('.chat-reply')
  await btn(page, '1–2').click()
  await btn(page, 'Reveal the result').click()
  await expect(reply).toContainText('delete that')
  await btn(page, 'Fire').click()
  await expect(reply).toHaveText('Burning the evidence?')
  await btn(page, 'Fire').click()
  await expect(reply).toContainText('delete that')
  await btn(page.locator('#picks'), 'Reset').click()
  await btn(page, '2–1').click()
  await btn(page, 'Reveal the result').click()
  await expect(reply).toHaveText('Knowing the score does help.')
  await btn(page, 'Remove a sample player').click()
  await btn(page, 'Draw teams').click()
  const stage = page.getByRole('dialog')
  const four = await stage.locator('.jersey.latched b').allTextContents()
  expect(four).toHaveLength(4)
  await btn(stage, 'Call the score').click()
  await btn(page, '2–1').click()
  await btn(page, 'Reveal the result').click()
  const author = (await page.locator('.sideline small').innerText()).split(' · ')[0]
  expect(four).toContain(author)
  await expect(reply).not.toContainText('Knowing the score')
})

test('each prediction pays the advertised number of points and supports a reaction', async ({
  page,
}) => {
  await page.goto('/#picks')
  for (const [score, pts] of [
    ['2–1', 5],
    ['2–0', 3],
    ['1–2', 0],
  ] as const) {
    await btn(page, score).click()
    await btn(page, 'Reveal the result').click()
    await expect(page.locator('.result-flare')).toContainText('+' + pts + ' pts')
    await btn(page, 'Fire').click()
    await expect(btn(page, 'Fire')).toHaveAttribute('aria-pressed', 'true')
    await btn(page.locator('#picks'), 'Reset').click()
  }
})

test('a squad of sixteen can follow the draw to a sample prediction and rivalry without motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#draw')
  for (let i = 5; i < 16; i++) await btn(page, 'Add a sample player').click()
  await btn(page, 'Draw sit-out').click()
  const dialog = page.getByRole('dialog')
  await btn(dialog, 'Draw teams').click()
  const teams = await dialog.locator('.jersey.latched b').allTextContents()
  await btn(dialog, 'Call the score').click()
  await expect(page.locator('.pick-face b')).toHaveText([
    teams.slice(0, 2).join(' & '),
    teams.slice(2).join(' & '),
  ])
  await btn(page, '2–0').click()
  await btn(page, 'Reveal the result').click()
  await expect(page.locator('.end-score')).toBeVisible({ timeout: 1300 })
  const caption = (await page.locator('.rival-next').innerText()).trim()
  await page.locator('.rival-next').click()
  await expect(page.locator('.heat-cell[aria-pressed="true"]')).toBeInViewport()
  if (caption.startsWith('See ')) {
    await expect(page.locator('.fight-person b')).toHaveText(caption.slice(4).split(' vs '))
  }
  await everyPair(page)
})
