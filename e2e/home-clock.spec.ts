import { expect } from '@playwright/test'
import { it } from './intercepted'
import { HOUR, localTime, name } from '../shared/model'
import { playedNight } from './review-night'
import { picture } from './readability'

it('Home names only the remaining voters after agreement', async ({ page }) => {
  const n = await playedNight(page)
  try {
    n.h.advance(38 * HOUR)
    await n.post()
    const group=(await n.four[0].get()).board!.group
    const m=await n.read()
    await n.visit('',n.four[1])
    const agree=page.getByRole('button',{name:'That’s right', exact:true})
    await expect(agree).toBeVisible()
    await picture(page,'before-vote')
    await agree.click()
    await expect(agree).toHaveCount(0)
    await picture(page,'after-vote')
    const waiting=page.locator('h1.night-shout')
    await expect.soft(waiting).toHaveText('Waiting for '+name(group,m.slots[2])+' and '+name(group,m.slots[3]))
    await n.approve(2)
    await page.reload()
    await expect(page.locator('.night-hook')).toBeVisible()
    await picture(page,'one-left')
    await expect(waiting).toHaveText('Waiting for '+name(group,m.slots[3]))
  } finally {
    await n.close()
  }
})

it('Home and Match show the fixture-zone finish time while play is underway',async({page})=>{
  const n=await playedNight(page)
  try {
    const game=await n.read()
    const end = game.starts + 60000*game.minutes
    const until = 'Until ' + localTime(end,game.timeZone).time
    n.h.advance(game.starts + 10000 - n.h.rt.now!())
    await page.clock.setFixedTime(new Date(n.h.rt.now!()))
    const match='match/'+n.game
    for(const route of [match,'']){
      await n.visit(route)
      const add=page.getByRole('button',{name:'Add the score',exact:true}).first()
      await expect(add).toBeVisible()
      await picture(page,route ? 'match-on-court':'home-on-court')
      await expect.soft(page.locator('h1.night-title')).toHaveText('On court. Phones away.')
      await expect.soft(page.locator('body')).toContainText(until)
      if(!route){
        await add.click()
        await expect.soft(page).toHaveURL(/\/score$/)
      }
    }
    n.h.advance(end + 1000 - n.h.rt.now!())
    await page.clock.setFixedTime(new Date(n.h.rt.now!()))
    await page.reload()
    await n.visit('')
    await expect(page.getByText('So, who won?',{exact:true})).toBeVisible()
    await picture(page,'home-after-play')
  } finally {
    await n.close()
  }
})
