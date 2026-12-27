import { test, expect } from '@playwright/test'
import { picture } from './readability'
import { button, createHere, backup, privateCopy, sandboxClipboard } from './entry'
test('a failed copy never exposes a key, and a dismissed private link leaves a reminder through reload', async ({
  page,
}) => {
  await sandboxClipboard(page)
  const home = await createHere(page, 'The Lobs', 'Mo')
  await page.goto(home + '/kickoff')
  await backup(page).click()
  await page.evaluate(() => Reflect.set(window, 'blockCopy', true))
  await privateCopy(page).click()
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Couldn’t save')
  await expect(page.getByRole('dialog')).not.toContainText('Copied')
  await expect(page.getByRole('dialog').locator('input,textarea')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText('#recover')
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await page.goto(home)
  await expect(backup(page)).toBeVisible()
  await page.reload()
  await backup(page).click()
  await expect(page.getByRole('dialog')).toContainText('That link only shows once')
  await button(page, 'Make a new link').click()
  await privateCopy(page).press('Enter')
  await picture(page, 'private-copy')
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText('Copied')
  await expect(button(page, 'Download the file')).toBeVisible()
  await button(page, 'I’ve saved it').click()
  await button(page, 'Done').click()
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  await expect(backup(page)).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  await expect(backup(page)).toHaveCount(0)
})
test('a cancelled save keeps the reminder until the file stream closes', async ({ page }) => {
  const home = await createHere(page, 'The Lobs', 'Mo')
  await page.goto(home + '/kickoff')
  await backup(page).click()
  await page.evaluate(() => {
    let first = true
    Object.defineProperty(window, 'showSaveFilePicker', {
      value: async () => {
        if (first) {
          first = false
          throw new DOMException('User cancelled', 'AbortError')
        }
        return {
          createWritable: async () => ({
            write: async (text: string) => {
              if (!text.includes('#recover/')) throw Error('file did not contain a recovery link')
            },
            close: async () => Reflect.set(window, 'fileClosed', true),
          }),
        }
      },
    })
  })
  await button(page, 'Download the file').click()
  await expect(privateCopy(page)).toBeVisible()
  await button(page, 'Download the file').click()
  await expect(button(page, 'Done')).toBeVisible()
  expect(await page.evaluate(() => Reflect.get(window, 'fileClosed'))).toBe(true)
  await button(page, 'Done').click()
  await expect(page.getByRole('button', { name: 'Put your mates on it' })).toBeVisible()
  await expect(backup(page)).toHaveCount(0)
})

test('Copy feedback distinguishes the invite message, link and native share', async ({ page }) => {
  await sandboxClipboard(page)
  const home = await createHere(page, 'Soft Hands', 'Rae')
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }),
  )
  await page.goto(home + '/first/send')
  const dialog = page.getByRole('dialog')
  for (const label of ['Copy message and link', 'Just the link']) {
    await button(page, label).press('Enter')
    await expect(button(page, 'Sent it')).toBeVisible()
    await picture(page, label.startsWith('Just') ? 'link-copy' : 'message-copy')
    await expect(dialog.getByRole('status')).toHaveText('Copied')
    await expect(dialog).not.toContainText('#join/')
    await button(page, 'Pick another way').click()
    await expect(dialog).not.toContainText('Copied')
  }
  if ((page.viewportSize()?.width ?? 0) < 1080) {
    await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: async () => {} }))
    await button(page, 'Straight').click()
    await button(page, 'Send to the group chat').click()
    await expect(button(page, 'Sent it')).toBeVisible()
    await expect(dialog).not.toContainText('Copied')
  }
})

test('Reload before opening the backup offers to make a private link', async ({ page }) => {
  await sandboxClipboard(page)
  const home = await createHere(page, 'Top Spin', 'Mina')
  await page.goto(home + '/kickoff')
  await expect(backup(page)).toBeVisible()
  await page.reload()
  await backup(page).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await picture(page, 'never-seen')
  await expect(dialog).not.toContainText('only shows once')
  await button(page, 'Make my private link').click()
  await expect(privateCopy(page)).toBeVisible()
  await picture(page, 'new-link')
  await privateCopy(page).click()
  expect(
    await page.evaluate(() => {
      const copied = Reflect.get(window, 'testClipboard')
      const value = copied?.split('/').at(-1)
      return !!value && !JSON.stringify([localStorage, sessionStorage, location.href]).includes(value)
    }),
  ).toBe(true)
  await page.reload()
  await expect(dialog).toContainText('That link only shows once')
  await picture(page, 'seen-once')
})
