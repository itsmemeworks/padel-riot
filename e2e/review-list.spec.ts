import { expect } from '@playwright/test'
import { it } from './intercepted'
import { playedNight } from './review-night'
import { picture } from './readability'
import { HOUR, confirmed } from '../shared/model'
import { parseScore } from '../shared/csv'

it('open score choices stay neutral in the calendar and the results list', async ({ page }) => {
  const n = await playedNight(page)
  try {
    n.h.advance(38 * HOUR)
    await n.post('4-6 3-6')
    const { game, four } = n
    const tickets = page.locator('.night-ticket-row')
    const rows = page.locator('.set-row')
    const preview = page.locator('.night-brief')
    const wide = page.viewportSize()!.width >= 1180
    const open = async (view: string, who: number) => {
      await page.goto('about:blank')
      await n.visit(view, four[who])
      await expect(view === 'matches' ? tickets : rows).toBeVisible()
    }
    await open('matches', 2)
    await picture(page, 'one-proposal')
    await expect(tickets.locator('.ticket-top .grow > small').first()).toContainText('In review')
    const original = await n.read()
    await four[1].act({
      type: 'suggest',
      game,
      round: original.review!.at,
      score: parseScore('6-4 6-3'),
    })
    const both = await n.read()
    expect(both.review!.approved).toEqual([both.slots[0]])
    expect(both.review!.change!.approved).toEqual([both.slots[1]])
    for (const who of [2, 0]) {
      await open('matches', who)
      await picture(page, 'calendar-dispute-' + who)
      const ticket = tickets.locator('.ticket-top strong')
      expect.soft(await ticket.textContent()).toBe('Two scores. One match.')
      if (wide) {
        expect.soft(await preview.locator('.court-print').count()).toBe(0)
        expect.soft(await preview.locator('.set-side[data-won]').count()).toBe(0)
      }
    }
    await open('matches/review', 2)
    await picture(page, 'results-dispute')
    expect.soft(await rows.locator('.set-side[data-won]').count()).toBe(0)
    expect.soft(await rows.locator('.set-outcome').textContent()).toBe('?')
    expect.soft(await rows.textContent()).toContain('Two scores. One match.')
    await rows.click()
    await expect(page.locator('.night-hook')).toBeVisible()
    await picture(page, 'match-dispute')
    const stamp = page.locator(':is(.night-hook, .night-match-plate, .match-corner) .court-print')
    expect.soft(await stamp.count()).toBe(0)
    const still = await n.read()
    expect(still.review).toEqual(both.review)
    expect(still.score).toEqual(original.score)
    for (const i of [2, 3, 1])
      await four[i].act({ type: 'approve', game, round: both.review!.change!.at, change: false })
    const final = await n.read()
    expect(confirmed(final, n.h.rt.now!())).toBe(true)
    expect(final.score).toEqual(original.score)
    expect(final.review!.change).toBeUndefined()
    await four[2].act({ type: 'revealResult', game, round: final.review!.at })
    await open('matches/results', 2)
    const badge = page.locator('dialog.medal-moment')
    await badge.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(badge).toHaveCount(0)
    await expect(rows).toBeInViewport()
    await picture(page, 'review-complete')
    await expect(rows.locator('.set-outcome')).toHaveText('W')
    await expect(rows.locator('.set-side[data-won] b')).toHaveText(['6', '6'])
    await expect(rows.locator('.set-side').first().locator('b')).toHaveText(['4', '3'])
  } finally {
    await n.close()
  }
})

