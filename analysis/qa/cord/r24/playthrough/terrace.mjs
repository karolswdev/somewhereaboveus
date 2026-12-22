// Ovoid Terrace, sat at the table: does its line come to somebody who does nothing to find the small one?
//   SKY_URL=http://localhost:6012 [LOOK=table,down,up,wide,cup] [TAG=before] node analysis/qa/cord/r24/playthrough/terrace.mjs
// Walked to the chair along the floor's own way with a real W, as the full night's harness does; sits; and looks where LOOK says,
// for up to 20 s, never at the small one. Rows every 0.1 s.
import {open,ticket} from '../../r21/A/lib.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const base='analysis/qa/cord/r24/playthrough/terrace'+(process.env.TAG?'-'+process.env.TAG:''),sum=[]
for(const look of (process.env.LOOK||'table,down,up,wide,cup').split(',')){
  const seatNo=+(look.match(/\d$/)?.[0]??0),kind=look.replace(/\d$/,''),dir=base+'/'+look;mkdirSync(dir,{recursive:true})
  const {browser,page,errors,route,shot,wait}=await open(dir,{width:1280,height:720}),i=route.indexOf('terrace')
  await ticket(page,i,4)
  await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{answers:{eaten:1},recalls:['procession','mall','ritual','wardrobe']});s.save()})
  await page.click('#story');await page.waitForFunction(()=>audit.engine.world.id==='terrace'&&!audit.target&&audit.story.ways&&audit.story.listeners.present,null,{timeout:60000})
  await page.evaluate(()=>{const s=audit.story,L=s.listeners,rows=window.__w=[],f=v=>+(+v).toFixed(2),P=()=>{const a=L.small.position,p=audit.engine.camera.position;return {age:f(s.age),d3:f(Math.hypot(a.x-p.x,a.y-(p.y+s.e.flight.seat-1.67),a.z-p.z)),fr:L.framed,do:L.doing,sp:L.speaking,on:s.pull.on,call:s.pull.calling,since:f(s.pull.since),seat:f(s.pull.seat),due:L.due,step:f(L.step),stood:f(L.stood),spot:L.spot?[f(L.spot.x),f(L.spot.y)]:L.spot===null?'null':'-',bar:L.barred.length,retry:f(L.retry-L.clock),alt:f(audit.engine.world.altitude),a:[f(a.x),f(a.y),f(a.z)],p:[f(p.x),f(p.y),f(p.z)],pitch:f(audit.engine.pitch)}}
    window.__P=P;window.__up=[]
    for(const k of ['say','ask']){const o=s.slate[k].bind(s.slate);s.slate[k]=(t,...r)=>{if(t)rows.push({SAID:t,...P()});return o(t,...r)}}
    const v=s.slate.voice;s.slate.voice=(t,n)=>{rows.push({UP:t,...P()});return v(t,n)}
    setInterval(()=>rows.push(P()),100)})
  // To the chair.
  const seat=await page.evaluate(n=>{const q=audit.story.pull.seats[n];return [q.x,q.z]},seatNo)
  await page.keyboard.down('KeyW');const t0=Date.now()
  while(Date.now()-t0<60000){const d=await page.evaluate(([x,z])=>{const {story:s,engine:e}=audit,p=e.camera.position,way=s.ways?.ground.path(p.x,p.z,x,z),q=way?.[Math.min(way.length-1,3)]??{x,z},far=Math.hypot(p.x-x,p.z-z),t=far<1.6||!way?{x,z}:q;e.yaw=Math.atan2(p.x-t.x,p.z-t.z);e.pitch=-.12;return far},seat);if(d<.35)break;await wait(60)}
  await page.keyboard.up('KeyW')
  const set=await page.evaluate(([n,kind])=>{const {story:s,engine:e}=audit,p=e.camera.position,o=s.pull.seats[1-n]
    // table: the other chair's seat back, as the night's harness; down: the plate/floor; up: over the table and up; wide: the way the room is; cup: down at the table's middle.
    const at={table:[o.x,s.pull.table.y+1.1,o.z],cup:[s.pull.table.x,s.pull.table.y+.76,s.pull.table.z]}[kind]
    e.yaw=Math.atan2(p.x-o.x,p.z-o.z)+(kind==='wide'?.7:kind==='side'?-1.2:kind==='away'?Math.PI:0);e.pitch=at?Math.atan2(at[1]-(p.y),Math.hypot(at[0]-p.x,at[2]-p.z)):kind==='down'||kind==='floor'?-.75:kind==='up'?.3:-.1
    window.__w.push({CHAIR:1,...window.__P()});return {yaw:e.yaw,pitch:e.pitch}},[seatNo,kind])
  const t1=Date.now();let said=false
  // (later: once seated, they look down at the middle of the table themselves, and stay looking.)
  if(kind==='later'){await page.waitForFunction(()=>audit.story.pull.on&&audit.story.pull.since>.8,null,{timeout:9000});await page.evaluate(()=>{audit.engine.pitch=-.5})}
  while(Date.now()-t1<20000){await wait(150);said=await page.evaluate(()=>window.__w.some(r=>r.UP==='it can stay this hour.'));if(said)break}
  const s=((Date.now()-t1)/1000).toFixed(1);await wait(900);await shot('end')
  const rows=await page.evaluate(()=>window.__w);writeFileSync(dir+'/rows.json',JSON.stringify(rows))
  const r={look,...set,said,s,up:rows.find(r=>r.UP),chair:rows.find(r=>r.CHAIR),errors:errors.length};sum.push(r);console.log(JSON.stringify(r))
  if(process.env.V){const k=rows.findIndex(r=>r.CHAIR);rows.slice(k).forEach((r,j)=>{if(j%+process.env.V===0||r.SAID||r.UP)console.log(JSON.stringify(r))})}
  await browser.close()
}
writeFileSync(base+'/summary.json',JSON.stringify(sum,null,1))
