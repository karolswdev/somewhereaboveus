// Ride every water slide and photograph it on the way down.
//   node analysis/overnight/ride-frames.mjs <folder>     (dev server on 5193)
import {chromium} from 'playwright'
import fs from 'node:fs'
const dir='analysis/qa/overnight/'+(process.argv[2]||'rides');fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[];p.on('pageerror',e=>errors.push(String(e)))
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ['pool','gallery']){
    const count=await p.evaluate(id=>{shot(id);return e.world.rides.flumes.length},id)
    for(let f=0;f<count;f++){
      await p.evaluate(({id,f})=>{
        shot(id);const w=e.world,c=e.camera,m=w.rides.flumes[f].mouth
        c.position.set(m.x,m.y+1.67,m.z);e.align();window.clock=6.5
      },{id,f})
      for(let k=0;k<5;k++){
        const state=await p.evaluate(()=>{
          for(let i=0;i<42;i++){e.walk(1/60,0,0,false);clock+=1/60;if(i%6===0)e.world.update(clock,.1)}
          e.draw(clock,.016);e.draw(clock,.016)
          return {active:e.world.rides.active,progress:+e.world.rides.progress.toFixed(2)}
        })
        await p.waitForTimeout(50)
        await p.screenshot({path:`${dir}/${id}-c${f*5+k}.jpg`,quality:88})
        console.log(id,'slide',f,'frame',k,JSON.stringify(state))
      }
    }
  }
  if(errors.length)console.log('ERRORS',errors)
}finally{await browser.close()}
