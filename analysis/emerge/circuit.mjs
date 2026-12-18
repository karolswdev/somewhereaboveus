import {createServer} from 'vite'
import {connectMeter} from '../followup2/meter.mjs'
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const pilgrimage=process.argv.includes('--pilgrimage')
const steps=['mall','emerge','sanctum','ritual','disc','ritual','sanctum','emerge','mall']
const graph=pilgrimage?steps.slice(1).map((next,i)=>({id:steps[i],next})):JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones
const server=await createServer({server:{host:'127.0.0.1',port:pilgrimage?5497:5493,hmr:false,watch:null},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
const log=[],issues=[],meter={}
try{
  const p=await browser.newPage({viewport:{width:800,height:450}})
  await p.route('**/@vite/client',r=>r.fulfill({contentType:'text/javascript',body:'export function createHotContext(){return {accept(){},dispose(){},prune(){}}} export function updateStyle(i,s){const e=document.createElement("style"); e.textContent=s; document.head.append(e)} export function removeStyle(){}'}))
   p.on('pageerror',err=>issues.push(err.message))
  p.on('console',m=>{if(['warning','error'].includes(m.type()))issues.push(m.text())})
  await p.goto(server.resolvedUrls.local[0]+'?audit')
  await p.waitForFunction(()=>window.audit)
  await p.click('#enter')
  await connectMeter(p)
  await p.waitForTimeout(2250)
  for(const z of graph){
    if(await p.evaluate(()=>audit.engine.world.id)!==z.id)await p.evaluate(k=>audit.load(k),z.id)
    await p.waitForTimeout(log.length&&log.at(-1).pass?355:1000)
    if(['arcade','procession','pool','spores','gorge','temple'].includes(z.id))await p.keyboard.press('t')
    const start=await p.evaluate(next=>{
      const e=audit.engine,w=e.world,c=e.camera
      const g=w.gates.find(g=>g.target===next)
      for(let d=2.3;d>.65;d-=.1){
        const x=g.x+Math.sin(g.yaw)*d,z=g.z+Math.cos(g.yaw)*d
        if(w.blocked(x,g.y+1.67,z))continue
        c.position.set(x,g.y+1.67,z)
        e.align();e.yaw=g.yaw;e.pitch=0
        return {position:c.position.toArray(),gate:g,rate:w.timeScale}
      }
    },z.next)
    await p.keyboard.down('w')
    const hit=await p.waitForFunction(()=>!!audit.target,null,{timeout:2300}).then(()=>true,()=>false)
    await p.keyboard.up('w')
    const last=await p.evaluate(()=>audit.engine.camera.position.toArray())
    await p.waitForFunction(()=>!audit.target)
    const arrival=await p.evaluate(()=>audit.engine.world.id)
    const pass=!!start&&hit&&arrival===z.next
    const rate=await p.evaluate(()=>audit.engine.world.timeScale)
    log.push({id:z.id,start,last,arrival,pass,rate})
    console.log(z.id,pass?'→ '+arrival:JSON.stringify(log.at(-1)))
  }
  await p.waitForTimeout(1250)
  Object.assign(meter,await p.evaluate(()=>{
    const samples=marks.peaks.filter(([t])=>t>=2)
    const peaks=samples.map(r=>r[1])
    const crossings=marks.events.map(({id,t})=>{
      const around=samples.filter(r=>Math.abs(r[0]-t)<.75)
      return {id,t,windows:around.length,minPeak:Math.min(...around.map(r=>r[1]))}
    })
    return {states:marks.states,crossings,windows:peaks.length,minPeak:Math.min(...peaks),
      maxZeroSamples:Math.max(...samples.map(r=>r[2])),gl:audit.engine.renderer.getContext().getError()}
  }))
  assert(meter.windows>(pilgrimage?110:450)&&meter.minPeak>.005&&meter.maxZeroSamples===0&&!meter.states.length&&!meter.gl)
  assert(meter.crossings.length===graph.length&&meter.crossings.every((v,i)=>v.windows>=14&&v.id===graph[i].next))
  assert(log.every(row=>row.pass)&&!issues.length,JSON.stringify(issues))
}finally{
  fs.writeFileSync((process.env.QA_DIR||'analysis/emerge/')+(pilgrimage?'pilgrimage.json':'circuit.json'),JSON.stringify({log,issues,meter},null,2))
  await browser.close();await server.close()
}
