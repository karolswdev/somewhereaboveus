// Stream A verify, the Valley overlook: the visitor levitates up to the eye and looks straight down. The small one
// rises after them without a jump, and the line is not said before it is up beside them (perched).
//   SKY_URL=http://localhost:5921 node analysis/qa/cord/r21/A/overlook.mjs
import {open,ticket,logger,save,sheet} from './lib.mjs'
const dir='analysis/qa/cord/r21/A/overlook'
const {browser,page,errors,route,shot,wait}=await open(dir)
await ticket(page,route.indexOf('valley'),2)
await page.evaluate(()=>{const s=audit.story;s.data.answers.sky='yes';s.save()})
await page.click('#story')
await page.waitForFunction(()=>audit.engine.world.id==='valley'&&!audit.target&&audit.story.listeners.present,null,{timeout:60000})
await wait(2500)
await logger(page)
const set=[]
// Walk to under the eye ([5,15.4,-1.6]), then up.
const steer=()=>page.evaluate(()=>{const e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-5,p.z+1.6);e.pitch=-.05;return Math.hypot(p.x-5,p.z+1.6)})
await page.keyboard.down('KeyW')
for(let k=0;k<200&&await steer()>1.2;k++){if(k%8===0)set.push(await shot('walk'));await wait(60)}
await page.keyboard.up('KeyW')
await page.keyboard.press('KeyL');await wait(200)
await page.keyboard.down('Space')
for(let k=0;k<200;k++){
  const y=await page.evaluate(()=>{const e=audit.engine;e.pitch=-.25;return e.camera.position.y})
  if(k%6===0)set.push(await shot('rise'))
  if(y>15.3)break
  await wait(60)
}
await page.keyboard.up('Space')
// Over to the eye, in the air.
// (The harness carries them over the last few metres, a step at a time, as flying would: something in the way.)
for(let k=0;k<200;k++){
  const d=await page.evaluate(()=>{const e=audit.engine,p=e.camera.position,dx=5-p.x,dz=-1.6-p.z,d=Math.hypot(dx,dz),s=Math.min(d,.2)/(d||1)
    p.x+=dx*s;p.z+=dz*s;p.y+=(15.4-p.y)*.2;e.yaw=Math.atan2(-dx,-dz);e.pitch=-.25;return d})
  if(k%8===0)set.push(await shot('over'))
  if(d<.3)break
  await wait(60)
}
await wait(1500)
// Look round at it, then straight down.
await page.evaluate(()=>{audit.engine.yaw+=Math.PI*.6;audit.engine.pitch=-.3});await wait(400);set.push(await shot('round'))
await page.evaluate(()=>{audit.engine.yaw-=Math.PI*.6;audit.engine.pitch=-1.5})
for(let k=0;k<24;k++){if(k%2===0)set.push(await shot('down'));await wait(400)}
await page.evaluate(()=>{audit.engine.pitch=-.2});await wait(300)
for(let k=0;k<6;k++){set.push(await shot('after'));await wait(300)}
const {said,log}=await save(page,dir,errors,{set})
await sheet(set,dir+'/sheet.jpg','valley overlook')
const ow=log.filter(r=>r.vis)
const jumps=ow.filter(r=>r.jump>.3||r.lift>.3)
const atLine=said.map(s=>({text:s.text,perched:s.perched,gap:s.gap,dy:s.dy,framed:s.framed}))
console.log(JSON.stringify({said:atLine,jumps:jumps.length,maxLift:Math.max(...ow.map(r=>r.lift)),maxJump:Math.max(...ow.map(r=>r.jump)),errors}))
await browser.close()
