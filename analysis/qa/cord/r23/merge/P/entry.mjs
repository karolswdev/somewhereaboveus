// What a room costs to enter (its build, its first frame, its worst frames) and to stand in (GL calls a frame,
// main-thread ms, garbage), in Free Explore and in the story. node entry.mjs TAG room room+ ... ('+': the story's)
import {open,ticket} from './lib.mjs'
import {writeFileSync} from 'node:fs'
const [tag,...rooms]=process.argv.slice(2),out=[]
const {browser,page,errors}=await open()
await page.evaluate(()=>audit.audio.setLevels({master:0}))
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
await page.evaluate(()=>{
  // Every frame's own main-thread time: from the first of the page's frame callbacks to the end of the draw.
  const f=window.__f=[],raf=window.requestAnimationFrame.bind(window)
  let last=0
  const e=audit.engine,draw=e.draw.bind(e);let began=0
  const load=audit.engine.load.bind(e);window.__load=0
  e.load=id=>{const t=performance.now();load(id);window.__load=performance.now()-t}
  window.requestAnimationFrame=cb=>raf(t=>{const a=performance.now();cb(t);const b=performance.now();f.push([b-a,t-last]);last=t})
})
let mode='free'
for(const r of rooms){
  const id=r.replace('+',''),story=r.endsWith('+')
  if(story&&mode==='free'){await ticket(page,Math.max(7,route.indexOf(id)));await page.evaluate(()=>document.getElementById('story').click());mode='story';await page.waitForFunction(()=>!audit.target);await page.waitForTimeout(2500)}
  if(!story&&mode==='free'&&!await page.evaluate(()=>document.body.classList.contains('entered'))){await page.evaluate(()=>document.getElementById('enter').click());await page.waitForTimeout(1500)}
  if(story)await ticket(page,Math.max(7,route.indexOf(id)))
  const cdp=await page.context().newCDPSession(page)
  await page.evaluate(id=>{__f.length=0;__gl.reset();audit.travel(id)},id)
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,id,{timeout:60000})
  await page.waitForTimeout(1200)
  const e=await page.evaluate(()=>{
    const all=__f.map(x=>x[0]),i=all.indexOf(Math.max(...all)),s=[...all].sort((a,b)=>b-a)
    return {build:+__load.toFixed(0),worst:s.slice(0,4).map(x=>+x.toFixed(0)),over50:all.filter(x=>x>50).length,link:__gl.n.linkProgram||0,
      gap:+Math.max(...__f.slice(1).map(x=>x[1])).toFixed(0),
      ms:Object.fromEntries(Object.entries(__gl.ms).filter(([,v])=>v>3).map(([k,v])=>[k,+v.toFixed(0)]))}
  })
  await page.waitForTimeout(1500)
  const h0=await page.evaluate(()=>{__f.length=0;__gl.reset();return performance.memory.usedJSHeapSize})
  await page.waitForTimeout(3000)
  const s=await page.evaluate(()=>{
    const n=__f.length,a=__f.map(x=>x[0]).sort((a,b)=>a-b),i=audit.engine.renderer.info
    return {frames:n,med:+a[n>>1].toFixed(2),p95:+a[Math.floor(n*.95)].toFixed(2),max:+a[n-1].toFixed(1),
      gl:Object.fromEntries(Object.entries(__gl.n).map(([k,v])=>[k,+(v/n).toFixed(1)])),
      programs:i.programs.length,geometries:i.memory.geometries,textures:i.memory.textures}
  })
  const row={room:r,enter:e,stand:s};out.push(row);console.log(JSON.stringify(row));await cdp.detach()
}
writeFileSync(`analysis/qa/cord/r23/merge/P/entry-${tag}.json`,JSON.stringify({out,errors},null,1))
console.log('errors',[...new Set(errors)].slice(0,8));await browser.close()
