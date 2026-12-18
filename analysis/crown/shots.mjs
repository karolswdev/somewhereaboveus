// Capture named still views of any realm through analysis/check.html.
//   node analysis/crown/shots.mjs <folder> [id[:view] ...]
// Needs `npm run dev -- --port 5191 --strictPort` (or PORT=...) and Google Chrome.
import {chromium} from 'playwright'
import fs from 'node:fs'
import {views} from './views.mjs'

const folder='analysis/qa/crown/'+(process.argv[2]||'after')
const wanted=process.argv.slice(3)
fs.mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const problems=[]
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',err=>problems.push(String(err)))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))problems.push(m.text().slice(-1200))})
  page.on('requestfailed',r=>problems.push('failed '+r.url()))
  await page.goto('http://localhost:'+(process.env.PORT||5191)+'/analysis/check.html')
  await page.waitForFunction(()=>window.shot!==undefined)
  for(const [id,list] of Object.entries(views)){
    for(const view of list){
      const key=id+':'+view.name
      if(wanted.length&&!wanted.includes(id)&&!wanted.includes(key))continue
      const info=await page.evaluate(({id,view})=>{
        const t=view.t??6.5
        if(view.before)new Function('journey',view.before)(window.journey)
        if(e.world?.id!==id||view.fresh)shot(id,t)
        const {world:w,camera:c}=e
        // Step simulated time so damped responses settle before the still.
        // `stand` is where the visitor waits meanwhile, if not at the camera.
        c.position.set(...(view.stand||view.pos||w.start))
        const steps=view.settle??40
        for(let i=0;i<steps;i++){
          if(view.act&&i===0)new Function('e','w',view.act)(e,w)
          w.update(t-(steps-i)*.05,.05)
        }
        c.position.set(...(view.pos||w.start))
        c.lookAt(...(view.look||w.look))
        c.fov=view.fov||w.fov
        c.updateProjectionMatrix()
        e.draw(t,.016);e.draw(t,.016)
        const r=e.renderer.info
        return {tris:r.render.triangles,calls:r.render.calls,geo:r.memory.geometries,tex:r.memory.textures}
      },{id,view})
      await page.waitForTimeout(60)
      await page.evaluate(t=>e.draw(t,.016),view.t??6.5)
      const file=folder+'/'+id+(view.name==='main'?'':'-'+view.name)+'.jpg'
      await page.screenshot({path:file,quality:92})
      console.log(key.padEnd(24),JSON.stringify(info))
    }
  }
}finally{await browser.close()}
if(problems.length){console.log('PROBLEMS');for(const p of new Set(problems))console.log(' ',p)}
