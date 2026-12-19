// In the real app (not the check page): visit every realm, send a
// resonance, toggle Dream Drift on and off, and collect any error.
//   node analysis/overnight/live-resonance.mjs      (dev server on 5193)
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']})
const errors=[]
try{
  const p=await browser.newPage({viewport:{width:960,height:540}})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('pageerror',e=>errors.push(String(e)))
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/?audit')
  await p.waitForFunction(()=>window.audit&&!document.querySelector('#enter').disabled)
  await p.click('#enter')
  await p.waitForTimeout(1500)
  let answered=0
  for(const id of ids){
    await p.evaluate(id=>audit.travel(id),id)
    await p.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,id,{timeout:20000})
    await p.waitForTimeout(700)
    const before=await p.evaluate(()=>audit.engine.world.resonance.start)
    await p.keyboard.press('KeyE')
    await p.waitForTimeout(900)
    const r=await p.evaluate(()=>({start:audit.engine.world.resonance.start,bloom:audit.engine.world.resonance.bloom.value}))
    if(r.start!==before&&r.bloom>.5)answered++;else console.log(id,'no resonance from the E key',JSON.stringify(r))
    await p.keyboard.press('KeyC');await p.waitForTimeout(600)
    const drifting=await p.evaluate(()=>audit.drift)
    await p.keyboard.press('KeyC');await p.waitForTimeout(300)
    if(!drifting)console.log(id,'C did not start the drift')
  }
  console.log(answered,'of',ids.length,'realms sounded and bloomed;',errors.length,'errors',errors.slice(0,5).join(' | '))
}finally{await browser.close()}
