// From project root, node analysis/followup5/sound.mjs. A silent worklet
// listens to the isolated score, master and effect taps, never the microphone.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {inspect} from './browser.mjs'

await inspect('sound',5433,async({root,base,page,log,check})=>{
  const p=await page(960,540)
  await p.goto(base+'?scene=organ&audit')
  await p.waitForFunction(()=>window.audit)
  await p.click('#enter')
  await p.waitForFunction(()=>audit.audio.ctx?.state==='running')
  const wait=ms=>p.waitForTimeout(ms)
  const key=name=>p.keyboard.press(name)
  const time=()=>p.evaluate(()=>audit.audio.ctx.currentTime)
  const place=(x,z)=>p.evaluate(({x,z})=>{
    const e=audit.engine
    e.camera.position.set(x,e.world.floor(x,z)+1.67,z)
    e.align()
  },{x,z})
  const move=async(k,ms)=>{
    await p.keyboard.down(k);await wait(ms);await p.keyboard.up(k)
  }
  await p.evaluate(async()=>{
    const a=audit.audio,c=a.ctx
    const code=`class Measure extends AudioWorkletProcessor{
      constructor(){
        super()
        this.n=this.peak=this.zero=this.longest=this.master=this.bad=0
        this.buffers=Array.from({length:4},()=>new Float32Array(sampleRate/10))
      }
      process(inputs){
        const [m,master,voice,answer,air]=inputs
        for(let i=0;i<128;i++){
          const amp=Math.max(Math.abs(m[0]?.[i]??0),Math.abs(m[1]?.[i]??0))
          const b=Math.max(Math.abs(master[0]?.[i]??0),Math.abs(master[1]?.[i]??0))
          this.peak=Math.max(this.peak,amp);this.master=Math.max(this.master,b)
          this.zero=amp<1e-8?this.zero+1:0;this.longest=Math.max(this.longest,this.zero)
          const [V,A,L,R]=this.buffers
          const j=this.n
          V[j]=(voice[0]?.[i]??0)+(voice[1]?.[i]??0)
          A[j]=(answer[0]?.[i]??0)+(answer[1]?.[i]??0)
          L[j]=air[0]?.[i]??0;R[j]=air[1]?.[i]??0
          if(!Number.isFinite(amp+b+V[j]+A[j]+L[j]+R[j]))this.bad++
          if(++this.n===V.length){
            this.port.postMessage({t:(currentFrame+i+1)/sampleRate,peak:this.peak,maxZero:this.longest,master:this.master,bad:this.bad,fx:this.buffers})
            this.n=this.peak=this.longest=this.master=this.bad=0
          }
        }
        return true
      }
    };registerProcessor('measure',Measure)`
    const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
    await c.audioWorklet.addModule(url)
    URL.revokeObjectURL(url)
    const meter=window.meter=new AudioWorkletNode(c,'measure',{numberOfInputs:5})
    window.windows=[];window.errors=[];window.events=[]
    meter.port.onmessage=e=>windows.push(e.data)
    meter.onprocessorerror=()=>errors.push('worklet failure')
    c.onstatechange=()=>errors.push('context '+c.state)
    a.music.connect(meter,0,0);a.master.connect(meter,0,1)
    a.score.halo.connect(meter,0,4)
    meter.connect(c.destination)
    const resonate=a.synth.resonate.bind(a.synth)
    a.synth.resonate=(out,chord,v,reply)=>{
      out.connect(meter,0,reply?3:2)
      events.push({t:c.currentTime,mode:a.activeMovement,zone:a.zone,chord,reply})
      return resonate(out,chord,v,reply)
    }
    window.measure=(source,start,end,hz)=>{
      const x=[]
      let energy=0,peak=0,onset=null
      for(const row of windows){
        if(row.t<start||row.t-.1>end)continue
        const data=row.fx[source]
        for(let i=0;i<data.length;i++){
          const t=row.t-.1+i/c.sampleRate
          if(t<start||t>end)continue
          const val=data[i]
          if(hz)x.push(val)
          energy+=val*val
          peak=Math.max(peak,Math.abs(val))
          if(onset===null&&Math.abs(val)>.0001)onset=t
        }
      }
      const result={peak,rms:Math.sqrt(energy/((end-start)*c.sampleRate)),onset}
      if(hz){
        let max=-1
        for(let ct=-48;ct<=48;ct++){
          const f=hz*2**(ct/1200)
          const coeff=2*Math.cos(2*Math.PI*f/c.sampleRate)
          let a=0,b=0
          for(const v of x){const z=v+coeff*a-b;b=a;a=z}
          const power=a*a+b*b-a*b*coeff
          if(power>max){max=power;result.measuredHz=f;result.cents=ct}
        }
      }
      return result
    }
    window.snapshot=()=>{
      const s=a.score, r=a.room, w=audit.engine.world, t=windows.at(-1).t
      const attenuation=new Float32Array(2)
      a.veil.getFrequencyResponse(new Float32Array([240,4200]),attenuation,new Float32Array(2))
      return {time:c.currentTime,zone:a.zone,altitude:w.altitude,step:r.foot,scale:w.timeScale,
        hall:s.space.gain.value,cutoff:s.air.frequency.value,halo:s.halo.gain.value,
        pads:s.pads.gain.value,choir:w.rides.choir,cocoon:w.rides.cocoon,wind:r.wind?.gain.value,
        veil:a.veil.frequency.value,response:Array.from(attenuation),
        L:measure(2,t-.42,t).rms,R:measure(3,t-.42,t).rms}
    }
  })
  const sample=async(name,ms=0)=>{
    await wait(ms)
    const snap=await p.evaluate(()=>snapshot())
    log[name]=snap
    console.log(name,JSON.stringify(snap))
    return snap
  }
  log.journey=[]
  const travel=async(id,step)=>{
    const start=await time()
    if(step)await key(step)
    else await p.evaluate(id=>audit.travel(id),id)
    await p.waitForFunction(id=>!audit.target&&audit.audio.zone===id,id)
    log.journey.push({id,start,end:await time(),step})
  }
  await place(0,6)
  await wait(1000)
  log.tones=[]
  // Reset the measurement interval when the previous chord becomes inaudible.
  for(const [mode,rootNote,offset] of [['I',50,17],['II',54,-31],['III',50,55]]){
    await key('f')
    await p.click('#movement [data-movement="'+mode+'"]')
    await key('Escape')
    await p.waitForFunction(mode=>audit.audio.activeMovement===mode,mode)
    const expected=440*2**((rootNote-69+offset/100)/12)
    await key('e')
    await wait(1250)
    const result=await p.evaluate(f=>{
      const event=events.filter(e=>!e.reply).at(-1)
      const t=event.t
      const voice=measure(0,t,t+.65,f*2)
      const echo=measure(1,t+.45,t+1.05,f*2**(7/12)*2)
      const delay=echo.onset-voice.onset
      return {event,voice,echo,delay,expected:f}
    },expected)
    console.log(mode,result)
    log.tones.push(result)
    check(mode+' chime and reply match movement tuning',result.event.mode===mode&&
      Math.abs(result.event.chord[0]-expected)<.001&&Math.abs(result.voice.cents)<=15&&Math.abs(result.echo.cents)<=15)
    check(mode+' monolith audio returns after 450 ms',Math.abs(result.delay-.45)<.014)
    await wait(4200)
  }
  await key('f')
  await p.click('#movement [data-movement="Auto"]')
  await key('Escape')
  const normal=await sample('normal')
  await key('t')
  const slow=await sample('slow',1750)
  check('Dream time softens the score and increases its hall return',slow.hall>normal.hall+.15 && slow.cutoff<normal.cutoff*.81)
  await travel('cathedral',']')
  await travel('ritual',']')
  await key('t')
  await sample('restored',1850)
  await travel('mall')
  await place(0,14)
  await move('w',780)
  const ground=await sample('ground',800)
  await key('l');await move('Space',2900)
  const floating=await sample('floating',750)
  await move('w',740)
  const glide=await sample('glide',370)
  check('Altitude brings up both shimmer channels and the hall',floating.altitude>3.5&&floating.L>.0005&&floating.R>.0005&&floating.hall>ground.hall+.04)
  check('Footsteps stop while gliding',ground.step>0&&glide.step===floating.step)
  await key('l')
  await p.waitForFunction(()=>audit.engine.world.altitude===0)
  await place(0,12)
  await sample('landed',1600)
  await place(3.1,8)
  const disc=await sample('disc',1700)
  check('The Skymall floor light swells the choir',disc.choir>.8&&disc.pads>ground.pads*1.14&&disc.L>.0005&&disc.R>.0005)
  await travel('gallery')
  await place(5.35,-6.1)
  await sample('inFront',730)
  await place(5.35,-8.65)
  const behind=await sample('behind',1440)
  check('The curtain preserves the lows and muffles the highs',behind.cocoon>.75&&behind.response[0]>.9&&behind.response[1]<.2)
  await place(5.35,-6)
  const dry=await sample('outside',1180)
  check('Full treble returns when emerging',dry.response[1]>.93)
  await travel('park')
  await place(-11,3.45)
  await p.evaluate(()=>audit.audio.room.wind.connect(meter,0,4))
  await key('e')
  await p.waitForFunction(()=>audit.engine.world.rides.onCoaster)
  const wind=await sample('coaster',2510)
  await key('e')
  await p.waitForFunction(()=>!audit.engine.world.rides.onCoaster)
  const quiet=await sample('dismounted',1830)
  check('Stereo wind rises and falls with the coaster',wind.wind>.1&&wind.L>.0001&&wind.R>.0001&&quiet.wind<.01)
  await travel('valley')
  await key('t')
  await travel('pyramids');await travel('temple');await travel('mall')
  await key('t');await wait(1900)
  const data=await p.evaluate(()=>({events,errors,rows:windows.map(({fx,...row})=>row),rate:audit.audio.ctx.sampleRate,gl:audit.engine.renderer.getContext().getError()}))
  fs.writeFileSync(root+'continuity.csv','audioTime,musicPeak,consecutiveZeroSamples,masterPeak,invalid\n'+data.rows.map(r=>[r.t,r.peak,r.maxZero,r.master,r.bad].join(',')).join('\n'))
  const rows=data.rows.filter(r=>r.t>.35)
  log.stream={rate:data.rate,windows:rows.length,lowestPeak:Math.min(...rows.map(r=>r.peak)),maxMaster:Math.max(...rows.map(r=>r.master)),maxSilence:Math.max(...rows.map(r=>r.maxZero)),events:data.events,errors:data.errors,gl:data.gl}
  for(const crossing of log.journey){
    const during=rows.filter(r=>r.t>=crossing.start&&r.t<=crossing.end+.3)
    crossing.minPeak=Math.min(...during.map(r=>r.peak))
    check('Unbroken music during transition to '+crossing.id,during.length>=5&&crossing.minPeak>.001)
  }
  check('No invalid or silent music frames after startup',rows.length>300&&log.stream.maxSilence===0&&rows.every(r=>!r.bad&&r.peak>0))
  check('Stable audio context, master below full scale, no WebGL errors',!data.errors.length&&!data.gl&&log.stream.maxMaster<1)
  const blocks=await p.evaluate(()=>windows.map(({fx})=>{
    const [call,echo,left,right]=fx
    const pcm=new Int16Array(call.length*2)
    for(let i=0;i<call.length;i++){
      const tone=.9*(call[i]+echo[i])
      pcm[2*i]=Math.round(32767*(tone+left[i]))
      pcm[2*i+1]=Math.round(32767*(tone+right[i]))
    }
    return btoa(String.fromCharCode(...new Uint8Array(pcm.buffer)))
  }))
  execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar',String(data.rate),'-ac','2','-i','-','-b:a','160k',root+'isolated.mp3'],{input:Buffer.concat(blocks.map(b=>Buffer.from(b,'base64')))})
})
