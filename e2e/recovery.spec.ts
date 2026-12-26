import { test, expect, type Page } from '@playwright/test'
import { sandboxClipboard, privateCopy, clipboard, backup } from './entry'
test('Organiser setup, private recovery, replaced session, fresh login, review and data deletion', async ({
  browser,
  page,
  baseURL,
}) => {
  const hosted = test.info().config.metadata.edition === 'cloud'
  const name = 'Test Volley'
  const reports = (p: Page) => p.getByRole('switch', { name: /Share usage counts/ })
  const plan = (p: Page) => p.locator('.host-terms')
  const tokenPattern = /#recover\/[\w-]{36}\/[\w-]{43}$/
  const pick = (p: Page, key: string) => p.getByRole('button', { name: key, exact: true })
  const next = async () => pick(page, 'Start the squad').click()
  const other = await browser.newContext({ baseURL, locale: 'en-GB' })
  const signed = await other.newPage()
  signed.setDefaultTimeout(12000)
  if (page.viewportSize()) await signed.setViewportSize(page.viewportSize()!)
  for (const p of [page, signed]) await sandboxClipboard(p)
  const saveLink = async (p: Page) => {
    await privateCopy(p).click()
    const url = await clipboard(p)
    await pick(p, 'I’ve saved it').click()
    await pick(p, 'Done').click()
    return url
  }
  try {
    await page.goto('/#create')
    await page.getByLabel('Squad name').fill(name)
    await page.locator('.two-names input').first().fill('Mina')
    if (hosted) await expect(page.locator('.door-note')).toContainText('£1.49')
    else await expect(reports(page)).toHaveCount(0)
    await next()
    await expect(page).toHaveURL(/first\/mates$/)
    await page.goto('/#s/' + new URL(page.url()).hash.split('/')[1] + '/kickoff')
    await backup(page).click()
    const recovery = await saveLink(page)
    expect(tokenPattern.test(recovery)).toBeTruthy()
    const id = recovery.split('#recover/')[1].split('/')[0]
    const old = page.context().request
    const data = await (await old.get(baseURL + '/api/riot?group=' + id)).json()
    expect(data.board.group.settings.capacity).toBe(hosted ? 0 : 8)
    expect(data.board.usageSharing).toBe(hosted ? undefined : false)
    expect(data.board.group.players).toHaveLength(1)
    await signed.goto(recovery)
    await expect(signed.getByRole('heading', { name: 'Is this you?' })).toBeVisible()
    await expect(signed.locator('.recovery-preview')).toContainText(name)
    await expect(signed.locator('.recovery-preview')).toContainText('Mina')
    expect(
      await signed.evaluate(() =>
        JSON.stringify([history.state, sessionStorage, localStorage, location.href]),
      ),
    ).not.toContain(recovery.split('/').pop())
    await expect(signed.getByRole('button', { name: 'Bring my profile back' })).toBeDisabled()
    await signed.getByRole('checkbox', { name: 'This is my profile' }).check()
    const button = signed.locator('form button.primary').first()
    await button.click()
    await expect(signed.getByRole('heading', { name: /Welcome back/i })).toBeVisible()
    await pick(signed, 'Save my new link').click()
    const nextLink = await saveLink(signed)
    expect(tokenPattern.test(nextLink) && nextLink !== recovery).toBeTruthy()
    expect((await old.get(baseURL + '/api/riot?group=' + id)).status()).toBe(403)
    const consumed = await old.post(baseURL + '/api/riot', {
      headers: { 'X-Riot': '1', origin: baseURL! },
      data: { op: 'recover', group: id, token: recovery.split('/').pop() },
    })
    expect(consumed.status()).toBe(403)
    const owner = await (await other.request.get(baseURL + '/api/riot?group=' + id)).json()
    expect(owner.board.group.owner).toBe(owner.board.me)
    await expect(signed.getByText('Squad created', { exact: true })).toHaveCount(0)
    // Finishing the private save now returns directly to the squad.
    await expect(pick(signed, 'Squad')).toBeVisible()
    await signed.reload()
    await pick(signed, 'Squad').click()
    await pick(signed, 'Organiser panel').click()
    if (hosted) {
      await expect(signed.locator('[data-admin=hosting], [data-admin=storage]')).toHaveCount(0)
      await signed.goto('/#s/' + id + '/account/pass')
      await expect(signed.locator('.pass-page')).toContainText('£1.49')
      await expect(reports(signed)).toHaveCount(0)
    } else {
      await signed.locator('[data-admin=hosting]:visible').first().click()
      await expect(plan(signed)).toHaveCount(0)
      await expect(reports(signed)).toHaveAttribute('aria-checked', 'false')
    }
    expect(
      await signed.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    ).toBeTruthy()
    const erased = await other.request.post(baseURL + '/api/riot', {
      headers: { 'X-Riot': '1', origin: baseURL! },
      data: { op: 'delete', group: id, confirm: name },
    })
    expect(erased.ok()).toBeTruthy()
    expect((await other.request.get(baseURL + '/api/riot?group=' + id)).status()).toBe(403)
  } finally {
    await other.close()
  }
})
