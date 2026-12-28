import { readFile } from 'node:fs/promises'
import { test, expect, type Page } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { picture } from './readability'

const match = makeDemo().group.games.find((m) => m.id.startsWith('demo-') && m.score)!

async function clear(page: Page, step: string) {
  const toast = page.locator('.one-message .toast')
  await toast.focus()
  await expect(toast).toBeInViewport({ ratio: 1 })
  const collisions = await toast.evaluate(async (notice) => {
    await document.fonts.ready
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
    const box = notice.getBoundingClientRect()
    const targets = document.querySelectorAll(
      '.result-share button, .poster-tools small, .proof-privacy p, .result-share [role=status], .result-share header h1',
    )
    const problems: string[] = []
    for (const el of [notice, ...targets]) {
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height || el.closest('dialog')) continue
      const x = Math.min(r.right, box.right) - Math.max(r.left, box.left)
      const y = Math.min(r.bottom, box.bottom) - Math.max(r.top, box.top)
      const name = el.getAttribute('aria-label') || el.textContent
      if (el !== notice && x > 0.05 && y > 0.05) problems.push(name + ' overlaps by ' + y)
      if (el === notice || el.matches('header button, .proof-foot button')) {
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        if (r.top >= 0 && r.bottom <= innerHeight && !el.contains(hit)) problems.push(name + ' covered')
      }
    }
    return problems
  })
  await picture(page, step)
  expect.soft(collisions, step).toEqual([])
}

for (const kind of ['match', 'cup']) {
  test(kind + ' sharing leaves notices, privacy and close controls in reach', async ({ page }, info) => {
    const desktop = info.project.name === 'desktop'
    const large = info.project.name !== 'phone'
    const width = desktop ? 1440 : large ? 390 : 320
    const height = desktop ? 900 : large ? 844 : 568
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
    })
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await page.goto('/?lang=en#demo/cups/start')
    if (large)
      await page.evaluate(() =>
        document.documentElement.style.setProperty('font-size', '200%', 'important'),
      )
    await button('Start a Mini Cup').click()
    await button('Start it and tell everyone').click()
    await button('Finish season').click()
    const toast = page.locator('.one-message .toast')
    await expect(toast).toHaveText('Demo results updated')
    if (kind === 'match') {
      const proof = new URL(page.url())
      proof.hash = 'demo/match/' + match.id + '/share'
      await page.goto(proof.href)
      await expect(page.locator('.proof-stage img')).toBeVisible()
      if (!desktop) await expect(page.locator('.proof-foot button')).toBeInViewport({ ratio: 1 })
    } else {
      await button('Share Cup table').click()
      await expect(page.locator('.poster-export .league-card img')).toBeVisible()
    }
    const close = page.locator('.result-share header button')
    await expect(close).toBeInViewport({ ratio: 1 })
    await clear(page, kind + '-open')
    if (kind === 'cup') {
      const choices = page.locator('.poster-tools fieldset button')
      await expect(choices).toHaveText(['Club colours', 'Night', 'Square, top five', 'Tall, everyone'])
      const split = await choices.evaluateAll((buttons) =>
        buttons.flatMap((button) => {
          const node = button.firstChild!
          const range = document.createRange()
          return [...node.textContent!.matchAll(/\S+/gu)].flatMap((part) => {
            range.setStart(node, part.index!)
            range.setEnd(node, part.index! + part[0].length)
            return range.getClientRects().length > 1 ? [part[0]] : []
          })
        }),
      )
      expect.soft(split, 'Whole words on both Cup choices').toEqual([])
      const privacy = page.getByRole('switch', { name: 'Names and faces' })
      await privacy.press('Space')
      await expect(privacy).toHaveAttribute('aria-checked', 'false')
      await expect(page.locator('.poster-tools .proof-menu small')).toHaveText('Numbers only')
      await expect(page.locator('.poster-export .league-card img')).toHaveAttribute(
        'alt',
        /Player [1-9]/,
      )
      await clear(page, 'cup-numbers')
    }
    const note = page.locator(kind === 'cup' ? '.poster-tools > small' : '.proof-privacy')
    await note.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'end' }))
    await clear(page, kind + '-privacy')
    if (width === 320) {
      const frame = page.locator(kind === 'match' ? '.proof-stage img' : '.poster-art img')
      await expect(toast).toBeVisible()
      const download = page.waitForEvent('download')
      await button('Save the picture').click()
      const file = info.outputPath(kind + '-artwork.png')
      await (await download).saveAs(file)
      const png = await readFile(file)
      expect(png.readUInt32BE(16)).toBe(1080)
      expect(png.readUInt32BE(20)).toBe(1080)
      const same = await frame.evaluate(
        async (img, data) => {
          const disk = new Image()
          disk.src = 'data:image/png;base64,' + data
          await disk.decode()
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 1080
          const ctx = canvas.getContext('2d')!
          const pixels = (image: HTMLImageElement) => {
            ctx.clearRect(0, 0, 1080, 1080)
            ctx.drawImage(image, 0, 0)
            return ctx.getImageData(0, 0, 1080, 1080).data
          }
          const shown = pixels(img as HTMLImageElement)
          return pixels(disk).every((value, i) => value === shown[i])
        },
        png.toString('base64'),
      )
      expect(same).toBe(true)
      await expect(toast).toBeVisible()
    }
    if (kind === 'match') await toast.press('Enter')
    else await toast.click()
    await expect(toast).toHaveCount(0)
    const sheet = page.locator('.result-share')
    await expect
      .poll(() => sheet.evaluate((e) => getComputedStyle(e).getPropertyValue('--notice-room')))
      .toBe('')
    await close.scrollIntoViewIfNeeded()
    await expect(close).toBeInViewport({ ratio: 1 })
    await picture(page, kind + '-dismissed')
    await close.click()
    await expect(page.locator('.result-share')).toHaveCount(0)
  })
}
