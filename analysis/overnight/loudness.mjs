// How loud each realm is at the master output, standing at the arrival
// point for a while: RMS and peak in dBFS over SECONDS (default 10), after
// 6 s to let the arrival settle.   node analysis/overnight/loudness.mjs [id ...]
import {chromium} from 'playwright'
import fs from 'node:fs'
const rest=process.argv.slice(2),secs=+(process.env.SECONDS_EACH||10)
const ids=rest.length?rest:JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']})
try{
  const p=await browser.newPage({viewport:{width:640,height:360}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/?audit')
  await p.waitForFunction(()=>window.audit&&!document.querySelector('#enter').disabled)
  await p.click('#enter')
  await p.waitForFunction(()=>audit.audio.ctx?.state==='running')
  await p.evaluate(async()=>{
    const {ctx,master}=audit.audio
    const src=`class Lv extends AudioWorkletProcessor{process(i){const a=i[0][0];if(a){let s=0,p=0;for(let k=0;k<a.length;k++){const v=a[k];s+=v*v;const m=v<0?-v:v;if(m>p)p=m}this.port.postMessage([s,a.length,p])}return true}}registerProcessor("lv",Lv)`
    const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
    await ctx.audioWorklet.addModule(url)
    const n=new AudioWorkletNode(ctx,'lv');window.lv={s:0,n:0,p:0}
    n.port.onmessage=({data:[s,c,p]})=>{lv.s+=s;lv.n+=c;lv.p=Math.max(lv.p,p)}
    master.connect(n);n.connect(ctx.destination)
    audit.idleMs=1e9
  })
  const rows=[]
  for(const id of ids){
    await p.evaluate(id=>audit.travel(id),id)
    await p.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,id,{timeout:20000})
    await p.waitForTimeout(6000)
    await p.evaluate(()=>{lv.s=0;lv.n=0;lv.p=0})
    await p.waitForTimeout(secs*1000)
    const r=await p.evaluate(()=>({rms:Math.sqrt(lv.s/Math.max(1,lv.n)),peak:lv.p}))
    const db=v=>20*Math.log10(Math.max(1e-9,v))
    rows.push({id,rms:db(r.rms),peak:db(r.peak)})
    console.log(id.padEnd(11),'rms',db(r.rms).toFixed(1).padStart(6),'dB  peak',db(r.peak).toFixed(1).padStart(6),'dB')
  }
  const v=rows.map(r=>r.rms).sort((a,b)=>a-b),med=v[v.length>>1]
  console.log('median rms',med.toFixed(1),'dB; furthest:',rows.filter(r=>Math.abs(r.rms-med)>4).map(r=>r.id+' '+(r.rms-med>0?'+':'')+(r.rms-med).toFixed(1)).join(', ')||'none beyond 4 dB')
}finally{await browser.close()}