it('a player on the bench can see both proposals without being asked to vote', async ({ page }) => {
  const n = await playedNight(page, 6)
  try {
    n.h.advance(38 * HOUR)
    await n.post('4-6 3-6')
    const spectator = n.members.find((p, i) => i && !n.four.includes(p))!
    const match = 'match/' + n.game
    await n.four[1].act({
      type: 'suggest',
      game: n.game,
      round: (await n.read()).review!.at,
      score: parseScore('6-4 6-3'),
    })
    const prior = (await n.read()).review!
    await n.visit('matches', spectator)
    const entry = page.locator('.night-ticket-row .ticket-action')
    await expect(entry).toBeVisible()
    expect.soft(await entry.textContent()).toBe('Open the match')
    await entry.click()
    const head = page.locator('.night-hook h1')
    await expect(head).toBeVisible()
    const primary = page.locator('.match-primary button')
    await expect(primary).toHaveText('Compare')
    await picture(page, 'bench-court')
    expect.soft(await head.textContent()).toBe('Two scores. One match.')
    expect.soft(await page.locator('.court-print').count()).toBe(0)
    const tile = page.locator('.score-tile')
    await expect(tile).toBeVisible()
    expect.soft(await tile.getAttribute('aria-label')).not.toBe('Pick the right score')
    expect.soft(await tile.locator('.fixed-set').count()).toBe(0)
    await primary.click()
    await expect(page.locator('.score-source')).toHaveCount(2)
    await expect(page.getByRole('radio')).toHaveCount(0)
    await n.visit(match + '/details', spectator)
    const action = tile.locator('button.btn')
    await expect(action).toBeVisible()
    await action.scrollIntoViewIfNeeded()
    await picture(page, 'bench-details')
    expect.soft(await action.textContent()).toBe('Compare')
    expect.soft(await tile.textContent()).not.toContain('Posted by')
    await action.click()
    const choices = page.getByRole('group', { name: 'Which score is right?' })
    await expect(choices).toBeVisible()
    await expect(choices.locator('.score-source')).toHaveCount(2)
    await expect(choices.getByRole('radio')).toHaveCount(0)
    const wait = page.getByText('The four who played have to pick one. Everyone else waits.')
    await expect(wait).toBeVisible()
    await picture(page, 'bench-choices')
    expect((await n.read()).review).toEqual(prior)
    await n.visit(match, n.four[3])
    await expect(head).toHaveText('Pick the right score')
    await expect(primary).toHaveText('Review the score')
    await n.visit(match + '/score', n.four[3])
    await expect(page.getByRole('radio')).toHaveCount(2)
    await n.visit(match, n.four[1])
    await expect(head).toContainText('Waiting for')
    await expect(primary).toHaveText('Compare')
    expect((await n.read()).review).toEqual(prior)
  } finally {
    await n.close()
  }
})

it('a Cup fixture does not announce either score while choices are still open', async ({ page }) => {
  const n = await playedNight(page, 5, undefined, true)
  try {
    n.h.advance(38 * HOUR)
    await n.post('4-6 3-6')
    const m = await n.read()
    const route = 'cups/' + m.cup + '/fixtures'
    const observer = n.members.find((member) => !n.four.includes(member))!
    await n.visit(route, observer)
    const ticket = page.locator('.season-ticket')
    await expect(ticket).toBeVisible()
    await expect(ticket).toContainText('Being agreed')
    await picture(page, 'cup-proposal')
    expect.soft(await ticket.innerText()).toContain('4–6, 3–6, not final')
    expect.soft(await ticket.ariaSnapshot()).toContain('4–6, 3–6, not final')
    await n.four[1].act({
      type: 'suggest',
      game: n.game,
      round: m.review!.at,
      score: parseScore('6-4 6-3'),
    })
    await page.reload()
    await expect(ticket).toBeVisible()
    await picture(page, 'cup-correction')
    for (const text of [await ticket.innerText(), await ticket.ariaSnapshot()]) {
      expect.soft(text).toContain('Two scores. One match.')
      expect.soft(text).not.toMatch(/4–6|6–4|3–6|6–3|not final/)
    }
    const disputed = await n.read()
    for (const i of [2, 3, 1])
      await n.four[i].act({
        type: 'approve',
        game: n.game,
        round: disputed.review!.change!.at,
        change: false,
      })
    const final = await n.read()
    expect(confirmed(final, n.h.rt.now!())).toBe(true)
    expect(final.score).toEqual(m.score)
    await page.reload()
    const result = page.locator('.season-fixture .season-result')
    await expect(result).toHaveText('6–4 6–3')
    await expect(result).toHaveAccessibleName(/Final · 6–4 6–3/)
    await expect(ticket).toHaveCount(0)
    await picture(page, 'cup-confirmed')
  } finally {
    await n.close()
  }
})

