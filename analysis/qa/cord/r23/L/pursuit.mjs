// Item 7: following on stairs and off the Grove's boardwalk. For each room: the ticket is put there, the room is
// entered from the one before it (through the arch, as rooms.mjs in r21/A does), and its gold is walked at a walk to
// the next arch. In the Grove the visitor first steps down off the boards to the one who turns (0.7 m lower) and back,
// as the round-21 forest-check does. Every frame of the small one is logged (r21/A/lib.mjs `logger`).
// Measured: recoveries (any frame it moved further than it can go, r21/A/analyze.mjs's test), and its gap to the
// visitor while they climb or descend (their floor more than 0.25 m from where it was a second before): median, 95th
// percentile, max. And the same over the whole walk.
//   ROOMS=forest,spires,terrace,apex SKY_URL=http://localhost:5962 node analysis/qa/cord/r23/L/pursuit.mjs
import {open,ticket,logger,save,walkGold,through} from '../../r21/A/lib.mjs'
import {writeFileSync} from 'node:fs'
const rooms=(process.env.ROOMS||'forest,apex,sanctum,spires').split(','),base=process.env.OUT||'analysis/qa/cord/r23/L/pursuit'
const all={}
for(const room of rooms){
  const dir=base+'/'+room
  const {browser,page,errors,route,shot,wait}=await open(dir)
  const i=route.indexOf(room),prev=route[i-1],next=route[i+1]
  // (Round 23: the Sanctum too, gone back to on a ticket past the first act: the small one goes with whoever goes back.)
  await ticket(page,Math.max(i,7),4)
  await page.click('#story')
  await page.waitForFunction(()=>audit.engine.world&&audit.story.active&&!audit.target,null,{timeout:60000});await wait(1500)
  await page.evaluate(prev=>audit.travel(prev),prev)
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&audit.story.listeners.present,prev,{timeout:60000})
  await logger(page,{c1:false})
  await wait(1500)
  const got=await walkGold(page,room,{seconds:90,short:0})
  if(got!=='there'&&got!=='crossing')await through(page,room)
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,room,{timeout:30000})
  await wait(1200)
  const set=[]
  if(room==='forest'){
    // Down off the boards to the one who turns, a while with it, and back up to the gold.
    const one=await page.evaluate(()=>{const o=audit.story.listeners.one?.position;return o?[o.x,o.y,o.z]:null})
    if(one){
      await page.keyboard.down('KeyW')
      for(let k=0;k<400;k++){
        const d=await page.evaluate(([x,,z])=>{const {story:s,engine:e}=audit,p=e.camera.position,way=s.ways?.ground.path(p.x,p.z,x,z),q=way?.[Math.min(way.length-1,3)]??{x,z}
          const far=Math.hypot(p.x-x,p.z-z),t=far<1.6||!way?{x,z}:q;e.yaw=Math.atan2(p.x-t.x,p.z-t.z);e.pitch=-.12;return far},one)
        if(d<2.4)break
        if(k%12===0)set.push(await shot('to-the-one'))
        await wait(90)
      }
      await page.keyboard.up('KeyW')
      for(let k=0;k<10;k++){set.push(await shot('with-the-one'));await wait(400)}
      await page.evaluate(()=>{audit.engine.yaw+=Math.PI})
      for(let k=0;k<4;k++){set.push(await shot('looked-back'));await wait(400)}
    }
  }
  let k=0
  await walkGold(page,next,{seconds:120,short:3,each:async()=>{if(k++%25===0)set.push(await shot('walk'))}})
  for(let j=0;j<6;j++){set.push(await shot('stood'));await wait(400)}
  const {log}=await save(page,dir,errors,{set})
  await browser.close()
  // Only this room, once the small one is out of the arch and the visitor is in it.
  const rows=log.filter(r=>r.room===room&&!r.target&&r.vis&&!r.inbound)
  const teleports=log.filter(r=>r.room===room&&r.jump>7.3*r.dt+.02).map(r=>({t:r.t,jump:r.jump,doing:r.doing,inView:r.inView}))
  const at=t=>{let lo=0,hi=rows.length-1;while(lo<hi){const m=(lo+hi)>>1;if(rows[m].t<t)lo=m+1;else hi=m}return rows[lo]}
  const climbing=rows.filter(r=>{const b=at(r.t-1);return b&&r.t-b.t>.8&&Math.abs(r.p[1]-b.p[1])>.25})
  const behind=rows.filter(r=>r.speed>2.5&&r.gap>4).map(r=>({t:r.t,gap:r.gap,doing:r.doing,p:r.p,a:r.pos}))
  writeFileSync(dir+'/behind.json',JSON.stringify(behind))
  const stat=a=>{const g=a.map(r=>r.gap).sort((x,y)=>x-y),q=f=>g[Math.min(g.length-1,Math.floor(f*g.length))];return {n:g.length,median:q(.5),p95:q(.95),max:g.at(-1)}}
  const walking=rows.filter(r=>r.speed>2.5)
  all[room]={teleports,stairs:stat(climbing),walking:stat(walking),all:stat(rows),doing:Object.fromEntries([...new Set(rows.map(r=>r.doing))].map(d=>[d,rows.filter(r=>r.doing===d).length])),errors:errors.length}
  console.log(room,JSON.stringify(all[room]))
}
writeFileSync(base+'/pursuit.json',JSON.stringify(all,null,1))
