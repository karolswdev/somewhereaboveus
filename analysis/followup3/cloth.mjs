import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir='analysis/followup3/cloth/'
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const log={issues:[],walks:{}}
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',err=>log.issues.push(err.message))
 p.on('console',m=>{if(['warning','error'].includes(m.type()))log.issues.push(m.text())})
 await p.goto('http://localhost:5187/analysis/check.html')
 await p.waitForFunction(()=>window.shot)
 const snap=async(name,t,pos,look,fov=48)=>{
   await p.evaluate(({t,pos,look,fov})=>{
    if(pos){e.camera.position.set(...pos);e.camera.lookAt(...look);e.camera.fov=fov;e.camera.updateProjectionMatrix()}
    e.draw(t,.016);e.draw(t,.016)
    if(e.renderer.getContext().getError())throw Error('WebGL')
   },{t,pos,look,fov})
   await p.screenshot({path:dir+name+'.png'})
 }
 for(const id of ['wardrobe','valley','gallery','park','mall']){
  const actors=await p.evaluate(id=>{
    e.deck.film.preset('1970s Print');shot(id,0)
    return e.world.actors.map(x=>[x.position.toArray(),x.rotation.y,x.children[0].geometry.attributes.position?.count])
  },id)
  console.log(id,actors.slice(0,6),log.issues[0]?.slice(0,800))
  if(id==='wardrobe'){
    await p.waitForTimeout(150)
    await snap('aisle',1)
    for(const t of [1,3.8])await snap('rack'+t,t,[-.76,1.64,9.3],[-3,1.59,7.36],57)
    await snap('shoulders',4,[-1.95,2.44,7.45],[-3,2.32,6.6])
    await snap('mannequin',4,[.4,1.56,-.63],[2.5,1.56,-4.65])
    continue
  }
  if(id==='gallery'){
    const [x,y,z]=actors[4][0]
    await snap('gallery',2,[x-1.6,y+1.12,z+2.06],[x,y+.91,z],47)
    continue
  }
  if(id==='valley'){
    await p.evaluate(()=>e.deck.film.preset('Worn VHS'))
    await snap('valley-vhs',3)
    await p.evaluate(()=>e.deck.film.preset('1970s Print'))
    const [x,y,z]=actors[4][0]
    await snap('valley-still',3,[x+1.73,y+1.12,z+1.85],[x,y+.91,z],47)
  }
  log.walks[id]=[]
  const index=id==='mall'?1:0
  const start=await p.evaluate(({index,id})=>{
    shot(id,0)
    let best=0,time=0
    const a=e.world.actors[index],prev=a.position.clone()
    for(let i=1;i<600;i++){
      e.world.update(i/30,1/30)
      let speed=a.position.distanceTo(prev)*30
      if(speed>best){best=speed;time=i/30}
      prev.copy(a.position)
    }
    shot(id,0)
    return id==='valley'?.45:Math.max(.5,time-.86)
  },{index,id})
  let prev=0
  for(let i=0;i<6;i++){
   const t=start+i*(id==='mall'?.37:.32)
   const result=await p.evaluate(({index,t,prev,id})=>{
     for(let q=prev+1/60;q<=t;q+=1/60)e.world.update(q,1/60)
     e.world.update(t,1/60)
     const a=e.world.actors[index],m=a.children[0],p=a.position
     const v=p.clone(),base=m.geometry.attributes.position
     let lift=0,press=0,trail=0
     for(let j=0;j<base.count;j++){
       m.getVertexPosition(j,v)
       if(base.getY(j)<.1)lift=Math.max(lift,v.y-base.getY(j))
       if(base.getZ(j)>.1)press=Math.max(press,v.z-base.getZ(j))
       if(base.getZ(j)<-.25)trail=Math.max(trail,base.getZ(j)-v.z)
     }
     const yaw=a.rotation.y+(id==='mall'?1.04:-1.07)
     return {t,weights:m.morphTargetInfluences,lift,press,trail,position:p.toArray(),camera:[p.x+2.48*Math.sin(yaw),p.y+1.05,p.z+2.48*Math.cos(yaw)],look:[p.x,p.y+.91,p.z]}
   },{index,t,prev,id})
   await snap(id+i,t,result.camera,result.look,46)
   log.walks[id].push(result)
   prev=t
  }
 }
 assert(!log.issues.length)
 for(const frames of Object.values(log.walks)){
   assert(frames.every(f=>f.press<.36&&f.trail<.36&&f.lift<.11))
   assert(Math.max(...frames.map(f=>f.press))>.1&&Math.max(...frames.map(f=>f.lift))>.03)
 }
}finally{
 fs.writeFileSync(dir+'cloth.json',JSON.stringify(log,null,2))
 await browser.close()
}
