import {inspect} from './browser.mjs'
import fs from 'node:fs'
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones.map(z=>z.id)
await inspect('flight',5435,async({root,check,log,page,base})=>{
 const p=await page()
 p.setDefaultTimeout(17500)
 await p.goto(base+'?scene=mall&audit')
 await p.click('#enter')
 await p.keyboard.press('h')
 await p.waitForTimeout(760)
 const snap=async name=>p.screenshot({path:root+name+'.jpg',quality:98})
 const read=()=>p.evaluate(()=>{
   const {engine:e,audio:a}=audit
   return {id:e.world.id,flight:e.flight.active,h:e.world.altitude,pos:e.camera.position.toArray(),air:a.score.height}
 })
 log.flights=[]
 for(const [id,max,pitch] of [['mall',9.63,-.52],['ritual',8.63,-1.54],['pyramids',26,-.59],['valley',26,-.77]]){
   await p.evaluate(id=>{audit.load(id);window.trail=[]},id)
   await p.waitForTimeout(480)
   if(id==='ritual'){
     await p.keyboard.press('Space');await p.keyboard.press('Space')
   }else await p.keyboard.press('l')
   await p.keyboard.down('Space')
   if(id==='ritual'){
     await p.keyboard.down('w')
     await p.waitForFunction(()=>audit.engine.camera.position.z<.88)
     await p.keyboard.up('w')
   }
   await p.waitForFunction(h=>audit.engine.world.altitude>h-.03,max)
   await p.keyboard.up('Space')
   await p.evaluate(pitch=>audit.engine.pitch=pitch,pitch)
   await p.waitForTimeout(380)
   const top=await read()
   await snap(id+'-top')
   check(id+' altitude and shimmer',Math.abs(max-top.h)<.13&&top.air>.7)
   if(id==='ritual')check('Ceremony directly overhead',Math.hypot(top.pos[0],top.pos[2])<.9)
   if(id==='mall'){
     await p.evaluate(()=>{audit.engine.pitch=.14;audit.engine.yaw=-.48})
     await snap('mall-glass')
   }
   if(id==='pyramids'||id==='valley'){
     await p.keyboard.down('q')
     await p.waitForFunction(()=>audit.engine.world.altitude<14)
     await p.keyboard.up('q')
     await p.evaluate(id=>{audit.engine.pitch=id==='valley'?-.32:-.39},id)
     await p.waitForTimeout(390)
     await snap(id+'-middle')
   }
   await p.evaluate(()=>{
     window.landing=[]
     const e=audit.engine
     const sample=()=>{
       landing.push([performance.now(),...e.camera.position.toArray(),e.world.altitude])
       if(e.world.altitude>.001)requestAnimationFrame(sample)
     }
     requestAnimationFrame(sample)
   })
   await p.keyboard.press('l')
   await p.waitForFunction(()=>audit.engine.world.altitude===0)
   await p.waitForTimeout(240)
   const landed=await read()
   const trace=await p.evaluate(()=>landing)
   const peak=Math.max(...trace.slice(1).map((r,i)=>Math.abs(r[2]-trace[i][2])))
   log.flights.push({top,landed,peak,trace})
   check(id+' feather landing',peak<.25&&!landed.flight&&landed.h===0&&landed.air===0&&await p.evaluate(()=>{const e=audit.engine,p=e.camera.position;return !e.world.blocked(p.x,p.y,p.z)}))
   await snap(id+'-landed')
 }
 log.envelopes=[]
 for(const id of ids){
   const info=await p.evaluate(id=>{
     audit.load(id)
     const e=audit.engine,w=e.world,c=e.camera
     e.flight.toggle(w)
     for(let i=0;i<800;i++)e.walk(1/60,0,0,false,1)
     const height=c.position.y,alt=w.altitude
     e.flight.toggle(w)
     for(let i=0;i<800;i++)e.walk(1/60,0,0,false,0)
     return {id,height,alt,landing:c.position.y-w.floor(c.position.x,c.position.z)-1.67}
   },id)
   console.log(info)
   log.envelopes.push(info)
 }
 check('Bounded launch and return in all 26 zones',log.envelopes.every(x=>x.alt>1&&x.alt<26.1&&Math.abs(x.landing)<.03))
})
