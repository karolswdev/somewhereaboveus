import {inspect} from './browser.mjs'
await inspect('city',5581,async({root,page,check,log,base})=>{
 const p=await page(1280,720)
 p.setDefaultTimeout(20000)
 await p.goto(base+'analysis/check.html')
 await p.waitForFunction(()=>window.shot!==undefined)
 log.city=await p.evaluate(()=>shot('spires',.01))
 log.views=[]
 const shotAt=async(name,pos,target,fov,t=7.6)=>{
   const data=await p.evaluate(([pos,target,fov,t])=>{
     const {camera:c,world:w}=e
     c.position.set(...pos||w.start)
     c.lookAt(...target||w.look)
     c.fov=fov||w.fov;c.updateProjectionMatrix()
     for(let i=40;i>0;i--)w.update(t-i/60,1/60)
     e.draw(t,.016);e.draw(t,.016)
     return {pos:c.position.toArray(),target,fov:c.fov,t,gl:e.renderer.getContext().getError(),blocked:w.blocked(...c.position.toArray())}
   },[pos,target,fov,t])
   log.views.push({name,...data})
   console.log(name,data.gl,data.blocked)
   await p.screenshot({path:root+name+'.jpg',quality:96})
 }
 await shotAt('arrival')
 await shotAt('falls',[0,21,-5.7],[0,35,-25],76)
 await shotAt('walkers',[-8.75,2.1,-.38],[-12.56,2.46,-11.63],52)
 await shotAt('pilot',[.72,38.67,-4],[0,38.24,-14],40,5.25)
 await shotAt('crest',[0,41.73,15],[0,25,-2],70)
 await p.setViewportSize({width:720,height:1280})
 await p.evaluate(()=>e.resize())
 await shotAt('016',[0,6.45,-6.8],[0,20,-28],83)
 await shotAt('024',[-12.48,2.41,11.02],[-12.25,4.52,0],62)
 await shotAt('038',[-6,38.96,-3],[3,40.5,-19.2],52,5.25)
 await shotAt('025',[-11.26,1.77,3.98],[-15,3.84,-5.75],68,2)
 await shotAt('026',[-14.64,1.97,-12.86],[-11.47,3.41,5],67,8)
 await shotAt('017',[-1.42,14.4,-9.6],[0,30,-25],92,22)
 await shotAt('018',[-3.72,7.88,-1.34],[0,24,-24],78,26)
 await shotAt('037',[-2,40.13,2.1],[-.35,40,-14],53,5)
 await shotAt('001',[0,41.83,16.9],[0,37,5],74)
 check('Clean views',log.views.every(v=>!v.gl&&!v.blocked))
})
