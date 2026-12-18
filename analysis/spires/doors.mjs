import {inspect} from './browser.mjs'
import fs from 'node:fs'
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones.map(z=>z.id)
await inspect('doors',5584,async({root,check,log,page,base})=>{
 const p=await page(720,405)
 await p.goto(base+'?scene=mall&audit')
 await p.click('#enter')
 await p.keyboard.press('h')
 await p.keyboard.press('f')
 await p.waitForTimeout(540)
 log.gates=[]
 for(const id of ids){
   const gates=await p.evaluate(id=>{audit.load(id);return audit.engine.world.gates},id)
   await p.waitForFunction(()=>audit.engine.world.scene.children.filter(c=>c.name.startsWith('Mirage')).every(c=>c.material.uniforms.plate.value.image))
   for(const g of gates){
     const result=await p.evaluate(g=>{
       const e=audit.engine,w=e.world,c=e.camera
       const x=g.x+Math.sin(g.yaw)*1.3,z=g.z+Math.cos(g.yaw)*1.3
       c.position.set(x,g.y+1.67,z)
       c.rotation.set(0,g.yaw,0)
       e.draw(w.u.tm.value,0)
       const m=w.scene.children.find(c=>c.name==='Mirage · '+g.target)
       return {image:e.renderer.domElement.toDataURL('image/jpeg',.91).split(',')[1],exposure:m.material.uniforms.exposure.value,plate:m.material.uniforms.plate.value.uuid}
     },g)
     fs.writeFileSync(root+id+'-'+g.target+'.jpg',Buffer.from(result.image,'base64'))
     log.gates.push({id,to:g.target,exposure:result.exposure,plate:result.plate})
   }
 }
 check('All 114 portals with live destination plates',log.gates.length===114&&log.gates.every(g=>g.exposure>.91))
 check('34 cached textures',new Set(log.gates.map(g=>g.plate)).size===ids.length)
})
