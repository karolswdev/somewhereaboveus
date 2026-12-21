// Who stands where in each room. node analysis/qa/cord/listeners/survey.mjs
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
const root=process.env.SKY_URL
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:720,height:540}})
p.on('pageerror',e=>console.log('ERR',e.message))
await p.goto(root+'/analysis/check.html')
await p.waitForFunction(()=>window.shot!==undefined)
const out=await p.evaluate(async()=>{
  const {route}=await import('/src/cord/script.ts')
  const {Ground}=await import('/src/cord/trail.ts')
  const rooms={}
  for(const id of route){
    e.load(id)
    const w=e.world
    for(let i=1;i<20;i++)w.update(i/30,1/30)
    const g=new Ground(w)
    rooms[id]={start:w.start,bounds:w.bounds,next:w.next,gates:w.gates.map(g=>[g.target,+g.x.toFixed(1),+g.y.toFixed(1),+g.z.toFixed(1),+g.yaw.toFixed(2),g.width]),
      actors:w.actors.map(a=>({p:a.position.toArray().map(v=>+v.toFixed(2)),s:+a.scale.x.toFixed(2),walk:!!a.userData.walking,home:!!a.userData.home,
        geo:a.children[0].geometry.name,n:a.children[0].geometry.attributes.position.count,vis:a.visible,
        floor:+w.floor(a.position.x,a.position.z).toFixed(2),d:+Math.hypot(a.position.x-w.start[0],a.position.z-w.start[2]).toFixed(1),
        reach:[.9,1.3,1.8].some(r=>[0,1,2,3,4,5,6,7].some(k=>g.reachable(a.position.x+r*Math.sin(k*.785),a.position.z+r*Math.cos(k*.785))&&Math.abs(w.floor(a.position.x+r*Math.sin(k*.785),a.position.z+r*Math.cos(k*.785))-a.position.y)<.6))}))}
  }
  return rooms
})
writeFileSync('analysis/qa/cord/listeners/survey.json',JSON.stringify(out,null,1))
for(const [id,r] of Object.entries(out)){
  const st=r.actors.filter(a=>a.home),wk=r.actors.filter(a=>a.walk)
  console.log(id.padEnd(11),'standing',String(st.length).padStart(2),'reach',String(st.filter(a=>a.reach).length).padStart(2),'walking',String(wk.length).padStart(2),'moved',r.actors.length-st.length-wk.length,
    'geo',[...new Set(r.actors.map(a=>a.geo+':'+a.n))].join(','),'next',r.next,'gate?',r.gates.filter(g=>g[0]===r.next).length,'dists',st.map(a=>a.d).sort((a,b)=>a-b).join(' '))
}
await b.close()
