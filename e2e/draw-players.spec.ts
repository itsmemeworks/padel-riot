import { expect, test } from '@playwright/test'

test('Saved draw portraits and labels open the same player at different stage sizes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [i, kind] of ['work', 'draw'].entries()) {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#demo/receipts/score')
    await page.locator('.pick-line').getByRole('button', { name: 'Watch', exact: true }).nth(i).click()
    const film = page.locator('dialog.stage-draw')
    await expect(film).toHaveAttribute('data-moment', kind)
    await expect(film.locator('.draw-decide')).toBeVisible()
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    for (const [width, height, scale] of [
      [320, 568, 200],
      [390, 844, 100],
      [1024, 768, 100],
      [1440, 950, 100],
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate((n) => (document.documentElement.style.fontSize = n + '%'), scale)
      const field = film.locator('.draw-field')
      await field.scrollIntoViewIfNeeded()
      const result = await field.evaluate(async (root) => {
        // Give the resize observer and the court projection a frame each.
        await new Promise<void>((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        )
        const faces = Array.from(root.querySelectorAll('.draw-face'))
        const misses: string[] = []
        for (const face of faces) {
          const button = face.querySelector('button')
          for (const selector of ['.draw-disc', '.draw-name']) {
            const box = face.querySelector(selector)?.getBoundingClientRect()
            if (
              !button ||
              !box ||
              !button.contains(
                document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2),
              )
            ) {
              misses.push(face.textContent + ' ' + selector)
            }
          }
        }
        return { players: faces.length, misses }
      })
      expect.soft(result, kind + ' at ' + width).toEqual({ players: i ? 4 : 7, misses: [] })
    }
    if (i === 0) {
      await film.getByRole('button', { name: 'Close draw', exact: true }).click()
    } else {
      const ruby = film.getByRole('button', { name: 'Ruby', exact: true }).locator('.draw-name')
      const box = await ruby.boundingBox()
      await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2)
      await expect(page).toHaveURL(/#demo\/player\/p3$/)
    }
  }
})
