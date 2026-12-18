import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const p=await browser.newPage({viewport:{width:1280,height:720}})
const issues=[]
p.on('pageerror',err=>issues.push(err.message))
p.on('console',m=>{if(['warning','error'].includes(m.type()))issues.push(m.text())})
try{
 await p.goto('http://localhost:5187/?audit')
 await p.click('#enter')
 await p.waitForTimeout(850)
 await p.evaluate(()=>document.exitPointerLock?.())
 await p.waitForFunction(()=>!document.pointerLockElement)
 await p.click('#fx')
 const input=p.locator('#bloom'),box=await input.boundingBox()
 await p.mouse.move(box.x+box.width*.62,box.y+box.height/2)
 await p.mouse.down()
 await p.mouse.move(box.x+box.width*.18,box.y+box.height/2,{steps:10})
 await p.mouse.up()
 const drag=await p.evaluate(()=>({bloom:audit.engine.deck.film.u.bloom.value,progress:document.querySelector('#bloom').style.getPropertyValue('--pct'),value:document.querySelector('#bloom').valueAsNumber,active:document.activeElement.id}))
 assert(drag.bloom===drag.value&&Math.abs(drag.bloom-.18)<.03)
 await p.click('#deck .dismiss')
 await p.click('#volume')
 assert(await p.evaluate(()=>audit.audio.levels.muted))
 await p.click('#volume')
 assert(!await p.evaluate(()=>audit.audio.levels.muted))
 const result=await p.evaluate(()=>{
  const {engine:e}=audit
  const proto=Object.getPrototypeOf(e.world.banks),bake=proto.bake
  const data={}
  for(const btn of document.querySelectorAll('#grid button')){
    const id=btn.id.slice(6)
    proto.bake=function(){
      const start=performance.now()
      bake.call(this)
      const ms=performance.now()-start
      if(this.density)data[id]={ms,bytes:this.density.image.data.byteLength,peak:this.peak}
    }
    e.load(id)
  }
  proto.bake=bake
  return data
 })
 const times=Object.values(result).map(x=>x.ms)
 const max=Math.max(...times)
 console.log('Timed fog zones',times.length,max,drag,issues)
 fs.writeFileSync('analysis/followup2/bakes.json',JSON.stringify({result,max,drag,issues},null,2))
 assert(times.length>=5&&max<15&&!issues.length)
}finally{await browser.close()}
