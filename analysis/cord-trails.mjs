// Is every room's gold trail one a walker can follow through the next arch? Walks each with the engine's own
// walker (no rendering), turning toward the prints a few steps ahead, and reports where it stops. A trail
// passes only when the walker is standing where the engine would carry them across.
// Run against Vite: SKY_URL=http://localhost:5391 node analysis/cord-trails.mjs [room ...]
import {chromium} from 'playwright'
const root=process.env.SKY_URL||'http://localhost:5187'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:640,height:360}})
page.on('pageerror',e=>console.log('PAGE ERROR',e.message))
await page.goto(root+'/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
await page.click('#story')
await page.waitForTimeout(6000)
const rooms=process.argv.length>2?process.argv.slice(2):await page.evaluate(()=>audit.zones.map(z=>z.id))
let bad=0
for(const id of rooms){
  const r=await page.evaluate(async id=>{
    const {story:s,engine:e}=audit,route=audit.zones.map(z=>z.id)
    Object.assign(s.data,{at:33,stage:4})
    audit.load(id)
    await new Promise(r=>setTimeout(r,250))
    const w=e.world,line=s.ways?.line,p=e.camera.position,to=w.id==='maze'?w.next:route[route.indexOf(id)+1]
    const gate=w.gates.find(g=>g.target===to&&Math.abs(g.y-w.floor(g.x,g.z))<1.5)??w.gates.find(g=>g.target===to)
    if(!line||!gate)return {id,line:!!line,gate:!!gate}
    const end=line[line.length-1],off=Math.hypot(end.x-gate.x,end.z-gate.z)
    let length=0,steps=0,stuck=0,last=p.clone(),crossed=false
    for(let i=1;i<line.length;i++)length+=Math.hypot(line[i].x-line[i-1].x,line[i].z-line[i-1].z)
    for(;steps<60*240;steps++){
      let near=0,best=Infinity
      line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}})
      const q=near>=line.length-3?gate:line[Math.min(line.length-1,near+2)]
      e.yaw=Math.atan2(p.x-q.x,p.z-q.z)
      e.walk(1/60,0,1,false,0)
      if(e.nearby(.59)?.target===to){crossed=true;break}
      if(steps%60===59){stuck=p.distanceTo(last)<.15?stuck+1:0;last.copy(p);if(stuck>3)break}
    }
    const left=Math.hypot(p.x-gate.x,p.z-gate.z)
    return {id,to,length:+length.toFixed(1),prints:s.ways.gold.count,endToGate:+off.toFixed(1),seconds:+(steps/60).toFixed(0),left:+left.toFixed(1),at:[p.x,p.y,p.z].map(v=>+v.toFixed(1)),ok:crossed}
  },id)
  if(!r.ok)bad++
  console.log(r.ok?'ok  ':'FAIL',JSON.stringify(r))
}
console.log(bad?bad+' trails cannot be followed':'every trail can be followed')
await browser.close()
