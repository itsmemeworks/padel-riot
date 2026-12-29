import { test, expect, type Locator, type Page } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { picture } from './readability'

async function stats(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?lang=en#demo/stats')
  await page.locator('.head-tools .q-tool:has(.lucide-share-2)').click()
  const sheet = page.locator('.q-picture')
  await expect(sheet.locator('.q-print img')).toBeVisible()
  return sheet
}

test('coming back from the share sheet keeps the same private poster and makes no delivery claim', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let attempt = 0
    Object.defineProperties(navigator, {
      canShare: { configurable: true, value: ({ files }: ShareData) => files?.length === 1 },
      share: {
        configurable: true,
        value: async (data: ShareData) => {
          const file = data.files![0]
          Reflect.set(window, 'pictureKeys', [...Object.keys(data), file.type, file.size > 0])
          if (++attempt === 1) throw new DOMException('Closed', 'AbortError')
          if (attempt === 3) throw new DOMException('Unavailable', 'NotAllowedError')
        },
      },
    })
  })
  const sheet = await stats(page)
  const hide = sheet.getByRole('switch', { name: /Names/ })
  await hide.click()
  const preview = sheet.locator('.q-print img')
  await expect(preview).toBeVisible()
  const href = await preview.getAttribute('src')
  const share = sheet.getByRole('button', { name: 'Share it', exact: true })
  for (const outcome of ['cancel', 'return', 'blocked']) {
    await share.click()
    await expect(sheet.getByRole('status')).toContainText(
      outcome === 'blocked' ? 'The picture didn’t save' : 'Still here if you want it.',
    )
    await expect(preview).toHaveAttribute('src', href!)
    await expect(hide).toHaveAttribute('aria-checked', 'false')
    expect(await page.evaluate(() => Reflect.get(window, 'pictureKeys'))).toEqual([
      'files',
      'image/png',
      true,
    ])
  }
  await expect(sheet.getByRole('button', { name: 'Download it' })).toBeVisible()
})

test('the fallback copies only the image from the preview and a blocked clipboard still offers a download', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let n = 0
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
    Object.defineProperty(window, 'ClipboardItem', {
      configurable: true,
      value: class {
        constructor(readonly items: Record<string, File>) {}
      },
    })
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        write: async ([{ items }]: { items: Record<string, File> }[]) => {
          Reflect.set(window, 'mime', Object.keys(items))
          if (n++) throw new DOMException('Denied', 'NotAllowedError')
        },
      },
    })
  })
  const sheet = await stats(page)
  const copy = sheet.getByRole('button', { name: 'Copy image', exact: true })
  await expect(copy).toBeVisible()
  for (const width of [320, 1440, 390]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 })
    await copy.press('End')
    await expect(copy).toBeFocused()
    await expect(copy).toBeInViewport({ ratio: 1 })
    const focus = await copy.evaluate((button) => {
      const area = button.closest('.sheet-scroll')!
      const start = area.getBoundingClientRect().left + area.clientLeft
      const box = button.getBoundingClientRect()
      const style = getComputedStyle(button)
      const extent = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
      return {
        visible: button.matches(':focus-visible'),
        extent,
        left: box.left - start,
        right: start + area.clientWidth - box.right,
      }
    })
    await picture(page, 'copy-focus-' + width)
    expect(focus.visible).toBe(true)
    expect(focus.extent).toBeGreaterThanOrEqual(7)
    expect.soft(focus.left).toBeGreaterThanOrEqual(focus.extent)
    expect.soft(focus.right).toBeGreaterThanOrEqual(focus.extent)
  }
  await copy.click()
  await expect(sheet.getByRole('status')).toHaveText('Copied. Paste it anywhere.')
  expect(await page.evaluate(() => Reflect.get(window, 'mime'))).toEqual(['image/png'])
  await copy.click()
  await expect(sheet.getByRole('status')).toContainText('Save the card')
  const download = page.waitForEvent('download')
  await sheet.getByRole('button', { name: 'Download it' }).click()
  expect((await download).suggestedFilename()).toMatch(/\.png$/)
  await expect(sheet.getByRole('status')).toContainText('Download started.')
})

test('the short Words action keeps its word together at double text size', async ({ page }) => {
  const sheet = await stats(page)
  await page.evaluate(() => document.documentElement.style.setProperty('font-size', '200%', 'important'))
  const text = sheet.locator('.q-share-foot button').last()
  await expect(text).toContainText('Words')
  expect(
    await text.evaluate((button) => {
      const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT)
      let word: Node | null
      while ((word = walker.nextNode()))
        if (word.textContent?.trim() === 'Words') {
          const range = document.createRange()
          range.selectNodeContents(word)
          return range.getClientRects().length
        }
      return 0
    }),
  ).toBe(1)
})

async function replacePreview(button: Locator, preview: Locator) {
  const old = await preview.getAttribute('src')
  await button.press('Space')
  await expect(button).toBeFocused()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  await expect(preview).toBeVisible()
  await expect(preview).not.toHaveAttribute('src', old!)
}

