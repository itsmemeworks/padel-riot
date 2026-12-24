import { test, expect, type Page } from '@playwright/test'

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
      if (r.width < 43.99 || r.height < 43.99)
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
      '.avatar-stack, .head-tools, .heat-table tr, .seg, .post-tools, .grid-pages, .race-track',
    )) {
      const children = [...row.querySelectorAll('button')]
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
    await page.goto('/#demo' + (route ? '/' + route : ''))
    await page.locator('.app-section:visible').first().waitFor()
    await targets(page, route || 'home')
  }
})
test('homepage controls and narrow rivalry grids keep the same tap area', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of info.project.name === 'mobile' ? [320, 360, 390, 430] : [744, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    for (const route of ['numbers', 'replay', 'targets', 'demo/stats/pairs']) {
      await page.goto('/#' + route)
      await page
        .locator(route.startsWith('demo') ? '.detailed-matrix' : '#' + route)
        .first()
        .waitFor()
      await targets(page, route + ' ' + width)
    }
  }
})
