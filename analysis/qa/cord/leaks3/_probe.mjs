// node _probe.mjs room 'js expression using w (world), s (story), T-free' 
import {chromium} from 'playwright'
const [id,expr]=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await (await browser.newContext({viewport:{width:640,height:360}})).newPage()
page.on('pageerror',e=>console.log('ERR',e.message))
// Colleagues are saving files in this worktree: without this, Vite reloads the page in the middle of a room.
await page.addInitScript(()=>{
  const Real=window.WebSocket
  window.WebSocket=function(url,protocols){
    if([protocols].flat().includes('vite-hmr'))return {addEventListener(){},removeEventListener(){},send(){},close(){},readyState:0}
    return new Real(url,protocols)
  }
})
await page.goto('http://localhost:5937/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:33,stage:0,known:['cord','pulse','rise','slow','strip','turn']});s.save()})
await page.click('#story');await page.waitForTimeout(1500)
await page.evaluate(id=>audit.travel(id),id);await page.waitForTimeout(300)
await page.waitForFunction(()=>!audit.target,null,{timeout:20000});await page.waitForTimeout(900)
console.log(JSON.stringify(await page.evaluate(expr=>{const w=audit.engine.world,s=audit.story,e=audit.engine;return eval(expr)},expr)))
await browser.close()
