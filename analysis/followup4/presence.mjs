import {inspect} from './browser.mjs'
await inspect('presence',5410,async({root,check,log,page,base})=>{
 const p=await page()
 await p.goto(base+'?audit')
 await p.click('#enter')
 await p.keyboard.press('m')
 await p.keyboard.press('Escape')
 await p.keyboard.press('h')
 await p.evaluate(()=>{
   window.calls=[]
   const a=audit.audio,original=a.play.bind(a)
   a.play=(kind,pt,value)=>{calls.push({kind,pt:[pt.x,pt.y,pt.z],value,t:a.ctx.currentTime});original(kind,pt,value)}
 })
 const place=async(id,x,z,yaw=0,pitch=0)=>{
   await p.evaluate(({id,x,z,yaw,pitch})=>{
     audit.load(id)
     const e=audit.engine
     e.camera.position.set(x,e.world.floor(x,z)+1.67,z)
     e.yaw=yaw;e.pitch=pitch;calls.length=0
   },{id,x,z,yaw,pitch})
   await p.waitForTimeout(330)
 }
 const snap=async name=>p.screenshot({path:root+name+'.jpg',quality:96})
 log.wades={}
 for(const [id,x,z] of [['pool',1,7.3],['gallery',-.85,6.9],['reservoir',1.8,7.8],['canal',.3,7.8],['bubbles',.3,10]]){
   await place(id,x,z,Math.PI,-.69)
   await snap(id+'-still')
   await p.keyboard.down('s')
   await p.waitForFunction(()=>calls.filter(c=>c.kind==='wade').length>=4)
   await p.keyboard.up('s')
   for(let j=0;j<3;j++){
     await p.waitForTimeout(j?285:70)
     await snap(id+'-'+j)
   }
   const result=log.wades[id]=await p.evaluate(()=>{
     const w=audit.engine.world
     return {calls:calls.filter(c=>c.kind==='wade'),steps:w.wakes.uniforms.footsteps.value.map(v=>v.toArray()),wet:w.presence.wet}
   })
   check(id+' wet audio and 10-slot wake',result.wet&&result.calls.length>=4&&result.steps.length===10&&result.steps.filter(s=>s[3]>0).length>=4)
 }
 await place('wardrobe',2.08,11)
 await p.keyboard.down('w')
 await p.waitForTimeout(850)
 await p.keyboard.up('w')
 log.brush=await p.evaluate(()=>({calls,motion:Math.max(...audit.engine.world.scene.children.map(n=>n.userData.motion?.length()||0))}))
 check('Walking contact and fabric sound',log.brush.calls.some(c=>c.kind==='brush')&&log.brush.motion>.08)
 await place('valley',-1.6,12.1)
 await p.keyboard.down('w')
 await p.waitForFunction(()=>calls.some(c=>c.kind==='rustle'))
 await p.keyboard.up('w')
 check('Walking pilgrim rustle',true)
 const orb=async()=>{
   await place('bubbles',.12,15.3)
   await p.evaluate(()=>{
     window.orb=audit.engine.world.scene.children.find(n=>n.geometry?.type==='SphereGeometry'&&n.scale.x===.37)
     window.initial=orb.position.clone()
   })
 }
 await orb()
 await snap('bubble-before')
 await p.keyboard.down('w')
 await p.waitForFunction(()=>audit.engine.camera.position.z<12.54)
 await p.keyboard.up('w')
 await p.waitForTimeout(360)
 await snap('bubble-nudge')
 const nudged=log.nudge=await p.evaluate(()=>({visible:orb.visible,dx:orb.position.x-initial.x,dz:orb.position.z-initial.z}))
 check('Spring nudge',nudged.visible&&Math.hypot(nudged.dx,nudged.dz)>.13)
 await orb()
 const [x,y]=await p.evaluate(()=>{
   const v=orb.position.clone().project(audit.engine.camera)
   return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]
 })
 await p.mouse.click(x,y)
 await p.waitForTimeout(60)
 await snap('bubble-pop')
 check('Click chime',await p.evaluate(()=>!orb.visible&&calls.some(c=>c.kind==='bubble')))
 await p.waitForFunction(()=>orb.visible)
 await p.waitForTimeout(730)
 await snap('bubble-rising')
 await p.waitForTimeout(1540)
 check('Buoyant respawn',await p.evaluate(()=>orb.visible&&orb.position.y>1&&orb.scale.x===.37))
 await orb()
 await p.keyboard.down('Shift');await p.keyboard.down('w')
 await p.waitForFunction(()=>!orb.visible)
 await p.keyboard.up('w');await p.keyboard.up('Shift')
 check('Sprint pop',await p.evaluate(()=>calls.some(c=>c.kind==='bubble')))
 check('Live GL',await p.evaluate(()=>!audit.engine.renderer.getContext().getError()))
 await p.close()

 // A fixed second viewpoint isolates cloth changes while a visitor walks by.
 const v=await page()
 await v.goto(base+'analysis/check.html')
 await v.waitForFunction(()=>window.shot)
 const frame=async (id,i,t,eye,look,loc,velocity=0)=>{
   const info=await v.evaluate(({id,i,t,eye,look,loc,velocity})=>{
     if(!i){shot(id,0);window.prev=0}
     const w=e.world,c=e.camera
     const actor=w.actors[id==='valley'?4:0]
     const from=loc[2]+velocity*(t-prev)
     for(let q=prev+1/60;q<=t+.0001;q+=1/60){
       c.position.set(loc[0],loc[1],from-velocity*(q-prev))
       w.presence.walk(1/60,0,-velocity/60,false)
       w.update(q,1/60)
     }
     window.prev=t
     c.position.set(...eye);c.lookAt(...look);c.fov=43;c.updateProjectionMatrix()
     e.draw(t,0)
     const angles=w.actors.map(x=>Math.abs(x.children[0].userData.motion.y)*180/Math.PI)
     return {t,angle:actor?angles[w.actors.indexOf(actor)]:0,max:Math.max(0,...angles),shift:Math.max(0,...w.scene.children.map(n=>n.userData.motion?.length()||0)),gl:e.renderer.getContext().getError()}
   },{id,i,t,eye,look,loc,velocity})
   await v.screenshot({path:root+id+'-response-'+i+'.jpg',quality:96})
   return info
 }
 const eye=[.36,1.52,8.34],look=[3,1.44,7.36]
 log.gowns=[await frame('wardrobe',0,.1,eye,look,[0,1.67,9]),await frame('wardrobe',1,.84,eye,look,[2.08,1.67,6.89],3.46),await frame('wardrobe',2,3.8,eye,look,[0,1.67,3])]
 check('Drapes part and settle',log.gowns[1].shift>.11&&log.gowns[2].shift<.01)
 for(const [id,cam,look,visitor,limit] of [
   ['valley',[-4.82,1.26,8.38],[-6.27,1.22,7.36],[-5.05,1.39,7.22],22],
   ['ritual',[.46,1.5,1.38],[0,1.68,3],[1.22,1.67,2.77],9]
 ]){
   const frames=log[id]=[]
   for(const [j,t] of [.1,.73,2.45,5.51].entries())frames.push(await frame(id,j,t,cam,look,j===0||j===3?[0,1.67,12]:visitor))
   check(id+' slow hood turn and release',frames[2].max>3&&frames[2].max<limit&&frames[1].max<frames[2].max&&frames[3].max<1&&frames.every(x=>!x.gl))
 }
})
