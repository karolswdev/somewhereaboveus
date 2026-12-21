// Stream A verify: the small one comes through with you. The r20 small-arrival route again (Processional -> curtain ->
// organ -> cathedral -> ritual, sprint and walk legs, one backtrack, one checkpoint), with a per-frame log of the small
// one and every line it says, and stills around each arrival.
//   SKY_URL=http://localhost:5921 node analysis/qa/cord/r21/A/route.mjs
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
const root=process.env.SKY_URL||'http://localhost:5921'
const dir='analysis/qa/cord/r21/A/route',frames=dir+'/frames'
mkdirSync(frames,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const page=await (await browser.newContext({viewport:{width:960,height:540}})).newPage()
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())})
const wait=ms=>page.waitForTimeout(ms)
await page.goto(root+'/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:60000})
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
const start=+(process.env.AT||7)
await page.evaluate(at=>{const s=audit.story;Object.assign(s.data,{at,stage:0,known:['pulse','rise','slow','cord','turn','strip','ride','notes'],answers:{},leaks:[],met:[],recalls:[],ending:undefined});s.save()},start)
// The per-frame log, and every word said.
await page.evaluate(()=>{
  const log=window.__small=[],said=window.__said=[];let last,lastVis=false,lastRoom='',t0=performance.now(),loadedAt=0
  const e0=audit.engine,V=e0.camera.position.constructor,v=new V(),f=new V()
  const L=audit.story.listeners
  const state=()=>{
    const e=audit.engine,a=L.small,c=e.camera,p=c.position
    if(!a)return {}
    c.getWorldDirection(f);const n=Math.hypot(f.x,f.z)||1
    const vis=a.visible&&!!a.parent
    v.set(a.position.x,a.position.y+.6,a.position.z).project(c)
    return {vis,inView:vis&&v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1,framed:L.framed,
      fore:+(((a.position.x-p.x)*f.x+(a.position.z-p.z)*f.z)/n).toFixed(2),gap:+Math.hypot(a.position.x-p.x,a.position.z-p.z).toFixed(2)}
  }
  for(const k of ['say','ask']){
    const o=audit.story.slate[k].bind(audit.story.slate)
    audit.story.slate[k]=(text,...r)=>{said.push({t:+((performance.now()-t0)/1000).toFixed(2),kind:k,text,room:audit.engine.world.id,...state(),due:L.due});return o(text,...r)}
  }
  // Logged on the game's own tick, after the small one has moved (update in a room, entering while it dissolves in).
  const rec=(dt)=>{
    const now=performance.now(),e=audit.engine,a=L.small,c=e.camera,room=e.world.id,tg=!!audit.target
    if(room!==lastRoom)loadedAt=now
    const row={t:+((now-t0)/1000).toFixed(3),dt:+dt.toFixed(4),room,target:tg,since:+((now-loadedAt)/1000).toFixed(2),p:[c.position.x,c.position.z].map(n=>+n.toFixed(2))}
    if(a){
      const pos=[a.position.x,a.position.y,a.position.z],st=state()
      const jump=last&&lastRoom===room&&st.vis&&lastVis?Math.hypot(pos[0]-last[0],pos[2]-last[2]):0
      Object.assign(row,st,{pos:pos.map(n=>+n.toFixed(2)),jump:+jump.toFixed(3),inbound:!!L.inbound,s:L.inbound?+L.inbound.s.toFixed(2):undefined,due:L.due,speed:+L.speed.toFixed(2),v:+L.flight.speed.toFixed(2),doing:L.doing,spk:L.speaking,stuck:+L.stuck.toFixed(2),crumbs:L.crumbs.length,lim:+L.flight.limit.toFixed(2),uns:+L.flight.unseen.toFixed(2),vx:+L.flight.vx.toFixed(2),vz:+L.flight.vz.toFixed(2)})
      if(st.vis&&(!lastVis||lastRoom!==room))row.event='APPEARS'+(st.inView?'-IN-VIEW':'-offscreen')
      else if(jump>.3)row.event='JUMP'
      last=pos;lastVis=st.vis
    }else{lastVis=false;last=undefined}
    lastRoom=room
    log.push(row)
  }
  for(const k of ['update','entering']){const o=L[k].bind(L);L[k]=(dt,...r)=>{const x=o(dt,...r);rec(dt);return x}}
})
await page.click('#story')
await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,route[start],{timeout:60000})
let n=0
const shot=async tag=>{const f=`${frames}/${String(n++).padStart(4,'0')}-${tag}.jpg`;await page.screenshot({path:f,quality:70});return f}
const sheetSets=[]
await wait(1500);{const set=[];for(let i=0;i<6;i++){set.push(await shot('0-procession-first'));await wait(250)}sheetSets.push({tag:'0-procession-first-meeting',set})}
async function follow(until,seconds,sprint,tag){
  await page.keyboard.down('KeyW');if(sprint)await page.keyboard.down('ShiftLeft')
  const from=Date.now(),set=[];let done=false
  while(Date.now()-from<seconds*1000){
    const st=await page.evaluate(until=>{
      const {story:s,engine:e}=audit,p=e.camera.position,line=s.ways?.line
      if(audit.target)return 'crossing'
      if(e.world.id===until)return 'there'
      if(!line)return 'noline'
      let near=0,best=Infinity
      line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}})
      const gate=e.world.gates.find(g=>g.target===until),last=near>=line.length-3
      const q=last&&gate?gate:line[Math.min(line.length-1,near+2)]
      e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.08
      return Math.hypot(p.x-(gate?.x??q.x),p.z-(gate?.z??q.z))
    },until)
    if(st==='crossing'||st==='there'||typeof st==='number'&&st<5)set.push(await shot(tag+'-'+(typeof st==='number'?'near':st)))
    if(st==='there'){done=true;break}
    await wait(typeof st==='number'&&st<5?0:80)
  }
  await page.keyboard.up('KeyW');if(sprint)await page.keyboard.up('ShiftLeft')
  const t=Date.now();while(Date.now()-t<5000)set.push(await shot(tag+'-in'))
  sheetSets.push({tag,set})
  return done
}
async function walkIn(ms,tag){
  await page.keyboard.down('KeyW');const t=Date.now();const set=[]
  while(Date.now()-t<ms){set.push(await shot(tag+'-walk'));await wait(150)}
  await page.keyboard.up('KeyW');sheetSets.push({tag:tag+'-walk',set})
}
const legs=[[route[start+1],true],[route[start+2],false],[route[start+3],true],[route[start+4],false]]
for(const [i,[id,sprint]] of legs.slice(0,+(process.env.LEGS||4)).entries()){
  const ok=await follow(id,150,sprint,`${i+1}-${id}-${sprint?'sprint':'walk'}`)
  console.log(ok?'reached':'NOT REACHED',id)
  if(!ok)await page.evaluate(id=>audit.travel(id),id)
  await walkIn(3000,`${i+1}-${id}`)
}
if(process.env.LEGS){const log=await page.evaluate(()=>window.__small);writeFileSync(dir+'/frames.json',JSON.stringify(log));await browser.close();process.exit(0)}
const back=route[start+3]
await page.evaluate(()=>{const e=audit.engine;e.yaw+=Math.PI})
{
  const set=[]
  await page.keyboard.down('KeyW')
  const t=Date.now()
  while(Date.now()-t<60000){
    const st=await page.evaluate(back=>{const {engine:e}=audit,p=e.camera.position,g=e.world.gates.find(g=>g.target===back);if(audit.target)return 'x';if(e.world.id===back)return 'there';if(!g)return 'nogate'
      const path=audit.story.ways?.ground.path(p.x,p.z,g.x,g.z),q=path?.[Math.min((path?.length??1)-1,3)]??g;e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.08;return Math.hypot(p.x-g.x,p.z-g.z)},back)
    if(st==='there')break
    if(st==='x'||typeof st==='number'&&st<5)set.push(await shot('back-'+back))
    else await wait(80)
  }
  await page.keyboard.up('KeyW')
  const t2=Date.now();while(Date.now()-t2<5000)set.push(await shot('back-'+back+'-in'))
  sheetSets.push({tag:'5-back-'+back,set})
}
{
  await page.evaluate(()=>document.getElementById('checkpoint').click())
  const set=[];const t=Date.now();while(Date.now()-t<6500)set.push(await shot('checkpoint'))
  sheetSets.push({tag:'6-checkpoint',set})
}
const log=await page.evaluate(()=>window.__small),said=await page.evaluate(()=>window.__said)
writeFileSync(dir+'/frames.json',JSON.stringify(log))
writeFileSync(dir+'/sets.json',JSON.stringify(sheetSets))
writeFileSync(dir+'/said.json',JSON.stringify(said,null,1))
writeFileSync(dir+'/errors.json',JSON.stringify(errors,null,1))
console.log('errors',errors.length,errors.slice(0,5))
await browser.close()
