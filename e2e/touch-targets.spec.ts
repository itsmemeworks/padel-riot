import { test, expect, type Page } from '@playwright/test'
import { players } from './match-players'

// Measure the controls themselves. A large icon or two overlapping hit areas
// must not fool the check into reporting a usable row.
async function targets(page: Page, scene: string) {
  const issues = await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const small = new Set<string>()
    const controls =
      'button,[role=button],[role=switch],[role=tab],.btn,summary,select,.site-nav a,.foot-links a,.sample-reactions a'
    for (const el of document.querySelectorAll<HTMLElement>(controls)) {
      const r = el.getBoundingClientRect()
      if (
        !r.width ||
        !r.height ||
        el.closest('[hidden],[inert]') ||
        getComputedStyle(el).visibility !== 'visible'
      )
        continue
      // An inline name can be shorter than its hit area. Check that the
      // entire 44px square really opens THIS player, including at the edges.
      const pad = el.querySelector<HTMLElement>(':scope > .person-hit')
      if (pad && el.matches('button.person-word')) {
        el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
        const box = pad.getBoundingClientRect()
        const label = el.getBoundingClientRect()
        if (
          box.width < 43.99 ||
          box.height < 43.99 ||
          box.left > label.left + 1 ||
          box.right < label.right - 1 ||
          box.top > label.top + 1 ||
          box.bottom < label.bottom - 1
        )
          small.add('Short tap area for ' + el.textContent)
        const left = box.left + (box.width - 44) / 2
        const top = box.top + (box.height - 44) / 2
        pixels: for (let y = 0; y < 44; y++) {
          for (let x = 0; x < 44; x++) {
            const hit = document.elementFromPoint(left + x + 0.5, top + y + 0.5)
            if (hit?.closest('button') !== el) {
              small.add('Blocked ' + el.textContent + ' at ' + [x, y] + ' by ' + hit?.className)
              break pixels
            }
          }
        }
      } else if (r.width < 43.99 || r.height < 43.99)
        small.add(
          [
            el.parentElement?.className,
            el.className || el.tagName,
            Math.floor(r.width),
            Math.floor(r.height),
          ].join(' '),
        )
    }
    for (const row of document.querySelectorAll(
      '.net-pair, .avatar-stack, .head-tools, .heat-table tr, .seg, .post-tools, .grid-pages, .race-track',
    )) {
      const children = [...row.querySelectorAll('button')]
        // Reveal-on-focus controls have no active hit area at rest.
        .filter((node) => getComputedStyle(node).pointerEvents !== 'none')
        .map((node) => node.getBoundingClientRect())
        .filter((r) => r.width && r.height)
      for (let i = 1; i < children.length; i++) {
        const left = children[i - 1],
          right = children[i]
        if (
          Math.min(left.right, right.right) > Math.max(left.left, right.left) + 1 &&
          Math.min(left.bottom, right.bottom) > Math.max(left.top, right.top) + 1
        )
          small.add('Overlap in ' + row.className)
      }
    }
    if (document.documentElement.scrollWidth > innerWidth + 1) small.add('Horizontal overflow')
    return [...small]
  })
  expect.soft(issues, scene).toEqual([])
}

test('buttons and player actions have 44px targets across the squad', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize(
    info.project.name === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  )
  for (const route of [
    '',
    'matches',
    'wrapped',
    'cups',
    'stats',
    'stats/pairs',
    'stats/rivals',
    'stats/records',
    'match/next',
    'match/score',
    'chat/next',
    'squad',
    'player/p0',
    'settings',
    'admin',
    'invite',
    'devices',
    'history',
    'achievements/p0',
  ]) {
    await page.goto('/#demo/' + (route || 'home'))
    await page.locator('.app-section:visible, .door-flow:visible').first().waitFor()
    await targets(page, route || 'home')
    if (route === 'chat/next') {
      await page.locator('.post-content').first().focus()
      await expect(page.locator('.post-tools').first().getByRole('button').last()).toHaveCSS(
        'pointer-events',
        'auto',
      )
      await targets(page, 'message in focus')
    }
  }
})
test('homepage controls and narrow rivalry grids keep the same tap area', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of info.project.name === 'mobile' ? [320, 360, 390, 430] : [744, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    for (const route of ['numbers', 'replay', 'targets', 'demo/stats/pairs']) {
      await page.goto('/#' + route)
      await page
        .locator(route.startsWith('demo') ? '.win-grid' : '#' + route)
        .first()
        .waitFor()
      await targets(page, route + ' ' + width)
    }
  }
})

test('C5 NEW-02 · the comma hugs a short name and every player keeps a separate tap target', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    const { game } = await s.act(0, { type: 'book', booking: s.booking })
    for (const [i, name] of ['Lex', 'Rio', 'Cam', 'Sky'].entries()) {
      await s.act(i + 1, { type: 'profile', name, courtName: name, alias: '' })
      await s.act(i + 1, { type: 'answer', game: game!, yes: true })
    }
    await s.act(0, { type: 'answer', game: game!, yes: false })
    await s.act(0, { type: 'lock', game: game!, mode: 'rotation', friendly: false })
    const row = (await s.get()).group.games.find((m) => m.id === game)!.records[0]
    await s.via(0, 'receipts/' + game + '/' + row.id)
    const line = page.locator('.pick-facts dd').filter({ hasText: 'Sky' }).first()
    const labels = ['Maya', 'Lex', 'Rio', 'Cam', 'Sky']
    expect(row.eligible).toHaveLength(4)
    await expect(line).toHaveText(row.eligible.map((id) => labels[s.roster.indexOf(id)]).join(', '))
    await line.scrollIntoViewIfNeeded()
    const gaps = await line.evaluate(async (node) => {
      await document.fonts.ready
      const labels = node.querySelectorAll('.player-label')
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
      const widths = []
      while (walker.nextNode()) {
        const offset = walker.currentNode.textContent?.indexOf(',') ?? -1
        if (offset < 0) continue
        const r = new Range()
        r.setStart(walker.currentNode, offset)
        r.setEnd(walker.currentNode, offset + 1)
        widths.push(r.getBoundingClientRect().left - labels[widths.length].getBoundingClientRect().right)
      }
      return widths
    })
    expect(
      await line
        .locator('.player-label')
        .evaluateAll(
          (links) => new Set(links.map((l) => Math.round(l.getBoundingClientRect().top))).size,
        ),
    ).toBe(1)
    expect(gaps).toHaveLength(3)
    for (const gap of gaps) expect(Math.abs(gap)).toBeLessThan(2)
    for (const name of ['Sky', 'Cam', 'Rio', 'Lex']) {
      const chip = line.getByRole('button', { name, exact: true })
      await expect(chip).toBeVisible()
      const bounds = await chip.boundingBox()
      expect(bounds!.height).toBeGreaterThanOrEqual(44)
      expect(bounds!.width).toBeGreaterThanOrEqual(44)
    }
  } finally {
    await s.cleanup()
  }
})

test('each portrait has room for a finger in head-to-head and carrying, even on a compact phone', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    for (const screen of ['teams', 'carry', 'rivals']) {
      await page.goto('/#demo/stats/' + screen)
      const diagram = page.locator(screen === 'carry' ? '.lift-scale' : '.net-pair').first()
      await expect(diagram).toBeVisible()
      await diagram.scrollIntoViewIfNeeded()
      await targets(page, screen + ' at ' + width)
    }
  }
})
