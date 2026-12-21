import {chromium} from 'playwright'
const rooms=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage()
page.on('pageerror',e=>console.log('ERR',e.message))
await page.goto('http://localhost:5613/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:33,stage:0,known:['cord','pulse','rise','slow','strip','turn']});s.save()})
await page.click('#story');await page.waitForTimeout(1500)
for(const id of rooms){
  await page.evaluate(id=>audit.travel(id),id);await page.waitForTimeout(300)
  await page.waitForFunction(()=>!audit.target,null,{timeout:20000});await page.waitForTimeout(900)
  console.log(id,JSON.stringify(await page.evaluate(()=>{
    const {story:s,engine:e}=audit,w=e.world,f=v=>+v.toFixed(2)
    return {start:w.start,bounds:w.bounds,gates:w.gates.map(g=>[g.target,f(g.x),f(g.y),f(g.z),f(g.width),f(g.yaw)]),
      line:(s.ways?.line??[]).filter((_,i)=>i%3===0).map(p=>[f(p.x),f(p.z)]),
      actors:w.actors.map(a=>[f(a.position.x),f(a.position.z),a.visible?1:0,f(a.scale.y)]),
      one:s.listeners.one&&[f(s.listeners.one.position.x),f(s.listeners.one.position.z)]}
  })))
}
await browser.close()
