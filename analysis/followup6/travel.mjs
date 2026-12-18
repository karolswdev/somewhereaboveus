import {inspect} from './browser.mjs'
import fs from 'node:fs'
await inspect('travel',5466,async({root,check,log,page,base})=>{
 const p=await page()
 await p.goto(base+'?scene=disc&audit')
 await p.click('#enter')
 await p.keyboard.press('h')
 await p.waitForTimeout(650)
 await p.keyboard.down('d')
 await p.waitForTimeout(1100)
 await p.keyboard.up('d')
 check('Bridge edge holds on foot',await p.evaluate(()=>{const {x}=audit.engine.camera.position;return x>2.3&&x<2.55}))
 await p.keyboard.press('l')
 await p.keyboard.down('d')
 await p.waitForTimeout(2000)
 await p.keyboard.up('d')
 await p.screenshot({path:root+'departure.jpg'})
 check('L flies over the rim',await p.evaluate(()=>audit.engine.camera.position.x>7&&audit.engine.flight.active))
 await p.keyboard.press('l')
 await p.waitForFunction(()=>audit.engine.world.altitude===0)
 check('L returns to the lookout',await p.evaluate(()=>{const e=audit.engine,p=e.camera.position;return !e.world.blocked(p.x,p.y,p.z)&&p.y>=14.8}))
 await p.keyboard.press('f')
 await p.waitForTimeout(600)
 const image=async(name,look)=>{
   const jpg=await p.evaluate(look=>{
     const e=audit.engine,c=e.camera
     if(look)c.lookAt(...look)
     e.draw(e.world.u.tm.value,0)
     return e.renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1]
   },look)
   fs.writeFileSync(root+name+'.jpg',Buffer.from(jpg,'base64'))
 }
 log.walk=[];log.drift=[]
 for(const id of ['terrace','disc','maze']){
   const walk=await p.evaluate(id=>{
     audit.load(id)
     const e=audit.engine,w=e.world,c=e.camera
     const points=[]
     let prev=c.position.clone(),step=0
     for(let i=0;i<3200&&!e.nearby(.59);i++){
       e.walk(1/60,0,1,false)
       if(i%60===0)points.push(c.position.toArray())
       step=Math.max(step,prev.distanceTo(c.position));prev.copy(c.position)
     }
     return {id,points,step,gate:e.nearby(.59)?.target,next:w.next}
   },id)
   log.walk.push(walk)
   console.log(id,walk.points.at(-1),walk.step,walk.gate)
   check(id+' walked from spawn to the next gate',walk.next===walk.gate&&walk.step<.15)
   await p.evaluate(id=>{audit.load(id);window.blocked=0},id)
   for(let i=1;i<=5;i++){
     const drift=await p.evaluate(i=>{
       const e=audit.engine,w=e.world,p=e.camera.position
       let end=false,angle=0
       const q=e.camera.quaternion.clone()
       for(let j=0;j<6000&&e.distance<e.track.getLength()*i/5;j++){
         end=e.fly(1/60)
         if(w.blocked(p.x,p.y,p.z))window.blocked++
         angle=Math.max(angle,q.angleTo(e.camera.quaternion));q.copy(e.camera.quaternion)
         if(end)break
       }
       return {id:w.id,pos:p.toArray(),end,angle,blocked:window.blocked}
     },i)
     log.drift.push(drift)
     if(i!==5)await image(id+'-drift-'+i)
     else check(id+' Dream Drift complete',drift.end&&!drift.blocked)
   }
 }
 await p.evaluate(()=>{
   audit.load('disc')
   const e=audit.engine,w=e.world
   e.draw(0,0)
   e.pitch=0
   e.flight.toggle(w)
 })
 const advance=async (n,side,forward,rise=0)=>p.evaluate(([n,s,f,r])=>{
   const e=audit.engine,p=e.camera.position,w=e.world
   let near=Infinity,step=0
   const prev=p.clone()
   for(let i=0;i<n;i++){
     e.walk(1/60,s,f,true,r)
     for(const orb of w.orbits)near=Math.min(near,p.distanceTo(orb.position)-orb.scale.x)
     step=Math.max(step,prev.distanceTo(p));prev.copy(p)
   }
   return {pos:p.toArray(),altitude:w.altitude,near,step,ground:!w.blocked(p.x,p.y,p.z)}
 },[n,side,forward,rise])
 log.flight=[]
 for(const [name,n,x,z,y,look] of [
   ['flying',225,1,1,-1,[0,0,0]],['orbit',140,1,0,0,[28,6,23]],['turn',115,-1,0,-1,[0,-6,0]],
   ['descent',350,0,0,-1,[17,-10,6]],['cross',213,0,1,0,[0,0,0]],['under',182,-1,0,0,[0,-5,0]]
 ]){
   const data=await advance(n,x,z,y)
   console.log(name,data)
   log.flight.push({name,...data});await image(name,look)
 }
 check('Fly among planets',log.flight.some(f=>f.near<5)&&log.flight.every(f=>f.near>.52))
 check('Pass beneath sapphire bowl',log.flight.at(-1).pos[1]<-8.25&&Math.hypot(log.flight.at(-1).pos[0],log.flight.at(-1).pos[2])<15)
 await p.evaluate(()=>audit.engine.flight.toggle(audit.engine.world))
 log.return=await advance(1600,0,0)
 console.log('return',log.return)
 check('Return over rim to safe ground',log.return.ground&&!log.return.altitude&&log.return.step<.16&&log.return.near>.52)
 for(const [name,q] of [['desktop',p],['phone',await page(390,844,true)]]){
   if(q!==p){
     await q.goto(base+'?scene=terrace&audit')
     await q.click('#enter')
     await q.evaluate(()=>audit.load('disc'))
     await q.waitForTimeout(540)
     await q.screenshot({path:root+'phone-disc.jpg',quality:94})
     await q.keyboard.press('f')
   }
   await q.locator('[data-movement="IV"]').click()
   await q.waitForTimeout(400)
   await q.screenshot({path:root+name+'-deck.jpg',quality:94})
   check(name+' shows all movements',await q.evaluate(()=>{const el=document.querySelector('#movement');const box=el.getBoundingClientRect();return el.children.length===5&&el.lastChild.ariaPressed==='true'&&box.left>0&&box.right<=innerWidth}))
   await q.keyboard.press('Escape')
   await q.keyboard.press('m')
   await q.locator('#visit-maze').scrollIntoViewIfNeeded()
   await q.waitForTimeout(680)
   await q.screenshot({path:root+name+'-atlas.jpg',quality:94})
   check(name+' loaded new Atlas cards',await q.evaluate(()=>['terrace','disc','maze'].every(id=>document.querySelector('#visit-'+id+' img').naturalWidth===416)))
 }
})
