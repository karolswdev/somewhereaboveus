// Does anything degrade when the clock has run for hours? Renders each
// realm's arrival view with the clock at 6 s and at HOURS (default 2) and
// writes them side by side.   node analysis/overnight/long-clock.mjs <folder> [id ...]
import {chromium} from 'playwright'
import fs from 'node:fs'
const [folder,...rest]=process.argv.slice(2)
const ids=rest.length?rest:JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const out='analysis/qa/overnight/'+folder;fs.mkdirSync(out,{recursive:true})
const late=+(process.env.HOURS||2)*3600
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:640,height:360}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    await p.evaluate(id=>{shot(id)},id)
    for(const [n,t] of [['a',6],['b',late]]){
      await p.evaluate(t=>{for(let i=0;i<40;i++)e.draw(t+i*.016,.016)},t)
      await p.screenshot({path:`${out}/${id}-${n}.jpg`,quality:84})
    }
  }
}finally{await browser.close()}
