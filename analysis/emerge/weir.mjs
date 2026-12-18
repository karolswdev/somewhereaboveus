import {inspect} from './browser.mjs'
await inspect('weir',5496,async({root,page,check,log,base})=>{
 const p=await page(1440,810)
 await p.goto(base+'analysis/check.html')
 await p.waitForFunction(()=>window.shot!==undefined)
 await p.evaluate(()=>shot('reservoir',1.8))
 for(const [name,cam,target,lens] of [['159',[4.2,3.98,12.4],[-5.7,3.0,-2.16],42],['bank',[3.8,3.38,8.94],[-6.3,3.11,-.37],48],['silo',[-2,2,9.3],[-10,3.5,1.3],50]]){
   log[name]=await p.evaluate(([cam,target,lens])=>{
     const c=e.camera,w=e.world
     c.position.set(...cam);c.lookAt(...target);c.fov=lens;c.updateProjectionMatrix()
     for(let i=0;i<32;i++)w.update(2+i/60,1/60)
     e.draw(2.6,.016);e.draw(2.6,.016)
     return {cam,target,lens,gl:e.renderer.getContext().getError()}
   },[cam,target,lens])
   await p.screenshot({path:root+name+'.jpg',quality:98})
   check(name,!log[name].gl)
 }
})
