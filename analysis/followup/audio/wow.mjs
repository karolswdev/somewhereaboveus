/** Tap the actual modulation bus at one sixteenth of its cents value. */
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5293,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.goto(server.resolvedUrls.local[0]+'analysis/followup/audio/room.mjs')
 const result=await page.evaluate(async()=>{
    const {Synth}=await import('/src/audio/synth.ts')
    const sr=48000, seconds=9
    const c=new OfflineAudioContext(1,seconds*sr,sr)
    const s=new Synth(c)
    const attenuation=c.createGain()
    attenuation.gain.value=1/16
    s.tape.connect(attenuation).connect(c.destination)
    const buffer=await c.startRendering()
    const samples=buffer.getChannelData(0)
    let err=0,maxChange=0,maxValue=0
    for(let i=1;i<samples.length;i++){
      const t=i/sr*2*Math.PI
      const expected=6*Math.sin(.72*t)+2.8*Math.sin(1.83*t)+2*Math.sin(5.78*t)
      const cents=samples[i]*16
      err+=(cents-expected)**2
      maxChange=Math.max(maxChange,Math.abs(cents-samples[i-1]*16))
      maxValue=Math.max(maxValue,Math.abs(cents))
    }
    return {duration:seconds,sampleRate:sr,maxCents:maxValue,maxCentsPerSample:maxChange,rmsDeviationFromIdealCents:Math.sqrt(err/samples.length)}
 })
 console.log(result)
 assert(result.rmsDeviationFromIdealCents<.03 && result.maxCentsPerSample<.004)
 await writeFile('analysis/followup/audio/wow.json',JSON.stringify(result,null,2))
}finally{
 await browser.close()
 await server.close()
}
