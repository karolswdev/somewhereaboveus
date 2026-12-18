// The landing frame of every realm on a phone held upright (390x844).
//   node analysis/overnight/portrait.mjs <folder>
import {chromium} from 'playwright'
import fs from 'node:fs'
const dir='analysis/qa/overnight/'+(process.argv[2]||'portrait');fs.mkdirSync(dir,{recursive:true})
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:390,height:844}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    await p.evaluate(id=>{shot(id);for(let i=0;i<40;i++)e.world.update(4.5+i*.05,.05);e.draw(6.5,.016);e.draw(6.5,.016)},id)
    await p.waitForTimeout(60)
    await p.screenshot({path:`${dir}/${id}.jpg`,quality:88})
  }
}finally{await browser.close()}
