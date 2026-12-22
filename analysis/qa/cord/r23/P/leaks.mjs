// Every room of the base game loaded in turn, twice round: what the renderer still holds in the Skymall after each round,
// and whose it is; which programs are linked after a room is up (a hitch in play). node leaks.mjs TAG [story]
import {open,ticket} from './lib.mjs'
import {writeFileSync} from 'node:fs'
const [tag,mode]=process.argv.slice(2),{browser,page,errors}=await open()
const cdp=await page.context().newCDPSession(page);await cdp.send('HeapProfiler.enable')
await page.evaluate(()=>{
  // Who made each geometry and texture the renderer has uploaded and not let go.
  const e=audit.engine,r=e.renderer,live=window.__live=new Map()
  const see=o=>{if(o&&!live.has(o)&&o.addEventListener){live.set(o,e.world.id);o.addEventListener('dispose',()=>live.delete(o))}}
  const rb=r.renderBufferDirect;r.renderBufferDirect=function(c,s,g,m,o,...a){see(g);g.userData.__n??=o.name||o.type
    for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','alphaMap','aoMap'])if(m[k]){see(m[k]);m[k].__n??=(o.name||o.type)+'.'+k}
    if(m.uniforms)for(const k in m.uniforms){const v=m.uniforms[k]?.value;if(v?.isTexture){see(v);v.__n??=(o.name||o.type)+' uniform '+k}}
    return rb.call(this,c,s,g,m,o,...a)}
})
if(mode==='story'){await ticket(page,7);await page.evaluate(()=>document.getElementById('story').click())}else await page.evaluate(()=>document.getElementById('enter').click())
await page.waitForTimeout(2500)
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
const heap=async()=>{await cdp.send('HeapProfiler.collectGarbage');await page.waitForTimeout(300);await cdp.send('HeapProfiler.collectGarbage');return page.evaluate(()=>+(performance.memory.usedJSHeapSize/1e6).toFixed(1))}
const rounds=[],late={}
const rooms=mode==='story'?route.slice(7):route
for(let n=0;n<3;n++){
  for(const id of [...rooms.filter(x=>x!=='mall'),'mall']){
    if(mode==='story')await ticket(page,Math.max(7,route.indexOf(id)))
    await page.evaluate(id=>audit.load(id),id);await page.waitForTimeout(500)
    if(!n){const k=await page.evaluate(()=>{const a=new Set(audit.engine.renderer.info.programs.map(p=>p.id));window.__had=a;return a.size});void k
      await page.waitForTimeout(500);late[id]=await page.evaluate(()=>audit.engine.renderer.info.programs.filter(p=>!__had.has(p.id)).map(p=>p.name||p.type))}
  }
  await page.waitForTimeout(800)
  rounds.push(await page.evaluate(()=>{const i=audit.engine.renderer.info,by={};for(const [o,id] of __live){if(id===audit.engine.world.id&&!0)continue;const k=(o.isTexture?'texture ':'geometry ')+(o.__n||o.userData.__n)+' from '+id;by[k]=(by[k]||0)+1}
    return {geometries:i.memory.geometries,textures:i.memory.textures,programs:i.programs.length,by}}))
  rounds[n].heapMB=await heap()
  const {by,...x}=rounds[n];console.log(n,JSON.stringify(x))
}
const a=rounds[1].by,b=rounds[2].by
console.log('held after round 3, from other rooms:');for(const [k,v] of Object.entries(b).sort((x,y)=>y[1]-x[1]).slice(0,70))console.log(v,a[k]||0,k)
writeFileSync(`analysis/qa/cord/r23/P/leaks-${tag}${mode?'-story':''}.json`,JSON.stringify({rounds,late,errors},null,1))
console.log('late programs',JSON.stringify(late));console.log('errors',[...new Set(errors)].slice(0,8));await browser.close()
