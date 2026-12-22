// The long frames of the first pulse given in a room: node pulse.mjs room ...
import {open,ticket} from './lib.mjs'
const {browser,page,errors}=await open(),route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
await page.evaluate(()=>{const h=window.__h=[],raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>raf(t=>{const a=performance.now();cb(t);const ms=performance.now()-a;if(ms>9)h.push([+((a-(window.__t0||0))/1000).toFixed(2),+ms.toFixed(0)])})})
await ticket(page,7);await page.evaluate(()=>document.getElementById('story').click());await page.waitForTimeout(4000)
for(const id of process.argv.slice(2)){
  await ticket(page,Math.max(7,route.indexOf(id)))
  await page.evaluate(id=>{__h.length=0;__t0=performance.now();audit.travel(id)},id);await page.waitForTimeout(9000)
  const enter=await page.evaluate(()=>{const x=__h.slice();__h.length=0;__t0=performance.now();audit.story.press();return x})
  await page.waitForTimeout(700)
  await page.evaluate(()=>audit.story.press());await page.waitForTimeout(2500)
  console.log(id,'coming in',JSON.stringify(enter.filter(x=>x[1]>19)),'| pulse',JSON.stringify(await page.evaluate(()=>__h)))
}
console.log(errors.slice(0,3));await browser.close()