it('the voters open their own profiles from their score without casting a vote', async ({ page }) => {
  const n = await playedNight(page, 6)
  try {
    n.h.advance(38 * HOUR)
    await n.post()
    await n.approve(2)
    await n.approve(3)
    await n.four[1].act({
      type: 'suggest',
      game: n.game,
      round: (await n.read()).review!.at,
      score: parseScore('6-3 6-2'),
    })
    const review = (await n.read()).review!
    const groups = [review.approved, review.change!.approved]
    expect(groups.map((g) => g.length)).toEqual([3, 1])
    const bench = n.members.find((p, i) => i && !n.four.includes(p))!
    const cards = page.locator('.both-scores')
    const radios = cards.getByRole('radio')
    const voters = cards.locator('.score-votes')
    for (const role of ['bench', 'player', 'organiser']) {
      const member = role === 'bench' ? bench : role === 'player' ? n.four[1] : n.members[0]
      const route = role === 'organiser' ? '/ruling' : '/score'
      await n.visit('match/' + n.game + route, member)
      await expect(voters).toHaveCount(2)
      await expect(radios).toHaveCount(role === 'bench' ? 0 : 2)
      await picture(page, 'voters-' + role)
      expect.soft(await cards.locator('button button').count()).toBe(0)
      expect.soft(await cards.locator('.person-link:not(.score-votes *)').count()).toBe(0)
      for (const [i, ids] of groups.entries()) {
        const votes = voters.nth(i)
        await expect(votes).toContainText(ids.length + ' of 4')
        const people = votes.getByRole('button')
        expect
          .soft(await people.evaluateAll((nodes) => nodes.map((el) => el.dataset.formPlayer)))
          .toEqual(ids)
        for (const p of await people.all()) {
          await expect(p).toHaveAccessibleName(/\S/)
          const rect = (await p.boundingBox())!
          expect.soft(Math.min(rect.width, rect.height)).toBeGreaterThanOrEqual(44)
        }
      }
      if (role === 'player') {
        await expect(radios.last()).toBeChecked()
        await radios.last().press('ArrowLeft')
        await expect(radios.first()).toBeChecked()
        await expect(radios.first()).toBeFocused()
      }
      if (role === 'organiser') {
        await page.setViewportSize({ width: 320, height: 720 })
        await page.addStyleTag({ content: 'html { font-size:200% !important }' })
        await page.evaluate(() => document.fonts.ready.then(() => undefined))
        const bounds = await cards.evaluate((list) =>
          [...list.querySelectorAll('.score-version')].map((card) => {
            const outer = card.getBoundingClientRect()
            const faces = [...card.querySelectorAll('.person-link')].map((el) =>
              el.getBoundingClientRect(),
            )
            return (
              card.scrollWidth <= card.clientWidth + 1 &&
              faces.every(
                (box, i) =>
                  box.left >= outer.left &&
                  box.right <= outer.right &&
                  box.top >= outer.top &&
                  box.bottom <= outer.bottom &&
                  faces
                    .slice(0, i)
                    .every(
                      (prev) =>
                        box.left >= prev.right || box.top >= prev.bottom || box.right <= prev.left,
                    ),
              )
            )
          }),
        )
        expect(bounds).toEqual([true, true])
        const total = voters.last().getByText('1 of 4', { exact: true })
        const other = voters.first().getByText('3 of 4', { exact: true })
        const first = (await other.boundingBox())!
        const second = (await total.boundingBox())!
        expect(Math.abs(first.y + first.height - second.y - second.height)).toBeLessThanOrEqual(1)
        await total.evaluate((node) => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
        const rect = (await total.boundingBox())!
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
        await page.mouse.down()
        try {
          await expect(radios.last()).toHaveCSS('transform', 'none')
        } finally {
          await page.mouse.up()
        }
        await expect(radios.last()).toBeChecked()
        await picture(page, 'enlarged-vote')
      }
      const target = voters.first().getByRole('button').first()
      if (await target.count()) {
        await target.click()
        await expect(page).toHaveURL(new RegExp('/player/' + groups[0][0] + '$'))
      }
      expect((await n.read()).review).toEqual(review)
    }
  } finally {
    await n.close()
  }
})