for (const cup of [false, true]) {
  test(`a ${cup ? 'Cup' : 'match'} save stays with that preview on a round trip`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
    })
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    if (cup) {
      await page.goto('/?lang=en#demo/cups/start')
      await button('Start a Mini Cup').click()
      await button('Start it and tell everyone').click()
      await button('Finish season').click()
      await button('Share Cup table').click()
    } else {
      const game = makeDemo().group.games.find((m) => m.id.startsWith('demo-') && m.score)!
      await page.goto('/?lang=en#demo/match/' + game.id + '/share')
    }
    const preview = page.locator(cup ? '.poster-art img' : '.proof-stage img')
    const status = page.locator(cup ? '.poster-output [role=status]' : '.proof-foot [role=status]')
    await expect(preview).toBeVisible()
    const save = button('Save the picture')
    await expect(save).toBeEnabled()
    let downloads = 0
    page.on('download', () => downloads++)
    const download = page.waitForEvent('download')
    await save.press('Enter')
    expect(await (await download).failure()).toBeNull()
    await expect(save).toBeFocused()
    await expect(status).toHaveText('Download started.')
    await replacePreview(button(cup ? 'Tall, everyone' : 'Big score'), preview)
    await expect(status).toHaveCount(0)
    await replacePreview(button(cup ? 'Square, top five' : 'Court'), preview)
    expect(downloads).toBe(1)
    expect(await status.count()).toBe(0)
  })
}

async function settleTransfer(page: Page, fail: boolean) {
  await page.evaluate(async (fail) => {
    Reflect.get(window, 'completeTransfer')(fail)
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  }, fail)
}

for (const fail of [false, true]) {
  test(`late clipboard ${fail ? 'failure' : 'success'} cannot replace the newer result`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperties(navigator, {
        share: { configurable: true, value: undefined },
        clipboard: {
          configurable: true,
          value: {
            writeText: () =>
              new Promise<void>((resolve, reject) => {
                Reflect.set(window, 'completeTransfer', (fail: boolean) =>
                  fail ? reject(new DOMException('Denied', 'NotAllowedError')) : resolve(),
                )
              }),
          },
        },
      })
    })
    const sheet = await stats(page)
    const status = sheet.locator('.q-transfer')
    await sheet.getByRole('button', { name: 'Words', exact: true }).press('Space')
    expect(await page.evaluate(() => Reflect.has(window, 'completeTransfer'))).toBe(true)
    if (fail) {
      const image = sheet.locator('.q-print img')
      await replacePreview(sheet.getByRole('button', { name: 'Night', exact: true }), image)
      await replacePreview(sheet.getByRole('button', { name: 'Club colours' }), image)
    }
    const download = page.waitForEvent('download')
    const save = sheet.getByRole('button', { name: 'Download it' })
    await save.press('Enter')
    expect(await (await download).failure()).toBeNull()
    await expect(status).toContainText('Download started.')
    await settleTransfer(page, fail)
    expect(await status.innerText()).toContain('Download started.')
    await expect(sheet.locator('textarea')).toHaveCount(0)
    await expect(save).toBeFocused()
  })
}

test('a blocked share on an earlier preview leaves the current picture available', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperties(navigator, {
      canShare: { configurable: true, value: () => true },
      share: {
        configurable: true,
        value: () =>
          new Promise<void>((_, reject) => {
            Reflect.set(window, 'completeTransfer', () =>
              reject(new DOMException('Denied', 'NotAllowedError')),
            )
          }),
      },
    })
  })
  const sheet = await stats(page)
  const share = sheet.getByRole('button', { name: 'Share it' })
  const preview = sheet.locator('.q-print img')
  await share.press('Space')
  await replacePreview(sheet.getByRole('button', { name: 'Night', exact: true }), preview)
  await replacePreview(sheet.getByRole('button', { name: 'Club colours' }), preview)
  await settleTransfer(page, true)
  expect(await sheet.locator('.q-transfer').innerText()).toBe('')
  await expect(share).toBeEnabled()
})

test('returning to a style waits for a fresh file after its previous URL was revoked', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
  })
  const sheet = await stats(page)
  const save = sheet.getByRole('button', { name: 'Download it' })
  const preview = sheet.locator('.q-print img')
  const old = await preview.getAttribute('src')
  await page.evaluate((old) => {
    const revoke = URL.revokeObjectURL.bind(URL)
    URL.revokeObjectURL = (url: string) => {
      if (url === old) Reflect.set(window, 'oldFileRevoked', true)
      revoke(url)
    }
    const toBlob = HTMLCanvasElement.prototype.toBlob
    const pending: (() => void)[] = []
    Reflect.set(window, 'pending', pending)
    HTMLCanvasElement.prototype.toBlob = function (...args) {
      pending.push(() => toBlob.apply(this, args))
    }
    Reflect.set(window, 'resumeDrawing', () => {
      HTMLCanvasElement.prototype.toBlob = toBlob
      for (const draw of pending) draw()
    })
  }, old)
  const pending = () => page.evaluate(() => Reflect.get(window, 'pending').length)
  await sheet.getByRole('button', { name: 'Night', exact: true }).press('Space')
  await expect.poll(pending).toBeGreaterThan(0)
  expect(await page.evaluate(() => Reflect.has(window, 'oldFileRevoked'))).toBe(true)
  await expect(save).toBeDisabled()
  const count = await pending()
  await sheet.getByRole('button', { name: 'Club colours' }).press('Space')
  await expect.poll(pending).toBeGreaterThan(count)
  expect.soft(await preview.count()).toBe(0)
  expect.soft(await save.isEnabled()).toBe(false)
  await page.evaluate(() => Reflect.get(window, 'resumeDrawing')())
  await expect(preview).toBeVisible()
  await expect(preview).not.toHaveAttribute('src', old!)
  await expect(save).toBeEnabled()
})
