// Where every room's object and its one who turns stand, measured from the gold.
// SKY_URL=http://localhost:5946 node analysis/qa/cord/leaks3/_audit.mjs [room]... ; VERBOSE=1 adds geometry
import {chromium} from 'playwright'
const root=process.env.SKY_URL||'http://localhost:5946'
const all=['mall','emerge','sanctum','arcade','lobby','suite','wardrobe','procession','curtain','organ','cathedral','ritual','pool','gallery','valley','reservoir',
  'citadel','bubbles','spores','desert','park','gorge','pyramids','forest','temple','canal','villa','cloud','spires','masks','apex','terrace','disc']
const rooms=process.argv.length>2?process.argv.slice(2):all
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await (await browser.newContext({viewport:{width:640,height:360}})).newPage()
page.on('pageerror',e=>console.log('ERR',e.message))
await page.addInitScript(()=>{
  const Real=window.WebSocket
  window.WebSocket=function(url,protocols){
    if([protocols].flat().includes('vite-hmr'))return {addEventListener(){},removeEventListener(){},send(){},close(){},readyState:0}
    return new Real(url,protocols)
  }
})
await page.goto(root+'/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:33,stage:0,known:['cord','pulse','rise','slow','strip','turn']});s.save()})
await page.click('#story');await page.waitForTimeout(1500)
for(const id of rooms){
  await page.evaluate(id=>audit.travel(id),id);await page.waitForTimeout(300)
  await page.waitForFunction(()=>!audit.target,null,{timeout:20000});await page.waitForTimeout(900)
  const r=await page.evaluate(()=>{
    const {story:s,engine:e}=audit,w=e.world,f=v=>+v.toFixed(2)
    const line=(s.ways?.line??[]).map(p=>[p.x,p.z,p.y])
    const o=s.object?.group
    let obj=null
    if(o){
      const min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9]
      o.updateMatrixWorld(true)
      o.traverse(m=>{const p=m.geometry?.attributes.position;if(!p)return;const v=e.camera.position.clone()
        for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);['x','y','z'].forEach((k,j)=>{min[j]=Math.min(min[j],v[k]);max[j]=Math.max(max[j],v[k])})}})
      const c=min.map((v,i)=>(v+max[i])/2)
      const out=(x,z)=>Math.hypot(Math.max(min[0]-x,0,x-max[0]),Math.max(min[2]-z,0,z-max[2]))
      let best=1e9,at=null;for(const [x,z] of line){const d=out(x,z);if(d<best){best=d;at=[f(x),f(z)]}}
      obj={name:o.name,c:c.map(f),size:max.map((v,i)=>f(v-min[i])),foot:f(min[1]),floor:f(w.floor(c[0],c[2])),gold:f(best),at}
    }
    const one=s.listeners.one
    let who=null
    if(one){
      const a=one.position
      let best=1e9,at=null;for(const [x,z] of line){const d=Math.hypot(x-a.x,z-a.z);if(d<best){best=d;at=[f(x),f(z)]}}
      who={pos:[f(a.x),f(a.y),f(a.z)],gold:f(best),at,start:f(Math.hypot(a.x-w.start[0],a.z-w.start[2])),ours:one.name,
        obj:obj?f(Math.hypot(a.x-obj.c[0],a.z-obj.c[2])):null,dy:f(a.y-w.floor(a.x,a.z))}
    }
    return {obj,who,start:w.start.map(f),look:w.look.map(f),bounds:w.bounds.map(f),
      gates:w.gates.map(g=>[g.target,f(g.x),f(g.y),f(g.z),f(g.width),f(g.yaw)]),
      path:w.path.map(p=>p.map(f)),
      line:line.filter((_,i)=>i%3===0).map(p=>p.map(f)),
      actors:w.actors.map(a=>[f(a.position.x),f(a.position.y),f(a.position.z),a.visible?1:0,f(a.scale.y),a.userData.home?1:0,a.name])}
  })
  const {obj,who}=r
  console.log(id.padEnd(10),obj?`${obj.name.padEnd(16)} c ${obj.c} size ${obj.size} foot ${obj.foot}/${obj.floor} GOLD ${obj.gold} from ${obj.at}`:'NO OBJECT'.padEnd(20),
    '|',who?`one ${who.pos} GOLD ${who.gold} from ${who.at} door ${who.start} obj ${who.obj} dy ${who.dy} ${who.ours}`:'no one')
  if(process.env.VERBOSE)console.log(JSON.stringify({start:r.start,look:r.look,bounds:r.bounds,gates:r.gates,path:r.path,line:r.line,actors:r.actors}))
}
await browser.close()
