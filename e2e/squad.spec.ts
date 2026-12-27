import { test, expect, type Page, type BrowserContext } from '@playwright/test'
import { localTime, shift } from '../shared/model'
import { createHere, clipboard, sandboxClipboard } from './entry'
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
  test.setTimeout(150000)
  const ctx = owner.context()
  const others: BrowserContext[] = []
  try {
    // Never put an invitation on a developer's clipboard or invoke a real share target.
    await sandboxClipboard(owner)
    const mobile = test.info().project.name === 'mobile'
    await owner.addInitScript((enabled: boolean) => {
      Object.defineProperty(navigator, 'share', {
        value: enabled
          ? async ({ text, url }: ShareData) => {
              Reflect.set(window, 'shared', text + '\n\n' + url)
            }
          : undefined,
      })
    }, mobile)
    const home = await createHere(owner, 'Test Rallies', 'Em')
    await owner.goto(home + '/admin/rules')
    await expect(owner.getByRole('switch', { name: /Match chat/ })).toBeChecked()
    await owner.goto(home + '/invite')
    await button(owner, 'Make an invite').click()
    await button(owner, 'Copy link').click()
    const link = await clipboard(owner)
    await button(owner, 'Send the invite').click()
    const sheet = owner.getByRole('dialog')
    await expect(sheet).not.toContainText('#join/')
    await button(owner, 'Copy the message').click()
    const invitation = await clipboard(owner)
    expect(invitation.endsWith(link) && invitation.startsWith('Join Test Rallies on Padel Riot.')).toBe(
      true,
    )
    expect(invitation.includes('four-digit')).toBe(false)
    await button(owner, 'Send the invite').click()
    if (mobile) {
      await button(owner, 'Share invite').click()
      expect(await owner.evaluate((value) => Reflect.get(window, 'shared') === value, invitation)).toBe(
        true,
      )
    } else {
      await expect(button(owner, 'Put it in an email')).toBeVisible()
      await expect(button(owner, 'Share invite')).toHaveCount(0)
      await sheet.getByRole('button', { name: 'Close' }).click()
    }
    const [, group, token] = link.split('#join/').join('/').split('/').slice(-3)
    expect(group).toHaveLength(36)
    expect(token).toHaveLength(43)
    const partner = await browser.newContext()
    others.push(partner)
    const member = await partner.newPage()
    await sandboxClipboard(member)
    if (mobile) await member.goto(link)
    else {
      await member.goto('/#enter')
      await member.getByRole('textbox').fill(invitation)
    }
    await member.locator('input[autocomplete=name]').fill('Sky')
    expect(member.url().includes(token)).toBe(true)
    await button(member, 'Ask to join').click()
    await expect(member.getByText('You’ve got a check number for that')).toBeVisible()
    expect(member.url().includes(token)).toBe(false)
    await member.getByRole('button', { name: /Em not sure/ }).click()
    await button(member, 'Show it').click()
    const code = (await member.locator('.big-code').innerText()).trim()
    await button(member, 'Copy the number').click()
    expect((await clipboard(member)) === code && code.length === 4).toBe(true)
    await member.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
    await owner.getByText('Sky wants in').click()
    await owner.getByRole('button', { name: /Not sure it’s Sky/ }).click()
    await expect(owner.locator('.confirm-code')).toHaveCount(0)
    await button(owner, 'Show it').click()
    expect((await owner.locator('.confirm-code').innerText()).trim() === code).toBe(true)
    await owner.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
    await button(owner, 'Let Sky in').click()
    await expect(member.getByRole('heading', { name: 'You’re in, Sky.' })).toBeVisible({
      timeout: 18000,
    })
    await button(member, 'Go to the squad').click()
    await member.goto(home + '/squad')
    await expect(member.locator('main')).toContainText('Sky')
    await expect(member.getByRole('button', { name: /Organiser panel/ })).toHaveCount(0)
    for (const name of ['Jayden', 'Lex', 'Toni', 'Cam']) {
      const c = await browser.newContext()
      others.push(c)
      const join = await op(c, { op: 'join', group, token, name })
      const b = await snapshot(ctx, group)
      const candidate = b.pending.find((p) => p.code === join.waiting?.code && p.name === name)!
      await op(ctx, { op: 'decide', group, id: candidate.id, accept: true })
    }
    await owner.goto(home + '/book')
    const day = shift(localTime().day, 5)
    await expect(owner.locator('.book-ticket')).toBeVisible()
    await owner.evaluate(
      (text) => {
        const paste = new Event('paste', { bubbles: true, cancelable: true })
        Object.defineProperty(paste, 'clipboardData', { value: { getData: () => text } })
        document.body.dispatchEvent(paste)
      },
      '*MATCH IN NORTHSIDE PADEL*\n📅 ' +
        day +
        ', 14:30 (90min)\n✅ Someone Else (2.1)\nhttps://app.playtomic.com/t/demoSample',
    )
    await expect(owner.locator('.ticket-stub')).toContainText('14:30')
    await button(owner, 'Tell everyone').click()
    await button(owner, 'See the match').click()
    const reply = async (p: Page) => {
      await p.locator('.rsvp').getByRole('button', { name: 'I’m in', exact: true }).click()
      await expect(p.locator('.rsvp')).toContainText('You’re in')
      // A browser without configured push uses the one-time catchphrase sheet.
      const prompt = p.locator('dialog.reply-prompt')
      await expect(prompt).toBeVisible()
      await prompt.getByRole('button', { name: 'Close', exact: true }).click()
      await expect(prompt).toHaveCount(0)
    }
    await reply(owner)
    const board = await snapshot(ctx, group)
    const game = board.group.games[0].id
    expect(board.group.games[0]).toMatchObject({ day, time: '14:30', answers: { [board.me]: true } })
    expect(Object.keys(board.group.games[0].answers)).toHaveLength(1)
    await member.goto(home + '/matches')
    await member.getByText('Northside Padel', { exact: false }).first().click()
    await reply(member)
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
    await Promise.all(
      squad.map((p) =>
        expect(p.locator('.match-count')).toContainText('6 in, 0 out, 0 quiet', { timeout: 18000 }),
      ),
    )
    async function compareDraw(title: string, n: number) {
      const shots = await Promise.all(
        squad.map(async (p) => {
          const stage = p.getByRole('dialog', { name: title })
          await expect(stage).toBeVisible({ timeout: 20000 })
          await expect(stage.locator('.draw-decide')).toBeVisible({ timeout: 20000 })
          await expect(stage.locator('.draw-face')).toHaveCount(n)
          return stage.getByRole('status').innerText()
        }),
      )
      // In the team reveal, players face their own end and spectators see the
      // booker's order. Compare actual partners as well as the four names.
      if (n === 4) {
        const teams = shots.map((text) =>
          text
            .split(' vs ')
            .map((pair) => pair.split(' & ').sort())
            .sort(),
        )
        for (const sets of teams) expect(sets).toEqual(teams[0])
        const players = (await snapshot(ctx, group)).group.games[0].slots.map(
          (id) => board.group.players.find((p) => p.id === id)!.courtName,
        )
        expect(teams[0]).toEqual([players.slice(0, 2).sort(), players.slice(2).sort()].sort())
      } else expect(new Set(shots).size).toBe(1)
      expect(shots[0]).toBeTruthy()
      await Promise.all(squad.map((p) => button(p, 'Close draw').click()))
      return shots[0]
    }
    await button(owner, 'Pick who sits out').click()
    await button(owner, 'Random').click()
    await button(owner, 'Draw at random').click()
    await button(owner, 'Draw it').click()
    const first = await compareDraw('Line-up draw', 6)
    const picked = (await snapshot(ctx, group)).group.games[0]
    expect(new Set(picked.slots).size).toBe(4)
    for (const p of board.group.players) expect(first).toContain(p.courtName)
    await button(owner, 'Sort the teams').click()
    await button(owner, 'Draw').click()
    await button(owner, 'Draw the teams').click()
    await button(owner, 'Draw them').click()
    const result = await compareDraw('Team draw', 4)
    const paired = (await snapshot(ctx, group)).group.games[0]
    expect([...paired.slots].sort()).toEqual([...picked.slots].sort())
    for (const id of paired.slots)
      expect(result).toContain(board.group.players.find((p) => p.id === id)!.courtName)
    await expect(button(owner, 'Draw the teams')).toHaveCount(0)
    await owner.goto(home + '/match/' + game + '/call')
    await button(owner, '2 sets to 1').click()
    await expect(owner.locator('.call-sheet h1')).toHaveText('Sealed.')
    expect(Object.keys((await snapshot(partner, group)).group.games[0].predictions)).toHaveLength(0)
    await button(owner, 'Back to the match').click()
    await owner.goto(home + '/receipts/' + game)
    const records = button(owner, 'Record')
    await expect(records).toHaveCount(2)
    await records.first().click()
    await expect(owner.locator('.pick-sign')).toContainText('Nothing’s been changed since.')
    await owner.goto(home + '/chat/' + game)
    const words = 'See you by court two!'
    await owner.getByLabel('Message', { exact: true }).fill(words)
    await button(owner, 'Send message').click()
    await member.goto(home + '/chat/' + game)
    await expect(member.locator('.bubble').getByText(words, { exact: true })).toBeVisible()
    // Other browsers may also have the conversation open alongside the court.
    const seen = owner.locator('.post').filter({ hasText: words }).locator('.read-by')
    await expect(seen.getByRole('button', { name: 'Sky', exact: true })).toBeVisible({ timeout: 18000 })
    await expect(seen).toHaveAttribute('title', /^Seen by .*Sky\b/)
    await owner.goto(home + '/admin/storage')
    const storage = owner.locator('.archive-storage')
    if (test.info().config.metadata.edition === 'cloud') await expect(storage).toHaveCount(0)
    else {
      const bytes = (part: string) => storage.locator('[data-account="' + part + '"] .setting-value')
      for (const part of ['Matches', 'Draw records', 'Match chat'])
        await expect(bytes(part)).toHaveText(/^<?[1-9]/)
      for (const part of ['Photos', 'Squad style']) await expect(bytes(part)).toHaveText('0 KB')
    }
    await member.goto(home + '/account/devices')
    await button(member, 'Add another device').click()
    await button(member, 'Make a private link').click()
    await button(member, 'Copy the private link').click()
    const newDevice = await browser.newContext()
    others.push(newDevice)
    const laptop = await newDevice.newPage()
    await laptop.goto(await clipboard(member))
    await button(laptop, 'Yes, this is mine').click()
    await expect(laptop.getByRole('heading', { name: 'Same you. Second screen.' })).toBeVisible()
    await laptop.getByRole('link', { name: 'Go to the squad' }).click()
    await expect(laptop.locator('.club-header')).toContainText('Test Rallies')
    await member.goto(home + '/account/devices')
    await member.locator('[data-other-device] button').click()
    await member.getByRole('alertdialog').getByRole('button', { name: 'Sign it out' }).click()
    await expect(laptop.locator('[data-access-ended]')).toBeVisible({ timeout: 18000 })
    await expect
      .poll(async () => (await snapshot(partner, group)).devices.map((d) => d.current))
      .toEqual([true])
  } finally {
    await Promise.all(others.map((c) => c.close()))
  }
})
