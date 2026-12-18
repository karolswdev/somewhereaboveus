import {inspect} from './browser.mjs'
await inspect('hall',5488,async ({root,page,check,log,base})=>{
 const p=await page(1440,810)
 await p.goto(base+'analysis/check.html')
 await p.waitForFunction(()=>window.shot!==undefined)
 log.load=await p.evaluate(()=>shot('emerge',0))
 async function frame(name,cam,target,fov,t=7.6,ascent=0){
   const info=await p.evaluate(([cam,target,fov,t,ascent])=>{
     const {camera,world}=e
     camera.position.set(...cam)
     camera.lookAt(...target)
     camera.fov=fov;camera.updateProjectionMatrix()
     world.ascendancy=ascent
     for(let k=0;k<120;k++)world.update(t-2+k/60,1/60)
     e.draw(t,.016);e.draw(t,.016)
     return {gl:e.renderer.getContext().getError(),blocked:world.blocked(...cam)}
   },[cam,target,fov,t,ascent])
   await p.screenshot({path:root+name+'.jpg',quality:98})
   console.log(name,info)
   log[name]={cam,target,fov,t,ascent,...info}
 }
 await frame('spawn',[0,1.67,10.61],[0,3.17,-4],61)
 await frame('018',[.65,10.11,9.41],[0,1.29,-.18],47)
 await frame('014',[-6.34,1.65,7.98],[-5.7,1.6,-13],34)
 await frame('012',[-6.23,1.54,8.91],[-5.51,1.46,-13.6],28)
 await frame('balcony',[3.74,9.37,-11.52],[0,2.84,.77],65)
 await frame('033',[.22,4.55,-4.11],[0,8.06,-10.52],37)
 await frame('024',[-.09,6.97,-7.89],[0,7.95,-10.65],49)
 await frame('045',[-.39,7.51,-9.04],[-.111,7.83,-10.59],38)
 await frame('187',[-3.14,6.34,1.48],[-8.26,10.87,-6.29],54)
 await frame('185',[-3.16,6.27,1.58],[-9.83,10.84,-5.27],52)
 await frame('042',[0,1.67,0],[0,18.55,-4.8],63)
 await frame('190',[0,9.11,0],[0,18.55,-1.86],69,11)
 await frame('passage',[0,15.4,0],[0,18.55,-.06],103,16,.47)
 await frame('center',[0,1.67,0],[0,4.01,-9.9],64)
 await frame('invitation',[.06,5.09,1.28],[0,0,.03],68)
 await frame('arch',[0,1.67,-10.7],[0,1.94,-13],76)
 await p.evaluate(()=>{
   e.camera.position.set(0,1.76,0)
   e.camera.fov=61;e.camera.updateProjectionMatrix();e.camera.lookAt(0,2.66,-10)
   e.world.resonance.start=30
   e.arc.invite(e,'resonate')
 })
 for(const idx of [144,201,264]){
   const v=await p.evaluate(idx=>{
     while(e.arc.elapsed<idx/60){
       e.arc.update(e,1/60,()=>{})
       e.world.update(30+e.arc.elapsed,1/60)
     }
     e.draw(30+e.arc.elapsed,1/60)
     return {height:e.camera.position.y,ascendancy:e.world.ascendancy}
   },idx)
   await p.screenshot({path:root+'current'+idx+'.jpg',quality:98})
   log['current'+idx]=v
 }
 await p.evaluate(()=>{e.arc.cancel(e);e.flight.reset(e.world);e.world.ascendancy=0})
 check('Clear camera positions throughout',Object.values(log).every(frame=>!frame.blocked&&!frame.gl))
 log.render=await p.evaluate(async()=>{
   e.camera.position.set(...e.world.start);e.camera.lookAt(...e.world.look)
   e.camera.fov=e.world.fov;e.camera.updateProjectionMatrix()
   e.renderer.info.autoReset=false
   const frame=()=>new Promise(requestAnimationFrame)
   const start=await frame()
   const rates=[]
   let old=start
   for(let i=0;i<101;i++){
     e.renderer.info.reset()
     e.draw(15+i/60,1/60)
     const t=await frame()
     if(i>10)rates.push(t-old)
     old=t
   }
   rates.sort((a,b)=>a-b)
   const info=e.renderer.info.render
   return {median:rates[45],mean:rates.reduce((a,x)=>a+x,0)/rates.length,p90:rates[81],calls:info.calls,triangles:info.triangles}
 })
 console.log('Render', log.render)
 log.route=await p.evaluate(()=>{
   const w=e.world
   const drift=e.track.getPoints(1200).filter(p=>w.blocked(p.x,p.y,p.z))
   const rise=Array.from({length:380},(_,i)=>1.67+i*.046).filter(h=>w.blocked(0,h,0))
   const found=[]
   for(const g of w.gates){
     e.camera.position.set(0,1.67,0);e.camera.lookAt(g.x,1.67,g.z);e.align()
     for(let i=0;i<600&&!e.nearby(.59);i++)e.walk(1/60,0,1,false)
     found.push({position:e.camera.position.toArray(),target:e.nearby(.59)?.target})
   }
   e.camera.position.set(...w.start);e.camera.lookAt(0,1.67,-13);e.align()
   for(let i=0;i<750&&e.camera.position.z>.04;i++)e.walk(1/60,0,1,false)
   const center=e.camera.position.toArray()
   return {drift:drift.slice(0,5).map(p=>p.toArray()),rise,found,center}
 })
 console.log(JSON.stringify(log.route))
 check('Drift clears architecture',!log.route.drift.length)
 check('Walking reaches all gates',log.route.found.every(r=>r.target))
 check('Clear walk from spawn to the split disc',Math.hypot(log.route.center[0],log.route.center[2])<.1)
 check('Unbroken ascent through the orbs',!log.route.rise.length)
})
