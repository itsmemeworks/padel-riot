import { test, expect, type Page, type BrowserContext } from '@playwright/test'
import { localTime, shift } from '../shared/model'
import type { Reply } from '../shared/protocol'
function button(p: Page, name: string | RegExp) {
  return p.getByRole('button', { name, exact: typeof name === 'string' })
}
async function op(c: BrowserContext, body: object) {
  const base = test.info().project.use.baseURL!
  const r = await c.request.post(base + '/api/riot', {
    data: body,
    headers: { 'X-Riot': '1', origin: base },
  })
  const json = (await r.json()) as Reply
  expect(r.ok(), json.error).toBeTruthy()
  return json
}
async function snapshot(c: BrowserContext, id: string) {
  const r = await c.request.get(test.info().project.use.baseURL! + '/api/riot?group=' + id)
  return ((await r.json()) as Reply).board!
}
test('organiser creates a squad, verifies a request, gets six replies, shares one draw and revokes a linked browser', async ({
  browser,
  page: owner,
  baseURL,
}) => {
  test.setTimeout(110000)
  const ctx = owner.context()
  const others: BrowserContext[] = []
  try {
    // Never put an invitation on a developer's clipboard or invoke a real share target.
    await owner.addInitScript((mobile: boolean) => {
      const capture = (kind: string, text: string) => Reflect.set(window, kind, text)
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text: string) => capture('copied', text) },
      })
      Object.defineProperty(navigator, 'canShare', { value: () => mobile })
      Object.defineProperty(navigator, 'share', {
        value: mobile ? async ({ text }: { text: string }) => capture('shared', text) : undefined,
      })
    }, test.info().project.name === 'mobile')
    await owner.goto('/#create')
    await owner.getByLabel('Squad name').fill('Test Rallies')
    await owner.getByLabel('Your nickname').fill('Em')
    await button(owner, 'Create squad').click()
    await expect(owner.getByRole('heading', { name: 'Save your private link.' })).toBeVisible()
    await button(owner, 'Copy recovery link').click()
    await button(owner, 'Continue to invites').click()
    await button(owner, 'Create invite').click()
    await owner.getByText('Finish setting up', { exact: true }).click()
    await expect(owner.getByRole('switch', { name: /Match chat/ })).toBeChecked()
    await owner.getByText('Finish setting up', { exact: true }).click()
    const link = await owner.getByLabel('Invite link').inputValue()
    const share = owner.locator('.invite-tools')
    await share.getByRole('button', { name: 'Copy link', exact: true }).click()
    expect(await owner.evaluate(() => Reflect.get(window, 'copied'))).toEqual(link)
    await share.getByRole('button', { name: 'Copy message', exact: true }).click()
    const invitation = (await owner.evaluate(() => Reflect.get(window, 'copied'))) as string
    expect(invitation.endsWith(link)).toBe(true)
    expect(invitation).toContain('Test Rallies')
    expect(invitation).toContain('Pick a nickname')
    expect(invitation).not.toContain('four-digit')
    await button(owner, 'Share invite').click()
    if (test.info().project.name === 'mobile') {
      expect(await owner.evaluate(() => Reflect.get(window, 'shared'))).toBe(invitation)
    } else {
      await expect(share.getByLabel('Text to share')).toHaveValue(invitation)
      const email = await share.getByRole('link', { name: 'Email invite' }).getAttribute('href')
      expect(new URL(email!).searchParams.get('body')).toBe(invitation)
      await button(owner, 'Share invite').click()
    }
    const [, group, token] = link.split('#join/').join('/').split('/').slice(-3)
    expect(group).toHaveLength(36)
    expect(token).toHaveLength(43)
    const partner = await browser.newContext()
    others.push(partner)
    const member = await partner.newPage()
    await member.addInitScript(() =>
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text: string) => Reflect.set(window, 'copiedCode', text) },
      }),
    )
    if (test.info().project.name === 'mobile') await member.goto(link)
    else {
      await member.goto('/#app')
      await member.getByLabel('Private link').fill(invitation)
    }
    await member.getByLabel('What do they call you?').fill('Sky')
    expect(member.url()).toContain(token)
    await button(member, 'Join Test Rallies').click()
    await expect(member).toHaveURL(/\/start$/)
    expect(member.url()).not.toContain(token)
    await member.getByText('Show my code').click()
    const code = (await member.locator('.big-code').innerText()).trim()
    await button(member, 'Copy code').click()
    expect(await member.evaluate(() => Reflect.get(window, 'copiedCode'))).toEqual(code)
    await expect(owner.locator('.confirm-code')).toBeHidden()
    await owner.getByText('Not sure it’s them?').click()
    await expect(owner.locator('.confirm-code')).toHaveText(code)
    await button(owner, 'Approve').click()
    await expect(member.getByRole('button', { name: 'Go home' })).toBeVisible()
    await button(member, 'Go home').click()
    await button(member, 'Squad').click()
    await expect(button(member, 'Organiser panel')).toHaveCount(0)
    for (const name of ['Jayden', 'Lex', 'Toni', 'Cam']) {
      const c = await browser.newContext()
      others.push(c)
      const join = await op(c, { op: 'join', group, token, name })
      const b = await snapshot(ctx, group)
      const candidate = b.pending.find((p) => p.code === join.waiting?.code && p.name === name)!
      await op(ctx, { op: 'decide', group, id: candidate.id, accept: true })
    }
    await owner.getByRole('link', { name: 'Go to squad' }).click()
    await button(owner, 'Add match').click()
    const day = shift(localTime().day, 5)
    await owner
      .getByLabel('Playtomic share')
      .fill(
        '*MATCH IN NORTHSIDE PADEL*\n📅 ' +
          day +
          ', 14:30 (90min)\n✅ Someone Else (2.1)\nhttps://app.playtomic.com/t/demoSample',
      )
    await button(owner, 'Use details').click()
    await expect(owner.getByLabel('Date', { exact: true })).toHaveValue(day)
    await expect(owner.getByLabel('Start time')).toHaveValue('14:30')
    await button(owner, 'Add match & ask the squad').click()
    await button(owner, 'I’m in').click()
    await expect(button(owner, 'You’re in')).toHaveAttribute('aria-pressed', 'true')
    const board = await snapshot(ctx, group)
    const game = board.group.games[0].id
    expect(board.group.games[0].answers).toEqual({ [board.me]: true })
    await button(member, 'Matches').click()
    await button(member, 'View match').click()
    await button(member, 'I’m in').click()
    await expect(button(member, 'You’re in')).toHaveAttribute('aria-pressed', 'true')
    await Promise.all(
      others
        .slice(1)
        .map((c) =>
          op(c, { op: 'action', group, revision: 1, action: { type: 'answer', game, yes: true } }),
        ),
    )
    const squad = [
      owner,
      member,
      ...(await Promise.all(
        others.slice(1).map(async (c) => {
          const p = await c.newPage()
          await p.goto(baseURL + '/#s/' + group + '/match/' + game)
          return p
        }),
      )),
    ]
    await Promise.all(squad.map((p) => expect(p.getByText('6 in', { exact: true })).toBeVisible()))
    async function compareDraw(title: string, completed: string, labels: string) {
      await Promise.all(
        squad.map(async (p) => {
          const stage = p.getByRole('dialog', { name: title })
          await expect(stage).toBeVisible()
          // Six WebKit processes share a runner. Allow for the 7.65s reveal and scheduling.
          await expect(stage.locator(completed)).toHaveCount(4, { timeout: 13500 })
        }),
      )
      const results = await Promise.all(squad.map((p) => p.locator(labels).allInnerTexts()))
      expect(results[0]).toHaveLength(4)
      expect(new Set(results[0]).size).toBe(4)
      for (const shown of results.slice(1)) expect(shown).toEqual(results[0])
      await Promise.all(squad.map((p) => button(p, 'View match').click()))
      return results[0]
    }
    await button(owner, 'Random').click()
    await button(owner, 'Draw & lock four').click()
    const four = await compareDraw('Line-up draw', '.draw-who.landed', '.draw-who b')
    await button(owner, 'Draw & lock teams').click()
    const teams = await compareDraw('Team draw', '.jersey.latched', '.jersey b')
    expect(teams.sort()).toEqual(four.sort())
    await expect(button(owner, 'Draw & lock teams')).toHaveCount(0)
    await button(owner, '2–1').click()
    await expect(owner.getByText('Your call · 2–1')).toBeVisible()
    await expect(member.getByText('1 pick · Hidden until start')).toBeVisible()
    expect(Object.keys((await snapshot(partner, group)).group.games[0].predictions)).toHaveLength(0)
    await owner.locator('details.match-fold > summary').filter({ hasText: 'Pick history' }).click()
    await button(owner, /View pick records/).click()
    await expect(owner.getByText(/Signatures match/)).toBeVisible()
    await button(owner, 'Back').click()
    await button(owner, 'Chat').click()
    await owner.getByLabel('Message', { exact: true }).fill('See you by court two!')
    await button(owner, 'Send message').click()
    await button(member, /^Chat/).click()
    await expect(
      member.locator('.bubble').getByText('See you by court two!', { exact: true }),
    ).toBeVisible()
    await expect(owner.locator('[title="Seen by Sky"]')).toBeVisible()
    await button(owner, 'Squad').click()
    await button(owner, 'Organiser panel').click()
    await expect(owner.getByRole('heading', { name: 'Squad storage' })).toBeVisible()
    const storage = owner.locator('.archive-storage dl')
    const bytes = (part: string) => storage.locator('div').filter({ hasText: part }).locator('dd')
    for (const part of ['Matches', 'Draw records', 'Match chat'])
      await expect(bytes(part)).toHaveText(/^<?[1-9]/)
    for (const part of ['Photos', 'Squad style']) await expect(bytes(part)).toHaveText('0 KB')
    await button(member, 'My account').click()
    await button(member, 'My devices').click()
    await button(member, 'Create device link').click()
    const newDevice = await browser.newContext()
    others.push(newDevice)
    const laptop = await newDevice.newPage()
    await laptop.goto(await member.getByLabel('Keep private').inputValue())
    await button(laptop, 'Link this device').click()
    await expect(laptop.getByText('Ready, Sky?')).toBeVisible()
    await button(member, 'Sign out this device').click()
    await member
      .getByRole('alertdialog', { name: 'Sign out this device' })
      .getByRole('button', { name: 'Sign out this device', exact: true })
      .click()
    await expect(laptop.getByText('Access has ended')).toBeVisible()
    await button(member, 'Back').click()
    await expect(member.getByRole('heading', { name: 'My account' })).toBeVisible()
  } finally {
    await Promise.all(others.map((c) => c.close()))
  }
})
