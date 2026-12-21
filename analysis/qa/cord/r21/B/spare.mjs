// r21 stream B: the spare frames. The Sanctum overlook (it hangs down), the Chromatic Spires in flight, the World Disc
// rim, and the Terrace seat (under the table).   node analysis/qa/cord/r21/B/spare.mjs [which ...]   (Vite on 5922)
import {mkdirSync,writeFileSync} from 'node:fs'
import {open} from './lib.mjs'
const base='analysis/qa/cord/r21/B/spare';mkdirSync(base,{recursive:true})
const which=process.argv.length>2?process.argv.slice(2):['sanctum','spires','disc','terrace']
const o=await open(),{page,wait,look,back,tele,enter,follow}=o
const log=[]
const shot=async name=>{await page.screenshot({path:`${base}/${name}.jpg`,quality:80});log.push({name,...await tele(),
  air:await page.evaluate(()=>{const r=audit.story.thread.walk;let a=0;for(let i=0;i<r.n;i++)if(r.c[i].kind!=='floor'&&r.c[i].kind!=='gate')a++;return a})})}
const yaw=()=>page.evaluate(()=>audit.engine.yaw)
// Two taps of the space bar lift the visitor off the floor; held, it rises.
const levitate=async()=>{await page.keyboard.press('Space');await wait(120);await page.keyboard.press('Space');await wait(300)}
try{
if(which.includes('sanctum')){
  await enter('sanctum');await wait(2500)
  await follow(2)
  const f=await yaw()
  await levitate()
  await page.keyboard.down('Space');await wait(3200);await page.keyboard.up('Space')
  await wait(600)
  for(const [i,p] of [-.9,-1.2,-1.45].entries()){await look(f+Math.PI,p);await wait(500);await shot(`sanctum-hang-${i}`)}
  await look(f+Math.PI*.5,-1.1);await wait(400);await shot('sanctum-hang-side')
}
if(which.includes('spires')){
  await enter('spires');await wait(2500)
  const f=await yaw()
  await follow(2)
  await levitate()
  await page.keyboard.down('Space');await wait(1500)
  await page.keyboard.down('KeyW')
  for(let i=0;i<40;i++){await look(f+Math.sin(i/8)*.9,.1);await wait(90)}
  await page.keyboard.up('KeyW');await page.keyboard.up('Space')
  await wait(500)
  const b=await back()
  for(const [i,p] of [-.3,-.7,-1.1].entries()){await look(b,p);await wait(400);await shot(`spires-air-${i}`)}
  // Down again: what was laid in the air settles toward the floor.
  await levitate()
  await wait(4500)
  await look(await back(),-.5);await wait(400);await shot('spires-after')
  await look(await back(),-.15);await wait(400);await shot('spires-after-far')
}
if(which.includes('disc')){
  await enter('disc');await wait(2500)
  // Along the gold to the edge, then look over it until the place bears the visitor up.
  for(let k=0;k<40;k++){
    const far=await page.evaluate(()=>{const p=audit.engine.camera.position,v=[Math.sin(0),0,0];return 0})
    await follow(1)
    const d=await page.evaluate(()=>{const {story:s,engine:e}=audit,p=e.camera.position,l=s.ways?.line;if(!l)return 0;const q=l[l.length-1];return Math.hypot(q.x-p.x,q.z-p.z)})
    if(d<1.2)break
  }
  await page.evaluate(()=>{const s=audit.story,u=s.under,p=audit.engine.camera.position;if(u){const a=u.aim;audit.engine.yaw=Math.atan2(p.x-a.x,p.z-a.z);audit.engine.pitch=Math.atan2(a.y-p.y,Math.hypot(a.x-p.x,a.z-p.z))}})
  await wait(4000)
  await shot('disc-over')
  const b=await back()
  for(const [i,p] of [-.2,-.5,-.9].entries()){await look(b,p);await wait(400);await shot(`disc-rim-${i}`)}
  await look(b+.8,-.5);await wait(400);await shot('disc-rim-side')
}
if(which.includes('terrace')){
  await enter('terrace');await wait(3000)
  // To a chair, and sit: stand still by it.
  const seat=await page.evaluate(()=>{const s=audit.story.pull.seats?.[0];return s?[s.x,s.z]:null})
  if(seat){
    // Walked there, steering for the chair.
    await page.keyboard.down('KeyW')
    await page.evaluate(([x,z])=>{const p=audit.engine.camera.position;window.way=audit.story.ways.ground.path(p.x,p.z,x,z)??[]},seat)
    for(let i=0;i<300;i++){
      const d=await page.evaluate(([x,z])=>{const e=audit.engine,p=e.camera.position,w=window.way
        while(w.length>1&&Math.hypot(w[0].x-p.x,w[0].z-p.z)<.6)w.shift()
        const q=w.length>1?w[0]:{x,z};e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.3;return Math.hypot(p.x-x,p.z-z)},seat)
      if(d<.45)break
      await wait(60)
    }
    await page.keyboard.up('KeyW')
    await wait(4200)
    const f=await yaw()
    for(const [i,p] of [-.6,-1,-1.35].entries()){await look(f+Math.PI*.6,p);await wait(400);await shot(`terrace-seat-${i}`)}
    await look(await back(),-.9);await wait(400);await shot('terrace-seat-back')
    // Toward the table: the cord from the lowered hip goes under it.
    const at=await page.evaluate(()=>{const t=audit.story.pull.table,p=audit.engine.camera.position;return Math.atan2(p.x-t.x,p.z-t.z)})
    for(const [i,d] of [-.9,-.5,0,.5].entries()){await look(at+d,-.75);await wait(400);await shot(`terrace-table-${i}`)}
    log.push({name:'seat',seat,eye:await page.evaluate(()=>audit.engine.flight.seat)})
  }else log.push({name:'seat',error:'no seats'})
}
}catch(err){o.errors.push(err.message)}
writeFileSync(`${base}/log.json`,JSON.stringify(log,null,1))
console.log(JSON.stringify(log.map(l=>({name:l.name,p:l.p,crumbs:l.crumbs,air:l.air,hip:l.hip,seat:l.eye}))))
console.log(o.errors.length?'ERRORS '+o.errors.join(' | '):'no errors')
await o.browser.close()
