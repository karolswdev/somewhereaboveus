// Stand at the Prism Organ, play a scale and two four-key chords in every
// movement, and meter the result.   node analysis/overnight/organ-keys.mjs   (dev server on 5193)
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']})
try{
  const p=await browser.newPage({viewport:{width:640,height:360}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto('http://localhost:5193/?audit&scene=organ')
  await p.waitForSelector('#enter:enabled');await p.waitForFunction(()=>window.audit)
  await p.click('#enter');await p.waitForFunction(()=>audit.audio.ctx?.state==='running')
  await p.evaluate(async()=>{
    const {ctx,master}=audit.audio
    const src=`class Meter extends AudioWorkletProcessor{process(i){const a=i[0][0];if(a){let bad=0,peak=0,sum=0;for(let k=0;k<a.length;k++){const v=a[k];if(!Number.isFinite(v))bad++;const m=v<0?-v:v;if(m>peak)peak=m;sum+=v*v}this.port.postMessage([bad,peak,sum])}return true}}registerProcessor('m4',Meter)`
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([src],{type:'text/javascript'})))
    const meter=new AudioWorkletNode(ctx,'m4');window.acc={n:0,bad:0,peak:0,sum:0,silent:0,hot:0}
    meter.port.onmessage=({data:[b,pk,s]})=>{acc.n++;acc.bad+=b;acc.peak=Math.max(acc.peak,pk);acc.sum+=s;if(pk<1e-5)acc.silent++;if(pk>=.99)acc.hot++}
    master.connect(meter);meter.connect(ctx.destination)
  })
  await p.waitForTimeout(2500)
  // Walk up to the console until the organ says it is near.
  // Stand in front of the keys and face them: scan the floor for a spot the organ accepts.
  const near=await p.evaluate(()=>{const w=audit.engine.world,c=audit.engine.camera,e=audit.engine;const [x0,x1,z0,z1]=w.bounds
    for(let x=x0;x<=x1;x+=.5)for(let z=z0;z<=z1;z+=.5){if(w.blocked(x,w.floor(x,z)+1.67,z))continue
      for(let yaw=0;yaw<6.28;yaw+=.39){c.position.set(x,w.floor(x,z)+1.67,z);c.rotation.set(0,yaw,0,'YXZ');c.updateMatrixWorld();if(w.organ.near()){e.yaw=yaw;e.pitch=0;return [x,z,+yaw.toFixed(2)]}}}
    return null})
  await p.waitForTimeout(300)
  console.log('still near after a frame:',await p.evaluate(()=>audit.engine.world.organ.near()))
  console.log('near the organ at',near)
  for(const mode of ['Auto','I','II','III','IV','V','VI']){
    await p.evaluate(mode=>document.querySelector(`#movement button[data-movement="${mode}"]`).click(),mode)
    await p.waitForTimeout(2000)
    await p.evaluate(()=>Object.assign(acc,{n:0,bad:0,peak:0,sum:0,silent:0,hot:0}))
    // A scale up, a chord of four mashed together, then let it ring.
    for(const k of '12345678'){await p.keyboard.press(k);await p.waitForTimeout(220)}
    for(const k of '1358')await p.keyboard.press(k)
    await p.waitForTimeout(140);for(const k of '2468')await p.keyboard.press(k)
    await p.waitForTimeout(3500)
    const r=await p.evaluate(()=>({rms:Math.sqrt(acc.sum/(acc.n*128)),peak:acc.peak,bad:acc.bad,silent:acc.silent,hot:acc.hot,n:acc.n}))
    console.log('organ keys in',mode.padEnd(5),`rms ${r.rms.toFixed(4)}  peak ${r.peak.toFixed(3)}  silent ${r.silent}/${r.n}  at full scale ${r.hot}  non-finite ${r.bad}`)
  }
  await p.evaluate(()=>document.querySelector('#movement button[data-movement="Auto"]').click())
  console.log('errors:',errors.length?[...new Set(errors)].join(' ; '):'none')
}finally{await browser.close()}
