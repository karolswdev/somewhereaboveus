import {inspect} from './browser.mjs'
await inspect('gate',5592,async({root,page,check,log,base})=>{
 const p=await page()
 p.setDefaultTimeout(15500)
 const key=k=>p.keyboard.press(k)
 const wait=t=>p.waitForTimeout(t)
 const snap=name=>p.screenshot({path:root+name+'.jpg',quality:98})
 const status=()=>p.evaluate(()=>{
   const {arc:a,world:w,camera:c,flight,renderer:r,deck}=audit.engine
   return {id:w.id,pos:c.position.toArray(),fly:flight.active,time:w.timeScale,gl:r.getContext().getError(),active:a.active,t:a.elapsed,exposure:deck.film.u.dissolve.value}
 })
 await p.goto(base+'?scene=apex&audit')
 await p.click('#enter');await key('m');await key('Escape');await key('h')
 await wait(920)
 const runway=()=>p.evaluate(()=>{
   audit.load('apex')
   const e=audit.engine
   e.camera.position.set(0,1.67,-17.5)
   e.camera.lookAt(0,3.8,-30);e.align()
 })
 const walk=async f=>{
   await p.keyboard.down('w')
   await p.waitForFunction(f);await p.keyboard.up('w')
 }
 log.runs=[]
 for(const mode of ['e','l']){
   await runway();await wait(660)
   await snap(mode+'-approach')
   await walk(()=>audit.engine.camera.position.z< -28.42)
   await wait(350)
   const start=await status()
   check(mode+' reached the arch',Math.abs(start.pos[2]+29.5)<2)
   await key(mode)
   await p.waitForFunction(()=>audit.engine.arc.active)
   const shots=[]
   for(const t of [1.73,3.75,5.08,6.65,7.44,8.52]){
     await p.waitForFunction(t=>audit.engine.arc.elapsed>=t,t)
     shots.push(await status())
     await snap(mode+'-'+shots.length)
   }
   await p.waitForFunction(()=>!audit.engine.arc.active)
   await wait(500)
   const end=await status()
   await snap(mode+'-disc')
   log.runs.push({mode,start,shots,end})
   check(mode+' lifted, dilated and transferred',shots[2].time<.41&&shots[2].pos[1]>5&&shots[3].exposure>.46&&end.id==='disc'&&end.fly&&end.pos[1]>20&&!end.gl)
 }
 await runway();await wait(330)
 await walk(()=>!!audit.target)
 await p.waitForFunction(()=>!audit.target)
 log.walk=await status()
 check('Physical mirage leads directly to Disc',log.walk.id==='disc'&&!log.walk.fly&&!log.walk.active&&!log.walk.gl)
 await snap('walk')
})
