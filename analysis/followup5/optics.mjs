import {inspect} from './browser.mjs'
await inspect('optics',5434,async({root,check,log,page,base})=>{
 const p=await page()
 await p.goto(base+'?scene=valley&audit')
 await p.click('#enter')
 await p.keyboard.press('h')
 await p.waitForTimeout(740)
 const snap=async name=>p.screenshot({path:root+name+'.jpg',quality:98})
 // Expose the very same film negative at different clock phases to isolate
 // gate weave from scene movement. Turn grain off for the byte comparison.
 log.static=await p.evaluate(()=>{
   const {deck:{film:f},renderer:r}=audit.engine,u=f.u,gl=r.getContext()
   const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
   const result=[]
   for(const name of ['1970s Print','Worn VHS']){
     f.preset(name);u.grain.value=0
     let prev
     const totals=[]
     for(const time of [0,.033,.1,.3,1,1.016,6,9,13]){
       u.time.value=time
       f.plate.render(r);gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
       if(prev){
         let changed=0
         for(let j=0;j<pixels.length;j++)if(pixels[j]!==prev[j])changed++
         totals.push(changed)
       }
       prev=pixels.slice()
     }
     result.push({name,totals})
   }
   f.preset('1970s Print')
   return result
 })
 check('Print has zero shift at nine times, VHS moves',log.static[0].totals.every(t=>!t)&&log.static[1].totals.some(t=>t>0))
 log.gates=[]
 for(const [id,target] of [['valley','mall'],['mall','gallery'],['pyramids'],['canal'],['gorge'],['bubbles']]){
   const g=await p.evaluate(([id,target])=>{
     audit.load(id)
     const w=audit.engine.world
     return w.gates.find(g=>g.target===(target||w.next))
   },[id,target])
   for(const d of target?[6,3,1.2]:[4,1.8]){
     await p.evaluate(({d,g,target})=>{
       const e=audit.engine,c=e.camera,w=e.world
       const x=g.x+Math.sin(g.yaw)*d,z=g.z+Math.cos(g.yaw)*d
       c.position.set(x,w.floor(x,z)+1.67,z)
       e.align();e.yaw=g.yaw;e.pitch=Math.atan2(g.y+(target?1.84:.18)-c.position.y,d+(target?2.5:.04))
     },{g,d,target})
     await p.waitForTimeout(550)
     await snap(id+'-'+d)
     const row=await p.evaluate(({id,d,g})=>{
       const e=audit.engine,w=e.world
       const veil=w.scene.children.find(c=>c.name==='Mirage · '+g.target)
       const u=veil.material.uniforms
       return {id,d,pos:e.camera.position.toArray(),mix:u.exposure.value,plate:u.plate.value.image.width,
         audio:audit.audio.room.previews.find(p=>p.gate.target===g.target).target}
     },{id,d,g})
     log.gates.push(row)
     console.log(row)
     check(id+' '+d+'m veil follows sound source',Math.abs(row.mix-row.audio)<.002&&row.plate===416&&(!target||(d===6?row.mix===0:d===3?row.mix>.08:row.mix>.85)))
   }
 }
})
