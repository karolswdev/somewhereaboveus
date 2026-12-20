// Real time check for the three actions bypassed by story-run.mjs.
// Position the player at the interaction, with the station card already read.
// The camera aims at a real bubble. Both rides must finish before progression.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:1152,height:720}})
const errors=[]
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-300))})
p.on('pageerror',err=>errors.push(err.message))
try{
 await p.goto((process.env.SKY_URL||'http://localhost:5187')+'/?audit')
 await p.click('#story')
 await p.waitForTimeout(1400)
 for(const room of ['bubbles','spires','park']){
   const at=await p.evaluate(async id=>{
    const {main}=await import('/src/story/script.ts')
    const s=audit.story
    const i=main.findIndex(m=>m.room===id)
    s.data.at=i;s.data.stage=1;s.data.takes=main.slice(0,i+1).map(m=>m.n)
    audit.load(id)
    const w=audit.engine.world,c=audit.engine.camera
    const [x,z]=id==='bubbles'?[.33,13.8]:id==='spires'?[0,16.3]:[-10.4,3.8]
    c.position.set(x,w.floor(x,z)+1.67,z)
    c.lookAt(x,c.position.y,z-2);audit.engine.align()
    return i
   },room)
   await p.waitForTimeout(800)
   assert.equal(await p.evaluate(()=>audit.story.phase),'act')
   if(room==='bubbles'){
     await p.evaluate(()=>{
      const w=audit.engine.world,c=audit.engine.camera
      // The fixed starter bubble by the boardwalk in exteriorMist.ts.
      const orb=w.scene.children.find(o=>Math.abs(o.scale.x-.37)<.00001&&o.isMesh&&o.visible)
      if(!orb)throw Error('Missing starter bubble')
      c.lookAt(orb.position);audit.engine.align()
     })
     await p.waitForTimeout(70)
     await p.mouse.click(576,360)
   }else{
     await p.keyboard.press('e')
     await p.waitForFunction(()=>audit.engine.world.rides.active,undefined,{timeout:2500})
   }
   await p.waitForFunction(i=>audit.story.data.at===i+1,at,{timeout:room==='bubbles'?3000:43000})
   if(room!=='bubbles')assert.equal(await p.evaluate(()=>audit.engine.world.rides.progress),1)
   console.log('PASS',room)
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
