import {inspect} from './browser.mjs'
import fs from 'node:fs'
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones.map(z=>z.id)
await inspect('performance',5585,async({root,page,check,log,base})=>{
 const p=await page(1440,900)
 await p.goto(base+'?audit')
 await p.click('#enter')
 await p.keyboard.press('c')
 log.backend=await p.evaluate(()=>{
   const gl=audit.engine.renderer.getContext()
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable'
 })
 log.scenes=[];log.wading=[]
 const record=async(id,wet=false)=>{
   const row=await p.evaluate(async wet=>{
     const e=audit.engine,w=e.world,r=e.renderer
     const samples=[]
     const next=()=>new Promise(requestAnimationFrame)
     let t0=await next(),t=t0
     let peakFootfalls=0
     while(t-t0<1850){
       const now=await next()
       samples.push(now-t)
       t=now
       if(wet)peakFootfalls=Math.max(peakFootfalls,w.wakes.uniforms.footsteps.value.filter(v=>v.w&&w.u.tm.value-v.z<3.1).length)
     }
     samples.sort((a,b)=>a-b)
     const trees=w.scene.children.filter(c=>c.isInstancedMesh&&['Hemlock','Nordmann','BlueFir'].includes(c.name))
     const treeCount=trees.reduce((a,b)=>a+b.count,0)
     return {id:w.id,fps:samples.length*1000/(t-t0),p95:samples[Math.ceil(samples.length*.95)-1],
       width:r.domElement.width,height:r.domElement.height,treeCount,batches:trees.length,peakFootfalls,
       frames:samples.length,gl:r.getContext().getError(),audio:audit.audio.ctx.state,drift:audit.drift}
   },wet)
   console.log(id,wet?'wading':'drift',row.fps.toFixed(2),row.p95.toFixed(2),row.width,row.treeCount,row.peakFootfalls)
   if(wet)log.wading.push(row)
   else log.scenes.push(row)
   fs.writeFileSync(root+'audit.json',JSON.stringify(log,null,2))
 }
 for(const id of ids){
   await p.evaluate(id=>audit.load(id),id)
   await p.waitForTimeout(1000)
   await record(id)
 }
 await p.keyboard.press('c')
 for(const [id,x,z] of [['pool',-2.7,9.3],['gallery',-1.6,8.2],['reservoir',.42,8.3],['canal',.6,9.3],['bubbles',.28,13.2],['terrace',.22,-16.3]]){
   await p.evaluate(([id,x,z])=>{
     audit.load(id)
     const e=audit.engine
     e.camera.position.set(x,e.world.floor(x,z)+1.67,z)
     e.yaw=Math.PI;e.pitch=-.62
   },[id,x,z])
   await p.waitForTimeout(850)
   await p.keyboard.down('s')
   await p.waitForTimeout(385)
   await record(id,true)
   await p.keyboard.up('s')
 }
 const all=[...log.scenes,...log.wading]
 log.mean=log.scenes.reduce((n,x)=>n+x.fps,0)/ids.length
 check('34 active Drift routes',log.scenes.every((r,i)=>r.drift&&r.id===ids[i]))
 check('6 wading passes',log.wading.every(r=>!r.drift&&r.peakFootfalls>=5))
 check('No GL or audio failures',all.every(r=>r.gl===0&&r.audio==='running'))
 check('Full resolution at 17 ms p95 or better',all.every(r=>r.width===1440&&r.height===900&&r.p95<=17.001))
})
