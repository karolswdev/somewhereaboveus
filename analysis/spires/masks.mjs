import {inspect} from './browser.mjs'
await inspect('masks',5588,async ({root,page,check,log,base})=>{
 const p=await page(720,1280)
 await p.goto(base+'analysis/check.html')
 await p.waitForFunction(()=>window.shot!==undefined)
 log.load=await p.evaluate(()=>shot('masks',0))
 async function frame(name,cam,target,fov,t=8){
   const info=await p.evaluate(([cam,target,fov,t])=>{
     const {camera,world}=e
     camera.position.set(...cam)
     camera.lookAt(...target)
     camera.fov=fov;camera.updateProjectionMatrix()
     for(let k=0;k<120;k++)world.update(t-2+k/60,1/60)
     e.draw(t,.016);e.draw(t,.016)
     const mask=world.scene.getObjectByName('Canticle')
     return {gl:e.renderer.getContext().getError(),blocked:world.blocked(...cam),height:mask.position.y}
   },[cam,target,fov,t])
   await p.screenshot({path:root+name+'.jpg',quality:98})
   console.log(name,info)
   log[name]={cam,target,fov,t,...info}
 }
 await frame('012',[0,1.67,62.66],[0,1.97,22.69],64)
 await frame('020',[-13.49,2.23,-4.03],[-15.46,2.574,-3.94],59)
 await frame('034',[3.11,2.15,-18.66],[3.71,2.61,-20.74],58)
 await frame('029',[1.65,1.64,8.35],[-.45,3.56,.06],68,5.02)
 await frame('028',[2.917,1.79,7.56],[-.36,3.62,-.69],62,8)
 await frame('029a',[.26,1.72,8.14],[-.27,3.3,.06],69,6.37)
 await frame('029b',[-1.93,1.44,7.51],[.39,3.52,-.65],69,4.6)
 await frame('030',[.13,2.52,2.29],[0,3.3,-1.34],54)
 await frame('034a',[3.54,2.1,-18.54],[3.71,2.55,-20.74],58,6.73)
 await frame('032',[-5.37,.731,-9.41],[2.28,3.37,-11.06],67,.61)
 await frame('031',[5.91,.833,-10.71],[-1.71,3.11,-9.92],66,9.87)
 await p.setViewportSize({width:1280,height:720})
 await p.evaluate(()=>e.resize())
 await frame('spawn',[0,1.67,62.66],[0,1.97,22.69],64)
 await frame('court',[0,1.67,10.31],[0,3.02,0],62)
 await frame('overlook',[5.01,8.84,10],[-.24,2.43,-2.16],56)
 await frame('walk',[0,1.67,-4],[0,1.79,-13],55,.3)
 await frame('quartet',[0,1.67,7.74],[0,2.71,0],49,6.31)
 await frame('sentinel',[0,1.67,-16.9],[2.4,2.1,-21],55)
 check('Clear camera positions throughout',Object.values(log).every(frame=>!frame.blocked&&!frame.gl))
 log.route=await p.evaluate(()=>{
   const w=e.world
   const drift=e.track.getPoints(1500).filter(p=>w.blocked(p.x,p.y,p.z))
   const found=[]
   e.camera.position.set(...w.start);e.camera.lookAt(0,1.67,-23);e.align()
   for(let i=0;i<1800&&e.camera.position.z>7.72;i++)e.walk(1/60,0,1,false)
   const center=e.camera.position.toArray()
   const q=[[0,305]],seen=new Set()
   for(let i=0;i<q.length;i++){
     const [a,b]=q[i],x=a/5,z=b/5,key=a*1000+b
     if(seen.has(key))continue
     seen.add(key)
     if(w.blocked(x,w.floor(x,z)+1.67,z))continue
     for(const g of w.gates)if(Math.hypot(g.x-x,g.z-z)<.45&&!found.includes(g.target))found.push(g.target)
     if(found.length===w.gates.length)break
     q.push([a+1,b],[a-1,b],[a,b+1],[a,b-1])
   }
   return {drift:drift.slice(0,10).map(p=>p.toArray()),found,center}
 })
 console.log(JSON.stringify(log.route))
 check('Drift clears architecture',!log.route.drift.length)
 check('Walking reaches all gates',log.route.found.length===3)
 check('Clear walk from spawn to the fountain',log.route.center[2]<8)
 await p.close()
 const live=await page(1280,720)
 live.setDefaultTimeout(15500)
 await live.goto(base+'?scene=masks&audit')
 await live.waitForFunction(()=>window.audit)
 await live.click('#enter')
 await live.keyboard.press('Escape')
 await live.keyboard.press('h')
 await live.waitForTimeout(510)
 const capture=async name=>live.screenshot({path:root+name+'.jpg',quality:98})
 const move=async(cam,target,fov)=>live.evaluate(([cam,target,fov])=>{
   const e=audit.engine
   e.camera.position.set(...cam)
   e.camera.lookAt(...target)
   e.camera.fov=fov;e.camera.updateProjectionMatrix();e.align()
 },[cam,target,fov])
 await live.evaluate(()=>{
   const {world:w}=audit.engine
   const audio=w.play
   window.notes=[]
   w.play=(kind,pos,value)=>{window.notes.push([kind,pos.x,pos.y,pos.z,value]);audio(kind,pos,value)}
   window.sampleFigure=()=>({
     t:w.u.tm.value,age:w.u.tm.value-w.resonance.start,
     positions:['Reverie','Astonishment','Canticle','Delight','Repose'].map(name=>{
       const o=w.scene.getObjectByName(name)
       return [o.position.y,o.rotation.y]
     }),
     nod:w.scene.getObjectByName('Crescent sentinel').rotation.x
   })
 })
 await move([0,1.67,12.22],[0,2.53,-1.34],53)
 await live.waitForTimeout(710)
 log.far=await live.evaluate(()=>sampleFigure())
 await live.keyboard.down('w')
 await live.waitForFunction(()=>audit.engine.camera.position.z<8)
 await live.keyboard.up('w')
 await live.waitForTimeout(850)
 await capture('approach')
 log.near=await live.evaluate(()=>sampleFigure())
 await live.keyboard.press('e')
 await live.waitForFunction(()=>sampleFigure().age<.5)
 await live.waitForFunction(()=>sampleFigure().age>.48)
 await capture('answer1')
 log.answer=await live.evaluate(async()=>{
   const out=[]
   for(let i=0;i<101;i++){await new Promise(requestAnimationFrame);out.push(sampleFigure())}
   return out
 })
 await capture('answer2')
 const peaks=log.near.positions.map((p,i)=>Math.max(...log.answer.map(q=>q.positions[i][0]))-p[0])
 log.lift=peaks
 console.log('Lift',peaks)
 check('E raises the singers',peaks.filter(y=>y>.4).length>=4)
 await move([3.11,2.11,-18.52],[3.71,2.53,-20.74],56)
 await live.waitForTimeout(510)
 await live.keyboard.press('e')
 await live.waitForFunction(()=>sampleFigure().age<.62)
 await live.waitForFunction(()=>sampleFigure().age>1.61)
 await capture('bow')
 log.nod=await live.evaluate(()=>sampleFigure().nod)
 log.audio=await live.evaluate(()=>notes)
 check('The sentinel bows',log.nod>.21)
 check('Both E gestures reach the sound engine',log.audio.filter(q=>q[0]==='resonance').length===2)
 await move([0,1.67,7.74],[0,2.71,0],52)
 await live.waitForTimeout(510)
 log.performance=await live.evaluate(async()=>{
   const t=[]
   for(let i=0;i<101;i++)t.push(await new Promise(requestAnimationFrame))
   const durations=t.slice(11).map((u,i)=>u-t[10+i]).sort((a,b)=>a-b)
   return {median:durations[45],mean:durations.reduce((a,b)=>a+b)/90,p90:durations[81]}
 })
 console.log('Performance',log.performance)
})
