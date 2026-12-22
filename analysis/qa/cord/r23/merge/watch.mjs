// One room, come into through its arch from the one before, watched every 0.1 s: where the small one is, what it is doing, what it has
// chosen and let go of, and every word said (3D distance). The visitor then does `DO`: 'stand' (default), 'rise'
// (3 s up, looking down 0.62), 'organ' (to the keys, three notes).
//   ROOM=masks DO=stand SECONDS=20 SKY_URL=http://localhost:5962 node analysis/qa/cord/r23/L/watch.mjs
import {open,ticket} from '../../r21/A/lib.mjs'
import {writeFileSync} from 'node:fs'
const room=process.env.ROOM||'masks',act=process.env.DO||'stand',secs=+(process.env.SECONDS||20),dir=process.env.OUT||`analysis/qa/cord/r23/merge/L/${room}-${act}`
const {browser,page,errors,route,shot,wait}=await open(dir,{width:1280,height:720})
const i=route.indexOf(room)
await ticket(page,i-1,4);await page.click('#story');await wait(3500)
await page.evaluate(([room,i,look])=>{const s=audit.story;s.data.stage=+(look||0);audit.travel(room)},[room,i,process.env.STAGE])
await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,room,{timeout:60000})
await page.evaluate(()=>{const s=audit.story,L=s.listeners,rows=window.__w=[],f=v=>+v.toFixed(2);s.data.at=s.data.at
  for(const k of ['say','ask']){const o=s.slate[k].bind(s.slate);s.slate[k]=(t,...r)=>{if(t){const a=L.small?.position,p=audit.engine.camera.position;rows.push({SAID:t,age:f(s.age),framed:L.framed,breast:!!L.breasted,d3:a&&f(Math.hypot(a.x-p.x,a.y-p.y+1.67,a.z-p.z)),dy:a&&f(a.y-p.y+1.67)})}return o(t,...r)}}
  setInterval(()=>{const a=L.small?.position,p=audit.engine.camera.position;if(!a)return
    rows.push({age:f(s.age),st:s.data.stage,due:L.due,sp:L.speaking,do:L.doing,p:[f(p.x),f(p.y),f(p.z)],a:[f(a.x),f(a.y),f(a.z)],v:f(L.flight.speed),spot:L.spot?[f(L.spot.x),f(L.spot.y)]:L.spot===null?'null':'-',fr:L.framed,bar:L.barred.length,stk:f(L.stuck),slow:f(L.slow),alt:f(audit.engine.world.altitude),steady:f(s.scene.steady),left:f(L.closest)})},100)})
// (The Spore Metropolis's line, as stream S writes it into script.ts: put on the beat here, to see it said in the air.)
if(process.env.AFTER)await page.evaluate(t=>{audit.story.beat.after=t;audit.story.data.stage=1},process.env.AFTER)
if(process.env.WALK){await page.keyboard.down('KeyW');await wait(+process.env.WALK);await page.keyboard.up('KeyW')}
if(act==='rise'){await wait(1200);await page.keyboard.press('KeyL');await page.keyboard.down('Space');await wait(2800);await page.keyboard.up('Space');await page.evaluate(q=>{audit.engine.pitch=q},+(process.env.PITCH||-.62))}
if(act==='organ'){
  await page.keyboard.down('KeyW')
  for(let k=0;k<300;k++){const d=await page.evaluate(()=>{const {story:s,engine:e}=audit,p=e.camera.position,x=-5.7,z=9.9,way=s.ways?.ground.path(p.x,p.z,x,z),q=way?.[Math.min(way.length-1,3)]??{x,z},far=Math.hypot(p.x-x,p.z-z),t=far<1.6||!way?{x,z}:q;e.yaw=Math.atan2(p.x-t.x,p.z-t.z);e.pitch=-.12;return far});if(d<.7)break;await wait(90)}
  await page.keyboard.up('KeyW')
  await page.evaluate(()=>{const e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x+5.7,p.z-8.1);e.pitch=-.1});await wait(+(process.env.BEFORE||900))
  for(const k of ['Digit1','Digit3','Digit5']){await page.keyboard.press(k);await wait(500)}
  await page.evaluate(()=>window.__w.push({NOTES:audit.story.scene.notes,age:+audit.story.age.toFixed(2)}))
}
let told=0
for(let k=0;k<secs*2;k++){await wait(500);const n=await page.evaluate(()=>window.__w.filter(r=>r.SAID).length);if(n>told){told=n;await wait(500);await shot('said-'+n)}else if(k%6===0)await shot('t'+k)}
const rows=await page.evaluate(()=>window.__w);writeFileSync(dir+'/watch.json',JSON.stringify(rows))
const step=+(process.env.STEP||5);rows.forEach((r,i)=>{if(r.SAID||r.NOTES||i%step===0)console.log(JSON.stringify(r))})
console.log('errors',errors.length,errors.slice(0,2));await browser.close()
