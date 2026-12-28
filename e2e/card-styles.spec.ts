import { demoSize, countDemo } from './demo-size'
import { test, expect, type Page } from '@playwright/test'
import { examples, makeDemo, simulateCup } from '../shared/demo'
import { change } from '../shared/play'
import { cupGames } from '../shared/rotation'
import { localTime } from '../shared/model'
import { parseScore } from '../shared/csv'
import { cupHonours, cupStory } from '../shared/cup-race'
import { contrast, picture } from './readability'
const first = makeDemo().group.games.find((m) => m.id.startsWith('demo-') && m.score)!
async function cardData(page: Page) {
  return page.evaluate(() => {
    const data = Reflect.get(window, 'lastCard')
    return data && { ink: data.ink, words: data.words.join(' ') }
  })
}

async function capturePoster(page: Page) {
  await page.addInitScript(() => {
    // Check what was drawn on the actual export canvas, not just the preview's alt text.
    const written = new WeakMap<HTMLCanvasElement, string[]>()
    const fn = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (...args: Parameters<typeof fn>) {
      const words = written.get(this.canvas) ?? []
      written.set(this.canvas, words)
      words.push(args[0])
      return fn.apply(this, args)
    }
    const blob = HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob = function (...args: Parameters<typeof blob>) {
      if (this.width === 1080 && this.height >= 1080) {
        Reflect.set(window, 'lastCard', {
          // Just above the wordmark, clear of the corner shadow and court lines.
          ink: Array.from(this.getContext('2d')!.getImageData(535, 3, 1, 1).data.slice(0, 3)),
          words: written.get(this) ?? [],
        })
      }
      return blob.apply(this, args)
    }
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => Reflect.set(window, 'cardCopy', text) },
    })
  })
}

async function posterContrast(page: Page, scene: string) {
  const view = page.locator('.poster-export')
  const labels = {
    title: view.getByRole('heading'),
    close: view.getByRole('button', { name: 'Close', exact: true }),
    save: view.getByRole('button', { name: 'Save the picture' }),
    copy: view.getByRole('button', { name: 'Copy it as text' }),
    status: view.locator('.poster-output p'),
    privacy: view.locator('.poster-tools > small'),
  }
  await expect(labels.status).toHaveText('Copied. Paste it anywhere.')
  for (const colorScheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await expect(page.locator('html')).toHaveAttribute(
      'data-theme',
      colorScheme === 'dark' ? 'night' : 'day',
    )
    await view.evaluate((panel) =>
      Promise.all(
        panel
          .getAnimations({ subtree: true })
          .filter((a) => a instanceof CSSTransition)
          .map((a) => a.finished.catch(() => undefined)),
      ).then(() => undefined),
    )
    for (const [name, label] of Object.entries(labels)) {
      await expect(label).toBeVisible()
      const ratio = await contrast(label)
      console.log(scene, colorScheme, name, ratio.toFixed(2))
      expect.soft(ratio, scene + ' ' + name).toBeGreaterThanOrEqual(name === 'close' ? 3 : 4.5)
    }
    await picture(page, scene + '-' + colorScheme)
  }
}

