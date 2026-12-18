import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir='analysis/followup/'
const browser=await chromium.launch({channel:'chrome'})
const log={hdr:{},distance:{},sky:{},shadows:{},issues:[]}
try{
const p=await browser.newPage({viewport:{width:1440,height:810}})
p.on('pageerror',err=>log.issues.push(err.message))
p.on('console',m=>{if(['warning','error'].includes(m.type()))log.issues.push(m.text())})
await p.goto('http://localhost:5187/analysis/check.html')
await p.waitForFunction(()=>window.shot!==undefined)
const load=id=>p.evaluate(id=>shot(id),id)
async function snap(folder,name,preset='1970s Print',t=1){
  fs.mkdirSync(dir+folder,{recursive:true})
  await p.evaluate(([preset,t])=>{
    e.deck.film.preset(preset)
    if(preset==='1970s Print'&&window.dark)e.deck.film.u.bloom.value=e.deck.film.u.halation.value=0
    e.draw(t,.016);e.draw(t,.016)
  },[preset,t])
  await p.screenshot({path:dir+folder+'/'+name+'.jpg',quality:97})
}
for(const id of ['mall','gallery','pool','temple','valley','villa','citadel','cloud','desert']){
  await load(id)
  await snap('optics',id+'-print')
  // RenderPass writes the initial read buffer. The last pass swaps it after
  // presentation. A room with fog feeds the second (atmosphere) buffer to bloom.
  log.hdr[id]=await p.evaluate(()=>{
    const r=e.renderer,c=e.deck.composer,rt=e.world.banks.density?c.readBuffer:c.writeBuffer
    const a=new Uint16Array(rt.width*rt.height*4)
    r.readRenderTargetPixels(rt,0,0,rt.width,rt.height,a)
    let peak=0,hot=0
    for(let i=0;i<a.length;i+=4){
      const x=Math.max(...[a[i],a[i+1],a[i+2]].map(n=>n<32768?n:0))
      if(x>0x3c00)hot++
      peak=Math.max(peak,x)
    }
    return {type:rt.texture.type,peak:2**((peak>>10)-15)*(1+(peak&1023)/1024),pixelsOverOne:hot}
  })
  console.log(id,log.hdr[id])
  if(['mall','gallery','pool','temple','valley'].includes(id)){
    await snap('optics',id+'-vhs','Worn VHS')
    await snap('optics',id+'-digital','Clean Digital')
    await p.evaluate(()=>window.dark=true)
    await snap('optics',id+'-unlit')
    await p.evaluate(()=>window.dark=false)
  }else{
    const trace=[]
    for(const mode of ['start','walk','turn']){
      trace.push(await p.evaluate(mode=>{
        const c=e.camera,dir=e.world.skyDome.uniforms.sunDir.value
        if(mode==='start'){
          c.lookAt(dir.clone().multiplyScalar(400).add(c.position));e.align()
          e.pitch-=.078
        }
        if(mode==='turn')e.yaw+=.225
        if(mode==='walk')for(let i=0;i<65;i++)e.walk(1/60,0,1,false)
        c.rotation.set(e.pitch,e.yaw,0)
        c.updateMatrixWorld()
        const q=dir.clone().multiplyScalar(400).add(c.position).project(c)
        return {mode,position:c.position.toArray(),center:[(1+q.x)*720,(1-q.y)*405]}
      },mode))
      await snap('sky',id+'-'+mode,'Clean Digital')
    }
    log.sky[id]=trace
  }
}
// Traverse the last metre with the game's integrator and colliders. Lower
// only the lens on the detail views of horizontal surfaces.
for(const [name,id] of [['threshold','mall'],['pillar','mall'],['cylinder','mall'],['tiles','gallery'],['monolith','valley'],['terrazzo','mall']]){
  await load(id)
  log.distance[name]=await p.evaluate(name=>{
    const w=e.world,c=e.camera,pos=c.position
    let x,y,z,yaw,look,dist
    const a=w.gates.find(g=>g.target==='mall')
    const s=Math.sin(a?.yaw||0),co=Math.cos(a?.yaw||0)
    if(name==='threshold'){
      x=1.39;z=-31.97;yaw=0;look=[-.23,1.98,-35.92];dist=()=>Math.hypot(pos.z+34-.34,2-pos.x)
    }else if(name==='pillar'){
      x=6.9;z=3.21;yaw=-Math.PI/2;look=[9.13,1.92,2.73];dist=()=>8.66-pos.x
    }else if(name==='cylinder'){
      x=2.04;z=31;yaw=-Math.PI/2;look=[4.5,2.59,30.73];dist=()=>3.93-pos.x
    }else if(name==='tiles'){
      x=3.04;z=4.03;yaw=0;y=.74;look=[2.6,.02,2.15];dist=()=>pos.y-.007
    }else if(name==='terrazzo'){
      x=.71;z=10;yaw=0;y=.67;look=[1.05,0,8];dist=()=>pos.y
    }else {
      x=a.x+2.32*s-2.03*co;z=a.z+2.32*co+2.03*s;yaw=a.yaw
      look=[a.x-.8*co,a.y+2.35,a.z+.8*s]
      dist=()=>(pos.x-a.x)*s+(pos.z-a.z)*co-.68
    }
    pos.set(x,w.floor(x,z)+1.67,z);e.yaw=yaw
    for(let i=0;i<24;i++)e.walk(1/60,0,1,false)
    if(y)pos.y=y
    c.lookAt(...look);e.align()
    return {position:pos.toArray(),walked:Math.hypot(pos.x-x,pos.z-z),metres:dist(),blocked:w.blocked(...pos.toArray())}
  },name)
  console.log(name,log.distance[name])
  await snap('detail',name+'-print')
  await snap('detail',name+'-digital','Clean Digital')
  if(name==='threshold'){
    await p.evaluate(()=>{e.camera.position.x*=-1;e.camera.lookAt(.23,1.98,-35.92)})
    await snap('detail',name+'-reverse','Clean Digital',5)
  }
}
await load('valley')
await p.evaluate(()=>{e.camera.position.set(1.38,1.53,13);e.camera.lookAt(-.55,.65,9.3)})
for(const t of [1,17]){
  await snap('motion','valley-'+t,'Clean Digital',t)
  log.shadows[t]=await p.evaluate(()=>{
    const rt=e.world.scene.children.find(n=>n.isDirectionalLight).shadow.map
    const a=new Uint8Array(rt.width*rt.height*4)
    e.renderer.readRenderTargetPixels(rt,0,0,rt.width,rt.height,a)
    let changes=0
    if(window.lastMap)for(let i=0;i<a.length;i+=4)if(lastMap[i]!==a[i]||lastMap[i+1]!==a[i+1]||lastMap[i+2]!==a[i+2])changes++
    window.lastMap=a
    return {changes,positions:e.world.actors.slice(0,4).map(n=>n.position.toArray())}
  })
}
for (const [name,id,from,to] of [
  ['greeter','valley',[-5.28,1.3,9.5],[-6.27,1,7.36]],
  ['falls','valley',[-6.4,.92,-3.18],[-10,1.65,-11.2]],
  ['oculus','mall',[-1.4,1.65,.32],[0,11,-6]],
  ['robes','procession',null,null],
  ['passage','mall',[0,1.67,-29.4],[0,2.06,-34]],
  ['flume','gallery',[.41,1.37,-2.36],[.12,2.23,-8]],
  ['curtain','gallery',[4.36,1.66,-2.09],[4.67,2.63,-8.7]]
]){
  await load(id)
  if(from)await p.evaluate(([from,to])=>{e.camera.position.set(...from);e.camera.lookAt(...to)},[from,to])
  await snap('detail',name)
}
assert(!log.issues.length,JSON.stringify(log.issues))
assert(Object.values(log.distance).every(x=>x.metres>0&&x.metres<=1&&x.walked>1&&!x.blocked))
assert(log.shadows[17].changes>0)
}finally{
  fs.writeFileSync(dir+'inspection.json',JSON.stringify(log,null,2))
  await browser.close()
}
