// r21 stream B: through a doorway. Is the cord whole on the first frame of the new room, and does its tension hold?
//   ROOM=lobby node analysis/qa/cord/r21/B/door.mjs     (Vite on 5922)
import {mkdirSync,writeFileSync} from 'node:fs'
import {open} from './lib.mjs'
const id=process.env.ROOM||'lobby',act=process.env.ACT
const dir=`analysis/qa/cord/r21/B/door-${id}`;mkdirSync(dir,{recursive:true})
const o=await open(),{page,wait,look,tele,enter,route}=o
const next=route[route.indexOf(id)+1]
const log=[]
const shot=async name=>{await page.screenshot({path:`${dir}/${name}.jpg`,quality:80});log.push({name,...await tele()})}
await enter(id);await wait(2000)
// Every frame from the moment the new room's cord is attached: is it drawn, how long, how taut.
await page.evaluate(()=>{
  const t=audit.story.thread,f=t.attach.bind(t)
  window.frames=[];window.attached=null
  t.attach=(w,a)=>{f(w,a);window.attached={room:w.id,tension:t.tension,paid:t.paid,at:performance.now()}
    const tick=()=>{const now=performance.now();if(now-window.attached.at>4000)return
      window.frames.push({ms:+(now-window.attached.at).toFixed(0),crossing:!!audit.target,vis:t.mesh.visible,drawn:t.mesh.geometry.drawRange.count/6+1,tension:+t.tension.toFixed(4),taut:+t.taut.toFixed(3),paid:+t.paid.toFixed(2)})
      requestAnimationFrame(tick)}
    requestAnimationFrame(tick)}
})
await page.keyboard.down('KeyW')
for(let i=0;i<600;i++){
  const done=await page.evaluate(next=>{
    const {story:s,engine:e}=audit,p=e.camera.position,line=s.ways?.line
    if(audit.target||e.world.id===next)return true
    const gate=e.world.gates.find(g=>g.target===next)
    let q=gate
    if(line){let near=0,best=Infinity;line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}});if(near<line.length-3)q=line[Math.min(line.length-1,near+2)]}
    if(q){e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.08}
    return false
  },next)
  if(done)break
  await wait(90)
}
await page.keyboard.up('KeyW')
// Look back toward the arch at once, through the dissolve.
await page.waitForFunction(()=>window.attached,null,{timeout:30000})
const fy=await page.evaluate(()=>audit.engine.yaw)
await look(fy+Math.PI,-.3)
for(let k=0;k<6;k++){await shot(`a-dissolve-${k}`);await wait(80)}
await page.waitForFunction(()=>!audit.target,null,{timeout:30000}).catch(()=>{})
for(let k=0;k<8;k++){await shot(`b-arrived-back-${String(k).padStart(2,'0')}`);await wait(140)}
await wait(2600)
const frames=await page.evaluate(()=>window.frames),attached=await page.evaluate(()=>window.attached)
const after=frames.filter(f=>!f.crossing),first=after[0]
const t0=attached.tension,worst=Math.max(...frames.map(f=>Math.abs(f.tension-t0)))
log.push({name:'F8',attached,firstFrameAfterDissolve:first,drawnInEveryFrame:frames.every(f=>f.vis&&f.drawn>2),framesDuringDissolve:frames.filter(f=>f.crossing).length,
  tensionChangeMax:+worst.toFixed(4),pass:!!first&&first.vis&&first.drawn>2&&frames.every(f=>f.vis&&f.drawn>2)&&worst<=.05})
log.push({name:'frames',frames})
writeFileSync(`${dir}/log.json`,JSON.stringify(log,null,1))
console.log(JSON.stringify(log.find(l=>l.name==='F8')))
console.log(o.errors.length?'ERRORS '+o.errors.join(' | '):'no errors')
await o.browser.close()
