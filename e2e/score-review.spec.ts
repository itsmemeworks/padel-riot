import { test, expect } from '@playwright/test'

import { it } from './intercepted'
import { make } from '../test/host'
import { parseScore } from '../shared/csv'
import { localTime, HOUR } from '../shared/model'

async function stage(page: import('@playwright/test').Page, n: number, available?: () => number) {
  const h = make(':memory:', n)
  h.advance(Date.now() - h.rt.now!())
  const { members, admin, group } = await h.squad(n)
  const game = (
    await admin.act({
      type: 'book',
      booking: {
        ...localTime(h.rt.now!() + 36 * HOUR),
        venue: 'Rally',
        court: 'Court 2',
        minutes: 90,
        link: '',
      },
    })
  ).game!
  let visitor = admin
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/api/riot**', async (r) => {
    const req = r.request(),
      url = new URL(req.url())
    if (url.searchParams.has('wait')) return r.fulfill({ json: { unchanged: true } })
    const json = await visitor.hit(req.method() === 'POST' ? req.postDataJSON() : undefined, url.search)
    if (available && json.board) json.board.passes = { mine: true, ready: { [game]: available() } }
    await r.fulfill({ json })
  })
  const open = async (i = 0, home = false) => {
    visitor = members[i]
    await page.goto('about:blank')
    await page.goto('/#s/' + group + (home ? '' : '/match/' + game))
    await expect(page.locator('.main-body h1').first()).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
  }
  const reply = (i: number, yes = true) => members[i].act({ type: 'answer', game, yes })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  return {
    h,
    game,
    group,
    open,
    admin,
    button,
    members,
    reply,
    close: async () => {
      await page.unrouteAll({ behavior: 'wait' })
      h.db.close()
    },
  }
}

test('a sent score records the poster’s vote and keeps it visible after leaving the screen', async ({
  page,
}) => {
  await page.goto('/#demo/match/score/score')
  const pad = page.locator('.set-teams')
  await pad.locator('button').first().click()
  await page.getByRole('button', { name: '6–2', exact: true }).click()
  await page.getByRole('button', { name: '6–0', exact: true }).click()
  await page.getByText('Send it to the others', { exact: true }).click()
  const stamps = page.locator('.score-stamps [data-agreed=true]')
  await expect(stamps).toHaveCount(1)
  await expect(page.locator('.approve-countdown')).toContainText(/Counts at/)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.goBack()
  await expect(stamps).toHaveCount(1)
  await page.getByText('Say something in the chat').first().click()
  await expect(page).toHaveURL(/chat\/score/)
})
test('the vote from the last player closes the clock and the score can no longer be amended', async ({
  page,
}) => {
  await page.goto('/#demo/match/review/score')
  await expect(page.locator('.score-stamps [data-agreed=true]')).toHaveCount(3)
  await page.getByRole('button', { name: 'That’s right', exact: true }).click()
  await expect(page.locator('.score-recap')).toContainText('All four agreed')
  await expect(page.locator('.approve-countdown')).toHaveCount(0)
  await expect(page.getByText('No, it wasn’t', { exact: true })).toHaveCount(0)
})
test('changing one set pauses the vote and both versions remain visible', async ({ page }) => {
  await page.goto('/#demo/match/review/score')
  await page.getByText('No, it wasn’t', { exact: true }).click()
  await page.locator('.wrong-set button').last().click()
  await page.getByRole('button', { name: '6–2', exact: true }).click()
  await page.getByRole('button', { name: 'Say it was 6–2', exact: true }).click()
  await expect(page.getByText('The clock’s stopped')).toBeVisible()
  const choices = page.locator('.both-scores [role=radio]')
  await expect(choices).toHaveCount(2)
  await expect(choices.last()).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator('.both-scores .at-issue')).toHaveCount(2)
  await expect(page.locator('.both-scores')).toContainText('0 of 4')
  await choices.first().click()
  await page.getByRole('button', { name: 'It was 6–4', exact: true }).click()
  await expect(choices.first()).toHaveAttribute('aria-checked', 'true')
  await page.locator('.score-main > .btn.soft').click()
  await expect(page.locator('.score-recap')).toBeVisible()
  await expect(page.getByText('That score’s changed', { exact: true })).toHaveCount(0)
})

