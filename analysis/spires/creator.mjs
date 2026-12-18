import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const url='https://github.com/karolswdev'
try{
  for(const [width,height,action] of [[1280,720,'keyboard'],[390,844,'tap'],[844,390,'tap'],[320,568,'tap'],[1024,768,'click']]){
    const p=await browser.newPage({viewport:{width,height},isMobile:action==='tap',hasTouch:action==='tap'})
    const issues=[]
    p.on('pageerror',err=>issues.push(err.message))
    await p.context().route('https://github.com/**',r=>r.fulfill({contentType:'text/html',body:'Profile link test'}))
    p.setDefaultTimeout(12000)
    await p.goto('http://localhost:5188/')
    await p.waitForSelector('#enter:enabled')
    await p.evaluate(()=>document.fonts.ready)
    const link=p.getByRole('link',{name:'@karolswdev on GitHub'})
    assert.equal(await link.getAttribute('href'),url)
    assert(await link.isVisible())
    const b=await link.boundingBox()
    assert(b.x>=0&&b.x+b.width<=width&&b.y>=0&&b.y+b.height<=height&&b.height>=44)
    for(const id of ['#enter','#phones']){
      const box=await p.locator(id).boundingBox()
      if(box)assert(b.y>=box.y+box.height||b.x>=box.x+box.width)
    }
    await p.waitForTimeout(1400)
    await p.screenshot({path:'analysis/spires/optics/creator-'+width+'.jpg',quality:94})
    const popup=p.waitForEvent('popup')
    if(action==='keyboard'){
      await p.keyboard.press('Tab')
      await p.keyboard.press('Tab')
      assert(await link.evaluate(a=>a===document.activeElement))
      await p.keyboard.press('Enter')
    }else await link[action]()
    const tab=await popup
    await tab.waitForLoadState()
    assert.equal(tab.url(),url)
    assert(await tab.evaluate(()=>window.opener===null))
    await tab.close()
    assert(await p.locator('#enter').isVisible())
    assert(await p.evaluate(()=>!document.body.classList.contains('entered')))
    await p.click('#enter')
    await link.waitFor({state:'hidden'})
    await p.keyboard.press('Tab')
    await p.waitForSelector('#atlas[open]')
    assert.deepEqual(issues,[])
    console.log(width,height,action,'passed',b)
    await p.context().close()
  }
}finally{await browser.close()}