for (const type of ['stats', 'match', 'wrapped']) {
  test(
    type + ' card uses the selected colours and removes personal captions and names from both exports',
    async ({ page }, info) => {
      await capturePoster(page)
      await page.goto('/?lang=en#demo/' + (type === 'match' ? 'match/' + first.id + '/share' : type))
      const btn = (label: string) => page.getByRole('button', { name: label, exact: true }).first()
      if (type !== 'match') await page.locator('.head-tools .q-tool:has(.lucide-share-2)').click()
      if (type === 'match') {
        await expect(page.locator('.proof-stage img')).toBeVisible()
        const edit = await page.locator('.proof-adjust').isVisible()
        const menu = async () => {
          if (edit) await page.locator('.proof-adjust').click()
        }
        const close = async () => {
          if (edit) await page.locator('.proof-options footer button').click()
        }
        const alt = page.locator('.proof-stage img')
        await expect(alt).toBeVisible()
        const before = await cardData(page)
        await menu()
        await btn('Night').click()
        await expect.poll(async () => (await cardData(page)).ink).not.toEqual(before.ink)
        const night = await cardData(page)
        await btn('Vamos.').click()
        await expect.poll(async () => (await cardData(page)).words).toContain('Vamos.')
        expect((await cardData(page)).ink).toEqual(night.ink)
        await close()
        const copy = btn('Copy it as text')
        await copy.click()
        await expect.poll(() => page.evaluate(() => Reflect.get(window, 'cardCopy'))).toContain('Vamos.')
        const download = page.waitForEvent('download')
        await btn('Save the picture').click()
        await (await download).saveAs(info.outputPath('match-night.png'))
        await menu()
        const toggle = page.getByRole('switch', { name: 'Names and faces' })
        await toggle.click()
        await expect(btn('No words')).toHaveAttribute('aria-pressed', 'true')
        await expect.poll(async () => (await cardData(page)).words).not.toContain('Vamos.')
        await close()
        await copy.click()
        const privateCopy = await page.evaluate(() => Reflect.get(window, 'cardCopy'))
        for (const text of [privateCopy, (await cardData(page)).words])
          expect(text).not.toMatch(/Jay|Maya|Finn|Ruby|Liv|Nico|Max|Zoe|Vamos\.|https:|sample/)
        expect(privateCopy).toMatch(/Us.+Them/)
        await menu()
        await toggle.click()
        await expect(btn('No words')).toHaveAttribute('aria-pressed', 'true')
        await btn('Club colours').click()
        await close()
        await expect.poll(async () => (await cardData(page)).ink).toEqual(before.ink)
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        ).toBeLessThanOrEqual(0)
        return
      }
      const sheet = page.locator('.q-picture')
      const look = sheet.getByRole('group', { name: 'Colour' })
      const cap = sheet.getByRole('combobox', { name: 'Caption' })
      await expect(look).toBeVisible()
      await expect(sheet.locator('.q-print img')).toBeVisible()
      const clubInk = (await cardData(page)).ink
      await look.getByRole('button', { name: 'Night' }).click()
      await expect.poll(async () => (await cardData(page)).ink).not.toEqual(clubInk)
      const night = (await cardData(page)).ink
      expect(night[0]).toBeLessThan(48)
      expect(night[2]).toBeGreaterThan(night[0])
      await cap.selectOption('Vamos!')
      await expect.poll(async () => (await cardData(page)).words).toContain('Vamos!')
      expect((await cardData(page)).ink).toEqual(night)
      const copy = sheet.getByRole('button', { name: 'Words' })
      await copy.click()
      await expect.poll(() => page.evaluate(() => Reflect.get(window, 'cardCopy'))).toContain('Vamos!')
      const download = page.waitForEvent('download')
      await btn('Download it').click()
      await (await download).saveAs(info.outputPath(type + '-night.png'))
      const toggle = sheet.getByRole('switch', { name: /Names/ })
      await toggle.click()
      const faces = sheet.getByRole('switch', { name: /Faces/ })
      if ((await faces.getAttribute('aria-checked')) === 'true') await faces.click()
      await expect(cap).toHaveCount(0)
      await expect.poll(async () => (await cardData(page)).words).not.toContain('Vamos!')
      await copy.click()
      const privateCopy = await page.evaluate(() => Reflect.get(window, 'cardCopy'))
      const print = await cardData(page)
      for (const text of [privateCopy, print.words])
        expect(text).not.toMatch(/Jay|Maya|Finn|Ruby|Liv|Nico|Max|Zoe|Vamos!|https:|sample/)
      expect(print.words).toMatch(/Player [1-9]/)
      expect(privateCopy).toContain(type === 'wrapped' ? 'Player ' : 'A padel club, in numbers.')
      await toggle.click()
      await expect(cap).toHaveValue('')
      await look.getByRole('button', { name: type === 'wrapped' ? 'Lilac' : 'Club colours' }).click()
      await expect.poll(async () => (await cardData(page)).ink).toEqual(clubInk)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0)
    },
  )
}

