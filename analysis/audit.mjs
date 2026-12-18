import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const graph=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones
const output='analysis/qa/'+(process.env.QA_SHOTS||'polish')
fs.mkdirSync(output,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const failures=[],reports=[]
const test=(message,pass)=>{assert.ok(pass,message);console.log('PASS',message)}
try{
const p=await browser.newPage({viewport:{width:1152,height:648}})
p.on('pageerror',err=>failures.push(err.message))
p.on('console',m=>{if(['warning','error'].includes(m.type()))failures.push(m.text())})
await p.goto('http://localhost:5187/?audit')
await p.waitForFunction(()=>window.audit)
await p.click('#enter')
await p.waitForTimeout(1000)
test('Audio unlock',await p.evaluate(()=>audit.audio.ctx.state==='running'))
test('Pointer lock',await p.evaluate(()=>!!document.pointerLockElement))
const yaw=await p.evaluate(()=>audit.engine.yaw)
await p.mouse.move(620,311,{steps:5})
await p.waitForTimeout(150)
test('Mouse look',await p.evaluate(y=>Math.abs(audit.engine.yaw-y)>.01,yaw))
await p.keyboard.down('w')
await p.waitForTimeout(540)
await p.keyboard.up('w')
test('WASD travel',await p.evaluate(()=>audit.engine.camera.position.z<18))
await p.keyboard.press('f')
test('FX panel and cursor release',await p.evaluate(()=>document.querySelector('#deck').open&&!document.pointerLockElement))
test('Default tape',await p.locator('#preset [aria-pressed=true]').textContent()==='Worn VHS' )
await p.click('[data-stock="Worn VHS"]')
test('VHS calibration',await p.evaluate(()=>{
  const u=audit.engine.deck.film.u
  return u.worn.value===1&&u.chroma.value===1.55&&u.lines.value===.73
}))
for (const id of ['grain','bloom','halation','chroma','lines']){
  await p.focus('#'+id);await p.keyboard.press('Home')
  test('Slider '+id,await p.evaluate(id=>audit.engine.deck.film.u[id].value===0,id))
}
await p.click('[data-stock="Clean Digital"]')
test('Digital bypass',await p.evaluate(()=>document.querySelector('#grain').disabled&&audit.engine.deck.film.u.amount.value===0))
await p.click('[data-stock="1970s Print"]')
await p.focus('#grain');await p.keyboard.press('Home')
for(const id of ['master','ambience','music']){
  await p.focus('#'+id);await p.keyboard.press('Home')
  test('Mix '+id,await p.evaluate(k=>audit.audio.levels[k]===0,id))
}
await p.keyboard.press('v')
test('Mute hotkey in deck',await p.evaluate(()=>audit.audio.levels.muted))
await p.click('#reset')
test('Deck reset preserves explicit mute',await p.evaluate(()=>{
 const a=audit.audio.levels
 return document.querySelector('#preset [aria-pressed=true]').textContent==='Worn VHS'&&audit.engine.deck.film.u.grain.value===.52&&a.muted&&a.music===1&&a.master===.75&&a.ambience===.75
}))
await p.keyboard.press('v')
await p.keyboard.press('Escape')
await p.keyboard.press('h')
test('Cinema mode',await p.evaluate(()=>document.body.classList.contains('hidden')))
await p.keyboard.press('c')
await p.waitForFunction(()=>!audit.target&&audit.engine.distance>.7)
test('Drift active',await p.evaluate(()=>audit.engine.camera.position.z<18.5))
await p.evaluate(()=>audit.engine.distance=audit.engine.track.getLength()-.12)
await p.waitForFunction(()=>audit.engine.world.id==='emerge'&&!audit.target)
test('Drift threshold',true)
await p.keyboard.press('c')
await p.keyboard.press('Tab')
test('Tab Atlas',await p.evaluate(()=>document.querySelector('#atlas').open))
await p.click('#visit-mall')
await p.waitForFunction(()=>audit.engine.world.id==='mall'&&!audit.target)
await p.evaluate(()=>{
 const e=audit.engine
 e.camera.position.set(6.37,1.67,-13)
 e.yaw=0;e.pitch=0
})
await p.keyboard.down('w');await p.keyboard.down('Shift')
await p.waitForFunction(()=>audit.engine.camera.position.z< -28.4)
await p.keyboard.up('w');await p.keyboard.up('Shift')
test('Walkable upper gallery',await p.evaluate(()=>audit.engine.camera.position.y>6.7))
await p.evaluate(()=>{
 const e=audit.engine
 e.camera.position.set(0,6.87,-31)
 e.yaw=0
})
await p.keyboard.down('w')
await p.waitForFunction(()=>!!audit.target)
await p.keyboard.up('w')
await p.waitForFunction(()=>audit.engine.world.id==='forest'&&!audit.target)
test('Physical upstairs threshold into forest',true)
for(const [i,z] of graph.entries()){
 await p.keyboard.press('m')
 await p.locator('#visit-'+z.id).click()
 await p.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,z.id)
 await p.waitForTimeout(150)
 const report=await p.evaluate(()=>{
   const {world:w,camera:c,renderer:r}=audit.engine
   return {id:w.id,gates:w.gates.map(g=>g.target),position:c.position.toArray(),geometries:r.info.memory.geometries,textures:r.info.memory.textures}
 })
 test('Atlas travel to '+z.title,report.position.every(Number.isFinite)&&[z.next,z.prev,...z.links].every(k=>report.gates.includes(k)))
 reports.push(report)
 await p.screenshot({path:output+'/'+z.id+'.jpg',quality:96})
 if(z.id==='valley'){
    await p.evaluate(()=>{
      const e=audit.engine
      const g=e.world.gates.find(g=>g.target==='mall')
      e.camera.position.set(g.x+Math.sin(g.yaw)*2.1,1.67,g.z+Math.cos(g.yaw)*2.1)
      e.yaw=g.yaw;e.pitch=0
    })
    await p.waitForTimeout(150)
    await p.keyboard.down('w');await p.waitForFunction(()=>!!audit.target);await p.keyboard.up('w')
    await p.waitForFunction(()=>!audit.target&&audit.engine.world.id==='mall')
    test('Valley pink arch to Skymall',true)
 }
}
console.log(failures)
test('No browser console warnings or errors',!failures.length)
}finally{
 fs.writeFileSync((process.env.QA_DIR||'analysis/followup2/')+'audit.json',JSON.stringify({failures,reports},null,2))
 await browser.close()
}
