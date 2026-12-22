// Item 3: the first meeting for a visitor who stands still at the Processional Way's door, from a fresh ticket.
// Reuses the round-21 stream-A harness (r21/A/lib.mjs). Then a reload in the Processional after the line: not a
// first meeting again. OUT=dir, RELOAD=1.
//   SKY_URL=http://localhost:5942 node analysis/qa/cord/r22/L/meet.mjs
import {open,ticket,logger,save} from '../../r21/A/lib.mjs'
const dir=process.env.OUT||'analysis/qa/cord/r22/L/meet'
const {browser,page,errors,shot,wait}=await open(dir,{width:1280,height:720})
// The one line the merge adds to director.ts load(), before listeners.attach: `this.listeners.known=d.known`.
// Simulated here, on every load (a reload included), by wrapping attach.
const wire=()=>page.evaluate(()=>{const s=audit.story,L=s.listeners;if(L.__wired)return;L.__wired=true;const o=L.attach.bind(L);L.attach=(...a)=>{L.known=s.data.known;return o(...a)}})
await wire()
await ticket(page,7,0)
await page.evaluate(()=>{const s=audit.story;s.data.known=['pulse','cord','strip','turn'];s.save()})
await page.click('#story')
await page.waitForFunction(()=>audit.engine.world.id==='procession'&&!audit.target&&audit.story.listeners.present,null,{timeout:60000})
await logger(page,{c1:false})
const t0=Date.now(),probe=[]
let said=null
for(let i=0;i<60&&!said;i++){
  const r=await page.evaluate(()=>{const s=audit.story,L=s.listeners,a=L.small?.position,p=audit.engine.camera.position
    return {age:+s.age.toFixed(1),stage:s.data.stage,d:a?+Math.hypot(a.x-p.x,a.z-p.z).toFixed(2):null,framed:L.framed,doing:L.doing,known:[...s.data.known],said:(window.__said||[]).map(x=>x.text)}})
  probe.push(r)
  if(r.age>1.5&&(i%4===0||r.said.length))await shot('idle-'+r.age)
  if(r.said.length)said=r
  await wait(250)
}
console.log(JSON.stringify(probe.filter((_,i)=>i%4===0).concat([probe.at(-1)])))
const out={said:await page.evaluate(()=>window.__said),last:probe.at(-1)}
await save(page,dir,errors,{probe})
if(process.env.RELOAD){
  await wait(2500)
  out.knownAfter=await page.evaluate(()=>[...audit.story.data.known])
  await page.evaluate(()=>audit.story.save())
  await page.reload()
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:60000})
  await wire()
  await page.click('#story')
  await page.waitForFunction(()=>audit.engine.world.id==='procession'&&!audit.target&&audit.story.listeners.present,null,{timeout:60000})
  await wait(3000)
  out.reload=await page.evaluate(()=>{const s=audit.story,L=s.listeners,a=L.small?.position,p=audit.engine.camera.position
    return {first:L.first,stage:s.data.stage,known:[...s.data.known],d:a?+Math.hypot(a.x-p.x,a.z-p.z).toFixed(2):null,visible:L.small?.visible,doing:L.doing}})
  await shot('reload')
}
require_fs:{const fs=await import('node:fs');fs.writeFileSync(dir+'/out.json',JSON.stringify(out,null,1))}
console.log(JSON.stringify(out),'errors',errors.length,errors.slice(0,3))
await browser.close()
