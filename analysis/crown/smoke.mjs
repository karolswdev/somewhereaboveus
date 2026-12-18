// A short walk through the real app: fresh storage, Enter, the Arrival
// Breath, a vitrine, a harmonic disc and Dream Resonance. Not a benchmark.
//   node analysis/crown/smoke.mjs   (dev server on PORT or 5191, Google Chrome)
import {chromium} from 'playwright'
import fs from 'node:fs'
const out='analysis/qa/crown/smoke';fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const problems=[],note=(ok,text)=>console.log(ok?'PASS':'FAIL',text)
try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  p.on('pageerror',e=>problems.push(String(e)))
  p.on('console',m=>{if(['warning','error'].includes(m.type()))problems.push(m.text().slice(0,400))})
  p.on('requestfailed',r=>problems.push('failed '+r.url()))
  await p.goto('http://localhost:'+(process.env.PORT||5191)+'/?audit')
  await p.evaluate(()=>localStorage.clear())
  await p.reload()
  problems.length=0 // requests cut short by the reload are not failures
  await p.waitForFunction(()=>window.audit)
  await p.waitForTimeout(600)
  note(await p.locator('#preset [aria-pressed=true]').textContent()==='Worn VHS','Worn VHS is the default on a fresh load')
  note(await p.evaluate(()=>audit.engine.world.lens>6),'Skymall waits with a wide lens before Enter')
  await p.screenshot({path:out+'/1-title.jpg',quality:90})
  await p.click('#enter')
  await p.waitForTimeout(1200)
  await p.screenshot({path:out+'/2-breath.jpg',quality:90})
  await p.waitForTimeout(2200)
  note(await p.evaluate(()=>audit.audio.ctx.state==='running'),'Audio running after Enter')
  note(await p.evaluate(()=>audit.engine.world.lens===0&&Math.abs(audit.engine.camera.fov-58)<.6),'Arrival Breath settles to the natural lens')
  await p.screenshot({path:out+'/3-arrived.jpg',quality:90})
  // Walk onto the right-hand disc and wait for it to wake.
  await p.evaluate(()=>{const e=audit.engine;e.camera.position.set(3.1,1.67,8);e.yaw=.35;e.pitch=.5})
  await p.waitForTimeout(4200)
  const veil=await p.evaluate(()=>audit.engine.world.scene.children.filter(o=>o.name==='Disc shimmer'&&o.visible).length)
  note(veil>0,'Harmonic disc wakes after a pause ('+veil+' veil)')
  await p.screenshot({path:out+'/4-disc.jpg',quality:90})
  await p.keyboard.press('e')
  await p.waitForTimeout(900)
  note(await p.evaluate(()=>audit.engine.world.resonance.bloom.value>.3),'Dream Resonance swells the room')
  await p.evaluate(()=>{const e=audit.engine;e.camera.position.set(-13.2,1.67,-18.3);e.yaw=Math.PI/2;e.pitch=.05})
  await p.waitForTimeout(1600)
  await p.screenshot({path:out+'/5-vitrine.jpg',quality:90})
  // Leave and return: the journey is remembered without any counter on screen.
  for(const id of ['pyramids','mall']){
    await p.evaluate(id=>audit.travel(id),id)
    await p.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,id)
  }
  note(await p.evaluate(()=>JSON.parse(localStorage.getItem('skymall.journey.v1')).includes('pyramids')),'Skymall remembers the Sea of Pyramids')
  note(await p.evaluate(()=>audit.engine.world.lens===0),'No second Arrival Breath on return')
  note(!problems.length,'No console errors, page errors or failed requests')
  for(const line of new Set(problems))console.log('  ',line)
}finally{await browser.close()}
