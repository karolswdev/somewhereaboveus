import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const graph=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:720,height:405}})
p.on('pageerror',console.error)
p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(-2000))})
await p.goto('http://localhost:5187/analysis/check.html')
await p.waitForFunction(()=>window.shot!==undefined)
await p.evaluate(async()=>{
  const {Story}=await import('/src/story.ts')
  const {parse,route,choiceStep,doors}=await import('/src/story/save.ts')
  const {book}=await import('/src/story/book.ts')
  const {exchanges}=await import('/src/story/choices.ts')
  const {lamp,move,solved}=await import('/src/story/lamps.ts')
  const check=(test,msg)=>{if(!test)throw Error(msg)}
  check(doors.length===114&&book.length===34,'map')
  for(let branch=0;branch<2;branch++){
    localStorage.clear()
    const story=new Story()
    const old={...story.data}
    for(const key of ['load','contacts','job','stroke','prints','reverse','heard'])delete old[key]
    check(parse(JSON.stringify(old)).job===-1,'ticket migration')
    const historical={...old,step:7,moves:{'0/2':lamp(0,2).initial}}
    check(parse(JSON.stringify(historical)).moves['0/2'].length===9,'legacy partial repair')
    for(const bad of [{heard:1},{heard:64},{reverse:1},{prints:[[0,999,14]]},{prints:[[0,0,0],[1,1,-1]]},{load:8},{job:14},{stroke:-1},{contacts:[1]},{answers:[0]},{moves:{'2/9':[]}}]){
      let rejected=false
      try{parse(JSON.stringify({...old,...bad}))}catch{rejected=true}
      check(rejected,'invalid ticket '+JSON.stringify(bad))
    }
    story.start()
    for(const ch of ['call','cross','rise','reply','home'])check(story.advance(ch),ch)
    for(let i=0;i<34;i++){
      for(let j=0;j<3;j++){
        if(exchanges.some(e=>choiceStep(e.room)===story.data.step))story.data.answers.push(branch)
        story.completePage()
        story.data=parse(JSON.stringify(story.data))
      }
      for(let slot=2;slot<=8;slot++){
        const b=lamp(i,slot),cells=b.initial.slice()
        check(!solved(b,cells),'trivial lamp')
        for(let j=0;j<cells.length;j++){
          for(let t=0;t<4&&cells[j]!==b.solution[j];t++)move(b,cells,j)
        }
        check(solved(b,cells),'unsolvable '+i+'/'+slot)
      }
      story.data.nights[i]=63
      story.data.relay=i
      const path=route(i)
      for(let k=0;k<5;k++)story.crossing(path[k],path[k+1])
      check(story.data.legs[i]===5,'relay '+i)
    }
    for(const d of doors)story.crossing(...d.split('/'))
    check(new Story().percent===100,'100% on reload')
  }
  localStorage.clear()
})
console.log('PASS 238 boards, 34 relays, both paths through the six dialogues, save validation and 100%')
const result=[]
for(const zone of graph){
const report=await p.evaluate(async zone=>{
 const {station}=await import('/src/story/field.ts')

 const {camera:c}=e
 e.load(zone.id)
 const w=e.world,pos=c.position
 const lamps=[0,1,2].map(j=>station(e,j))
 const {Story}=await import('/src/story.ts')
 const s=new Story()
 s.start()
 s.data.step=5+3*zone.index
 const tick=(dt=.016)=>s.field(e,dt,'E',()=>{})
 tick()
 const all=[...lamps,...s.path?.spots.map(p=>p.point)??[]]
 const distances=all.map(()=>99)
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
   all.forEach((v,j)=>{if(Math.abs(y-v.y)<2.9)distances[j]=Math.min(distances[j],Math.hypot(x-v.x,z-v.z))})
   for(const [a,b] of [[delta,0],[0,delta],[-delta,0],[0,-delta]]){
      const h=w.floor(x+a,z+b)+1.67
      if(Math.abs(y-h)<.69&&!w.blocked(x+a,y,z+b))queue.push([x+a,h,z+b])
   }
 }
 const {tasks}=await import('/src/story/field.ts')
 for(let j=0;j<3;j++){
   pos.copy(lamps[j])
   tick()
   if(s.path?.active()){
     for(const spot of s.path.spots){
       pos.copy(spot.point);tick();s.use()
     }
     pos.copy(lamps[j]);tick()
   }
   if(j===1){
     e.velocity.setScalar(0)
     e.flight.active=true;w.timeScale=.35
     e.pitch=1;tick(9)
     e.pitch=-1;tick(9)
     e.yaw=-Math.atan2(w.start[0]-pos.x,pos.z-w.start[2]);tick()
     if(w.id==='bubbles')s.listen(w,'bubble',1)
     if(w.id==='organ')for(const v of [0,2,4,7])s.listen(w,'organ',v)
     if(w.id==='park'||w.id==='spires')w.rides.progress=1
     s.listen(w,'resonance',1)
     tick()
     const scene=s.production?.performance
     if(scene){
       c.lookAt(scene.target)
       e.align()
       for(let f=0;f<85;f++)w.update(f*.05,.05)
       tick()
     }
   }
   if(!s.canRead)throw Error('Blocked at '+w.id+'/'+j+' '+tasks[w.id])
   s.completePage()
 }
 const {recipient}=await import('/src/story/rounds.ts')
 const origin=Array.from({length:34},(_,i)=>i).find(i=>recipient(i)===zone.index)
 s.data.step=107;s.data.answers=[0,0,0,0,0,0]
 for(const id of [origin,zone.index+34]){
   s.data.job=id
   const points=lamps.map(v=>v.clone())
   if(w.id==='spires')points[1].set(-5.4,41.5,23)
   for(let f=0;f<3&&s.onDuty;f++)for(const point of points){
     if(!s.onDuty)break
     pos.copy(point);tick();s.work()
   }
   if(s.onDuty||!(s.data.nights[id%34]&(id<34?2:4)))throw Error('Failed job '+id)
 }
 s.leave();w.update(7,.05)
 if(s.production.root.visible||s.round.root.visible)throw Error('Free Explore leakage')
 localStorage.clear()
 const blocked=[]
 for(let i=0;i<501;i++){
   const a=e.track.getPoint(i/500)
   if(w.blocked(a.x,a.y,a.z)){samples++;if(blocked.length<3)blocked.push(a.toArray().map(q=>q.toFixed(2)))}
 }
 return {id:w.id,distances:distances.map(d=>+d.toFixed(2)),lamps:lamps.map(v=>v.toArray().map(n=>+n.toFixed(2))),missed:[...missed],checked:seen.size,exits:w.gates.length,driftBlocked:samples,blocked}
},{...zone,index:result.length})
assert.deepEqual(report.missed,[])
assert(Math.max(...report.distances)<1,JSON.stringify(report))
console.log('PASS',report.id,report.exits,'doors, 3 stations, delivery and contacts')
result.push(report)
}

}finally{await browser.close()}
