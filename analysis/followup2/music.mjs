import {connectMeter} from './meter.mjs'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5294,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
const p=await browser.newPage({viewport:{width:960,height:540}})
const dir=process.env.METER_DIR||'analysis/followup2/'
fs.mkdirSync(dir,{recursive:true})
const report={issues:[],travel:[]}
p.on('pageerror',err=>report.issues.push(err.message))
p.on('console',m=>{if(['warning','error'].includes(m.type()))report.issues.push(m.text())})
const save=()=>fs.writeFileSync(dir+'music.json',JSON.stringify(report,null,2))
try{
 await p.goto(server.resolvedUrls.local[0]+'?audit')
 await p.waitForFunction(()=>window.audit)
 await p.click('#enter')
 await connectMeter(p)
 const clock=()=>p.evaluate(()=>audit.audio.ctx.currentTime)
 await p.waitForTimeout(2600)
 const move=async(kind,to)=>{
  const from=await p.evaluate(()=>audit.engine.world.id)
  if(kind==='atlas'){
   await p.keyboard.press('m')
   await p.waitForSelector('#visit-'+to,{state:'visible'})
  }else{
   await p.evaluate(to=>{
    const e=audit.engine,g=e.world.gates.find(g=>g.target===to)
    for(let d=2.2;d>.65;d-=.1){
     const x=g.x+Math.sin(g.yaw)*d,z=g.z+Math.cos(g.yaw)*d
     if(e.world.blocked(x,g.y+1.67,z))continue
     e.camera.position.set(x,g.y+1.67,z)
     e.align();e.yaw=g.yaw;e.pitch=0
     return
    }
    throw Error('No approach '+to)
   },to)
  }
  const start=await clock()
  if(kind==='atlas')await p.click('#visit-'+to)
  else{
   await p.keyboard.down('w')
   await p.waitForFunction(()=>!!audit.target,null,{timeout:3500})
   await p.keyboard.up('w')
  }
  await p.waitForFunction(id=>!audit.target&&audit.engine.world.id===id,to,{timeout:5000})
  const arrived=await clock()
  await p.keyboard.press('f')
  await p.click('[data-stock="'+['Worn VHS','Clean Digital','1970s Print'][report.travel.length%3]+'"]')
  await p.keyboard.press('Escape')
  await p.waitForFunction(t=>marks.peaks.at(-1)[0]>t+5.1,arrived,{timeout:9500})
  const row=await p.evaluate(({from,to,kind,start,arrived})=>{
   const range=(a,b)=>{
     const rows=marks.peaks.filter(([t])=>t>a&&t<=b)
     return {count:rows.length,minPeak:Math.min(...rows.map(r=>r[1]))}
   }
   return {from,to,kind,start,zone:marks.events.at(-1),arrived,before:range(start-1,start),
    during:range(start,arrived),firstTwo:range(arrived,arrived+2),twoToFive:range(arrived+2,arrived+5)}
  },{from,to,kind,start,arrived})
  report.travel.push(row);save()
  console.log(kind,from,to,arrived.toFixed(2),[row.before,row.during,row.firstTwo,row.twoToFive].map(r=>r.minPeak.toFixed(4)))
 }
 for(const id of ['valley','pyramids','gallery','villa','cloud'])await move('atlas',id)
 // Follow real gate links, including the upstairs forest gate and reverse gates.
 for(const id of ['mall','gallery','valley','mall','forest','pyramids','forest','mall','gallery','mall','cloud','villa','cloud'])await move('physical',id)
 const {peaks,...meta}=await p.evaluate(()=>({...marks,gl:audit.engine.renderer.getContext().getError()}))
 fs.writeFileSync(dir+'peaks.csv','audioTime,musicPeak,consecutiveZeroSamples\n'+peaks.map(row=>row.join(',')).join('\n')+'\n')
 const samples=peaks.filter(([t])=>t>=2)
 const summary=a=>({windows:a.length,minPeak:Math.min(...a.map(x=>x[1])),maxZeroSamples:Math.max(...a.map(x=>x[2])),low:a.filter(x=>x[1]<=.005)})
 Object.assign(report,meta,{all:summary(samples),bridge:summary(samples.filter(x=>x[0]>59&&x[0]<69))})
 console.log(report.all,report.bridge,meta.bakes)
 save()
 await import('./validate.mjs')
}finally{save();await browser.close();await server.close()}
