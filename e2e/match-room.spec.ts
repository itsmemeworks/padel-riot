import { expect, type Locator, type Page } from '@playwright/test'
import { it } from './intercepted'
import { HOUR } from '../shared/model'
import { playedNight } from './review-night'
import { contrast, lineCounts, picture } from './readability'

async function measure(page: Page, target: Locator, label: string) {
  await page.evaluate(async () => {
    await document.fonts.ready
    window.scrollTo(0, 0)
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    )
  })
  const box = await target.evaluate((el) => {
    const b = el.getBoundingClientRect()
    return { top: b.top, bottom: b.bottom, width: b.width, height: innerHeight }
  })
  console.log(label, box)
  await picture(page, label)
  expect.soft(box.top, label).toBeGreaterThanOrEqual(0)
  expect.soft(box.bottom, label).toBeLessThanOrEqual(box.height - 4)
  await expect.soft(target, label).toBeInViewport({ ratio: 1 })
}

const widths = [
  [390, 844],
  [820, 1180],
  [1440, 900],
] as const
for (const task of ['chat', 'score'] as const) {
  it('offline and build updates keep the ' + task + ' action in reach', async ({ page }) => {
    const n = await playedNight(page)
    try {
      n.h.advance(38 * HOUR)
      const score = task === 'score'
      await n.visit(score ? 'match/' + n.game + '/score' : 'chat/' + n.game)
      const target = page.locator(score ? '.pad-submit .btn.primary' : '.thread textarea')
      if (score) {
        await page.locator('.set-teams button').first().click()
        for (const name of ['6–2', '6–4'])
          await page.getByRole('button', { name, exact: true }).first().click()
        await expect(target).toBeEnabled()
      } else await target.fill('See you on the second court')
      const origin = new URL(page.url()).origin
      await page.route(origin + '/', (route) =>
        route.request().isNavigationRequest()
          ? route.continue()
          : route.fulfill({
              contentType: 'text/html',
              body: '<script type="module" src="/assets/index-Autumn.js"></script>',
            }),
      )
      await page.evaluate(() =>
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
      )
      const update = page.locator('.host-update')
      await expect(update).toBeVisible()
      expect.soft(await update.getByRole('button', { name: /Reload/ }).count()).toBe(0)
      if (score)
        await expect
          .soft(update)
          .toContainText('There’s a new version. We’ll wait till your score’s sent.')
      for (const phase of ['update', 'offline']) {
        if (phase === 'offline') {
          await page.route('**/api/riot**', (route) => route.abort())
          await page.evaluate(() => window.dispatchEvent(new Event('offline')))
          await expect(page.locator('.network-strip')).toBeVisible()
          await expect(update).toHaveCount(0)
          if (score) await expect(target).toBeDisabled()
        }
        for (const [width, height] of widths) {
          await page.setViewportSize({ width, height })
          await expect(target).toBeVisible()
          await measure(page, target, task + '-' + phase + '-' + width)
          if (!score) await expect(target).toHaveValue('See you on the second court')
        }
      }
    } finally {
      await n.close()
    }
  })
}

it('the bench can read why only the four can enter a result', async ({ page }) => {
  const n = await playedNight(page, 5)
  try {
    n.h.advance(38 * HOUR)
    const spectator = n.members.find((m) => !n.four.includes(m))!
    await n.visit('match/' + n.game, spectator)
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await expect(page.locator('.app').first()).toHaveClass(
        colorScheme === 'light' ? /\bday\b/ : /^(?!.*\bday\b)/,
      )
      const note = page.getByText('Waiting for one of the four to post the score. No pressure.', {
        exact: true,
      })
      await note.scrollIntoViewIfNeeded()
      await picture(page, 'bench-' + colorScheme)
      const ratio = await contrast(note)
      console.log(colorScheme, 'bench', ratio)
      expect.soft(ratio).toBeGreaterThanOrEqual(4.5)
    }
  } finally {
    await n.close()
  }
})

