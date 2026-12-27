import { test, expect, type Page } from '@playwright/test'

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
