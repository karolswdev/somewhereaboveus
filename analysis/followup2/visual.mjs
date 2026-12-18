import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const phase=process.argv[2]||'after',before=phase==='before'
const out='analysis/followup2/'+phase+'/'
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const log={issues:[],deck:[],bake:[]}
const base='http://localhost:5187/'
const page=async(width,height,touch=false)=>{
 const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
 p.on('pageerror',err=>log.issues.push(err.message))
 p.on('console',m=>{if(['warning','error'].includes(m.type()))log.issues.push(m.text())})
 return p
}
try{
 for(const [w,h] of [[1280,720],[390,844]]){
  const p=await page(w,h,w===390)
  for(const id of ['valley','mall']){
   await p.goto(base+'?scene='+id+'&audit')
   await p.click('#enter')
   await p.waitForTimeout(770)
   if(w>400)await p.keyboard.press('f')
   else await p.tap('#fx')
   await p.waitForTimeout(240)
   await p.screenshot({path:out+'deck-'+id+'-'+w+'.png'})
   const result=await p.evaluate(()=>{
    const $=s=>document.querySelector(s),box=s=>$(s).getBoundingClientRect()
    const d=box('#deck')
    return {width:d.width,height:d.height,top:d.top-box('#volume').bottom,bottom:box('#fx').top-d.bottom,
      scroll:$('#deck').scrollHeight-$('#deck').clientHeight,focus:document.activeElement.id||document.activeElement.className,
      native:document.querySelectorAll('#deck select,#deck input[type=checkbox]').length,sliders:document.querySelectorAll('#deck input[type=range]').length}
   })
   log.deck.push({id,w,...result})
   if(!before){
     assert(result.top>0&&result.bottom>0&&result.scroll===0&&result.native===0&&result.sliders===8&&result.focus!=='dismiss')
     await p.keyboard.press('Tab')
     assert(await p.evaluate(()=>document.activeElement.matches('#deck :focus-visible')))
     await p.click('[data-stock="Worn VHS"]')
     await p.focus('#lines');await p.keyboard.press('Home')
     assert(await p.evaluate(()=>audit.engine.deck.film.u.lines.value===0&&document.querySelector('#lines').style.getPropertyValue('--pct')==='0%'))
     await p.click('[data-stock="Clean Digital"]')
     assert(await p.isDisabled('#grain'))
     await p.click('#reset')
     assert(await p.evaluate(()=>audit.engine.deck.film.u.grain.value===.32&&document.querySelector('#grain').valueAsNumber===.32))
   }
  }
  await p.close()
 }
 const p=await page(1280,720)
 await p.goto(base+'analysis/check.html')
 await p.waitForFunction(()=>window.shot)
 await p.evaluate(async()=>{
  e.load('mall');const Banks=e.world.banks.constructor
  const bake=Banks.prototype.bake
  window.bakes=[]
  Banks.prototype.bake=function(){
   const t=performance.now()
   bake.call(this)
   if(this.density)bakes.push({id:window.testZone,ms:performance.now()-t,bytes:this.density.image.data.byteLength})
  }
 })
 const snap=async(name,stock='1970s Print')=>{
  await p.evaluate(stock=>{e.deck.film.preset(stock);e.draw(3,.016);e.draw(3,.016)},stock)
  await p.screenshot({path:out+name+'.png'})
 }
 for(const id of ['mall','valley','villa','pyramids','canal','gorge','cloud','gallery']){
  await p.evaluate(id=>{window.testZone=id;e.camera.fov=60;e.load(id)},id)
  await snap(id)
  if(['mall','valley'].includes(id)){
   await snap(id+'-vhs','Worn VHS');await snap(id+'-clean','Clean Digital')
   if(id==='valley'){
    await p.evaluate(()=>{
     const g=e.world.gates.find(g=>g.target==='mall')
     e.camera.position.set(g.x+.7*Math.sin(g.yaw),g.y+1.67,g.z+.7*Math.cos(g.yaw))
     e.camera.rotation.set(-.35,g.yaw,0)
    })
    await snap('threshold')
    await snap('threshold-clean','Clean Digital')
   }
  }else if(id!=='gallery'){
   await p.evaluate(()=>{
    const c=e.camera,dir=e.world.skyDome.uniforms.sunDir.value
    if(e.world.id==="pyramids")c.position.copy(e.track.getPointAt(5/e.track.getLength()))
    c.lookAt(dir.clone().multiplyScalar(400).add(c.position))
    c.fov=e.world.id==='cloud'?25:14;c.updateProjectionMatrix()
   })
   await snap(id+'-sky')
  }
 }
 log.bake=await p.evaluate(()=>bakes)
 console.log(log)
 assert.equal(log.issues.length,0)
 if(!before)assert(log.bake.length===5&&log.bake.every(row=>row.ms<20))
}finally{fs.writeFileSync(out+'checks.json',JSON.stringify(log,null,2));await browser.close()}
