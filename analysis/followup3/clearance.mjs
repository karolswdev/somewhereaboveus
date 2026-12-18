import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
const log=[]
try{
const p=await b.newPage()
await p.goto('http://localhost:5187/analysis/check.html')
await p.waitForFunction(()=>window.shot)
for(const {id} of JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones){
 const row=await p.evaluate(id=>{
  e.load(id)
  if(!e.world.actors.length)return
  let nearest=100,m
  // Sample the track against the complete range of each actor's route.
  const path=e.track.getSpacedPoints(400)
  for(let offset=0;offset<51;offset+=.1){
   e.world.update(offset,.1)
   e.world.actors.forEach((v,i)=>{
    for(let k=0;k<path.length;k++){
     const pos=path[k],y=pos.y-v.position.y
     const d=Math.hypot(pos.x-v.position.x,pos.z-v.position.z,Math.max(0,-y,y-1.85*v.scale.y))
     if(d<nearest){nearest=d;m={id,actor:i,fraction:k/400,t:offset,d,eye:pos.toArray(),location:v.position.toArray()}}
    }
   })
  }
  return m
 },id)
 if(row){log.push(row);console.log(id,row.actor,row.fraction,row.d.toFixed(2),row.eye.map(x=>+x.toFixed(2)))}
}
fs.writeFileSync('analysis/followup3/clearance.json',JSON.stringify(log,null,2))
assert(log.every(r=>r.d>.52))
}finally{await b.close()}
