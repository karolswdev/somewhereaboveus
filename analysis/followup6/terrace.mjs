import {inspect} from './browser.mjs'
await inspect('terrace',5462,async ({root,page,check,log,base})=>{
 const p=await page(648,1152)
 await p.goto(base+'analysis/check.html')
 await p.waitForFunction(()=>window.shot!==undefined)
 log.load=await p.evaluate(()=>shot('terrace',0))
 async function frame(name,t,camera,target,fov){
   const info=await p.evaluate(([t,camera,target,fov])=>{
     if(camera){e.camera.position.set(...camera);e.camera.lookAt(...target);e.camera.fov=fov;e.camera.updateProjectionMatrix()}
     e.draw(t,.016);e.draw(t,.016)
     const g=e.world.scene.getObjectByName('Star Mantle')
     return {subject:g?.position.toArray(),gl:e.renderer.getContext().getError(),plants:e.world.scene.children.filter(c=>c.name.startsWith('Courtyard tree')||c.name==='Maidenhair fern').reduce((n,m)=>n+m.count,0)}
   },[t,camera,target,fov])
   await p.screenshot({path:root+name+'.jpg',quality:97})
   console.log(name, info)
   log[name]={t,camera,target,fov,...info}
 }
 await frame('087',0,[-.36,7.5,36.4],[.19,5.6,5],40)
 await frame('089',1,[.28,3.21,-3.07],[-.04,3.32,-22],61)
 await frame('091',28,[-.27,3.14,-10.78],[.23,3.34,-24],59)
 await frame('090',23.5,[.19,3.58,-5.27],[-.11,3.36,-23],57)
 await frame('sage',0,[1.68,5.86,35.35],[3.38,5.52,32.97],48)
 await p.setViewportSize({width:1280,height:720})
 await p.evaluate(()=>e.resize())
 await frame('spawn',1,[0,5.87,34.9],[0,5.49,8],52)
 await frame('gallery',5,[8.6,1.67,18],[17.22,2.1,17.92],59)
 await frame('mall',4,[-8.6,1.67,18],[-17.22,2.1,17.92],59)
 await frame('back',3,[0,5.87,32.45],[0,6.1,39.86],55)
 await frame('disc',52,[0,1.67,-55.72],[0,2.24,-61.4],60)
 await frame('mirage',52.5,[0,1.68,-59.13],[0,2.1,-61.4],72)
 await frame('garden',7,[.1,1.67,19],[0,3.16,4],55)
 await frame('walk',31,[0,1.37,-12.4],[0,2.1,-28],60)
 await frame('return',18,[-.3,1.69,6.12],[0,4.52,32],57)
 log.access=await p.evaluate(()=>{
   const w=e.world, grid=5
   const pending=[[0,Math.round(w.start[2]*grid)]]
   const visited=new Set()
   const found=new Set()
   for(let i=0;i<pending.length;i++){
     const [a,b]=pending[i],x=a/grid,z=b/grid,y=w.floor(x,z)+1.67
     const key=a+1000*b
     if(visited.has(key))continue
     visited.add(key)
     if(w.blocked(x,y,z))continue
     for(const g of w.gates)if(Math.hypot(g.x-x,g.z-z)<.45)found.add(g.target)
     if(found.size===w.gates.length)break
     pending.push([a+1,b],[a-1,b],[a,b+1],[a,b-1])
   }
   return [...found]
 })
 console.log('Connected portals',log.access)
 check('Walking surface reaches all four portals',log.access.length===4)
 log.route=await p.evaluate(()=>{
   const w=e.world, drift=e.track.getPoints(1200).filter(p=>w.blocked(p.x,p.y,p.z))
   e.camera.position.set(...w.start);e.camera.lookAt(0,5,-30);e.align()
   for(let i=0;i<2700&&e.camera.position.z> -60.59;i++)e.walk(1/60,0,1,false)
   return {drift:drift.slice(0,5).map(p=>p.toArray()),end:e.camera.position.toArray(),reach:e.nearby(.59)?.target}
 })
 console.log(log.route)
 check('Drift clears architecture',!log.route.drift.length)
 check('Walk through ten arches to the disc realm',log.route.reach==='disc')
})
