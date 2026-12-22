// Round 22: the World Disc's edge test (`under.seen`) at the harness's stopping point and at the vantage, and the hour.
import {open,ticket} from '../../r21/A/lib.mjs'
const {browser,page,errors,wait}=await open('/private/tmp/claude-501/s/994263197868/scratchpad/dp',{width:1280,height:720})
await ticket(page,32,0)
await page.click('#story')
await page.waitForFunction(()=>audit.engine.world?.id,null,{timeout:60000});await wait(2000)
await page.evaluate(()=>audit.travel('disc'))
await page.waitForFunction(()=>audit.engine.world.id==='disc'&&!audit.target&&audit.story.under,null,{timeout:60000});await wait(2500)
const r=await page.evaluate(async()=>{
  const s=audit.story,u=s.under,V=audit.engine.camera.position.constructor,{vantage}=await import('/src/cord/disc.ts')
  const at=(x,y,z)=>u.seen(new V(x,y,z))
  const line=s.ways.line,end=line.at(-1)
  return {hour:new Date().getHours(),vantage,end:[end.x,end.y,end.z],aim:[u.aim.x,u.aim.y,u.aim.z],
    stuck:[at(6.63,2.63,-11.6),at(6.63,4,-11.6)],atVantage:at(vantage[0],vantage[1],vantage[2]),atEnd:at(end.x,2.63,end.z)}
})
console.log(JSON.stringify(r),errors.slice(0,3))
await browser.close()
