// Rest shapes and the range of the hood. node analysis/qa/cord/listeners/probe.mjs
import {chromium} from 'playwright'
const root=process.env.SKY_URL
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:1280,height:720}})
p.on('pageerror',e=>console.log('ERR',e.message))
p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,300))})
await p.goto(root+'/analysis/check.html')
await p.waitForFunction(()=>window.shot!==undefined)
const info=await p.evaluate(async()=>{
  const {pilgrim,vestment}=await import('/src/materials/drapery.ts')
  e.load('lobby')
  const w=e.world,c=e.camera
  const V=vestment(w,'Vigil','#5d74b8').geometry,S=vestment(w,'Stride','#5d74b8').geometry
  let max=0,mean=0
  const a=V.attributes.position,s=S.attributes.position
  for(let i=0;i<a.count;i++){const d=Math.hypot(a.getX(i)-s.getX(i),a.getY(i)-s.getY(i),a.getZ(i)-s.getZ(i));max=Math.max(max,d);mean+=d/a.count}
  V.computeBoundingBox();S.computeBoundingBox()
  // A row of figures: Vigil, Stride at rest, then bows.
  const [sx,,sz]=w.start
  const bows=[0,0,.26,.45,.62,.8,-.35]
  const row=bows.map((bow,i)=>{
    const g=pilgrim(w,'#5d74b8',1,i===1,null)
    g.position.set(sx-4.5+i*1.5,w.floor(sx,sz-5),sz-5)
    w.scene.add(g)
    return {g,bow}
  })
  w.gaits.push(()=>{for(const {g,bow} of row)g.children[0].userData.motion.x=bow})
  c.position.set(sx,1.5,sz-.5);c.lookAt(sx,1.1,sz-5);e.align()
  window.view=(x,y,z,tx,ty,tz)=>{c.position.set(x,y,z);c.lookAt(tx,ty,tz);for(let i=0;i<4;i++)e.draw(2+i/60,1/60)}
  window.view(sx,1.5,sz-.5,sx,1.1,sz-5)
  return {max,mean,vb:V.boundingBox,sb:S.boundingBox,morphs:Object.keys(S.userData.morphNames??{}),vm:Object.keys(V.userData.morphNames??{}),start:w.start,
    same:V.index.array.every((v,i)=>v===S.index.array[i])}
})
console.log(JSON.stringify(info))
await p.screenshot({path:'analysis/qa/cord/listeners/probe-front.png'})
const [sx,,sz]=info.start
await p.evaluate(([sx,sz])=>window.view(sx+6.5,1.5,sz-5,sx,1.2,sz-5),[sx,sz])
await p.screenshot({path:'analysis/qa/cord/listeners/probe-side.png'})
await b.close()
