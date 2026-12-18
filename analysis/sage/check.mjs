import {inspect} from '../followup6/browser.mjs'
import fs from 'node:fs'
await inspect('sage',5482,async({root,check,page,log,base})=>{
 const p=await page(1280,800)
 await p.goto(base+'analysis/check.html')
 await p.waitForFunction(()=>window.shot!==undefined)
 const dir='analysis/sage/'+(process.argv[2]||'after')+'/'
 fs.mkdirSync(dir,{recursive:true})
 log.views={}
 const photo=async(name,D,h,F,angle=0,scene='terrace',bow=false,tilt=0)=>{
   const {img,...details}=await p.evaluate(({D,h,F,angle,scene,bow,tilt})=>{
     if(e.world?.id!==scene)e.load(scene)
     const w=e.world,c=e.camera,a=w.scene.getObjectByName('Star-Halo Sage')
     w.update(2,.016)
     const k=a.rotation.y+angle
     c.position.copy(a.position)
     c.position.x+=D*Math.sin(k)
     c.position.z+=D*Math.cos(k)
     c.position.y+=h+tilt
     const target=a.position.clone();target.y+=h
     c.lookAt(target);c.fov=F;c.updateProjectionMatrix()
     if(bow)w.resonance.send()
     const t=bow?4.12:D===.48?5.108:2
     e.draw(t,.016);e.draw(t,.016)
     const tris={}
     a.traverse(o=>{if(o.isMesh)tris[o.name]=o.geometry.index.count/3})
     return {blink:a.getObjectByName("Crown").userData.expression.eyes.z,img:e.renderer.domElement.toDataURL('image/jpeg',.98).split(',')[1],tris,angle:a.getObjectByName('Crown').rotation.x,gl:e.renderer.getContext().getError()}
   },{D,h,F,angle,scene,bow,tilt})
   fs.writeFileSync(dir+name+'.jpg',Buffer.from(img,'base64'))
   log.views[name]=details
 }
 await photo('sage-face',.56,1.64,55)
 await photo('three-quarter',.61,1.633,47,.57)
 await photo('profile',.61,1.64,54,-1.09)
 await photo('sage',1.42,1.77,51)
 await photo('sage-full',2.77,1.18,54,-.28)
 await photo('maze',.72,1.61,47,-.4,'maze')
 await photo('maze-full',2.48,1.39,59,.14,'maze')
 await photo('bow',1.16,1.68,56,.15,'terrace',true)
 await photo('close',.443,1.654,39,-.06)
 await photo('blink',.48,1.661,46)
 await photo('detail',.791,1.595,52,-.23)
 await photo('rear',1.81,1.62,65,2.44)
 console.log(log.views.close.tris)
 check('Eyes close during bow',log.views.bow.blink>.99&&log.views.close.blink<.01)
 check('Automatic blink',log.views.blink.blink>.91)
 check('Bow and WebGL',log.views.bow.angle>.3&&Object.values(log.views).every(v=>!v.gl))
})
