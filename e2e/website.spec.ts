import { test, expect } from '@playwright/test'
import { readFile, readdir } from 'node:fs/promises'
import { deployForBuild, upstream, website } from '../shared/source'

const folder = new URL('../build/website/', import.meta.url)
const html = new URL('index.html', folder)

test('the public website keeps the demo local and opens the right project and installer', async ({
  page,
}) => {
  expect((await readdir(folder)).sort()).toEqual(['cover.png', 'index.html'])
  const body = await readFile(html, 'utf8')
  expect(body).toContain("connect-src 'none'")
  expect(body).not.toContain('/api/riot')
  const errors: string[] = []
  const requests: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 100))
  })
  await page.route('**/*', (r) => {
    if (r.request().url() === website)
      return r.fulfill({ body, contentType: 'text/html; charset=utf-8' })
    requests.push(r.request().url())
    return r.abort()
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(website + '#join/private')
  await expect(page).toHaveURL(website + '#top')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', website)
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    website + 'cover.png',
  )
  await expect(page.locator('a[href="#app"],a[href="#create"]')).toHaveCount(0)
  const nav = page.locator('.public-nav')
  const github = nav.getByRole('link', { name: 'GitHub', exact: true })
  const host = nav.getByRole('link', { name: 'Self-host', exact: true })
  await expect(github).toHaveAttribute('href', upstream)
  await expect(host).toHaveAttribute('href', '#install')
  await expect(page.locator('.lead .beta-link')).toHaveAttribute(
    'href',
    'https://beta.padelriot.app/#create',
  )
  await expect(page.locator('.lead .app-link')).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/#app',
  )
  const start = page.viewportSize()!
  for (const width of [320, 360, 390, 740, 741, 820, 1024, 1152, 1440]) {
    await page.setViewportSize({ width, height: 840 })
    await expect(github).toBeVisible()
    await expect(host).toBeVisible()
    const overflow = await page.evaluate(async () => {
      await document.fonts.ready
      return Array.from(
        document.querySelectorAll<HTMLElement>(
          'html, .public-nav, .site-launch, .cloud-launch, .micro, .hosting, .host-choices, .host-future, .self-choice, .site-foot',
        ),
      )
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className || 'page')
    })
    expect(overflow, 'width ' + width).toEqual([])
    const right = await nav.evaluate((el) => el.getBoundingClientRect().right)
    expect(right).toBeLessThanOrEqual(width + 1)
  }
  await page.setViewportSize(start)
  const menu = nav.getByRole('button', { name: 'Navigation' })
  if (await menu.isVisible()) await menu.click()
  await nav.getByRole('link', { name: 'Hosting' }).click()
  await expect(page).toHaveURL(website + '#hosting')
  const choices = page.locator('#hosting')
  await expect(choices.getByText('Free beta', { exact: true })).toBeVisible()
  await expect(choices.getByText(/£1.49 per player per month/)).toBeVisible()
  await expect(choices.locator('.host-future a')).toHaveAttribute(
    'href',
    'https://cloud.padelriot.app/#create',
  )
  await expect(choices.getByRole('link', { name: 'View on GitHub' })).toHaveAttribute('href', upstream)
  const community = choices.getByRole('link', { name: 'Join the discussion' })
  await expect(community).toHaveAttribute('href', upstream + '/discussions/5')
  await expect(community).toHaveAttribute('rel', 'noreferrer')
  await choices.getByRole('link', { name: 'Start Cloudflare setup' }).click()
  await expect(page).toHaveURL(website + '#install')
  const code = page.getByLabel('Your private setup code', { exact: true })
  await expect(code).toHaveAttribute('type', 'password')
  await expect(code).toHaveValue(/.{24,}/)
  const deploy = page.getByRole('link', { name: 'Deploy to Cloudflare' })
  await expect(deploy).toHaveAttribute('href', deployForBuild())
  await expect(deploy).toHaveAttribute('rel', 'noreferrer')
  await expect(page.getByText(/Paste your code into RIOT_SETUP_CODE/)).toBeVisible()
  const practice = page.getByRole('link', { name: 'Try organiser setup first' })
  const original = await code.inputValue()
  await page.getByRole('button', { name: 'Show code' }).click()
  await practice.click()
  await expect(page.getByText('Practice run', { exact: true })).toBeVisible()
  await expect(code).toHaveCount(0)
  await expect(page).toHaveURL(website + '#install/practice')
  await page.getByRole('link', { name: 'Exit', exact: true }).click()
  await expect(page).toHaveURL(website + '#install')
  await expect(code).toHaveAttribute('type', 'password')
  await expect(code).toHaveValue(original)
  await practice.click()
  for (const name of [
    'Continue',
    'Continue',
    'Preview squad',
    'Try saving the link',
    'Continue to invites',
  ])
    await page.getByRole('button', { name, exact: true }).click()
  await expect(page.getByRole('link', { name: 'Exit', exact: true })).toHaveAttribute('href', '#install')
  await page.getByRole('link', { name: 'Back to setup', exact: true }).click()
  await expect(code).toHaveValue(original)
  await practice.click()
  await page.goBack()
  await expect(code).toHaveValue(original)
  expect(
    await page.evaluate(
      (value) =>
        [
          location.href,
          JSON.stringify(history.state),
          JSON.stringify(localStorage),
          JSON.stringify(sessionStorage),
        ].some((s) => s?.includes(value)),
      original,
    ),
  ).toBe(false)
  await page.goto(website + '#numbers')
  const chat = page.locator('.thursday-chat')
  await page.getByRole('button', { name: /Maya against Finn,/ }).click()
  await expect(chat).toContainText('off the glass')
  await page.getByRole('button', { name: 'Partners', exact: true }).click()
  await page.getByRole('button', { name: /Liv with Finn,/ }).click()
  await expect(chat).toContainText('both called “yours”')
  await page.goto(website + '#install')
  await expect(code).not.toHaveValue(original)
  await expect(code).toHaveAttribute('type', 'password')
  await expect(deploy).toHaveAttribute('href', deployForBuild())
  expect(requests).toEqual([])
  expect(errors).toEqual([])
})

