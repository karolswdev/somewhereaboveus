// Every long frame of a crossing and the ten seconds after it, and what GL did in it. node hitches.mjs TAG room room+ ...
import {open,ticket} from './lib.mjs'
import {writeFileSync} from 'node:fs'
const [tag,...rooms]=process.argv.slice(2),out=[],{browser,page,errors}=await open()
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
await page.evaluate(()=>{
  const h=window.__h=[],raf=window.requestAnimationFrame.bind(window);window.__t0=0
  window.requestAnimationFrame=cb=>raf(t=>{__gl.reset();const p0=new Set(audit.engine.renderer.info.programs);const a=performance.now();cb(t);const ms=performance.now()-a
    if(ms>(window.__min||9))h.push({at:+((a-__t0)/1000).toFixed(2),ms:+ms.toFixed(0),room:audit.engine.world.id,gl:Object.fromEntries(Object.entries(__gl.ms).filter(([,v])=>v>1).map(([k,v])=>[k,+v.toFixed(0)])),links:__gl.n.linkProgram||0,tex:__gl.n.texSubImage2D||0,
      made:audit.engine.renderer.info.programs.filter(p=>!p0.has(p)).map(p=>p.name).slice(0,99).reduce((o,n)=>(o[n]=(o[n]||0)+1,o),{})})})
})
if(process.env.NOCHECK)await page.evaluate(()=>{audit.engine.renderer.debug.checkShaderErrors=false})
let mode=''
for(const s of rooms){
  const id=s.replace('+',''),story=s.endsWith('+')
  await ticket(page,Math.max(7,route.indexOf(id)))
  if(!mode&&!story)await page.evaluate(()=>document.getElementById('enter').click())
  if(story&&mode!=='story'){await page.evaluate(()=>document.getElementById('story').click());mode='story'}
  mode||='free'
  await page.waitForTimeout(1500);await page.waitForFunction(()=>!audit.target);await page.waitForTimeout(6000)
  await page.evaluate(id=>{__h.length=0;__t0=performance.now();audit.travel(id)},id)
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,id,{timeout:60000})
  if(process.env.WALK)await page.keyboard.down('KeyW')
  await page.waitForTimeout(+(process.env.STAY||9000))
  if(process.env.WALK)await page.keyboard.up('KeyW')
  const h=await page.evaluate(()=>__h.slice());out.push({room:s,h});console.log(s);for(const x of h)console.log('  ',JSON.stringify(x))
}
writeFileSync(`analysis/qa/cord/r23/P/hitches-${tag}.json`,JSON.stringify({out,errors},null,1));console.log('errors',[...new Set(errors)].slice(0,5));await browser.close()
