import {inspect} from './browser.mjs'
import fs from 'node:fs'

const views={
  arrival:[null,null,46,1.35],
  '106':[[6.1,1.44,38.44],[-3.51,5.14,19],38,4.7],
  '086':[[1.17,2.99,31.61],[1.27,3.17,19.46],36,1.4],
  '104':[[.16,2.43,22.74],[1.45,3.05,14.53],38,9.3],
  '089':[[-1.44,1.31,-14.52],[.712,1.72,-7.41],49,1.3],
  '091':[[-1.44,1.31,-14.52],[.712,1.72,-7.41],49,3.6],
  '121':[[7.43,1.77,15.46],[14.93,2.33,15.43],39,1.55],
  '126':[[-.37,1.54,-28.78],[-2.52,5.63,-44],64,2.41],
  '128':[[11.77,5.17,-24.94],[0,1.58,-23.83],49,3.52],
  '134':[[2.62,1.78,-11.1],[5.81,13.01,-25],54,4.8],
  '114':[[.34,1.67,-12.8],[7.44,13.46,-21.86],62,14.65],
  '130':[[11.77,5.77,-24.94],[0,1.54,-23.83],49,4.41],
  '131':[[12.85,4.93,-24.13],[0,1.57,-23.56],46,3.54],
  '127':[[-.02,1.2,-28.43],[-1.29,5.04,-44],63,2.1],
  '087':[[2.2,3.14,33.2],[1.41,3.27,21.88],28,1.55],
  '088':[[-1.55,1.43,-13.1],[1.19,1.486,-7.41],53,2.1],
  'ritual':[[0,1.68,-33.95],[0,2.86,-41],59,2.1],
  'tunnel':[[.2,1.63,9.44],[-.13,2.08,1.38],58,1.36],
  'drift':[[.43,2.24,-15.5],[.23,1.78,-24],53,2.68],
}
await inspect('forest',5489,async({root,page,check,log,base})=>{
 const p=await page()
 p.setDefaultTimeout(30000)
 await p.goto(base+'analysis/check.html')
 await p.waitForFunction(()=>window.shot!==undefined)
 log.zone=await p.evaluate(()=>shot('sanctum',1.18))
 log.views={}
 for(const [name,view] of Object.entries(views)){
   const {image,...result}=await p.evaluate(([camera,target,fov,t])=>{
     const w=e.world,c=e.camera
     c.position.set(...(camera||w.start));c.lookAt(...(target||w.look));c.fov=fov;c.updateProjectionMatrix()
     for(let j=25;j>=0;j--)w.update(t-j/60,1/60)
     e.draw(t,1/60);e.draw(t,1/60)
     const ship=w.scene.getObjectByName('Avenue craft')
     return {camera:camera||w.start,target:target||w.look,t,fov,ship:ship.position.toArray(),pilgrim:w.actors[0].position.toArray(),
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
    e.load('sanctum')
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
 check('Five walking connections',log.routes.gates.length===5&&log.routes.gates.every(g=>g.distance<.26))
 check('All Drift samples clear',!log.routes.drift.length)
 check('Pilot and pilgrims move', Math.abs(log.views['086'].ship[2]-log.views['104'].ship[2])>2&&
    Math.abs(log.views['089'].pilgrim[2]-log.views['091'].pilgrim[2])>.25)
})
