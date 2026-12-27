import { test, expect, type Page } from '@playwright/test'

async function score(p: Page) {
  await p.goto('/#demo/match/score')
  await p.getByRole('button', { name: 'Add the score', exact: true }).first().click()
  await expect(p.getByText('Who took the first?', { exact: true })).toBeVisible()
  const win = (side: number) => p.locator('.set-teams button').nth(side)
  const key = (n: number) =>
    p.locator('.set-keys').getByRole('button', { name: new RegExp('–' + n + '$') })
  const board = (i: number) => p.locator('.pad-sets button').nth(i)
  const submit = p.getByRole('button', { name: 'Send it to the others', exact: true })
  return { win, key, board, submit }
}
test('every normal set works from either side with seven keys and no changes to the other sets', async ({
  page,
}) => {
  const { win, key, board } = await score(page)
  for (let margin = 0; margin <= 6; margin++) {
    const high = margin < 5 ? 6 : 7
    for (const side of [0, 1]) {
      await board(0).click()
      await win(side).click()
      await key(margin).click()
      await expect(board(0)).toHaveAccessibleName(
        'Set 1 ' + (side ? margin + '–' + high : high + '–' + margin),
      )
      await expect(board(1)).toHaveText('')
    }
  }
  for (const width of [320, 360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    await expect
      .poll(
        () =>
          page.locator('.set-keys button,.set-teams button').evaluateAll((nodes) =>
            nodes
              .filter((n) => {
                const r = n.getBoundingClientRect()
                return (
                  r.width < 44 ||
                  r.height < 44 ||
                  r.left < 0 ||
                  r.right > innerWidth + 0.5 ||
                  n.clientWidth < n.scrollWidth - 1
                )
              })
              .map((n) => n.textContent),
          ),
        { message: 'width ' + width },
      )
      .toEqual([])
  }
})
test('straight sets need three presses and send from the same 390px screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { win, key, submit } = await score(page)
  await expect(submit).toBeDisabled()
  await expect(page.locator('.demo-ribbon')).toBeHidden()
  await win(0).click()
  await key(1).click()
  await expect(win(0)).toHaveAttribute('aria-pressed', 'true')
  await key(6).click()
  await expect(submit).toBeEnabled()
  await expect(submit).toBeInViewport({ ratio: 1 })
  await submit.click()
  await expect(page.getByText('Sent. Three to check it.', { exact: true })).toBeVisible()
})
test('undo is one key press, split sets have no guessed winner, a tie-break counts points and can be changed', async ({
  page,
}) => {
  const { win, key, board, submit } = await score(page)
  await win(1).click()
  await key(4).click()
  await win(0).click()
  await key(6).click()
  await expect(key(3)).toBeDisabled()
  await page.getByRole('button', { name: 'Super tie-break', exact: true }).click()
  await win(1).click()
  await key(8).click()
  await expect(board(2)).toHaveAccessibleName('Set 3 8–10')
  await expect(submit).toBeEnabled()
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(submit).toBeDisabled()
  await key(2).click()
  await expect(board(2)).toHaveAccessibleName('Set 3 2–10')
})
test('shortened nights and unfinished sets use the same permission checks', async ({ page }) => {
  const { win, key, board, submit } = await score(page)
  await win(1).click()
  await key(3).click()
  await page.getByText('Stopped there', { exact: true }).click()
  await expect(submit).toBeEnabled()
  await page.getByText('It didn’t end like that').click()
  await page.getByText('We ran out of time').click()
  const rows = page.locator('.timed-keys')
  await rows.first().getByText('2', { exact: true }).click()
  await expect(submit).toBeDisabled()
  await rows.last().getByText('2', { exact: true }).click()
  await expect(submit).toBeEnabled()
  await expect(board(1)).toHaveAccessibleName('Set 2 2–2')
})
test('keyboard actions apply outside sheets and never submit while the sheet is focused', async ({
  page,
}) => {
  const { board, submit } = await score(page)
  await page.getByText('It didn’t end like that').click()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('4')
  await page.keyboard.press('Escape')
  await expect(board(0)).toHaveText('')
  for (const key of ['ArrowLeft', '2', '3', 'Backspace', '4']) await page.keyboard.press(key)
  await expect(board(1)).toHaveAccessibleName('Set 2 6–4')
  await expect(submit).toBeEnabled()
})

test('practice has the same keys and a pretend preview without any saved sets or writes', async ({
  page,
}) => {
  const sent: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/api/') && r.method() !== 'GET') sent.push(r.method())
  })
  await page.goto('/#demo/first/practice')
  await expect(page.getByText('Pretend', { exact: true })).toBeVisible()
  await page.locator('.set-teams button').first().click({ timeout: 2000 })
  await page.getByRole('button', { name: '6–0', exact: true }).click()
  await page.getByRole('button', { name: '6–1', exact: true }).click()
  await page.getByText('See how it looks', { exact: true }).click()
  await expect(page.getByText('Pretend', { exact: true })).toBeVisible()
  await expect(page.locator('.practice-result')).toContainText('6–0, 6–1')
  await page.getByText('Change it', { exact: true }).click()
  await expect(page.locator('.pad-sets button').first()).toContainText('6')
  await expect(page.getByText('Pretend', { exact: true })).toBeVisible()
  expect(
    await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('riot.score'))),
  ).toEqual([])
  expect(sent).toEqual([])
})

test('other endings sit beside the keys on a wide screen, and Escape gives the focus back', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/match/score/score')
  const ways = page.getByRole('button', { name: 'It didn’t end like that', exact: true })
  await ways.focus()
  await ways.press('Enter')
  const menu = page.getByRole('dialog', { name: 'How did it end?' })
  await expect(menu).toBeVisible()
  if (await page.evaluate(() => matchMedia('(pointer:fine)').matches)) {
    const left = await page.locator('.pad-options').evaluate((node) => node.getBoundingClientRect().left)
    await expect.poll(() => menu.evaluate((n) => n.getBoundingClientRect().right)).toBeLessThan(left)
  }
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(ways).toBeFocused()
})

test('Enter submits a completed score from the pad but leaves a focused control alone', async ({
  page,
}) => {
  await page.goto('/#demo/match/score/score')
  const pad = page.locator('.set-stage')
  await pad.focus()
  await page.keyboard.press('Enter')
  await expect(pad).toBeVisible()
  for (const key of ['ArrowLeft', '3', '4']) await page.keyboard.press(key)
  const other = page.getByRole('button', { name: 'It didn’t end like that', exact: true })
  await other.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(other).toBeFocused()
  await pad.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.score-stamps')).toBeVisible()
})
