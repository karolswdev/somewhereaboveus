import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir='analysis/followup/audio/'
const server=await createServer({server:{host:'127.0.0.1',port:5293,hmr:false},appType:'custom',logLevel:'error',plugins:[
  {name:'Audio test',configureServer(server){
    server.middlewares.use('/test',(_,res)=>{res.setHeader('content-type','text/html');res.end('<title>Room tone</title>')})
  }}]})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(server.resolvedUrls.local[0]+'test')
 const result=await page.evaluate(async()=>{
    // Hold the random sequence fixed so successive runs are comparable.
    let seed=192312
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const {Soundtrack}=await import('/src/audio/index.ts')
    const sr=48000, seconds=15
    const c=new OfflineAudioContext(2,seconds*sr,sr)
    window.AudioContext=function(){return c}
    c.resume=async()=>{}
    const a=new Soundtrack()
    a.setLevels({master:1, music:0, ambience:1})
    a.setZone('mall',[{kind:'hum',x:0,y:0,z:-2,gain:1}])
    await a.start()
    clearInterval(a.timer)
    const buf=await c.startRendering()
    const samples=new Int16Array(seconds*sr)
    let peak=0
    for(const ch of [0,1]){
      const channel=buf.getChannelData(ch)
      for(let i=0;i<samples.length;i++){
        samples[i]+=Math.round(16383*channel[i])
        peak=Math.max(peak,Math.abs(channel[i]))
      }
    }
    const u=new Uint8Array(samples.buffer)
    let binary=''
    for(let i=0;i<u.length;i+=32000) binary+=String.fromCharCode(...u.slice(i,i+32000))
    return {peak,pcm:btoa(binary)}
 })
 assert.deepEqual(errors,[])
 assert(result.peak>0 && result.peak<1)
 console.log('Room tone peak',result.peak)
 await writeFile(dir+'room.pcm',Buffer.from(result.pcm,'base64'))
}finally{
 await browser.close()
 await server.close()
}