it('a late second score is intercepted before it can replace the first, even across tabs', async ({
  page,
}) => {
  const { h, admin, members, reply, game, open, button, close } = await stage(page, 4)
  try {
    for (let i = 0; i < 4; i++) await reply(i)
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await admin.act({ type: 'pair', game })
    h.advance(37 * HOUR)
    await open(0)
    await button('Add the score').first().click()
    await page.locator('.set-teams button').first().click()
    await button('6–2').click()
    await button('6–4').click()
    await members[1].act({ type: 'score', game, score: parseScore('6-0 6-1') })
    await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
    await expect(page.getByText('That score’s changed', { exact: true })).toBeVisible()
    await expect(button('Send it to the others')).toHaveCount(0)
    await button('Show me the new one').click()
    await expect(page.locator('.score-split')).toContainText('6–0, 6–1')
    await button('That’s right').click()
    for (let i = 2; i < 4; i++)
      await members[i].act({
        type: 'approve',
        game,
        round: (await admin.get()).board!.group.games[0].review!.at,
        change: false,
      })
    await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
    await expect(page.locator('.score-recap')).toBeVisible()
    await expect(page.locator('.app.club')).toHaveAttribute('data-moment', 'teams')
  } finally {
    await close()
  }
})

test('a ruling is a neutral decision and the four have one shared voting screen', async ({ page }) => {
  await page.goto('/#demo/match/review')
  await expect(page.getByRole('button', { name: 'Review the score', exact: true }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'That’s right', exact: true })).toHaveCount(0)
  await page.goto('/#demo/match/review/score')
  await page.getByText('No, it wasn’t', { exact: true }).click()
  await page.locator('.wrong-set button').last().click()
  await page.getByRole('button', { name: '6–2', exact: true }).click()
  await page.getByRole('button', { name: 'Say it was 6–2', exact: true }).click()
  await page.getByText('Settle it', { exact: true }).click()
  await expect(page.locator('.app.club')).toHaveAttribute('data-moment', 'work')
  const shade = await page
    .locator('.shared-set')
    .first()
    .evaluate((el) => {
      const card = el.closest('.score-version')!.children[0]
      return [getComputedStyle(el).color, getComputedStyle(card).color]
    })
  expect(shade[0]).toBe(shade[1])
})