test('links in the README open the exact two players and share only their public comparison', async ({
  page,
}) => {
  const body = await readFile(html, 'utf8')
  await page.route('**/*', (r) =>
    r.request().url().startsWith(website)
      ? r.fulfill({ body, contentType: 'text/html; charset=utf-8' })
      : r.abort(),
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  })
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8')
  const links = [
    ...readme.matchAll(/https:\/\/[^\s)]+\/#numbers\/(?:partners|rivals)\/[a-z]+\/[a-z]+/g),
  ].map((m) => m[0])
  expect(links.length).toBeGreaterThanOrEqual(4)
  const chat = page.locator('.thursday-chat')
  for (const link of links) {
    const [, mode, left, right] = new URL(link).hash.split('/')
    await page.goto(link)
    await expect(page.locator('.fight-person b')).toHaveText(
      [left, right].map((x) => x[0].toUpperCase() + x.slice(1)),
    )
    await expect(
      page.getByRole('button', { name: mode === 'partners' ? 'Partners' : 'Rivals', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(chat).toBeInViewport()
    await expect(page.locator('.face-card')).toBeInViewport()
    await chat.getByRole('button', { name: 'Share pair' }).click()
    await expect(chat.getByLabel('Text to share')).toHaveValue(link)
  }
  await page.goto(website + '#numbers/rivals/maya/finn')
  await page.getByRole('button', { name: 'Partners', exact: true }).click()
  await expect(page).toHaveURL(website + '#numbers/partners/maya/finn')
  await page.reload()
  await expect(chat).toContainText('I thought you meant the point.')
  await page.goto(website + '#numbers/partners/maya/maya')
  await expect(page).toHaveURL(website + '#top')
  await page.goto(website + '#numbers/partners/maya/unknown')
  await expect(page).toHaveURL(website + '#top')
})
