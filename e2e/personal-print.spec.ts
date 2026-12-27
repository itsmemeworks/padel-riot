import { test, expect, type Page } from '@playwright/test'
import { players } from './match-players'
import { picture } from './readability'
import { shift } from '../shared/model'
import { parseScore } from '../shared/csv'
test('the player poster prints the same position, percentage and run as the card, including the anonymous version', async ({
  page,
}) => {
  await page.goto('/#demo/player/p2')
  const stats = page.locator('.pass-figures')
  await expect(stats).toBeVisible()
  const place = await stats.locator('b').first().innerText()
  const wins = await stats.locator('b').nth(1).innerText()
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  const sheet = page.getByRole('dialog'),
    image = sheet.locator('.q-print img')
  await expect(image).toBeVisible()
  for (const visible of [true, false]) {
    if (!visible) await sheet.getByRole('switch', { name: /Names/ }).click()
    await expect(image).toHaveAttribute('alt', visible ? /Jay/ : /Player 1/)
    const alt = await image.getAttribute('alt')
    expect(alt).toContain(place)
    expect(alt).toContain(wins)
    expect(alt).toContain('in the league')
    expect(alt).toMatch(/in a row|Best run|Played/)
    if (!visible) expect(alt).not.toContain('Jay')
  }
})

test('a medal is ready to send without visiting Wrapped and its palette fits in one row', async ({
  page,
}) => {
  await page.goto('/#demo/achievements/p0/0')
  await expect(page.locator('.medal-detail')).toBeVisible()
  if (page.viewportSize()!.width < 768)
    await page.getByRole('dialog').getByRole('button', { name: 'Show it off' }).click()
  else await page.getByRole('button', { name: 'Share', exact: true }).click()
  const poster = page.locator('dialog.q-picture')
  await expect(poster.locator('.q-print img')).toHaveAttribute('alt', /First serve/i)
  const choices = poster.getByRole('group', { name: 'Colour' }).getByRole('button')
  await expect(choices).toHaveCount(3)
  await expect
    .poll(() =>
      choices.evaluateAll((es) => {
        const y = es.map((e) => e.getBoundingClientRect().top)
        return Math.max(...y) - Math.min(...y)
      }),
    )
    .toBeLessThanOrEqual(1)
  await poster.getByRole('switch', { name: /Names/ }).click()
  await expect(poster.locator('.q-print img')).toHaveAttribute('alt', /Player 1/)
  await expect(poster.locator('.q-print img')).not.toHaveAttribute('alt', /Maya/)
})

async function poster(page: Page, slug: string) {
  const image = page.locator('.q-picture .q-print img')
  await expect(image).toBeVisible()
  const sample = await image.evaluate(async (el) => {
    const picture = el as HTMLImageElement
    await picture.decode()
    const output = document.createElement('canvas')
    output.width = 360
    output.height = 450
    const p = output.getContext('2d')!
    p.drawImage(picture, 0, 0, 360, 450)
    const all = p.getImageData(19, 245, 322, 131).data
    const corner = p.getImageData(2, 300, 1, 1).data
    let marked = 0
    for (let i = 0; i < all.length; i += 4)
      if (Math.max(...[0, 1, 2].map((j) => Math.abs(corner[j] - all[i + j]))) > 50) marked++
    const centre = p.getImageData(180, 170, 1, 1).data
    return {
      marked,
      centre: [...centre],
      size: [picture.naturalWidth, picture.naturalHeight],
      alt: picture.alt,
    }
  })
  console.log(slug, sample)
  expect(sample.size).toEqual([1080, 1350])
  expect.soft(sample.marked).toBeGreaterThan(1800)
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('dialog').getByRole('button', { name: 'Download it' }).click(),
  ])
  expect(file.suggestedFilename()).toMatch(/^padel-riot-.+\.png$/)
  if (test.info().config.metadata.screenshots) await file.saveAs(test.info().outputPath(slug + '.png'))
  await picture(page, slug + '-preview')
  return sample
}

test('A player can share a first card, their form and best run, the wall and both teams without photos', async ({
  page,
  browser,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }),
  )
  const s = await players(browser, page, 4)
  const open = async (route: string) => {
    await s.via(0, route)
    await page.getByRole('button', { name: 'Share', exact: true }).click()
  }
  const hide = async (label: RegExp) => {
    const image = page.locator('.q-picture .q-print img')
    const old = await image.getAttribute('src')
    await page.locator('.q-picture').getByRole('switch', { name: label }).click()
    await expect(image).not.toHaveAttribute('src', old!)
  }
  try {
    const maya = s.roster[0]
    const player = 'player/' + maya
    await open(player)
    const start = await poster(page, 'debut')
    expect.soft(start.alt).toContain('No history. No excuses.')
    expect.soft(start.alt).not.toContain('%')
    await page.keyboard.press('Escape')
    await s.act(0, {
      type: 'history',
      rows: Array.from({ length: 5 }, (_, i) => ({
        booking: { ...s.booking, day: shift(s.booking.day, -24 + i) },
        slots: s.roster,
        score: parseScore(i === 3 ? '3-6 4-6' : '6-3 6-4'),
      })),
    })
    await s.act(0, { type: 'profile', name: 'Maya', courtName: 'Maya', alias: 'Mine.' })
    await page.reload()
    await expect(page.locator('.pass-figures')).toBeVisible()
    // The imported scores award the first badges before the next share.
    const award = page.locator('dialog.medal-moment')
    await expect(award).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(award).toHaveCount(0)
    await open(player)
    const card = await poster(page, 'form')
    expect.soft(card.alt).toContain('3 Best run')
    expect.soft(card.alt).not.toContain('1 in a row')
    expect.soft(card.alt).toContain('Last results, oldest first. W, W, W, L, W')
    expect.soft(card.alt).toContain('Mine.')
    await hide(/Names/)
    const anonymous = await poster(page, 'number')
    expect.soft(anonymous.alt).toContain('Player 1')
    expect.soft(anonymous.alt).not.toMatch(/Maya|Mine\./)
    await page.keyboard.press('Escape')
    await open('player/' + s.roster[2])
    const shortRun = await poster(page, 'appearances')
    expect.soft(shortRun.alt).toContain('5 Played')
    expect.soft(shortRun.alt).not.toMatch(/1 in a row|1 Best run/)
    await page.keyboard.press('Escape')
    await open('achievements/' + maya)
    const wall = await poster(page, 'wall')
    expect.soft(wall.alt).toMatch(/\d+ of \d+ badges/)
    await page.keyboard.press('Escape')
    await open('stats/teams')
    const teams = await poster(page, 'teams')
    expect.soft(teams.alt).toMatch(/4–1|1–4/)
    await hide(/Names/)
    const pair = await poster(page, 'teams-anonymous')
    expect.soft(pair.alt).toContain('Player 4')
    expect.soft(pair.alt).not.toMatch(/Maya|Finn|Jay|Zoe/)
    await page.keyboard.press('Escape')
    const photo = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 160
      const p = canvas.getContext('2d')!
      p.fillStyle = 'rgb(30,40,240)'
      p.fillRect(0, 0, 160, 160)
      return canvas.toDataURL('image/jpeg')
    })
    await s.act(0, { type: 'profile', name: 'Maya', alias: 'Mine.', courtName: 'Maya', photo })
    await page.reload()
    await open(player)
    const withFace = await poster(page, 'photo')
    expect.soft(withFace.centre[2]).toBeGreaterThan(210)
    await hide(/Faces/)
    const initials = await poster(page, 'initials')
    expect.soft(initials.centre[2]).toBeLessThan(200)
  } finally {
    await s.cleanup()
  }
})