it('a missing pass keeps an editable local draft until all four are covered and the player sends it', async ({
  page,
}) => {
  let n = 3
  const { h, admin, members, reply, game, open, button, close } = await stage(page, 4, () => n)
  try {
    for (let i = 0; i < 4; i++) await reply(i)
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await admin.act({ type: 'pair', game })
    h.advance(37 * HOUR)
    await open(0)
    await button('Add the score').first().click()
    await page.locator('.set-teams button').first().click({ timeout: 2500 })
    await button('6–2').click()
    await button('6–4').click()
    await button('Send it to the others').click()
    await expect(page.locator('.pass-ready')).toContainText('3 / 4')
    await expect(page.locator('.pad-sets')).toContainText('2')
    expect((await members[0].get()).board!.group.games[0].score).toBeUndefined()
    n = 4
    await button('Check again').click()
    await expect(page.getByText('All four ready.', { exact: true })).toBeVisible()
    expect((await members[0].get()).board!.group.games[0].score).toBeUndefined()
    await button('Send it to the others').click()
    await expect(page.locator('.score-stamps')).toBeVisible()
    expect((await members[0].get()).board!.group.games[0].score).toEqual(parseScore('6-2 6-4'))
  } finally {
    await close()
  }
})
test('check the four from a disputed score without changing the line-up or voting', async ({ page }) => {
  await page.goto('/#demo/match/review/score')
  await page.getByText('No, it wasn’t', { exact: true }).click()
  const teams = page.getByRole('button', { name: /Who played\? Match details/ })
  await expect(teams).toBeVisible({ timeout: 3000 })
  await teams.click()
  await expect(page).toHaveURL(/#demo\/match\/review$/)
  await expect(page.locator('.wrong-set')).toHaveCount(0)
  await page.goBack()
  await expect(teams).toBeVisible()
  await page.goBack()
  await expect(page.locator('.score-stamps [data-agreed=true]')).toHaveCount(3)
})

it('a score link explains the first missing step without revealing passes to a spectator', async ({
  page,
}) => {
  const { h, admin, reply, group, game, open, button, close } = await stage(page, 5, () => 3)
  async function explain(who: number, title: string) {
    await open(who)
    await page.goto('/#s/' + group + '/match/' + game + '/score')
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expect(page.locator('.pass-ready')).toHaveCount(0)
    await expect(page.locator('.set-keys')).toHaveCount(0)
  }
  try {
    await explain(0, 'Who’s with who?')
    await expect(button('Pick the four')).toHaveCount(0)
    for (let i = 0; i < 4; i++) await reply(i)
    await explain(0, 'Who’s with who?')
    await expect(button('Pick the four')).toBeVisible()
    await explain(4, 'Who’s with who?')
    await expect(button('Pick the four')).toHaveCount(0)
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await explain(0, 'Who’s with who?')
    await expect(button('Draw the teams')).toBeVisible()
    await admin.act({ type: 'pair', game, partner: (await admin.get()).board!.group.games[0].slots[1] })
    await explain(0, 'Play first. Score after.')
    await explain(4, 'Play first. Score after.')
    h.advance(37 * HOUR)
    await explain(4, 'Over to those four.')
    await expect(button('Back to the match')).toBeVisible()
  } finally {
    await close()
  }
})

it('the match details explain scoring and the manual shortcut opens with You pick selected', async ({
  page,
}) => {
  const { reply, group, game, open, admin, button, close } = await stage(page, 4)
  try {
    await open()
    const route = '/#s/' + group + '/match/' + game
    await page.goto(route + '/details')
    await button('Score').click()
    await expect(page.getByRole('heading', { name: 'Who’s with who?' })).toBeVisible()
    for (let i = 0; i < 4; i++) await reply(i)
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await page.reload()
    await page.setViewportSize({ width: 320, height: 720 })
    await page.addStyleTag({ content: 'html { font-size:200% !important }' })
    const option = page.getByText('Set the pairs yourselves', { exact: true })
    await expect(option).toBeVisible()
    const clear = await page.locator('.score-main .night-panel').evaluate((panel) => {
      panel.scrollIntoView({ block: 'end', behavior: 'instant' })
      return (
        panel.getBoundingClientRect().bottom <=
        document.querySelector('.score-foot')!.getBoundingClientRect().top + 1
      )
    })
    expect(clear).toBe(true)
    await option.click()
    await expect(page.getByRole('heading', { name: 'Go on then, you pick.' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Go on then, you pick.' })).toBeVisible()
    await page.goBack()
    await button('Draw the teams').click()
    await expect(page.getByRole('heading', { name: 'Who’s with who?' })).toBeVisible()
    await expect(page.getByText('One of these three, each as likely as the others.')).toBeVisible()
  } finally {
    await close()
  }
})

it('a score bookmark cannot jump ahead of a new team reveal', async ({ page }) => {
  const { admin, reply, group, game, open, close } = await stage(page, 4)
  try {
    for (let i = 0; i < 4; i++) await reply(i)
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await admin.act({ type: 'pair', game })
    await open(1)
    await page.goto('/#s/' + group + '/match/' + game + '/score')
    await expect(page.locator('.score-split')).toHaveCount(0)
    await expect(page.getByText('Watch the draw', { exact: true }).first()).toBeVisible()
  } finally {
    await close()
  }
})

for (const outcome of ['missing', 'accepted', 'refused'] as const) {
  it(`${outcome} score reply keeps the draft or shows the new receipt without sending twice`, async ({
    page,
  }) => {
    const { h, admin, reply, game, open, button, close } = await stage(page, 4)
    let attempts = 0
    try {
      for (let i = 0; i < 4; i++) await reply(i)
      await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
      await admin.act({ type: 'pair', game })
      h.advance(37 * HOUR)
      await open()
      await button('Add the score').first().click()
      await page.locator('.set-teams button').first().click()
      await button('6–2').click()
      await button('6–4').click()
      await page.route('**/api/riot**', async (route) => {
        const req = route.request()
        if (req.method() !== 'POST' || req.postDataJSON().action?.type !== 'score')
          return route.fallback()
        if (++attempts > 1) return route.fallback()
        if (outcome === 'refused')
          return route.fulfill({ status: 400, json: { error: 'Choose four players.' } })
        if (outcome === 'accepted') await admin.hit(req.postDataJSON(), new URL(req.url()).search)
        return route.abort('connectionreset')
      })
      await button('Send it to the others').click()
      if (outcome === 'missing') {
        const warning = page.locator('.score-unknown')
        await expect(warning).toContainText('We don’t know if that sent.')
        await expect(warning.locator('.pad-sets')).toContainText('2')
        await expect(warning.locator('.pad-sets')).toContainText('4')
        await expect(button('Send it to the others')).toHaveCount(0)
        await button('Check the match').click()
      }
      if (outcome === 'accepted') {
        await expect(page.locator('.score-stamps')).toBeVisible()
        await expect(page.locator('dialog[open]')).toHaveCount(0)
      } else {
        await expect(page.locator('.pad-sets')).toContainText('2')
        await expect(page.locator('.pad-sets')).toContainText('4')
        await expect(button('Send it to the others')).toBeEnabled()
        expect(attempts).toBe(1)
        await button('Send it to the others').click()
        await expect(page.locator('.score-stamps')).toBeVisible()
      }
      expect(attempts).toBe(outcome === 'accepted' ? 1 : 2)
      expect((await admin.get()).board!.group.games[0].score).toEqual(parseScore('6-2 6-4'))
    } finally {
      await close()
    }
  })
}
