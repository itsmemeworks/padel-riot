import { test, expect } from '@playwright/test'

test('the decisive vote gives each player one result and an explicit share preview', async ({
  page,
}) => {
  await page.goto('/#demo/match/review/score')
  await page.getByRole('button', { name: 'That’s right', exact: true }).click()
  const result = page.getByRole('dialog', { name: 'Score confirmed' })
  await expect(result).toBeVisible()
  await expect(result).toContainText('Maya')
  await expect(result).toContainText('6–1')
  await expect(result.locator('.finish-rain i')).toHaveCount(page.viewportSize()!.width < 700 ? 26 : 44)
  await result.locator('h1').click()
  await expect(result).toHaveAttribute('data-final', 'true')
  await expect(result.locator('.finish-ladder [aria-current]')).toHaveCount(1)
  await expect(result.locator('.court-print')).toBeVisible()
  await expect(result.getByRole('button', { name: 'Send the proof' })).toBeVisible()
  const proof = result.getByRole('button', { name: 'Send the proof' })
  await proof.hover()
  await expect(proof).toHaveCSS('background-color', 'rgb(12, 18, 64)')
  await expect(result.locator('.finish-day')).toHaveCSS('color', 'rgb(12, 18, 64)')
  await proof.click()
  await expect(page.locator('.result-share')).toBeVisible()
  expect(await page.locator('.toast').count()).toBe(0)
  await page.reload()
  await expect(page.locator('.result-share')).toBeVisible()
  await expect(result).toHaveCount(0)
  await page.evaluate(() => {
    const current = JSON.parse(localStorage.getItem('riot:demo-v1')!)
    current.board.me = 'p1'
    localStorage.setItem('riot:demo-v1', JSON.stringify(current))
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/home')
  await page.reload()
  await expect(result).toBeVisible()
  await expect(result).toContainText('You lost.')
  await expect
    .poll(() =>
      result.evaluate(
        (el) =>
          el.getAnimations({ subtree: true }).filter((a) => Number(a.effect?.getTiming().duration) > 1)
            .length,
      ),
    )
    .toBe(0)
  await result.getByRole('button', { name: 'Close' }).click()
  await expect(result).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.club-header')).toBeVisible()
  await expect(result).toHaveCount(0)
})

test('loss has no rain and the excuse goes only to this game after confirmation', async ({ page }) => {
  await page.goto('/#demo/match/review/score')
  await page.getByText('That’s right', { exact: true }).click()
  await page.getByRole('dialog', { name: 'Score confirmed' }).waitFor()
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('riot:demo-v1')!)
    data.board.me = 'p1'
    localStorage.setItem('riot:demo-v1', JSON.stringify(data))
  })
  await page.reload()
  const reveal = page.getByRole('dialog', { name: 'Score confirmed' })
  await expect(reveal.getByText('You lost.', { exact: true })).toBeVisible()
  await expect(reveal.locator('.finish-rain')).toHaveCount(0)
  await reveal.getByText('Get your excuse in', { exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Excuse of the night' })
  const draft = dialog.getByRole('textbox')
  await draft.fill('That was clearly well over the line')
  const release = dialog.getByRole('button', { name: 'Put it in the chat' })
  await expect(release).toBeDisabled()
  await draft.fill('Wrong shoes.')
  await release.click()
  await expect(dialog).not.toBeVisible()
  await expect(reveal).toContainText('Wrong shoes.')
  await expect(reveal.getByText('Get your excuse in', { exact: true })).toHaveCount(0)
  await reveal.locator('button.finish-reward').filter({ hasText: 'Wrong shoes.' }).click()
  await expect(page).toHaveURL(/#demo\/chat\/review$/)
  await expect(page.getByText('Wrong shoes.', { exact: true }).first()).toBeVisible()
})

test('a drawn match has its own result, announcement and rematch, with no winner nags', async ({
  page,
}) => {
  await page.goto('/#demo/match/review/score')
  await page.getByRole('button', { name: 'That’s right', exact: true }).click()
  const result = page.getByRole('dialog', { name: 'Score confirmed' })
  await expect(result).toBeVisible()
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('riot:demo-v1')!)
    data.board.me = 'p1'
    data.board.group.games.find((x: { id: string }) => x.id === 'review').score = {
      sets: [
        [6, 4],
        [4, 6],
      ],
      timed: false,
      tiebreak: false,
    }
    localStorage.setItem('riot:demo-v1', JSON.stringify(data))
  })
  await page.reload()
  await expect(result.getByRole('heading', { name: /A draw\./ })).toBeVisible()
  await expect(result.locator('.finish-rain, .finish-ladder')).toHaveCount(0)
  await expect(result.getByText('Get your excuse in')).toHaveCount(0)
  await expect(result.getByRole('button', { name: 'Send it anyway' })).toBeVisible()
  await expect(result.locator('.finish-day')).toHaveCSS('color', 'rgb(12, 18, 64)')
  await result.getByRole('button', { name: /Finish it next/ }).click()
  await expect(page).toHaveURL(/#demo\/rematch\/review$/)
})
