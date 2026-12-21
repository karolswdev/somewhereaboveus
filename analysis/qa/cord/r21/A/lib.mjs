// Shared by the stream-A checks: a browser on the game, a ticket, the per-tick log of the small one (route.mjs keeps its
// own copy), every word said, and C1 simulated in the page (a line or question only once the small one is framed, in
// the room, and within 5.5 m), since stream C's scene.ts is not on this branch.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
export const root=process.env.SKY_URL||'http://localhost:5921'
export async function open(dir,{width=960,height=540}={}){
  mkdirSync(dir+'/frames',{recursive:true})
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
  const page=await (await browser.newContext({viewport:{width,height}})).newPage()
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())})
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:60000})
  const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
  let n=0
  const shot=async tag=>{const f=`${dir}/frames/${String(n++).padStart(4,'0')}-${tag}.jpg`;await page.screenshot({path:f,quality:70});return f}
  const wait=ms=>page.waitForTimeout(ms)
  return {browser,page,errors,route,shot,wait}
}
export async function ticket(page,at,stage=0){
  await page.evaluate(([at,stage])=>{const s=audit.story;Object.assign(s.data,{at,stage,known:['pulse','rise','slow','cord','turn','strip','ride','notes'],answers:{},leaks:[],met:[],recalls:[],ending:undefined});s.save()},[at,stage])
}
export async function logger(page,{c1=true}={}){
  await page.evaluate(c1=>{
    const log=window.__small=[],said=window.__said=[];let last,lastVis=false,lastRoom='',t0=performance.now(),loadedAt=0
    const e0=audit.engine,V=e0.camera.position.constructor,v=new V(),f=new V()
    const L=audit.story.listeners,S=audit.story
    const state=()=>{
      const e=audit.engine,a=L.small,c=e.camera,p=c.position
      if(!a)return {}
      c.getWorldDirection(f);const n=Math.hypot(f.x,f.z)||1
      const vis=a.visible&&!!a.parent
      v.set(a.position.x,a.position.y+.6,a.position.z).project(c)
      return {vis,inView:vis&&v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1,framed:L.framed,
        fore:+(((a.position.x-p.x)*f.x+(a.position.z-p.z)*f.z)/n).toFixed(2),gap:+Math.hypot(a.position.x-p.x,a.position.z-p.z).toFixed(2),dy:+(a.position.y-(p.y-1.67)).toFixed(2)}
    }
    for(const k of ['say','ask']){
      const o=S.slate[k].bind(S.slate)
      S.slate[k]=(text,...r)=>{said.push({t:+((performance.now()-t0)/1000).toFixed(2),kind:k,text,room:audit.engine.world.id,...state(),due:L.due,perched:L.perched});return o(text,...r)}
    }
    // C1, as stream C will have it: never out of frame, never before it is in the room, never from further than 5.5 m.
    // (Wanted in sight from the first time it is asked, as scene.ts has it, so that `calling` brings it round.)
    if(c1){const sc=S.scene;sc.faced=function(){this.wanted||=S.clock;const a=L.small,p=audit.engine.camera.position,ok=!a||L.framed&&L.shown&&Math.hypot(a.position.x-p.x,a.position.z-p.z)<=5.5;if(ok)this.wanted=0;return ok}}
    const rec=dt=>{
      const now=performance.now(),e=audit.engine,a=L.small,c=e.camera,room=e.world.id,tg=!!audit.target
      if(room!==lastRoom)loadedAt=now
      const row={t:+((now-t0)/1000).toFixed(3),dt:+dt.toFixed(4),room,target:tg,since:+((now-loadedAt)/1000).toFixed(2),p:[c.position.x,c.position.y,c.position.z].map(n=>+n.toFixed(2))}
      if(a){
        const pos=[a.position.x,a.position.y,a.position.z],st=state()
        const jump=last&&lastRoom===room&&st.vis&&lastVis?Math.hypot(pos[0]-last[0],pos[2]-last[2]):0
        const lift=last&&lastRoom===room&&st.vis&&lastVis?Math.abs(pos[1]-last[1]):0
        Object.assign(row,st,{pos:pos.map(n=>+n.toFixed(2)),jump:+jump.toFixed(3),lift:+lift.toFixed(3),inbound:!!L.inbound,due:L.due,speed:+L.speed.toFixed(2),v:+L.flight.speed.toFixed(2),doing:L.doing,perched:L.perched,ride:e.world.rides.active})
        if(st.vis&&(!lastVis||lastRoom!==room))row.event='APPEARS'+(st.inView?'-IN-VIEW':'-offscreen')
        else if(jump>.3||lift>.3)row.event='JUMP'
        last=pos;lastVis=st.vis
      }else{lastVis=false;last=undefined}
      lastRoom=room
      log.push(row)
    }
    for(const k of ['update','entering']){const o=L[k].bind(L);L[k]=(dt,...r)=>{const x=o(dt,...r);rec(dt);return x}}
  },c1)
}
export async function save(page,dir,errors,extra={}){
  const log=await page.evaluate(()=>window.__small),said=await page.evaluate(()=>window.__said)
  writeFileSync(dir+'/frames.json',JSON.stringify(log))
  writeFileSync(dir+'/said.json',JSON.stringify(said,null,1))
  writeFileSync(dir+'/errors.json',JSON.stringify(errors,null,1))
  for(const [k,v] of Object.entries(extra))writeFileSync(`${dir}/${k}.json`,JSON.stringify(v,null,1))
  return {log,said}
}
// Walk the gold toward `until` (W held, steered along the line), calling `each` every step. Stops `short` metres from its arch.
export async function walkGold(page,until,{seconds=60,short=3.5,sprint=false,each}={}){
  await page.keyboard.down('KeyW');if(sprint)await page.keyboard.down('ShiftLeft')
  const from=Date.now();let st
  while(Date.now()-from<seconds*1000){
    st=await page.evaluate(([until,short])=>{
      const {story:s,engine:e}=audit,p=e.camera.position,line=s.ways?.line
      if(audit.target)return 'crossing'
      if(e.world.id===until)return 'there'
      if(!line)return 'noline'
      let near=0,best=Infinity
      line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}})
      const gate=e.world.gates.find(g=>g.target===until),last=near>=line.length-3
      const q=last&&gate?gate:line[Math.min(line.length-1,near+2)]
      e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.08
      const left=Math.hypot(p.x-(gate?.x??q.x),p.z-(gate?.z??q.z))
      return short&&left<short?'short':left
    },[until,short])
    if(each)await each(st)
    if(st==='there'||st==='short')break
    await page.waitForTimeout(60)
  }
  await page.keyboard.up('KeyW');if(sprint)await page.keyboard.up('ShiftLeft')
  return st
}
// Stand 6 m short of the arch to `next`, facing it; then walk through it.
export async function through(page,next,{wait=3500}={}){
  await page.evaluate(next=>{const e=audit.engine,g=e.world.gates.find(g=>g.target===next),p=e.camera.position
    const x=g.x+Math.sin(g.yaw)*6,z=g.z+Math.cos(g.yaw)*6;p.set(x,e.world.floor(x,z)+1.67,z);e.yaw=Math.atan2(x-g.x,z-g.z);e.pitch=-.08;e.align?.()},next)
  await page.waitForTimeout(wait)
  await page.keyboard.down('KeyW')
  await page.waitForFunction(next=>audit.engine.world.id===next,next,{timeout:30000})
  await page.keyboard.up('KeyW')
}
export function sheet(files,out,label){
  // A contact sheet of up to 24 stills (ImageMagick montage).
  return import('node:child_process').then(({execFileSync})=>{
    const pick=files.length>24?files.filter((_,i)=>i%Math.ceil(files.length/24)===0):files
    if(!pick.length)return
    execFileSync('montage',['-font','/System/Library/Fonts/Supplemental/Arial.ttf','-pointsize','10','-fill','#ccc','-label','%t',...pick,'-tile','6x','-geometry','320x180+2+12','-background','#111','-title',label,out])
  })
}
