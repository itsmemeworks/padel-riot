import { expect, type Page } from '@playwright/test'
export const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
// A write-only clipboard double. Never touch the host clipboard or display a bearer value.
export async function sandboxClipboard(p: Page) {
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          if (Reflect.get(window, 'blockCopy')) throw Error('denied')
          Reflect.set(window, 'testClipboard', text)
        },
      },
    })
  })
}
export async function clipboard(p: Page): Promise<string> {
  return p.evaluate(() => {
    const value = Reflect.get(window, 'testClipboard')
    Reflect.deleteProperty(window, 'testClipboard')
    return value ?? ''
  })
}
export async function createHere(page: Page, name: string, owner: string) {
  await page.goto('/#create')
  await page.getByLabel('Squad name').fill(name)
  await page.locator('.two-names input').first().fill(owner)
  await button(page, 'Start the squad').click()
  await expect(page).toHaveURL(/\/first\/mates$/)
  return '/#s/' + new URL(page.url()).hash.split('/')[1]
}
export const backup = (p: Page) => p.getByRole('button', { name: /Save your way back in/ }).first()
export const privateCopy = (p: Page) => p.getByRole('button', { name: /Private link for/ })
