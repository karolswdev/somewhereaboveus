// Stills from a Dream Drift at given times.
//   node analysis/overnight/drift-frames.mjs <folder> <id> <seconds> [seconds ...]
import {chromium} from 'playwright'
import fs from 'node:fs'
const [folder,id,...times]=process.argv.slice(2)
const dir='analysis/qa/overnight/'+folder;fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  await p.evaluate(id=>{shot(id);window.clock=0},id)
  for(const [n,s] of times.map(Number).entries()){
    await p.evaluate(s=>{while(clock<s){e.fly(1/60);clock+=1/60;if(Math.round(clock*60)%6===0)e.world.update(6.5+clock,.1)}e.draw(6.5+clock,.016);e.draw(6.5+clock,.016)},s)
    await p.waitForTimeout(60)
    await p.screenshot({path:`${dir}/${id}-c${n}.jpg`,quality:90})
  }
}finally{await browser.close()}
