// Candidate overlooks, posed: looking straight down from each, and looking at it from the gold.
import {chromium} from 'playwright'
const root=process.env.SKY_URL||'http://localhost:5641',folder='analysis/qa/cord/r4-below'
const order=['mall','emerge','sanctum','arcade','lobby','suite','wardrobe','procession','curtain','organ','cathedral','ritual','pool','gallery','valley','reservoir','citadel','bubbles','spores','desert','park','gorge','pyramids','forest','temple','canal','villa','cloud','spires','masks','apex','terrace','disc','maze']
const spots=JSON.parse(process.argv[2])
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
for(const [id,[x,y,z],from] of spots){
  const page=await (await browser.newContext({viewport:{width:1200,height:800}})).newPage()
  page.on('pageerror',e=>console.log('ERR',e.message))
  await page.goto(root+'/?audit');await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  await page.evaluate(at=>{const s=audit.story;Object.assign(s.data,{at,stage:0,known:['cord','pulse','rise','slow','strip','turn']});s.save()},order.indexOf(id))
  await page.click('#story');await page.waitForFunction(id=>!audit.target&&audit.engine.world.id===id,id,{timeout:30000});await page.waitForTimeout(2500)
  const pose=(p,yaw,pitch)=>page.evaluate(([p,yaw,pitch])=>{const e=audit.engine;e.camera.position.set(...p);e.yaw=yaw;e.pitch=pitch},[p,yaw,pitch])
  await pose([x,y,z],0,-1.55);await page.waitForTimeout(900)
  await page.screenshot({path:`${folder}/spot-${id}-down.jpg`,quality:80})
  await pose([x,y,z],Math.PI,-.5);await page.waitForTimeout(600)
  await page.screenshot({path:`${folder}/spot-${id}-out.jpg`,quality:80})
  const [fx,fy,fz]=from
  await pose([fx,fy,fz],Math.atan2(fx-x,fz-z),Math.atan2(y-fy,Math.hypot(x-fx,z-fz)));await page.waitForTimeout(600)
  await page.screenshot({path:`${folder}/spot-${id}-from-gold.jpg`,quality:80})
  console.log(id,await page.evaluate(([x,z])=>{const w=audit.engine.world;return {floor:w.floor(x,z),blockedHigh:w.blocked(x,w.floor(x,z)+9,z,true)}},[x,z]))
  await page.context().close()
}
await browser.close()
