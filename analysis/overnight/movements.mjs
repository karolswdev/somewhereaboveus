// Meter each of the score's six movements (and Auto) on its own: silent
// quanta, non-finite samples, peak and RMS over a listening window, with a
// resonance sung in the middle of it.   node analysis/overnight/movements.mjs [realm…]
// (dev server on 5193; default realms: mall organ)
import {chromium} from 'playwright'
const realms=process.argv.slice(2);if(!realms.length)realms.push('mall','organ')
const secs=+(process.env.SECS||10)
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
    const src=`class Meter extends AudioWorkletProcessor{process(i){const a=i[0][0];if(a){let bad=0,peak=0,sum=0;for(let k=0;k<a.length;k++){const v=a[k];if(!Number.isFinite(v))bad++;const m=v<0?-v:v;if(m>peak)peak=m;sum+=v*v}this.port.postMessage([bad,peak,sum])}return true}}registerProcessor('m3',Meter)`
    const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));await ctx.audioWorklet.addModule(url)
    const meter=new AudioWorkletNode(ctx,'m3');window.acc={n:0,bad:0,peak:0,sum:0,silent:0,hot:0}
    meter.port.onmessage=({data:[b,pk,s]})=>{acc.n++;acc.bad+=b;acc.peak=Math.max(acc.peak,pk);acc.sum+=s;if(pk<1e-5)acc.silent++;if(pk>=.99)acc.hot++}
    master.connect(meter);meter.connect(ctx.destination)
  })
  await p.waitForTimeout(3000)
  for(const id of realms){
    await p.evaluate(id=>audit.load(id),id);await p.waitForTimeout(2500)
    for(const mode of ['Auto','I','II','III','IV','V','VI']){
      const pressed=await p.evaluate(mode=>{const b=document.querySelector(`#movement button[data-movement="${mode}"]`);b.click();return b.getAttribute('aria-pressed')},mode)
      await p.waitForTimeout(2500)
      await p.evaluate(()=>Object.assign(acc,{n:0,bad:0,peak:0,sum:0,silent:0,hot:0}))
      await p.waitForTimeout(secs*500);await p.keyboard.press('e');await p.waitForTimeout(secs*500)
      const r=await p.evaluate(()=>({rms:Math.sqrt(acc.sum/(acc.n*128)),peak:acc.peak,bad:acc.bad,silent:acc.silent,hot:acc.hot,n:acc.n}))
      console.log(id.padEnd(8),mode.padEnd(5),pressed==='true'?'':'(NOT SELECTED) ',`rms ${r.rms.toFixed(4)}  peak ${r.peak.toFixed(3)}  silent quanta ${r.silent}/${r.n}  at full scale ${r.hot}  non-finite ${r.bad}`)
    }
  }
  await p.evaluate(()=>document.querySelector('#movement button[data-movement="Auto"]').click())
  console.log('errors:',errors.length?[...new Set(errors)].join(' ; '):'none')
}finally{await browser.close()}