async function copyWithNotice(page: Page, kind: 'table' | 'match') {
  const toast = page.locator('.one-message .toast')
  await expect(toast).toHaveText('Demo results updated')
  const share = page.locator('.result-share')
  const copy = share.getByRole('button', { name: 'Copy it as text' })
  await copy.press('Enter')
  await expect(copy).toBeFocused()
  const status = share.getByRole('status')
  await expect(status).toHaveText('Copied. Paste it anywhere.')
  // Keyboard focus keeps the earlier message available throughout the check.
  await toast.focus()
  const panel = share.locator(kind === 'table' ? '.poster-output' : '.proof-output')
  // Scroll all the way to the end, including the save button below the receipt.
  await share.evaluate((el) => el.scrollIntoView({ block: 'end', behavior: 'instant' }))
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  )
  await picture(page, kind + '-notice')
  await expect(toast).toBeInViewport({ ratio: 1 })
  await expect(status).toBeInViewport({ ratio: 1 })
  const privacy = share.locator(kind === 'table' ? '.poster-tools > small' : '.proof-privacy')
  const actions = panel.locator('button,[role=status]')
  const result = await actions.or(privacy).evaluateAll((elements) => {
    const notice = document.querySelector('.one-message .toast')!.getBoundingClientRect()
    return elements.map((el) => {
      const r = el.getBoundingClientRect()
      const clearance = Math.max(
        r.top - notice.bottom,
        notice.top - r.bottom,
        r.left - notice.right,
        notice.left - r.right,
      )
      const under = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return { label: el.textContent, clearance, reachable: el.contains(under) }
    })
  })
  console.log(kind, 'notice and actions', result)
  for (const item of result) {
    expect.soft(item.clearance, item.label!).toBeGreaterThanOrEqual(0)
    expect.soft(item.reachable, item.label!).toBe(true)
  }
  // As on a returning device, one award has been seen and more are waiting.
  await page.evaluate(() => {
    const key = 'riot:earned:sample:p0'
    localStorage.setItem(key, localStorage.getItem(key)!.split(',')[0])
  })
  await toast.press('Enter')
  await expect(toast).toHaveCount(0)
  await expect(privacy).toBeInViewport({ ratio: 1 })
  await expect(status).toHaveText('Copied. Paste it anywhere.')
  await expect(page.locator('dialog.medal-moment')).toHaveCount(0)
}

