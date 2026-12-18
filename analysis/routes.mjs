import {chromium} from 'playwright'
import fs from 'node:fs'
const graph=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:720,height:405}})
p.on('pageerror',console.error)
p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(-2000))})
await p.goto('http://localhost:5187/analysis/check.html')
await p.waitForFunction(()=>window.shot!==undefined)
const result=[]
for(const zone of graph){
const report=await p.evaluate(zone=>{
 const {camera:c}=e
 e.load(zone.id)
 const w=e.world,pos=c.position
 const missed=new Set([zone.prev,zone.next,...zone.links])
 let samples=0
 const queue=[[...w.start]], seen=new Set()
 const delta=.33
 for(let i=0;i<queue.length;i++){
   const [x,y,z]=queue[i]
   pos.set(x,y,z)
   const k=Math.round(x/delta)+','+Math.round(y)+','+Math.round(z/delta)
   if(seen.has(k))continue
   seen.add(k)
   const g=e.nearby(.59)
   if(g){missed.delete(g.target);continue}
   for(const [a,b] of [[delta,0],[0,delta],[-delta,0],[0,-delta]]){
      const h=w.floor(x+a,z+b)+1.67
      if(Math.abs(y-h)<.69&&!w.blocked(x+a,y,z+b))queue.push([x+a,h,z+b])
   }
 }
 const blocked=[]
 for(let i=0;i<501;i++){
   const a=e.track.getPoint(i/500)
   if(w.blocked(a.x,a.y,a.z)){samples++;if(blocked.length<3)blocked.push(a.toArray().map(q=>q.toFixed(2)))}
 }
 return {id:w.id,missed:[...missed],checked:seen.size,exits:w.gates.length,driftBlocked:samples,blocked}
},zone)
console.log(JSON.stringify(report))
result.push(report)
}
fs.writeFileSync('analysis/qa/routes.json',JSON.stringify(result,null,2))
}finally{await browser.close()}
