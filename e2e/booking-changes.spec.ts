import { test, expect, type Page } from '@playwright/test'
import { players, fits } from './match-players'
import { picture } from './readability'

const tap = (p: Page, name: string) => p.getByRole('button', { name, exact: true })

test('a short squad can book a second court early but receives no automatic replies', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 3)
  try {
    await s.via(0, 'book')
    await page.getByRole('button', { name: /^Type it in/ }).click()
    await expect(page.locator('.when-place')).toContainText('You’ll need eight yeses to pick teams')
    await page.getByLabel('Two courts', { exact: true }).check()
    await expect(page.locator('.two-ticket')).toBeVisible()
    await expect(tap(page, 'Tell everyone')).toBeDisabled()
    await page
      .locator('.when-place .when-picks')
      .getByRole('button', { name: '1', exact: true })
      .first()
      .click()
    const second = page.getByLabel('Second court', { exact: true })
    await second.fill('1')
    await expect(tap(page, 'Tell everyone')).toBeDisabled()
    await second.fill('West')
    await expect(tap(page, 'Tell everyone')).toBeEnabled()
    await fits(page)
    await tap(page, 'Tell everyone').click()
    await expect(tap(page, 'See the match')).toBeVisible()
    expect((await s.get()).group.games[0]).toMatchObject({
      court: '1',
      secondCourt: 'West',
      answers: {},
      slots: [],
    })
  } finally {
    await s.cleanup()
  }
})
test('the locked four keeps their replies, pair and time when the booker edits the details', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    const game = (await s.act(1, { type: 'book', booking: s.booking })).game!
    for (let i = 0; i < 5; i++) await s.act(i, { type: 'answer', game, yes: i !== 4 })
    await s.act(0, { type: 'lock', game, mode: 'rotation', friendly: true })
    await s.act(0, { type: 'pair', game })
    const previous = (await s.get()).group.games[0]
    const owner = await s.via(1, 'match/' + game + '/details')
    await tap(owner, 'Change the booking').click()
    await expect(
      owner.getByRole('heading', { name: 'The four’s picked. The time’s fixed.' }),
    ).toBeVisible()
    await expect(
      owner.getByText('Change the place, court or link. Everyone’s replies stay.'),
    ).toBeVisible()
    await expect(owner.locator('input[type=time],input[type=date],.time-picks')).toHaveCount(0)
    await expect(tap(owner, 'Cancel this match')).toHaveCount(0)
    await tap(owner, '3').click()
    await fits(owner)
    await tap(owner, 'Save').click()
    await expect(owner).toHaveURL(s.paths + 'match/' + game)
    expect((await s.get()).group.games[0]).toMatchObject({
      court: '3',
      answers: previous.answers,
      starts: previous.starts,
      slots: previous.slots,
      paired: previous.paired,
    })
    const other = await s.via(3, 'edit/' + game)
    await expect(other.locator('.when-parts')).toHaveCount(0)
    await expect(tap(other, 'View match')).toBeVisible()
  } finally {
    await s.cleanup()
  }
})
test('preview a move, restore the original start and see the warning disappear. Cancellation stays separate from court hire', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 4)
  try {
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    for (let i = 0; i < 3; i++) await s.act(i, { type: 'answer', game, yes: i !== 2 })
    await s.via(0, 'edit/' + game)
    await tap(page, 'Half an hour later').click()
    await expect(page.locator('.change-replies')).toContainText('3 → 0')
    await expect(page.locator('.change-replies .avatar')).toHaveCount(3)
    await tap(page, 'Half an hour earlier').click()
    await expect(page.locator('.change-replies')).toHaveCount(0)
    await tap(page, 'Cancel this match').click()
    const box = page.getByRole('alertdialog')
    await expect(box).toContainText('This doesn’t cancel the court.')
    await tap(page, 'Keep it').click()
    expect((await s.get()).group.games[0].cancelled).toBeFalsy()
    await tap(page, 'Half an hour later').click()
    await fits(page)
    await tap(page, 'Move it and ask again').click()
    await expect(page).toHaveURL(s.paths + 'match/' + game)
    expect((await s.get()).group.games[0].answers).toEqual({})
  } finally {
    await s.cleanup()
  }
})

test('A called-off booking tells another player which court remains booked and who cancelled',async({page,browser})=>{
 const s=await players(browser,page,4)
 try {
   const game=(await s.act(0,{type:'book',booking:s.booking})).game!
   await s.act(0,{type:'remove',game})
   const p=await s.via(1,'match/'+game)
   const reason=p.locator('.missing-night .empty-reason')
   const date=new Date(s.booking.day+'T12:00Z').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})
   await expect(reason).toContainText('This one’s off.')
   await picture(p,'cancelled')
   for(const word of [date,'14:00','15:30','Harbour','West','Maya called it off.', 'The court itself stays booked with the club.'])
     await expect.soft(reason).toContainText(word,{timeout:400})
   await fits(p)
   await p.goto(s.paths+'inbox')
   const notice=p.locator('.notice').filter({hasText:'Match cancelled'}).first()
   await notice.click()
   await expect(p).toHaveURL(s.paths+'match/'+game)
   await expect(reason).toContainText(date)
 } finally { await s.cleanup() }
})