it('one approval keeps its count and the correct noun on the review tile', async ({ page }) => {
  const n = await playedNight(page)
  try {
    n.h.advance(38 * HOUR)
    await n.post()
    await n.visit('match/' + n.game, n.four[2])
    await page.setViewportSize({ width: 820, height: 1180 })
    for (const [lang, label] of [
      ['fr', 'Validations · 1 sur 4'],
      ['it', 'Conferme · 1 su 4'],
      ['pt', 'Aprovações · 1 de 4'],
    ]) {
      await page.evaluate((code) => localStorage.setItem('riot:language', code), lang)
      await page.reload()
      const score = page.locator('.match-body .score-tile')
      await expect(score).toContainText(label)
      await score.scrollIntoViewIfNeeded()
      await picture(page, 'one-vote-' + lang)
    }
  } finally {
    await n.close()
  }
})

it('a split court keeps one review action with a local deadline, then credits the winning pair', async ({
  page,
}) => {
  const n = await playedNight(page)
  try {
    n.h.advance(38 * HOUR)
    await n.post('4-6 6-3 4-6')
    const stage = 'match/' + n.game
    const viewer = n.four[2]
    const review = page.getByRole('button', { name: 'Review the score', exact: true })
    const hero = page.locator('.match-body .night-hook')
    const screen = page.locator('.match-body')
    const widths = [
      [820, 1180],
      [1180, 820],
      [1440, 900],
    ]
    for (const phase of ['check', 'waiting', 'final']) {
      if (phase === 'waiting') await n.approve(2)
      if (phase === 'final') {
        await n.approve(1)
        await n.approve(3)
        const m = await n.read()
        await viewer.act({ type: 'revealResult', game: n.game, round: m.review!.at })
      }
      await page.goto('about:blank')
      await n.visit(stage, viewer)
      if (phase === 'final') {
        const badge = page.locator('dialog.medal-moment')
        await badge.getByRole('button', { name: 'Close', exact: true }).click()
        await expect(badge).toHaveCount(0)
      }
      for (const [width, height] of widths) {
        await page.setViewportSize({ width, height })
        await expect(hero).toBeVisible()
        await expect(page.locator('.chat-room')).toBeVisible()
        await expect(screen.locator('.match-corner')).toHaveCount(1)
        await picture(page, phase + '-' + width)
        if (phase === 'check') {
          const sets = await lineCounts(hero.locator('h1'), ['4–6', '6–3', '4–6'])
          expect.soft(sets, 'set scores at ' + width).toEqual([1, 1, 1])
        }
        const text = await screen.innerText()
        expect.soft(text).not.toMatch(/Posted by|Confirm by|\d+:\d+:\d+|\bUTC\b/i)
        expect.soft(await screen.locator('h1').count()).toBe(1)
        expect.soft(await review.count()).toBe(phase === 'final' ? 0 : 1)
        expect.soft(await screen.locator('.reaction-strip').innerText()).not.toMatch(/^React$/i)
        if (phase === 'final') {
          expect
            .soft(await screen.getByRole('button', { name: 'Final score', exact: true }).count())
            .toBe(0)
          expect.soft(await hero.innerText()).toMatch(/you and.*two sets to one/is)
          expect.soft(await hero.innerText()).toMatch(/all four agreed/i)
          expect
            .soft(await page.getByRole('button', { name: 'Send the proof', exact: true }).count())
            .toBe(1)
          const lines = screen.locator('.score-tile .fixed-set')
          for (const [i, set] of [
            ['6', '4'],
            ['3', '6'],
            ['6', '4'],
          ].entries())
            expect.soft(await lines.nth(i).locator('b').allTextContents()).toEqual(set)
        } else {
          expect.soft(await hero.innerText()).toMatch(/counts once all four agree, or at \d{1,2}:\d{2}/i)
          await expect
            .soft(screen.locator('.score-tile'))
            .toContainText(phase === 'check' ? '1 of 4 approved' : '2 of 4 approved')
        }
      }
    }
    const share = page.getByRole('button', { name: 'Send the proof', exact: true })
    if (await share.isVisible()) {
      await share.click()
      await expect(page).toHaveURL(/\/share$/)
    }
  } finally {
    await n.close()
  }
})