test('a match and the season awards can be shared before a waiting badge returns', async ({ page }) => {
  await capturePoster(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/#demo/cups/start')
  await btn('Start a Mini Cup').click()
  await btn('Start it and tell everyone').click()
  await btn('Finish season').click()
  await btn('Season awards').click()
  await expect(page.locator('.prize-focus')).toBeVisible()
  const awards = page.url()
  const match = new URL(awards)
  match.hash = 'demo/match/' + first.id + '/share'
  await page.goto(match.href)
  await expect(page.locator('.proof-stage img')).toBeVisible()
  await copyWithNotice(page, 'match')
  await btn('Copy it as text').click()
  await page.goto(awards)
  await btn('Send this one').click()
  await expect(page.locator('.poster-export .league-card img')).toBeVisible()
  await btn('Copy it as text').click()
  await expect(page.locator('.poster-output [role=status]')).toHaveText('Copied. Paste it anywhere.')
  await btn('Close').click()
  await expect(page.locator('.prize-focus')).toBeVisible()
  await btn('Close').click()
  await expect(page.locator('dialog.medal-moment')).toContainText('Badge unlocked')
  await picture(page, 'badge-after-sharing')
})

test('a sixteen-player Cup exports the full table, even when names and photos are hidden', async ({
  page,
}, info) => {
  await capturePoster(page)
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  await demoSize(page, 16)
  await btn('Start again with 16').click()
  await page
    .getByRole('alertdialog', { name: 'Start fresh demo' })
    .getByRole('button', { name: 'Start fresh demo', exact: true })
    .click()
  await countDemo(page, 16)
  await page.goto('/#demo/cups/start')
  await btn('Start a Mini Cup').click()
  await btn('Start it and tell everyone').click()
  await btn('Finish season').click()
  await expect(page.locator('.season-board')).toContainText('16 of 16 played')
  const share = btn('Share Cup table')
  await share.scrollIntoViewIfNeeded()
  if (info.project.name === 'mobile') await share.tap()
  else await share.click()
  const preview = page.locator('.poster-export .league-card img')
  await expect(preview).toBeInViewport({ ratio: 0.92 })
  await copyWithNotice(page, 'table')
  await btn('Tall, everyone').click()
  await expect(preview).toHaveAttribute('height', '1920')
  await expect.poll(async () => (await cardData(page))?.words).toContain(examples[15].name)
  const before = await cardData(page)
  const position = await page.evaluate(() => scrollY)
  await btn('Night').click()
  await expect.poll(async () => (await cardData(page)).ink).not.toEqual(before.ink)
  expect(Math.abs((await page.evaluate(() => scrollY)) - position)).toBeLessThan(2)
  const toggle = page.getByRole('switch', { name: 'Names and faces' })
  for (const personal of [true, false]) {
    if (!personal) await toggle.click()
    const shown = personal ? examples.map((p) => p.name) : examples.map((_, i) => 'Player ' + (i + 1))
    await expect.poll(async () => (await cardData(page))?.words).toContain(shown[15])
    await expect(preview).toBeVisible()
    const download = page.waitForEvent('download')
    await btn('Save the picture').click()
    await (await download).saveAs(info.outputPath(personal ? 'full-cup.png' : 'masked-cup.png'))
    await btn('Copy it as text').click()
    const copy = await page.evaluate(() => Reflect.get(window, 'cardCopy'))
    if (personal) await posterContrast(page, 'table-tools')
    const alt = await preview.getAttribute('alt')
    const drawn = (await cardData(page)).words
    for (const text of [copy, alt, drawn]) {
      for (const name of shown) expect(text).toContain(name)
      if (!personal) {
        for (const { name } of examples) expect(text).not.toContain(name)
        expect(text).not.toMatch(/Thursday Club|https:|sample/)
      }
      if (text === drawn) {
        const totals = Array.from(copy.matchAll(/\b(\d+) pts/g), (m: any) => m[1])
        expect(totals).toHaveLength(16)
        expect(Array.from(drawn.matchAll(/\b\d+ played (\d+)/g), (m: any) => m[1])).toEqual(totals)
      } else expect(text?.match(/\d+ pts/g)).toHaveLength(16)
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0)
  }
  await btn('Close').click()
  await expect(page.locator('dialog.medal-moment')).toContainText('Badge unlocked')
})

for (const joint of [false, true])
  test(
    joint
      ? 'a shared Cup award includes all sixteen recipients on the square and in the copy'
      : 'each Cup award shows only its own people and figure in the picture and in the copy',
    async ({ page }) => {
      const now = Date.now()
      const board = makeDemo(now, joint ? 16 : 8, 'Europe/London')
      const g = board.group
      change(g, board.me, { type: 'cup', format: 'mini', title: 'Harbour Cup' }, now)
      simulateCup(g, now, true)
      const c = g.cups[0]
      // Everyone plays four matches. In the mixed season the top predictor
      // draws every match, and has a different total in the playing table.
      const games = cupGames(g, c).sort((a, b) => a.starts - b.starts)
      const scores = ['4-6 6-3 6-2', '6-4 6-3', '6-4 6-1', '6-4 6-0']
      for (const [i, m] of games.entries()) {
        const team = Math.floor(i / 4) * 4
        const slots = g.order.slice(team, team + 4)
        if (!joint && (i === 2 || i === 3)) [slots[1], slots[2]] = [slots[2], slots[1]]
        m.slots = slots
        m.rested = m.waiting = g.order.filter((id) => !slots.includes(id))
        m.score = parseScore(!joint && i < 4 ? scores[i] : '6-4 4-6')
        m.review = { by: slots[0], at: now, acceptedAt: now, approved: slots.slice() }
        m.predictions = {}
        if (!joint && !i) {
          m.predictions[g.order[4]] = { sets: [2, 1], winner: 0 }
          m.predictions[g.order[1]] = { sets: [1, 2], winner: 1 }
        }
      }
      const awards = cupStory(g, c, now)!.awards!
      expect(awards.map((a) => a.kind)).toEqual(joint ? ['champion'] : cupHonours)
      await capturePoster(page)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize(joint ? { width: 390, height: 844 } : { width: 1180, height: 900 })
      await page.addInitScript(
        (data) => localStorage.setItem('riot:demo-v1', data),
        JSON.stringify({ board, day: localTime(now, g.settings.timeZone).day }),
      )
      await page.goto('/#demo/cups/' + c.id + '/awards')
      const btn = (name: string) => page.getByRole('button', { name, exact: true })
      for (const [i, award] of awards.entries()) {
        if (!joint) await page.locator('.prize-list button').nth(i).click()
        const focus = page.locator('.prize-focus')
        const title = (await focus.locator('h1').textContent())!
        const names = award.players.map((id) => g.players.find((p) => p.id === id)!.courtName!)
        const value = await focus.locator('.prize-fact b').first().textContent()
        const units = await focus.locator('.prize-fact b').last().textContent()
        if (award.kind === 'margin' || award.kind === 'bottle') expect.soft(units).not.toContain(value)
        const metric = joint
          ? '4 pts · Wins 0'
          : (await page.locator('.prize-list button').nth(i).locator('small').innerText())
              .split(' · ')
              .slice(1)
              .join(' · ')
        await btn('Send this one').click()
        const img = page.locator('.league-card img')
        await expect(img).toHaveJSProperty('naturalWidth', 1080)
        await expect(img).toHaveJSProperty('naturalHeight', 1080)
        await expect.soft(page.locator('.poster-tools')).toContainText('Just the award.')
        for (const personal of [true, false]) {
          if (!personal) {
            const original = await img.getAttribute('src')
            await page.getByRole('switch', { name: 'Names and faces' }).click()
            await expect(img).not.toHaveAttribute('src', original!)
            await expect(img).toHaveJSProperty('naturalWidth', 1080)
          }
          const people = names.map((n, index) => (personal ? n : 'Player ' + (index + 1)))
          const alt = await img.getAttribute('alt')
          const { words } = await cardData(page)
          await btn('Copy it as text').click()
          const copied = await page.evaluate(() => Reflect.get(window, 'cardCopy'))
          expect.soft(copied).toBe(alt)
          if (personal && i === 0) await posterContrast(page, joint ? 'joint-tools' : 'award-tools')
          for (const content of [words, alt, copied]) {
            for (const piece of [title, metric, ...people])
              expect.soft(content.toLowerCase()).toContain(piece.toLowerCase())
            expect.soft(content).not.toMatch(/\d+ played|Harbour Cup|Thursday Club|https?:/i)
            if (!personal) for (const name of names) expect.soft(content).not.toContain(name)
          }
          await picture(page, award.kind + (personal ? '-award' : '-anonymous'))
        }
        await btn('Close').first().click()
        await expect(focus.locator('h1')).toHaveText(title)
      }
    },
  )
