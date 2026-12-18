// Run with node analysis/followup4/sound.mjs. The worklet observes the music,
// master and isolated sound sources on silent taps, never the microphone.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {chromium} from 'playwright'
const dir='analysis/followup4/sound/'
fs.mkdirSync(dir,{recursive:true})
const report={errors:[],selectors:[],organ:[],effects:{},distances:[],crossings:[]}
const save=()=>fs.writeFileSync(dir+'checks.json',JSON.stringify(report,null,2))
const server=await createServer({server:{port:5402,strictPort:true,host:'127.0.0.1',hmr:false,watch:null},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
const p=await browser.newPage({viewport:{width:960,height:600}})
p.on('pageerror',e=>{report.errors.push(e.message);console.error(e.message)})
p.on('console',m=>{if(['warning','error'].includes(m.type()))report.errors.push(m.text())})
const delay=t=>p.waitForTimeout(t)
const time=()=>p.evaluate(()=>audit.audio.ctx.currentTime)
const travel=async id=>{
  const before=await time()
  await p.evaluate(id=>audit.travel(id),id)
  await p.waitForFunction(id=>audit.audio.zone===id&&!audit.target,id)
  const after=await time()
  report.crossings.push({id,before,after})
}
try{
 await p.goto(server.resolvedUrls.local[0]+'?audit&scene=organ')
 await p.waitForFunction(()=>window.audit)
 await p.click('#enter')
 await p.waitForFunction(()=>audit.audio.ctx?.state==='running')
 await p.evaluate(async()=>{
  const a=audit.audio,c=a.ctx
  const code=`class Measure extends AudioWorkletProcessor{
    constructor(){super();this.n=this.peak=this.zero=this.longest=this.master=this.bad=0;this.capture=new Float32Array(sampleRate/10)}
    process(inputs){
      const [m,master,aux]=inputs
      for(let j=0;j<128;j++){
        const amp=Math.max(Math.abs(m[0]?.[j]??0),Math.abs(m[1]?.[j]??0))
        const b=Math.max(Math.abs(master[0]?.[j]??0),Math.abs(master[1]?.[j]??0))
        this.peak=Math.max(this.peak,amp);this.master=Math.max(this.master,b)
        this.zero=amp<1e-8?this.zero+1:0;this.longest=Math.max(this.longest,this.zero)
        const effect=(aux[0]?.[j]??0)+(aux[1]?.[j]??0)
        if(!Number.isFinite(amp+b+effect))this.bad++
        this.capture[this.n++]=effect
        if(this.n===this.capture.length){
          this.port.postMessage({t:(currentFrame+j+1)/sampleRate,peak:this.peak,maxZero:this.longest,master:this.master,bad:this.bad,fx:this.capture})
          this.n=this.peak=this.longest=this.master=this.bad=0
        }
      }
      return true
    }
  };registerProcessor('measure',Measure)`
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
  await c.audioWorklet.addModule(url)
  URL.revokeObjectURL(url)
  const m=window.meter=new AudioWorkletNode(c,'measure',{numberOfInputs:3})
  window.windows=[];window.errors=[];window.taps=[]
  m.port.onmessage=e=>windows.push(e.data)
  m.onprocessorerror=()=>errors.push('worklet error')
  c.onstatechange=()=>errors.push('context '+c.state)
  a.music.connect(m,0,0);a.master.connect(m,0,1);m.connect(c.destination)
  const aux=c.createGain();aux.connect(m,0,2)
  window.tap=node=>{node.connect(aux);taps.push(node)}
  window.clearTap=()=>{
    for(const n of taps)try{n.disconnect(aux)}catch{}
    taps.length=0
  }
  window.analyse=(start,end,freq)=>{
    let peak=0,sum=0,n=0,zeros=0
    const frames=[]
    for(const w of windows){
      if(w.t<start||w.t-.1>end)continue
      for(let i=0;i<w.fx.length;i++){
        const t=w.t-.1+i/c.sampleRate
        if(t<start||t>end)continue
        const x=w.fx[i]
        peak=Math.max(peak,Math.abs(x));sum+=x*x;n++
        if(freq)frames.push(x)
      }
    }
    const result={peak,rms:Math.sqrt(sum/n),samples:n}
    if(freq){
      let best=-1
      for(let cent=-40;cent<=40;cent++){
        const f=freq*2**(cent/1200)
        const coeff=2*Math.cos(2*Math.PI*f/c.sampleRate)
        let a=0,b=0
        for(const x of frames){const z=x+coeff*a-b;b=a;a=z}
        const power=a*a+b*b-a*b*coeff
        if(power>best){best=power;result.measuredHz=f;result.cents=cent}
      }
    }
    return result
  }
  const C=Object.getPrototypeOf(a.room)
  const pan=C.pan, play=a.play.bind(a), shutter=a.synth.shutter.bind(a.synth)
  let capture=false
  window.events=[]
  C.pan=function(pos,range){
    const node=pan.call(this,pos,range)
    if(capture)tap(node)
    if(range===3.2||range===3.4){
      this.machines??=[]
      this.machines.push(node)
    }
    return node
  }
  a.synth.shutter=(bus,volume)=>{
    const node=c.createGain()
    node.connect(bus);tap(node)
    shutter(node,volume)
  }
  a.play=(kind,pos,value)=>{
    const now=c.currentTime
    events.push({kind,value,t:now,zone:a.zone,mode:a.activeMovement})
    if(kind===window.isolate){
      clearTap();capture=true
      window.onset=now
    }
    try{return play(kind,pos,value)}finally{capture=false}
  }
  window.nearOrgan=()=>{
    const e=audit.engine
    e.camera.position.set(-5.4,1.67,10.05)
    e.camera.lookAt(-5.7,1.4,8)
    e.align()
  }
  nearOrgan()
 })
 await delay(1650)
 const choose=async mode=>{
  await p.keyboard.press('f')
  const before=await time()
  await p.click('#movement [data-movement="'+mode+'"]')
  await p.keyboard.press('Escape')
  await p.waitForFunction(mode=>audit.audio.movement===mode&&(mode==='Auto'||audit.audio.activeMovement===mode),mode,{timeout:3500})
  const after=await time()
  report.selectors.push({mode,before,after,latency:after-before})
  save()
 }
 for (const [mode,note,cents] of [['I',50,17],['II',54,-31],['III',50,55]]){
  await choose(mode)
  const expected=440*2**((note-69+cents/100)/12)
  await p.evaluate(()=>{nearOrgan();window.isolate='organ';window.onset=null})
  await delay(180)
  await p.keyboard.press('1')
  await p.waitForFunction(()=>window.onset!==null,null,{timeout:3000})
  await delay(860)
  const observed=await p.evaluate(f=>analyse(onset+.07,onset+.64,f),expected)
  const pitches=await p.evaluate(()=>Array.from({length:8},(_,i)=>audit.audio.score.pitch(i)))
  report.organ.push({mode,expected,pitches,...observed})
  console.log(mode,observed)
  save()
  assert(observed.peak>.01&&Math.abs(observed.cents)<=15)
 }
 await choose('Auto')
 await p.evaluate(()=>{window.isolate='';clearTap()})
 await travel('valley')
 await p.evaluate(()=>{
  const a=audit.audio
  window.oldRoom=a.room
  window.preview=a.room.previews.find(p=>p.gate.target==='mall')
  tap(preview.level)
  window.released=0
  for(const src of oldRoom.sources)src.addEventListener('ended',()=>released++)
 })
 for (const d of [5.5,4.5,3.8,3,2,.8]){
  await p.evaluate(d=>{
    const g=preview.gate,e=audit.engine
    e.camera.position.set(g.x+Math.sin(g.yaw)*d,g.y+1.67,g.z+Math.cos(g.yaw)*d)
    e.align();e.yaw=g.yaw;e.pitch=0
  },d)
  await delay(730)
  const snapshot=await p.evaluate(()=>({target:preview.target,level:preview.level.gain.value,
    ...analyse(windows.at(-1).t-.35,windows.at(-1).t)}))
  report.distances.push({d,...snapshot});console.log('portal',d,snapshot)
  save()
 }
 const start=await time()
 await p.keyboard.down('w')
 await p.waitForFunction(()=>!!audit.target,null,{timeout:2500})
 await p.keyboard.up('w')
 await p.waitForFunction(()=>audit.audio.zone==='mall'&&!audit.target)
 report.crossings.push({id:'mall',physical:true,before:start,after:await time()})
 await delay(2510)
 report.disposal=await p.evaluate(()=>({retired:released,all:oldRoom.sources.length,old:oldRoom.bus.gain.value,
  new:audit.audio.room.bus.gain.value,bleed:preview.level.gain.value}))
 assert.equal(report.disposal.retired,report.disposal.all)
 assert(report.disposal.new>.98&&report.disposal.old<.001&&report.disposal.bleed<.001)
 assert(report.distances[0].rms===0 && report.distances[1].rms===0)
 assert(report.distances.slice(2).every((v,i)=>v.level>report.distances[i+1].level && v.rms>0))
 const isolate=async(name,setup,ms=650)=>{
   const t=await p.evaluate(setup)
   await delay(ms)
   const result=await p.evaluate(t=>analyse(t,windows.at(-1).t),t)
   console.log(name,result)
   report.effects[name]=result
   save()
   assert(result.peak>.00001)
 }
 await isolate('belt',()=>{
   clearTap();tap(audit.audio.room.machines[1]);audit.engine.camera.position.set(6.37,4.27,-20.5)
   return audit.audio.ctx.currentTime
 })
 await travel('ritual')
 await isolate('rumble',()=>{
   clearTap();tap(audit.audio.room.machines[0]);audit.engine.camera.position.set(0,1.67,3.6)
   return audit.audio.ctx.currentTime
 },1300)
 await travel('pool')
 await isolate('ride',()=>{
   clearTap();const r=audit.audio.room
   tap(r.slide)
   window.rideTimer=setInterval(()=>r.update(.01,5,audit.engine.camera.position,true,.92),9)
   return audit.audio.ctx.currentTime
 })
 await p.evaluate(()=>clearInterval(rideTimer))
 for(const [kind,id] of [['splash','pool'],['wade','pool'],['brush','wardrobe'],['rustle','wardrobe'],['bubble','bubbles'],['shutter','bubbles']]){
   if(await p.evaluate(()=>audit.audio.zone)!==id)await travel(id)
   await p.evaluate(k=>{clearTap();window.isolate=k;window.onset=null},kind)
   if(kind==='shutter')await p.keyboard.press('p')
   else await p.evaluate(k=>audit.audio.play(k,audit.engine.camera.position,.92),kind)
   await delay(740)
   const result=await p.evaluate(()=>analyse(onset,windows.at(-1).t))
   report.effects[kind]=result;console.log(kind,result);save()
   assert(result.peak>.0001)
 }
 for(const mode of ['II','I','III','II','Auto']){
   await choose(mode)
   await delay(830)
 }
 await delay(1400)
 const {rows,events,issues,rate,gl}=await p.evaluate(()=>({rows:windows.map(({fx,...row})=>row),events,issues:errors,rate:audit.audio.ctx.sampleRate,gl:audit.engine.renderer.getContext().getError()}))
 fs.writeFileSync(dir+'peaks.csv','time,musicPeak,consecutiveZeroSamples,masterPeak,invalid\n'+rows.map(r=>[r.t,r.peak,r.maxZero,r.master,r.bad].join(',')).join('\n'))
 const values=rows.slice(2)
 report.events=events
 report.errors.push(...issues)
 report.meter={rate,windows:values.length,minMusic:Math.min(...values.map(r=>r.peak)),maxMaster:Math.max(...values.map(r=>r.master)),maxZero:Math.max(...values.map(r=>r.maxZero)),invalid:values.reduce((s,r)=>s+r.bad,0),gl}
 for(const test of [...report.selectors,...report.crossings]){
   const around=values.filter(r=>r.t>=test.before-.4&&r.t<=test.after+.7)
   test.minPeak=Math.min(...around.map(r=>r.peak))
   assert(around.length&&test.minPeak>.00001)
 }
 console.log(report.meter)
 assert.deepEqual(report.errors,[])
 assert(report.meter.windows>180&&report.meter.maxZero===0&&report.meter.maxMaster<1&&report.meter.invalid===0&&gl===0)
 // Preserve isolated mono effects taps without system audio or microphone access.
 const blocks=await p.evaluate(()=>{
   const pieces=[]
   for(const {fx} of windows){
     const pcm=Int16Array.from(fx,x=>Math.round(x*32767))
     pieces.push(btoa(String.fromCharCode(...new Uint8Array(pcm.buffer))))
   }
   return pieces
 })
 execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar',String(rate),'-ac','1','-i','-','-b:a','112k',dir+'effects.mp3'],{
   input:Buffer.concat(blocks.map(b=>Buffer.from(b,'base64')))
 })
 await p.evaluate(()=>audit.audio.dispose())
 // Advance the actual Web Audio score through complete manual loops.
 // Timed suspension bounds the queue exactly as it is in live playback.
 report.loops=await p.evaluate(async()=>{
   const {Synth}=await import('/src/audio/synth.ts')
   const {Score}=await import('/src/audio/score.ts')
   const loops=[]
   for (const [mode,span] of [['I',256*.24525+1.8],['II',128*.315625],['III',448*.33542]]) {
     const sr=24000,duration=Math.ceil(span+3.5)
     const c=new OfflineAudioContext(2,duration*sr,sr)
     const synth=new Synth(c)
     const score=new Score(synth,c.destination,mode)
     const section=[]
     const fill=()=>{
       score.schedule(c.currentTime+3)
       section.push(score.activeMovement)
     }
     fill()
     for(let i=2;i<duration;i+=2)c.suspend(i).then(()=>{fill();return c.resume()})
     const b=await c.startRendering()
     const L=b.getChannelData(0),R=b.getChannelData(1)
     let minPeak=Infinity,maxSilence=0,run=0
     for(let k=0;k<50;k++){
       let peak=0
       const offset=Math.floor((span-2+k*.1)*sr)
       for(let i=offset;i<offset+sr/10;i++){
         const v=Math.max(Math.abs(L[i]),Math.abs(R[i]))
         run=v<1e-8?run+1:0;maxSilence=Math.max(maxSilence,run)
         peak=Math.max(peak,v)
       }
       minPeak=Math.min(minPeak,peak)
     }
     loops.push({mode,span,minPeak,maxSilence,sections:[...new Set(section)]})
   }
   return loops
 })
 console.log(report.loops)
 assert(report.loops.every(l=>l.sections.length===1&&l.sections[0]===l.mode&&l.maxSilence===0&&l.minPeak>.00001))
 assert.deepEqual(report.errors,[])
 report.passed=true
}finally{save();await browser.close();await server.close()}
