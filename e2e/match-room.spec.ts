import { expect, type Locator, type Page } from '@playwright/test'
import { it } from './intercepted'
import { HOUR } from '../shared/model'
import { playedNight } from './review-night'
import { contrast,picture } from './readability'

async function measure(page:Page,target:Locator,label:string){
  await page.evaluate(async()=>{
    await document.fonts.ready
    window.scrollTo(0,0)
    await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
  })
  const box = await target.evaluate(el=>{
    const b=el.getBoundingClientRect()
    return {top:b.top,bottom:b.bottom,width:b.width,height:innerHeight}
  })
  console.log(label,box)
  await picture(page,label)
  expect.soft(box.top,label).toBeGreaterThanOrEqual(0)
  expect.soft(box.bottom,label).toBeLessThanOrEqual(box.height - 4)
  await expect.soft(target,label).toBeInViewport({ratio:1})
}

const widths=[[390,844],[820,1180],[1440,900]] as const
for(const task of ['chat','score'] as const){
  it('offline and build updates keep the '+task+' action in reach',async({page})=>{
    const n=await playedNight(page)
    try{
      n.h.advance(38*HOUR)
      const score=task==='score'
      await n.visit(score?'match/'+n.game+'/score':'chat/'+n.game)
      const target=page.locator(score?'.pad-submit .btn.primary':'.thread textarea')
      if(score){
        await page.locator('.set-teams button').first().click()
        for(const name of ['6–2','6–4']) await page.getByRole('button',{name,exact:true}).first().click()
        await expect(target).toBeEnabled()
      }else await target.fill('See you on the second court')
      const origin=new URL(page.url()).origin
      await page.route(origin+'/',route=>route.request().isNavigationRequest()?
        route.continue():route.fulfill({contentType:'text/html',body:'<script type="module" src="/assets/index-Autumn.js"></script>'}))
      await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
      const update=page.locator('.host-update')
      await expect(update).toBeVisible()
      expect.soft(await update.getByRole('button',{name:/Reload/}).count()).toBe(0)
      for(const phase of ['update','offline']){
        if(phase==='offline'){
          await page.route('**/api/riot**',route=>route.abort())
          await page.evaluate(()=>window.dispatchEvent(new Event('offline')))
          await expect(page.locator('.network-strip')).toBeVisible()
          await expect(update).toHaveCount(0)
          if(score) await expect(target).toBeDisabled()
        }
        for(const [width,height] of widths){
          await page.setViewportSize({width,height})
          await expect(target).toBeVisible()
          await measure(page,target,task+'-'+phase+'-'+width)
          if(!score) await expect(target).toHaveValue('See you on the second court')
        }
      }
    }finally{await n.close()}
  })
}

it('the bench can read why only the four can enter a result',async({page})=>{
  const n=await playedNight(page,5)
  try{
    n.h.advance(38*HOUR)
    const spectator=n.members.find(m=>!n.four.includes(m))!
    await n.visit('match/'+n.game,spectator)
    for(const colorScheme of ['light','dark'] as const){
      await page.emulateMedia({colorScheme,reducedMotion:'reduce'})
      await expect(page.locator('.app').first()).toHaveClass(colorScheme==='light'?/\bday\b/:/^(?!.*\bday\b)/)
      const note=page.getByText('Waiting for one of the four to post the score. No pressure.',{exact:true})
      await note.scrollIntoViewIfNeeded()
      await picture(page,'bench-'+colorScheme)
      const ratio=await contrast(note)
      console.log(colorScheme,'bench',ratio)
      expect.soft(ratio).toBeGreaterThanOrEqual(4.5)
    }
  }finally{await n.close()}
})
