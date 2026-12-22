// The last black, and what brings the title back: the maze walked back with real keys, then presses at given moments of
// its own clock (`rest`), and what the page did. HOLD=1 keeps W down all the way through. SLOW=n throttles the CPU n times.
//   PRESS=8,16.5,18 node analysis/qa/cord/r23/playthrough/black.mjs
import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const page=await (await b.newContext({viewport:{width:1280,height:720}})).newPage(),errors=[]
page.on('pageerror',e=>errors.push(e.message))
const wait=ms=>page.waitForTimeout(ms)
await page.goto('http://localhost:6021/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:33,stage:0,answers:{window:1,sky:2},known:['cord','pulse','rise','slow','turn','strip'],word:'anna'});s.save()})
await page.click('#story');await wait(1500);await page.waitForFunction(()=>!audit.target&&audit.engine.world.id==='maze',null,{timeout:30000});await wait(2500)
if(process.env.SLOW){const c=await page.context().newCDPSession(page);await c.send('Emulation.setCPUThrottlingRate',{rate:+process.env.SLOW})}
// The walk back itself is not what is looked at here: its forty seconds are given.
await page.evaluate(()=>{audit.story.passage.effort=34})
await page.keyboard.down('KeyW')
const st=()=>page.evaluate(()=>({phase:audit.story.passage.phase,rest:+audit.story.passage.rest.toFixed(2),dialog:!!document.querySelector('dialog[open]')}))
let s
for(let i=0;i<1500;i++){await page.evaluate(()=>{const s=audit.story,e=audit.engine;if(s.passage.phase==='open'){const v=s.thread.home(new e.camera.position.constructor());e.yaw=Math.atan2(-v.x,-v.z)}});s=await st();if(s.phase==='woke')break;await wait(100)}
if(!process.env.HOLD)await page.keyboard.up('KeyW')
const t0=Date.now();let gone=0
page.on('framenavigated',f=>{if(f===page.mainFrame()&&!gone)gone=Date.now()})
console.log('woke',JSON.stringify(s))
if(process.env.TWICE){
  // A press kept from before 17 s and another on the very frame of 17 s: how many reloads the page is asked for.
  const asked=[];page.on('request',r=>{if(r.isNavigationRequest())asked.push(r.url())})
  while((await st()).rest<15)await wait(50)
  const r=await page.evaluate(()=>{const P=audit.story.passage,was=P.leaving;P.rouse();const kept=P.asked;P.rest=17;P.rouse();const one=P.leaving;P.asked=true;P.always(.016);P.rouse();return {was,kept,one,asked:P.asked}})
  await wait(3500);console.log('twice at once',JSON.stringify(r),'navigations',asked.length)
}
for(const at of (process.env.PRESS||'8,16.5,18').split(',').map(Number)){
  while(!gone&&(await st().catch(()=>({rest:99}))).rest<at)await wait(50)
  if(gone)break
  const r=await st();await page.keyboard.press('Enter');await wait(1500)
  console.log('pressed at rest',r.rest,'wall',((Date.now()-t0-1500)/1000).toFixed(1),'→',gone?'title':'nothing')
}
await wait(3000)
console.log('navigated',gone?((gone-t0)/1000).toFixed(1)+' s after the black':'never','| title showing',await page.evaluate(()=>!document.body.classList.contains('entered')),'| errors',errors.length)
await b.close()
