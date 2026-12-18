// Build every realm once in the capture page and report any that throw,
// warn or lose their gates. A load check, not a benchmark.
//   node analysis/crown/realms.mjs
import {chromium} from 'playwright'
import fs from 'node:fs'
const zones=JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome',headless:true})
const problems=[]
try{
  const p=await browser.newPage({viewport:{width:640,height:360}})
  p.on('pageerror',e=>problems.push(String(e)))
  p.on('console',m=>{if(['warning','error'].includes(m.type()))problems.push(m.text().slice(0,300))})
  await p.goto('http://localhost:'+(process.env.PORT||5191)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of zones){
    const r=await p.evaluate(id=>{const [name,,gates,path]=shot(id,6);for(let i=0;i<20;i++)e.draw(6+i*.05,.05);e.world.resonance.send();for(let i=0;i<10;i++)e.draw(7+i*.05,.05);return {name,gates:gates.length,path}},id)
    console.log(id.padEnd(12),'gates',r.gates,'path',r.path)
    if(!r.gates)problems.push(id+' has no gates')
  }
  console.log(problems.length?'PROBLEMS\n'+[...new Set(problems)].join('\n'):'All '+zones.length+' realms build, draw and answer E without errors')
}finally{await browser.close()}
