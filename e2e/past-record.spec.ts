import { test, expect } from '@playwright/test'
import { players, fits } from './match-players'
import { picture } from './readability'
const header =
  'Date,Time,Minutes,Venue,Court,Player A1,Player A2,Player B1,Player B2,Score,Timed,Playtomic'
const row = '2020-01-03,10:45,90,River Club,3,Maya,Finn,Ruby,Jay,6-4 6-2,no,'
test('check the file in place, keep a repeat out and correct the two marked rows before one save', async ({
  page,
}) => {
  await page.goto('/#demo/history')
  const upload = page.locator('input[accept*="csv"]')
  await upload.setInputFiles({
    name: 'book.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.5'),
  })
  await expect(page.getByRole('alert')).toContainText('Save the sheet as a CSV')
  await upload.setInputFiles({
    name: 'results.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      [
        header,
        row,
        row,
        row.replace('03', '04').replace('Ruby', 'Ruy'),
        row.replace('03', '05').replace('6-2', '9-8'),
      ].join('\n'),
    ),
  })
  const rows = page.locator('.past-entry')
  await expect(rows).toHaveCount(4)
  await expect(rows.nth(1)).toContainText('Repeat, skipped')
  await expect(page.locator('.past-entry[data-problem=true]')).toHaveCount(2)
  await expect(page.getByRole('button', { name: 'Two to fix first' })).toBeDisabled()
  await rows.nth(2).getByRole('button', { name: 'It’s Ruby' }).click()
  await expect(rows.nth(2)).toContainText('Ruby')
  await rows.nth(3).getByRole('button', { name: 'Fix the score' }).click()
  await rows.nth(3).getByLabel('Score', { exact: true }).fill('6-1 6-4')
  await rows.nth(3).getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Bring in 3 matches' }).click()
  await expect(page.locator('.past-tally')).toContainText('Skipped1')
  await expect(page.locator('.past-tally')).toContainText('In total99')
  await expect(page.getByText(/The rest order may change/)).toBeVisible()
  await page.getByRole('button', { name: 'Look through them' }).click()
  await expect(page.locator('.import-result')).toContainText('This import · 3 results')
})
test('a single result uses four different people on the court and a legal score', async ({ page }) => {
  await page.goto('/#demo/history')
  await page.getByRole('button', { name: 'Only got one?' }).click()
  await expect(page).toHaveURL(/history\/manual/)
  const people = page.locator('.past-players button')
  const add = page.getByRole('button', { name: 'Add it to the league' })
  await expect(add).toBeDisabled()
  for (let i = 0; i < 3; i++) await people.nth(i).click()
  await expect(page.getByRole('heading', { name: 'Who played?' })).toBeVisible()
  await people.nth(3).click()
  await expect(page.getByRole('heading', { name: 'And the score?' })).toBeVisible()
  // Both themes can put a light booking ticket in a night-coloured editor.
  const board = page.locator('.past-board')
  const label = board.locator('.check-line b').first()
  await expect(label).toHaveCSS('color', await board.evaluate((el) => getComputedStyle(el).color))
  const digit = (n: number) =>
    page.locator('.past-numbers').getByRole('button', { name: String(n), exact: true })
  await digit(5).click()
  await digit(3).click()
  await expect(add).toBeDisabled()
  await page.locator('.past-sets input').first().click()
  for (const n of [6, 3, 6, 2]) await digit(n).click()
  await expect(add).toBeEnabled()
  await people.nth(0).click()
  await expect(add).toBeDisabled()
  await people.nth(4).click()
  await expect(add).toBeDisabled()
  for (const n of [6, 3, 4, 6]) await digit(n).click()
  await page.getByRole('checkbox', { name: 'Match tie-break' }).check()
  await digit(10).click()
  await digit(8).click()
  await add.click()
  await expect(page.locator('.past-tally')).toContainText('In total97')
})

test('going back after a correction keeps the edited result until the player agrees to leave', async ({
  page,
}) => {
  await page.goto('/#demo/history')
  await page.locator('input[accept*="csv"]').setInputFiles({
    name: 'games.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from([header, row.replace('Ruby', 'Ruy')].join('\n')),
  })
  await page.getByRole('button', { name: 'It’s Ruby' }).click()
  await page.locator('.ask-cap .return').click()
  await page.getByRole('button', { name: 'Keep editing' }).click()
  await expect(page.locator('.past-entry')).toContainText('Ruby')
  await page.locator('.ask-cap .return').click()
  const confirm = page.getByRole('alertdialog', { name: 'Leave', exact: true })
  await expect(confirm.getByRole('button', { name: 'Keep editing' })).toBeFocused()
  await confirm.getByRole('button', { name: 'Leave', exact: true }).click()
  await expect(page.locator('.past-drop')).toBeVisible()
})

for (const method of ['CSV file', 'pasted rows'] as const)
  test(
    'the visible seven-column example imports from ' + method + ' with an empty venue',
    async ({ page, browser }) => {
      const s = await players(browser, page, 4)
      try {
        const { group: g } = await s.get()
        await s.act(0, { type: 'prefs', name: g.name, settings: { ...g.settings, venue: '' } })
        await s.via(0, 'history')
        const table = page.locator('.past-sample')
        await expect(table).toBeVisible()
        const keys = await table.locator('th').allTextContents()
        const sample = await table.locator('td').allTextContents()
        expect(keys).toEqual([
          'Date',
          'Time',
          'Player A1',
          'Player A2',
          'Player B1',
          'Player B2',
          'Score',
        ])
        expect(sample).toHaveLength(keys.length)
        await picture(page, 'example')
        const paste = method === 'pasted rows'
        if (paste) await page.locator('.past-drop').click()
        const load = async (missing = false) => {
          const input = [keys, sample]
            .map((row) => row.filter((_, i) => !missing || i !== 4).join(paste ? '\t' : ','))
            .join('\r\n')
          if (paste) {
            await page.getByLabel('Or paste the rows').fill(input)
            await page.getByRole('button', { name: 'Review results' }).click()
          } else
            await page
              .locator('input[accept*="csv"]')
              .setInputFiles({ name: 'sample.csv', mimeType: 'text/csv', buffer: Buffer.from(input) })
        }
        await load(true)
        await expect(page.getByRole('alert')).toBeVisible()
        await picture(page, 'column')
        await expect
          .soft(page.getByRole('alert'))
          .toContainText('Add the missing “Player B1” column.', { timeout: 600 })
        await expect
          .soft(page.locator('h1').first())
          .toContainText('Check the spreadsheet.', { timeout: 600 })
        await load()
        await expect(page.locator('.past-review, .past-intro [role=alert]').first()).toBeVisible()
        await picture(page, 'review')
        const submit = page.getByRole('button', { name: 'Bring in one match' })
        await expect(submit).toBeEnabled({ timeout: 1800 })
        expect((await s.get()).group.games).toHaveLength(0)
        await fits(page)
        await submit.click()
        await expect(page.locator('.past-tally')).toContainText('Brought in1')
        await picture(page, 'imported')
        const games = (await s.get()).group.games
        expect(games).toHaveLength(1)
        expect(games[0]).toMatchObject({ slots: s.roster, venue: '', time: sample[1] })
      } finally {
        await s.cleanup()
      }
    },
  )
