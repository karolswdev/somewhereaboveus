// Walk in a realm for a few seconds under an AudioWorklet meter and report
// what the footsteps add to the mix.   node analysis/overnight/steps.mjs suite wardrobe cathedral desert mall
// (dev server on 5193)
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']})
try{
  const p=await browser.newPage({viewport:{width:640,height:360}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/?audit')
  await p.waitForSelector('#enter:enabled');await p.waitForFunction(()=>window.audit)
  await p.click('#enter');await p.waitForFunction(()=>audit.audio.ctx?.state==='running')
  await p.evaluate(async()=>{
    const {ctx,master}=audit.audio
    const src=`class Meter extends AudioWorkletProcessor{process(i){const a=i[0][0];if(a){let bad=0,peak=0,sum=0;for(let k=0;k<a.length;k++){const v=a[k];if(!Number.isFinite(v))bad=1;const m=v<0?-v:v;if(m>peak)peak=m;sum+=v*v}this.port.postMessage([bad,peak,sum])}return true}}registerProcessor("m2",Meter)`
    const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));await ctx.audioWorklet.addModule(url)
    const meter=new AudioWorkletNode(ctx,'m2');window.acc={n:0,bad:0,peak:0,sum:0}
    meter.port.onmessage=({data:[b,pk,s]})=>{acc.n++;acc.bad+=b;acc.peak=Math.max(acc.peak,pk);acc.sum+=s}
    master.connect(meter);meter.connect(ctx.destination)
  })
  await p.waitForTimeout(4000)
  for(const id of process.argv.slice(2)){
    await p.evaluate(id=>audit.load(id),id)
    await p.waitForTimeout(2500)
    const run=async key=>{
      await p.evaluate(()=>Object.assign(acc,{n:0,bad:0,peak:0,sum:0}))
      if(key)await p.keyboard.down(key)
      await p.waitForTimeout(3000)
      if(key)await p.keyboard.up(key)
      return p.evaluate(()=>({rms:Math.sqrt(acc.sum/(acc.n*128)),peak:acc.peak,bad:acc.bad}))
    }
    const still=await run(),walk=await run('w')
    console.log(id.padEnd(10),'still rms',still.rms.toFixed(4),'peak',still.peak.toFixed(3),'| walking rms',walk.rms.toFixed(4),'peak',walk.peak.toFixed(3),'| non-finite',still.bad+walk.bad)
  }
  if(errors.length)console.log('ERRORS',errors)
}finally{await browser.close()}
