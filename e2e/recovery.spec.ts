import { test, expect, type Page } from '@playwright/test'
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
  const next = async () => page.locator('form.setup-fields .setup-actions .primary').click()
  const other = await browser.newContext({ baseURL, locale: 'en-GB' })
  const signed = await other.newPage()
  signed.setDefaultTimeout(12000)
  if (page.viewportSize()) await signed.setViewportSize(page.viewportSize()!)
  for (const p of [page, signed])
    await p.addInitScript(() => {
      // Use the explicit paste fallback so private test data never enters the OS clipboard.
      Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
    })
  const saveLink = async (p: Page) => {
    await pick(p, 'Copy recovery link').click()
    return p.getByLabel('Text to share').inputValue()
  }
  try {
    await page.goto('/#create')
    await page.getByLabel('Squad name').fill(name)
    await page.getByLabel('Your nickname').fill('Mina')
    await next()
    if (!hosted) await page.locator('#setup-size').selectOption('10')
    await next()
    if (hosted) await expect(plan(page)).toContainText('Free beta. No automatic charges.')
    else await expect(reports(page)).toHaveAttribute('aria-checked', 'false')
    await next()
    await expect(page.getByText('Squad created', { exact: true })).toBeVisible()
    const recovery = await saveLink(page)
    expect(tokenPattern.test(recovery)).toBeTruthy()
    const id = recovery.split('#recover/')[1].split('/')[0]
    const old = page.context().request
    const data = await (await old.get(baseURL + '/api/riot?group=' + id)).json()
    expect(data.board.group.settings.capacity).toBe(hosted ? 0 : 10)
    expect(data.board.usageSharing).toBe(hosted ? undefined : false)
    expect(data.board.group.players).toHaveLength(1)
    await signed.goto(recovery)
    await expect(signed.getByRole('heading', { name: 'Recover organiser access' })).toBeVisible()
    expect(
      await signed.evaluate(() =>
        JSON.stringify([history.state, sessionStorage, localStorage, location.href]),
      ),
    ).not.toContain(recovery.split('/').pop())
    const button = signed.locator('form button.primary').first()
    signed.on('dialog', async (d) => d.accept())
    await button.click()
    await expect(signed.getByRole('heading', { name: 'Save your private link.' })).toBeVisible()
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
    await pick(signed, 'Continue').click()
    await expect(pick(signed, 'Squad')).toBeVisible()
    await signed.reload()
    await pick(signed, 'Squad').click()
    await pick(signed, 'Admin').click()
    if (hosted) {
      await expect(plan(signed)).toContainText('£1.49')
      await expect(reports(signed)).toHaveCount(0)
    } else {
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
