// Stream S: play a room of the story, press pulses at fixed times, and take away every stem losslessly plus the picture.
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
export const root=process.env.SKY_URL||'http://localhost:6113'
export async function open({width=1280,height=720}={}){
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
  const page=await (await browser.newContext({viewport:{width,height}})).newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:90000})
  return {browser,page,errors}
}
export const ticket=(page,at,known=['pulse','rise','slow','cord','turn','strip','ride','notes','met','yes','no'],leaks=[])=>page.evaluate(([at,known,leaks])=>{const s=audit.story
  Object.assign(s.data,{at,stage:9,known,answers:{},leaks,met:[],recalls:[],ending:undefined});s.save()},[at,known,leaks])
/** Stems: master (as heard, before the volume), tape (the story's dry channel), bed (room, score and the base resonance after the dip). */
export async function tap(page){
  await page.evaluate(async()=>{
    const a=audit.audio,c=a.ctx,src=`registerProcessor('tap',class extends AudioWorkletProcessor{process(i){const x=i[0];if(x.length)this.port.postMessage([currentFrame,x.map(y=>y.slice())]);return true}})`
    await c.audioWorklet.addModule(URL.createObjectURL(new Blob([src],{type:'text/javascript'})))
    const sil=c.createGain();sil.gain.value=0;sil.connect(c.destination)
    window.__st={};window.__rec=false
    for(const [n,node] of [['master',a.master],['tape',a.recording],['bed',a.bed]]){
      const w=new AudioWorkletNode(c,'tap',{channelCount:2,channelCountMode:'explicit'}),l=__st[n]=[]
      w.port.onmessage=e=>{if(__rec)l.push(e.data)};node.connect(w).connect(sil)
    }
  })
}
export async function stems(page,dir,name){
  const got=await page.evaluate(()=>{__rec=false;const c=audit.audio.ctx,out={rate:c.sampleRate,t0:__t0,ctx0:__c0}
    const first=Math.max(...Object.values(__st).map(l=>l[0][0]))
    for(const [n,l] of Object.entries(__st)){const k=l.filter(x=>x[0]>=first),N=k.length*128,f=new Float32Array(N*2)
      k.forEach(([,x],i)=>{for(let j=0;j<128;j++){f[2*(i*128+j)]=x[0][j];f[2*(i*128+j)+1]=(x[1]||x[0])[j]}})
      const b=new Uint8Array(f.buffer);let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));out[n]=btoa(s);l.length=0}
    out.first=first/c.sampleRate;return out})
  for(const n of ['master','tape','bed'])writeFileSync(`${dir}/${name}.${n}.f32`,Buffer.from(got[n],'base64'))
  return {rate:got.rate,first:got.first,t0:got.t0,ctx0:got.ctx0}
}
export async function go(page,id){
  await page.evaluate(id=>audit.travel(id),id)
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,id,{timeout:90000})
}
export async function cast(page){
  const cdp=await page.context().newCDPSession(page),frames=[]
  cdp.on('Page.screencastFrame',f=>{frames.push({t:f.metadata.timestamp*1000,data:f.data});cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})})
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:82,maxWidth:1280,maxHeight:720,everyNthFrame:1})
  return {frames,stop:async()=>{await cdp.send('Page.stopScreencast');await cdp.detach()}}
}
