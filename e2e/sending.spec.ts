import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { localTime, HOUR } from '../shared/model'

it('a slow read receipt cannot swallow a tap on Send', async ({ page }) => {
  const h = make()
  let unblock!: () => void
  const wait = new Promise<void>((resolve) => {
    unblock = resolve
  })
  let reading = false
  const posted: string[] = []
  try {
    h.advance(Date.now() - h.rt.now!())
    const { admin, members, group } = await h.squad(4)
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          ...localTime(Date.now() + 36 * HOUR),
          venue: 'Rally',
          court: '1',
          minutes: 90,
          link: '',
        },
      })
    ).game!
    await members[1].act({ type: 'post', game, text: 'Need one more?' })
    await page.route('**/api/riot**', async (route) => {
      const request = route.request(),
        url = new URL(request.url())
      const body = request.method() === 'POST' ? request.postDataJSON() : undefined
      if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      if (body?.action?.type === 'seen') {
        reading = true
        await wait
      }
      if (body?.action?.type === 'post') posted.push(body.action.text)
      await route.fulfill({ json: await admin.hit(body, url.search) })
    })
    await page.goto('/#s/' + group + '/chat/' + game)
    await expect(page.locator('.bubble').last()).toHaveText('Need one more?')
    await expect.poll(() => reading, { timeout: 4500 }).toBe(true)
    await page.getByLabel('Message', { exact: true }).fill('I’ll ask.')
    const send = page.getByRole('button', { name: 'Send message' })
    await expect(send).toBeEnabled({ timeout: 1000 })
    await send.click()
    await expect(send).toBeDisabled()
    unblock()
    await expect(page.locator('.bubble').last()).toHaveText('I’ll ask.')
    await expect(page.getByLabel('Message', { exact: true })).toHaveValue('')
    expect(posted).toEqual(['I’ll ask.'])
  } finally {
    unblock()
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})

it('a second draft can start while the first message is waiting for a receipt', async ({ page }) => {
  const h = make()
  const posted: string[] = []
  let release!: () => void
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  try {
    h.advance(Date.now() - h.rt.now!())
    const { admin, group } = await h.squad(4)
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          ...localTime(Date.now() + 36 * HOUR),
          venue: 'Rally',
          court: '2',
          minutes: 90,
          link: '',
        },
      })
    ).game!
    await page.route('**/api/riot**', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      const body = request.method() === 'POST' ? request.postDataJSON() : undefined
      if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      if (body?.action?.type === 'post') {
        posted.push(body.action.text)
        await held
      }
      await route.fulfill({ json: await admin.hit(body, url.search) })
    })
    const address = '/#s/' + group + '/chat/' + game
    await page.goto(address)
    const field = page.getByLabel('Message', { exact: true })
    await field.fill('Vamos!')
    const send = page.getByRole('button', { name: 'Send message' })
    await send.click()
    await expect.poll(() => posted).toEqual(['Vamos!'])
    await field.focus()
    await field.press('End')
    await page.keyboard.insertText('Who has the balls?')
    await expect(send).toBeDisabled()
    release()
    await expect(page.locator('.my-post .bubble')).toContainText('Vamos!')
    await expect(field).toHaveValue('Who has the balls?')
    await expect(send).toBeEnabled()
    await page.reload()
    await expect(field).toHaveValue('Who has the balls?')
    expect(posted).toEqual(['Vamos!'])
  } finally {
    release()
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
