/** Use a real Chrome AudioContext and real application controls. Run from project root. */
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir='analysis/followup/audio/'
const server=await createServer({server:{host:'127.0.0.1',port:5293,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']})
try {
 const p=await browser.newPage({viewport:{width:720,height:405}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message); console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(-800))}})
 await p.addInitScript(()=>{
   // Count the actual method calls sent to the browser. Do not retain node references.
   const counts=window.counts={stereo:0,spatial:0,detunes:0,linearDetuneRamps:0,step:0,chord:0,heads:0}
   const fn=AudioNode.prototype.connect, off=AudioNode.prototype.disconnect
   const detunes=new WeakSet()
   const osc=BaseAudioContext.prototype.createOscillator
   BaseAudioContext.prototype.createOscillator=function(){
     const node=osc.call(this)
     detunes.add(node.detune)
     return node
   }
   const ramp=AudioParam.prototype.linearRampToValueAtTime
   AudioParam.prototype.linearRampToValueAtTime=function(...args){
     if(detunes.has(this))counts.linearDetuneRamps++
     return ramp.apply(this,args)
   }
   AudioNode.prototype.connect=function(...args){
     const result=fn.apply(this,args)
     if(this instanceof StereoPannerNode){
       counts.stereo++
       const width=Math.abs(this.pan.value)
       if(width===1)counts.heads++
       else if(width<.2)counts.step++
       else counts.chord++
     }
     if(this instanceof PannerNode)counts.spatial++
     if(detunes.has(args[0]))counts.detunes++
     return result
   }
   AudioNode.prototype.disconnect=function(...args){
     const result=off.apply(this,args)
     if(this instanceof StereoPannerNode)counts.stereo--
     if(this instanceof PannerNode)counts.spatial--
     if(detunes.has(args[0]))counts.detunes--
     return result
   }
 })
 await p.goto(server.resolvedUrls.local[0]+'?audit')
 await p.waitForFunction(()=>window.audit)
 await p.click('#enter')
 await p.waitForFunction(()=>window.audit.audio.ctx.state==='running')
 await p.evaluate(()=>{
   const {audio}=window.audit
   const meter=audio.ctx.createAnalyser()
   audio.master.connect(meter)
   window.readPeak=()=>{
      const samples=new Float32Array(meter.fftSize)
      meter.getFloatTimeDomainData(samples)
      return Math.max(...samples.map(Math.abs))
   }
 })
 await p.waitForTimeout(1000)
 const peak=await p.evaluate(()=>window.readPeak())
 await p.keyboard.press('v')
 await p.waitForTimeout(480)
 const muted=await p.evaluate(()=>window.readPeak())
 await p.keyboard.press('v')
 await p.waitForTimeout(480)
 const unmuted=await p.evaluate(()=>window.readPeak())
 assert(peak>0 && unmuted>0 && muted<.00001)
 await p.keyboard.press('m')
 await p.click('#visit-pool')
 await p.waitForFunction(()=>window.audit.audio.zone==='pool'&&!window.audit.target)
 const zones=await p.evaluate(async()=>{
    const result=[]
    const {zones}=await import('/src/world.ts')
    const {audio,load,engine}=window.audit
    const wait=ms=>new Promise(r=>setTimeout(r,ms))
    for (const {id} of zones){
      const prior=audio.room
      load(id)
      const now=audio.room
      const start=now.bus.gain.value
      const old=prior.bus.gain.value
      for(let i=0;i<8;i++){
        audio.update(.06,engine.camera.position,{x:0,y:0,z:-1},4)
        await wait(55)
      }
      result.push({id,emitters:engine.world.emitters.length,old,start,after:now.bus.gain.value,
        previous:prior.bus.gain.value,peak:window.readPeak(), ...window.counts})
    }
    return result
 })
 console.log('Tracked',zones.length,'app scenes',zones.at(-1))
 assert(zones.length===26)
 assert(zones.every(r=>r.after>r.start && r.old>r.previous && r.peak>0 && r.peak<1))
 // Let short sounds finish, leaving only two stereo delay heads and the last scene.
 const last=await p.evaluate(async()=>{
    const {audio}=window.audit
    // Include a full chord even on high-throughput renderers.
    while(audio.ctx.currentTime < 17.5) await new Promise(resolve=>setTimeout(resolve,100))
    clearInterval(audio.timer)
    const wait=ms=>new Promise(r=>setTimeout(r,ms))
    const pending=audio.synth
    await wait(7500)
    const finished={...window.counts,active:pending.active.size}
    const emitters=window.audit.engine.world.emitters.length
    const first=audio.ctx
    audio.dispose()
    audio.dispose()
    await wait(100)
    const stopped={...window.counts,active:pending.active.size,state:first.state}
    await audio.start()
    await wait(1000)
    const restart={state:audio.ctx.state, newContext:audio.ctx!==first}
    audio.dispose()
    return {finished,stopped,restart,emitters}
 })
 console.log('Cleanup',last)
 await writeFile(dir+'lifecycle.json',JSON.stringify({peak,muted,unmuted,zones,last,errors},null,2))
 assert.equal(last.finished.heads,2)
 assert.equal(last.finished.stereo,2)
 assert.equal(last.finished.spatial,last.emitters)
 assert.equal(last.finished.detunes,0)
 assert.equal(last.finished.linearDetuneRamps,0)
 assert(last.finished.step>0 && last.finished.chord>0)
 assert.equal(last.finished.active,1)
 assert.equal(last.stopped.stereo+last.stopped.spatial+last.stopped.detunes+last.stopped.active,0)
 assert.equal(last.stopped.state,'closed')
 assert(last.restart.newContext && last.restart.state==='running')
 assert.deepEqual(errors,[])
} finally {
 await browser.close()
 await server.close()
}
