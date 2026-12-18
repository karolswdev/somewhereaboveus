import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
const log={issues:[],joins:[]}
try{
 const p=await browser.newPage({viewport:{width:720,height:405}})
 p.on('pageerror',err=>log.issues.push(err.message))
 p.on('console',m=>{if(['warning','error'].includes(m.type()))log.issues.push(m.text())})
 await p.goto('http://localhost:5187/analysis/check.html')
 await p.waitForFunction(()=>window.shot)
 for(const id of ids){
  const row=await p.evaluate(id=>{
   e.load(id)
   const w=e.world,c=e.camera,p=c.position
   const samples=[]
   for(const at of [0,.16,.35,.55,.72]){
    e.track.getPointAt(at,p)
    if(at>0){
     for(const dx of [.76,-.76,.42,-.42,0]){
      const x=p.x+dx,y=w.floor(x,p.z)+1.67
      if(!w.blocked(x,y,p.z)&&Math.abs(y-p.y)<.9){p.set(x,y,p.z);break}
     }
    }
    const start=p.clone()
    c.rotation.set(.16,.33+at*2.7,0)
    e.align()
    const joined=e.joinDrift(),distance=e.distance
    let blocked=0,maxStep=0,maxAngle=0
    const old=p.clone(),q=c.quaternion.clone()
    if(joined)for(let i=0;i<78;i++){
     e.fly(1/60)
     maxStep=Math.max(maxStep,p.distanceTo(old));old.copy(p)
     maxAngle=Math.max(maxAngle,c.quaternion.angleTo(q));q.copy(c.quaternion)
     if(w.blocked(p.x,p.y,p.z))blocked++
    }
    samples.push({at,start:start.toArray(),joined,distance,blocked,maxStep,maxAngle})
   }
   p.x=w.bounds[0]-1
   const offBoundsRejected=!e.joinDrift()
   return {id,samples,offBoundsRejected}
  },id)
  log.joins.push(row)
  for(const q of row.samples)if(!q.joined||q.blocked||q.maxStep>.16||q.maxAngle>.15)console.log(id,q)
 }
 assert(!log.issues.length&&log.joins.every(r=>r.offBoundsRejected&&r.samples.every(q=>q.joined&&!q.blocked&&q.maxStep<.16&&q.maxAngle<.15)))
}finally{
 fs.writeFileSync((process.env.QA_DIR||'analysis/followup3/')+'joins.json',JSON.stringify(log,null,2))
 await browser.close()
}
