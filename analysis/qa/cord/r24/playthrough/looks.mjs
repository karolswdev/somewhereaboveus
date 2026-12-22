// Every wait of the route, met by somebody who comes in, walks a few steps, stops, and looks: level, at the floor, or up; and who
// does nothing whatever to find the small one. How long until the words are up, and where it is then.
//   SKY_URL=http://localhost:6012 [ROOMS=villa,masks] [PITCH=-.1,-.62,-.85,.25] [WALK=1200] [TAG=] node analysis/qa/cord/r24/playthrough/looks.mjs
import {open,enter,waits,rows,upTo} from './lib.mjs'
import {writeFileSync} from 'node:fs'
const only=process.env.ROOMS?.split(','),pitches=(process.env.PITCH||'-.1,-.62,-.85').split(',').map(Number),walk=+(process.env.WALK??1200),secs=+(process.env.SECS||16)
const dir='analysis/qa/cord/r24/playthrough/looks'+(process.env.TAG?'-'+process.env.TAG:''),out=[],g=await open(dir),{page,errors,shot,wait}=g
const keep={villa3:{answers:{hear:1}},terrace3:{answers:{eaten:1}}}
for(const [room,stage] of waits)if(!only||only.includes(room))for(const pitch of pitches){
  await enter(g,room,stage,keep[room+stage]??{})
  if(walk&&room!=='procession'){await page.keyboard.down('KeyW');const t=Date.now();while(Date.now()-t<walk){await page.evaluate(()=>{const {story:s,engine:e}=audit,p=e.camera.position,L=s.ways?.line;if(!L)return;let n=0,b=1e9;L.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<b){b=d;n=i}});const q=L[Math.min(L.length-1,n+3)];e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.1});await wait(50)}await page.keyboard.up('KeyW')}
  if(room==='organ'){await page.evaluate(()=>{const e=audit.engine,p=e.camera.position;p.set(-5.7,e.world.floor(-5.7,9.85)+1.67,9.85);e.velocity.setScalar(0);e.yaw=0});await wait(300);for(const k of ['Digit1','Digit3','Digit5']){await page.keyboard.press(k);await wait(300)}}
  if(room==='citadel')await page.keyboard.press('KeyE')
  if(room==='spores'){await page.keyboard.press('KeyL');await page.evaluate(()=>{const e=audit.engine;e.yaw+=Math.PI});await wait(1500);await page.waitForFunction(()=>audit.engine.world.altitude>1.41,null,{timeout:9000}).catch(()=>{});await page.keyboard.press('KeyL');await page.waitForFunction(()=>audit.engine.world.altitude<.05,null,{timeout:9000}).catch(()=>{});await page.evaluate(()=>{const e=audit.engine;e.yaw+=Math.PI})}
  if(room==='temple'){await page.evaluate(()=>{audit.story.scene.rose=true})}
  await page.evaluate(q=>{audit.engine.pitch=q;window.__w.push({LOOK:q,...window.__P()})},pitch)
  const t=Date.now(),ok=await upTo(page,wait,1,secs),s=+((Date.now()-t)/1000).toFixed(1);await wait(ok?900:100);await shot(`${room}-${stage}-${pitch}`)
  const r=await rows(page),up=r.find(x=>x.UP),sent=r.find(x=>x.SENT),row={room,stage,pitch,ok,s,age:up?.age,up:up?.UP,d3:up?.d3,fr:up?.fr||up?.br,face:up?.face,lift:up?.lift,lag:up&&sent&&+(up.t-sent.t).toFixed(2),after:r.filter(x=>up&&x.t>up.t&&x.t<up.t+.9).every(x=>x.fr||x.br),end:ok?undefined:r.at(-1)}
  out.push(row);console.log(JSON.stringify(row));writeFileSync(`${dir}/${room}-${stage}-${pitch}.json`,JSON.stringify(r));writeFileSync(dir+'/looks.json',JSON.stringify(out,null,1))
}
console.log('said unaided',out.filter(r=>r.ok).length,'/',out.length,'| out of the picture',out.filter(r=>r.ok&&!r.fr).length,'| errors',errors.length,errors.slice(0,3))
await g.browser.close()
