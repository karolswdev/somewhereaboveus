import {inspect} from './browser.mjs'
import fs from 'node:fs'

const views={
  '040':[[7.06,1.08,3.56],[10.5,1.52,4],53,1.3],
  '041':[[7.06,1.08,3.56],[10.5,1.52,4],53,1.89,1],
  '042':[[13.14,9.37,4.27],[0,4.39,3],53,1.32],
  '044':[[13.32,9.24,4.09],[0,4.42,3],53,3.71],
  '046':[[0,1.67,-7.41],[0,4.65,-29.5],46,6.04],
  '047':[[0,1.69,-13.1],[0,4.63,-29.5],49,10.96],
  '050':[[0,1.62,-17.69],[0,4.32,-29.5],54,13.95],
  '051':[[0,1.49,-19.05],[0,4.21,-29.5],54,14.66],
  portrait:[[9.41,1.84,4.24],[10.5,1.736,4],34,2.36],
  sparks:[[7.23,1.76,3.52],[10.5,2.459,4],57,2.28],
  arrival:[null,null,49,1.24,0,true],
  alcove:[[6.13,1.67,5.51],[10.5,1.8,4],49,1.29,0,true],
  'A-frame':[[0,1.67,-11],[0,6.43,-29.5],53,2.3,0,true],
  'mirage':[[0,1.67,-32.63],[0,1.78,-34.2],67,14.36,0,true],
  'invitation':[[0,1.67,-28],[0,6.04,-29.5],68,12.76,0,true],
}
await inspect('apex',5589,async({root,page,check,log,base})=>{
 const p=await page(720,1280)
 p.setDefaultTimeout(30000)
 await p.goto(base+'analysis/check.html')
 await p.waitForFunction(()=>window.shot!==undefined)
 log.zone=await p.evaluate(()=>shot('apex',1.18))
 log.views={}
 let wide=false
 for(const [name,view] of Object.entries(views)){
   if(!wide&&view[5]){
     await p.setViewportSize({width:1280,height:720})
     await p.evaluate(()=>e.resize())
     wide=true
   }
   const {image,...result}=await p.evaluate(([camera,target,fov,t,burst])=>{
     const w=e.world,c=e.camera
     c.position.set(...(camera||w.start));c.lookAt(...(target||w.look));c.fov=fov;c.updateProjectionMatrix()
     if(burst)w.resonance.send()
     for(let j=25;j>=0;j--)w.update(t-j/60,1/60)
     e.renderer.shadowMap.needsUpdate=true
     e.draw(t,1/60);e.draw(t,1/60)
     const get=s=>w.scene.getObjectByName(s)
     return {camera:camera||w.start,target:target||w.look,t,fov,
        fountain:get('Crown fountain').geometry.attributes.position.count,
        burst:get('Ecstatic sage').userData.burst,head:get('Ecstatic Face').rotation.x,
        prism:get('Triangular prism').rotation.y,pilgrim:w.actors[10].position.toArray(),
        image:e.renderer.domElement.toDataURL('image/jpeg',.965)}
   },view)
   fs.writeFileSync(root+name+'.jpg',Buffer.from(image.split(',')[1],'base64'))
   log.views[name]=result
   console.log(name)
 }
 log.routes=await p.evaluate(()=>{
   const w=e.world
   const drift=[]
   for(let j=0;j<=1000;j++){
     const {x,y,z}=e.track.getPointAt(j/1000)
     if(w.blocked(x,y,z)||w.ceiling(x,z)<y+.2||w.floor(x,z)>y-.4)drift.push([x,y,z])
   }
   const q=[w.start],seen=new Set(),h=.17
   const gates=w.gates.map(g=>({target:g.target,distance:Infinity}))
   for(let i=0;i<q.length;i++){
     const [x,y,z]=q[i]
     w.gates.forEach((g,k)=>gates[k].distance=Math.min(gates[k].distance,Math.hypot(x-g.x,z-g.z,y-g.y-1.67)))
     for(const [dx,dz] of [[h,0],[-h,0],[0,h],[0,-h]]){
       const a=x+dx,b=z+dz,c=w.floor(a,b)+1.67,k=Math.round(a/h)+1000*Math.round(b/h)
       if(!seen.has(k)&&!w.blocked(a,c,b)){seen.add(k);q.push([a,c,b])}
     }
   }
   return {gates,drift,actors:w.actors.length}
 })
 console.log(log.routes.gates,log.routes.drift.slice(0,4))
 if(process.argv.includes('--rate')){
   log.rate=await p.evaluate(async()=>{
    const r=e.renderer,w=e.world
    e.load('apex')
    const samples=[]
    const next=()=>new Promise(requestAnimationFrame)
    for(let i=0;i<20;i++){await next();e.draw(i/60,1/60)}
    let start=await next(),t=start
    for(let i=0;i<100;i++){
      e.fly(1/60);e.draw(i/60,1/60)
      const now=await next()
      samples.push(now-t)
      t=now
    }
    samples.sort((a,b)=>a-b)
    return {fps:100000/(t-start),p95:samples[94],width:r.domElement.width,height:r.domElement.height}
   })
   console.log(log.rate)
 }

 await p.close()
 const game=await page(1280,720)
 game.setDefaultTimeout(22000)
 await game.goto(base+'?scene=apex&audit')
 await game.click('#enter')
 await game.keyboard.press('h')
 await game.evaluate(()=>{
   const e=audit.engine
   e.camera.position.set(6.121,1.67,4.24)
   e.camera.lookAt(10.5,1.94,4)
   e.align()
 })
 const snap=name=>game.screenshot({path:root+name+'.jpg',quality:98})
 const status=()=>game.evaluate(()=>{
   const e=audit.engine,w=e.world,c=e.camera
   return {id:w.id,camera:c.position.toArray(),burst:w.scene.getObjectByName('Ecstatic sage').userData.burst,
     t:w.u.tm.value,wave:w.resonance.start,events:w.emitters,ascending:e.arc.active}
 })
 await game.waitForTimeout(720)
 log.before=await status()
 await snap('before-key')
 await game.keyboard.press('e')
 await game.waitForFunction(()=>audit.engine.world.scene.getObjectByName('Ecstatic sage').userData.burst>.95)
 await game.waitForTimeout(398)
 log.fountain=await status()
 await snap('after-key')
 check('Keyboard E ignites the sage fountain without Ascendancy',
   log.before.burst===0&&log.fountain.burst>.8&&log.fountain.wave>log.before.wave&&!log.fountain.ascending)
 await game.waitForFunction(()=>audit.engine.world.scene.getObjectByName('Ecstatic sage').userData.burst===0)
 log.calm=await status()
 check('The joyful gesture resolves',log.calm.t-log.fountain.wave>2.95)
 check('Three walking connections',log.routes.gates.length===3&&log.routes.gates.every(g=>g.distance<.26))
 check('All Drift samples clear',!log.routes.drift.length)
 check('Crown burst raised',log.views['040'].burst===0&&log.views['041'].burst>.9)
 check('Prism rotates',Math.abs(log.views['042'].prism-log.views['044'].prism)>.25)
 check('Pilgrims walk into gateway',log.views['047'].pilgrim[2]<log.views['046'].pilgrim[2]-2)
})
