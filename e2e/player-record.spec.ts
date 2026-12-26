import { expect, test } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { history } from '../shared/model'
import { record, rankFrames } from '../shared/stats'
import { scoreSplits } from '../shared/season'
import { fits, players } from './match-players'
test('the player card, form, evidence and rivalry agree, including when a new player opens their own card', async ({
  page,
}) => {
  const g = makeDemo().group
  const games = history(g)
  const who = 'p2',
    r = record(games, who)
  await page.goto('/#demo/player/' + who)
  const card = page.locator('.pass-card')
  await expect(card.getByRole('heading')).toHaveText('Jay')
  await expect(card).toContainText(r.wins + '–' + r.losses)
  await expect(page.locator('.player-leads')).toHaveText(
    String(
      rankFrames(g.players, games)
        .at(-1)!
        .find((q) => q.id === who)!.leads,
    ),
  )
  await expect(page.locator('.turn-key')).toContainText(String(r.wins))
  await fits(page)
  if (page.viewportSize()!.width < 768)
    await page.locator('.player-sections').getByText('Scores', { exact: true }).click()
  const line = scoreSplits(r)[5]
  const proof = page.locator('.player-split').filter({ hasText: 'Tie-breaks won' }).first()
  await expect(proof).toContainText(line.won + ' of ' + line.total)
  await proof.getByRole('button').first().click()
  await expect(proof.locator('.q-result').first()).toBeVisible()
  await page.locator('.player-duel').getByRole('button', { name: 'Against Jay' }).click()
  await expect(page).toHaveURL(/stats\/rivals\/p0\/p2/)
  await page.goBack()
  await expect(card).toBeVisible()
  if (page.viewportSize()!.width < 768)
    await page.locator('.player-sections').getByText('People', { exact: true }).click()
  await page.locator('.connections').getByText('Other side', { exact: true }).click()
  await page.locator('.connections button[data-opponent]').first().click()
  await expect(page).toHaveURL(/stats\/rivals\/p2\/p/)
})
test('no league places or zero rates for a new player and everyone can reach the organiser', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 2)
  try {
    const other = await s.via(1, 'player/' + s.roster[0])
    await expect(other.locator('.pass-card')).toContainText('Maya')
    await expect(other.locator('.pass-card .admin-mark')).toHaveCount(1)
    await expect(other.locator('.player-blank')).toContainText('No history. No excuses.')
    await expect(other.locator('.player-page')).not.toContainText('%')
    await expect(other.locator('.player-page .form-dots')).toHaveCount(0)
    await expect(other.locator('.player-blank button')).toBeEnabled()
    await fits(other)
    await other.locator('.player-blank button').click()
    await expect(other).toHaveURL(/(ask|find)/)
  } finally {
    await s.cleanup()
  }
})
test('a retained Cup or match does not hide player navigation or tools', async ({ page }) => {
  for (const source of ['cups/preview', 'match/next', 'match/score/call']) {
    await page.goto('/#demo/' + source)
    const entry = page
      .locator('main .person-link:visible, .match-roll [data-form-player]:visible')
      .first()
    await entry.click()
    await expect(page.locator('main .pass-card')).toBeVisible()
    await expect(
      page.locator('#screen-tools').getByRole('button', { name: 'More', exact: true }),
    ).toBeVisible()
    await page.getByRole('banner').getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(source + '$'))
    await expect(entry).toBeVisible()
  }
})
