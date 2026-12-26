import { expect, test } from '@playwright/test'

test('Favourites, quoted replies and reactions stay distinct from the match and can be removed', async ({
  page,
}) => {
  const writes: string[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST') writes.push(r.url())
  })
  await page.goto('/#demo/account/phrases')
  const save = page.getByRole('button', { name: 'Save your phrases', exact: true })
  await page.locator('#say-0').fill('Lob it')
  await page.getByRole('button', { name: 'Add another' }).click()
  await page.locator('#say-1').fill('Lob It')
  await expect(save).toBeDisabled()
  await page.locator('#say-1').fill('Make it 3')
  await expect(save).toBeDisabled()
  await page.locator('#say-1').fill('Cheeky!')
  await save.click()
  await expect(page.getByText('Profile saved', { exact: true })).toBeVisible()
  await page.goto('/#demo/chat/next')
  const first = page.locator('#post-one')
  const composer = page.locator('.compose')
  const vote = first.locator('.post-content')
  await expect(page.locator('#post-two .quoted-text')).toContainText('Losers')
  await vote.click()
  await first.getByRole('button', { name: 'Cheeky!' }).click()
  await expect(first.locator('.message-vote')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.reacts [aria-pressed=true]')).toHaveCount(0)
  await first.locator('.message-vote').click()
  await expect(first.locator('.message-vote')).toHaveCount(0)
  await vote.click()
  await first.getByLabel('Custom reaction').fill('🤾🏽')
  await first.getByRole('button', { name: 'React', exact: true }).click()
  await expect(first.locator('.message-vote')).toContainText('🤾🏽')
  await vote.focus()
  await page.keyboard.press('Enter')
  await expect(first.getByRole('button', { name: 'React to message' })).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  await first.getByRole('button', { name: 'Reply', exact: true }).click()
  await expect(composer.locator('.quoted-text')).toContainText('Losers')
  await composer.getByRole('button', { name: 'Catchphrases' }).click()
  await composer.getByRole('button', { name: 'Lob it' }).click()
  await expect(composer.locator('input')).toHaveValue('Lob it')
  await composer.getByRole('button', { name: 'Send message' }).click()
  const sent = page.locator('.my-post').last()
  await expect(sent.locator('.bubble')).toContainText('Lob it')
  await sent.locator('.quoted-text').click()
  await expect(first).toBeFocused()
  await first.getByRole('button', { name: 'Remove message' }).click()
  await page
    .getByRole('alertdialog', { name: 'Remove message' })
    .getByRole('button', { name: 'Remove message', exact: true })
    .click()
  await expect(sent.locator('.thread-quote')).toHaveText('Message unavailable.')
  await expect(page.locator('.thread')).not.toContainText('Losers')
  expect(writes).toHaveLength(0)
})

test('Conversation actions fit the narrowest screens in all app languages', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 660 })
  for (const code of ['en', 'es', 'it', 'fr', 'pt', 'nl', 'de', 'sv', 'da', 'fi']) {
    await page.goto('/?lang=' + code + '#demo/chat/next')
    await page.locator('#post-two .post-content').click()
    await page.locator('.compose-tools').click()
    const check = async () =>
      expect(
        await page
          .locator(
            '.thread,.convo,.post,.post-palette,.post-palette form,.thread-quote,.quick-calls,.quick-icons,.compose',
          )
          .evaluateAll((all) =>
            all.filter((el) => el.scrollWidth > el.clientWidth + 2).map((e) => e.className),
          ),
        code,
      ).toEqual([])
    await check()
    await page.locator('#post-two .post-tools>button').last().click()
    await expect(page.locator('.replying')).toBeVisible()
    await check()
  }
})

test('The website lets a visitor react then opens the right conversation', async ({ page }) => {
  await page.goto('/#numbers')
  const chat = page.locator('.thursday-chat')
  const sample = chat.getByRole('button', { name: 'Vamos!', exact: true })
  await sample.click()
  await expect(sample).toHaveAttribute('aria-pressed', 'true')
  await sample.click()
  await expect(sample).toHaveAttribute('aria-pressed', 'false')
  await chat.locator('a[href="#demo/chat/next"]').click()
  await expect(page.locator('#post-two .quoted-text')).toContainText('Losers')
})
