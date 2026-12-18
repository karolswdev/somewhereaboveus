// From repository root. This pass uses real Chrome wall time, actual UI and
// an independent worklet input for each bus. The score tap excludes foley.
import {inspect} from './browser.mjs'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
await inspect('sound',5586,async({root,page,check,base,log})=>{
  const p=await page(960,540)
  await p.goto(base+'?scene=mall&audit')
  await p.waitForFunction(()=>window.audit)
  await p.click('#enter')
  await p.waitForFunction(()=>audit.audio.ctx?.state==='running')
  const wait=ms=>p.waitForTimeout(ms)
  const press=k=>p.keyboard.press(k)
  const now=()=>p.evaluate(()=>audit.audio.ctx.currentTime)
  await p.evaluate(async()=>{
    const audio=audit.audio,c=audio.ctx,score=audio.score,engine=audit.engine
    const code=`class Measure extends AudioWorkletProcessor{
      constructor(){
        super()
        this.i=this.zero=this.longest=this.bad=this.peak=this.master=0
        this.sums=[0,0,0,0,0]
        this.buffers=Array.from({length:6},()=>new Float32Array(sampleRate/10))
      }
      process(inputs){
        const [music,ascent,bed,motion,response,master]=inputs
        const [L,R,l,r,x,y]=this.buffers
        for(let i=0;i<128;i++){
          L[this.i]=music[0]?.[i]??0;R[this.i]=music[1]?.[i]??0
          l[this.i]=(bed[0]?.[i]??0)+(motion[0]?.[i]??0)
          r[this.i]=(bed[1]?.[i]??0)+(motion[1]?.[i]??0)
          x[this.i]=response[0]?.[i]??0;y[this.i]=response[1]?.[i]??0
          const v=Math.max(Math.abs(L[this.i]),Math.abs(R[this.i]))
          this.peak=Math.max(this.peak,v)
          this.master=Math.max(this.master,Math.abs(master[0]?.[i]??0),Math.abs(master[1]?.[i]??0))
          this.zero=v<1e-8?this.zero+1:0
          this.longest=Math.max(this.longest,this.zero)
          for(let index=0;index<5;index++){
            const l=inputs[index][0]?.[i]??0,r=inputs[index][1]?.[i]??0
            this.sums[index]+=(l*l+r*r)/2
            if(!Number.isFinite(l+r+this.master))this.bad++
          }
          if(++this.i===L.length){
            const [rms,swelling,background,action,reply]=this.sums.map(x=>Math.sqrt(x/this.i))
            this.port.postMessage({t:(currentFrame+i+1)/sampleRate,peak:this.peak,maxZero:this.longest,master:this.master,bad:this.bad,fx:this.buffers,rms,swelling,background,action,reply})
            this.i=this.longest=this.bad=this.peak=this.master=0
            this.sums.fill(0)
          }
        }
        return true
      }
    };registerProcessor('measure',Measure)`
    const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
    await c.audioWorklet.addModule(url)
    URL.revokeObjectURL(url)
    const meter=new AudioWorkletNode(c,'measure',{numberOfInputs:6})
    window.windows=[];window.errors=[];window.events=[]
    meter.port.onmessage=e=>windows.push(e.data)
    meter.onprocessorerror=()=>errors.push('worklet failure')
    c.onstatechange=()=>errors.push('context '+c.state)
    audio.music.connect(meter,0,0);score.ascent.connect(meter,0,1);audio.master.connect(meter,0,5)
    meter.connect(c.destination)
    let last
    window.bindRoom=()=>{
      if(last===audio.room.sky)return
      if(last)for(const tap of [last.bed,last.motion,last.response])tap.disconnect(meter)
      last=audio.room.sky
      if(last)[last.bed,last.motion,last.response].forEach((tap,i)=>tap.connect(meter,0,2+i))
    }
    const snapshot=()=>{
      bindRoom()
      const sky=audio.room.sky,r=engine.world.rides
      return { t:c.currentTime,zone:audio.zone,selection:audio.movement,mode:audio.activeMovement,
        tonic:score.pitch(0),arc:engine.arc.active,elapsed:engine.arc.elapsed,
        weight:engine.world.ascendancy,scale:engine.world.timeScale,swelling:score.ascent.gain.value,
        progress:r.progress,onRide:r.active,velocity:r.chute?.speed??0,
        pitch:sky?.vents[0]?.whistle.frequency.value??0,surface:sky?.vents[0]?.surface.frequency.value??0,
        rush:sky?.motion.gain.value??0,jets:sky?.jets[0]?.water.gain.value??0 }
    }
    window.watch=setInterval(()=>events.push(snapshot()),80)
    window.pack=(start,end,pair,scale)=>windows.filter(w=>w.t>=start&&w.t<end).map(({fx})=>{
      const left=fx[pair],right=fx[pair+1]
      const pcm=new Int16Array(left.length*2)
      const sample=x=>Math.round(Math.max(-1,Math.min(1,x*scale))*32767)
      for(let i=0;i<left.length;i++){pcm[2*i]=sample(left[i]+(pair===2?fx[4][i]:0));pcm[2*i+1]=sample(right[i]+(pair===2?fx[5][i]:0))}
      return btoa(String.fromCharCode(...new Uint8Array(pcm.buffer)))
    })
  })
  log.crossings=[]
  const select=async(mode)=>{
    await press('f')
    const start=await now()
    await p.click('#movement [data-movement="'+mode+'"]')
    await press('Escape')
    await p.waitForFunction(mode=>audit.audio.movement===mode&&(mode==='Auto'||audit.audio.activeMovement===mode),mode)
    const state=await p.evaluate(()=>({mode:audit.audio.activeMovement,
      saved:JSON.parse(localStorage['skymall.deck.v1']).movement,end:audit.audio.ctx.currentTime}))
    log.crossings.push({name:'selector '+mode,start,...state})
    check('Deck selection '+mode+' saved and active at '+start.toFixed(2),state.saved===mode&&state.end-start<1.6)
    await wait(840)
  }
  const travel=async id=>{
    const start=await now()
    await p.evaluate(id=>audit.travel(id),id)
    await p.waitForFunction(id=>!audit.target&&audit.audio.zone===id,id)
    log.crossings.push({name:'portal to '+id,start,end:await now()})
    await wait(500)
  }
  const place=(x,z)=>p.evaluate(({x,z})=>{
    const e=audit.engine
    e.camera.position.set(x,e.world.floor(x,z)+1.67,z)
    e.camera.rotation.set(0,0,0)
    e.align()
  },{x,z})
  await wait(1400)
  for(const name of ['I','II','III','IV','V','VI'])await select(name)
  await travel('spires')
  await wait(1370)
  log.waterfalls=await p.evaluate(()=>audit.audio.emitters.filter(e=>e.kind==='falls'))
  await p.keyboard.down('w')
  await p.waitForFunction(()=>audit.engine.world.rides.chute?.crest)
  await p.keyboard.up('w')
  const ride=await now()
  await press('e')
  await p.waitForFunction(()=>audit.engine.world.rides.active)
  await p.waitForFunction(()=>!audit.engine.world.rides.active,null,{timeout:35000})
  const landed=await now()
  console.log('Chute',ride,landed)
  log.crossings.push({name:'Vertigo Sky-Chute',start:ride,end:landed})
  await wait(2100)
  await travel('masks')
  const far=await now()
  await wait(1200)
  await place(0,7.44)
  const near=await now()
  await wait(2900)
  await press('e')
  const bell=await p.evaluate(()=>audit.audio.room.sky.reply)
  console.log('Fountain',near,bell)
  await wait(2810)
  log.notes=await p.evaluate(start=>{
    const c=audit.audio.ctx
    const voices=[50,53,57,60,62].map(note=>440*2**((note-69+.43)/12)*4)
    return voices.map((target,index)=>{
      const t0=start+index*.19625, samples=[]
      let energyL=0,energyR=0
      for(const row of windows){
        if(row.t<t0||row.t>t0+.3)continue
        const L=row.fx[4],R=row.fx[5]
        for(let i=0;i<L.length;i++){
          const t=row.t-.1+i/c.sampleRate
          if(t<t0+.012||t>t0+.185)continue
          samples.push(L[i]+R[i])
          energyL+=L[i]**2;energyR+=R[i]**2
        }
      }
      let top=0, measured=0, cents=null
      for(let offset=-48;offset<=48;offset++){
        const hz=target*2**(offset/1200)
        const coeff=2*Math.cos(2*Math.PI*hz/c.sampleRate)
        let x=0,y=0
        for(const v of samples){const z=v+coeff*x-y;y=x;x=z}
        const power=x*x+y*y-x*y*coeff
        if(power>top){top=power;measured=hz;cents=offset}
      }
      return {t0,target,measured,cents,left:Math.sqrt(energyL/samples.length),right:Math.sqrt(energyR/samples.length)}
    })
  },bell)
  console.log('Pitch offsets',log.notes.map(n=>n.cents))
  await travel('apex')
  await place(7.6,4)
  await wait(1800)
  const pod=await now()
  await press('e')
  await wait(2400)
  await place(0,-29.5)
  await wait(600)
  const start=await now()
  await press('e')
  await p.waitForFunction(()=>audit.engine.arc.active)
  await p.waitForFunction(()=>!audit.engine.arc.active,null,{timeout:22000})
  const end=await now()
  log.crossings.push({name:'A-Frame to Disc Ascendancy',start,end})
  await wait(1450)
  await select('Auto')
  await p.waitForFunction(()=>audit.audio.activeMovement==='I',null,{timeout:60000})
  await wait(1500)
  const data=await p.evaluate(()=>{
    clearInterval(watch)
    return {events,errors,rows:windows.map(({fx,...row})=>row),rate:audit.audio.ctx.sampleRate,gl:audit.engine.renderer.getContext().getError()}
  })
  const csv=(name,rows)=>fs.writeFileSync(root+name+'.csv',Object.keys(rows[0]).join(',')+'\n'+rows.map(row=>Object.values(row).join(',')).join('\n'))
  csv('continuity',data.rows)
  csv('controls',data.events)
  const rows=data.rows.filter(r=>r.t>.35)
  const range=(source,from,to)=>source.filter(r=>r.t>=from&&r.t<to)
  const maximum=(source,attr)=>Math.max(...source.map(r=>r[attr]))
  const minimum=(source,attr)=>Math.min(...source.map(r=>r[attr]))
  const rms=(from,to,attr)=>{
    const a=range(rows,from,to)
    return Math.sqrt(a.reduce((sum,r)=>sum+r[attr]**2,0)/a.length)
  }
  log.stream={rate:data.rate,windows:rows.length,lowestPeak:minimum(rows,'peak'),maxMaster:maximum(rows,'master'),maxSilence:maximum(rows,'maxZero'),errors:data.errors,gl:data.gl}
  const controls=range(data.events,ride+.25,landed-.25)
  log.ride={duration:landed-ride,windAndFalls:rms(ride-1,ride,'background'),earlyRush:rms(ride,ride+2,'action'),
    fastRush:rms(ride+7,ride+13,'action'),after:rms(landed+1,landed+2,'action'),
    landing:rms(landed,landed+1,'reply'),lowHz:minimum(controls,'pitch'),highHz:maximum(controls,'pitch'),
    surfaceLowHz:minimum(controls,'surface'),surfaceHighHz:maximum(controls,'surface')}
  log.fountain={distant:rms(far,near,'action'),near:rms(near+1,bell,'action'),approachNotes:rms(near,near+1.6,'reply'),
    jetsOnE:rms(bell,bell+.91,'action'),notesOnE:rms(bell,bell+1.34,'reply')}
  const arc=range(data.events,start,end)
  const arrival=arc.find(e=>e.zone==='disc')
  log.apex={hum:rms(pod-1,pod,'background'),passive:rms(pod-1.6,pod,'reply'),burst:rms(pod,pod+1.32,'reply'),
    handoff:arrival,lowestSwell:minimum(range(rows,arrival.t-.52,arrival.t+.52),'swelling')}
  console.log(log.stream,log.ride,log.fountain,log.apex)
  const save=async(name,from,to,pair,scale)=>{
    const chunks=[]
    for(let i=from;i<to;i+=8){
      const blocks=await p.evaluate(args=>pack(...args),[i,Math.min(i+8,to),pair,scale])
      for(const block of blocks)chunks.push(Buffer.from(block,'base64'))
    }
    execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar',String(data.rate),'-ac','2','-i','-','-b:a','160k',root+name+'.mp3'],{input:Buffer.concat(chunks)})
  }
  await save('chute',ride-1.75,landed+1.85,2,2.1)
  await save('fountain',far,bell+2.6,2,2.1)
  await save('chimes',bell-.05,bell+2.35,4,3)
  await save('penthouse',pod-1.7,pod+2.3,2,3)
  await save('live-score',0,rows.at(-1).t,0,.81)
  for(const crossing of log.crossings){
    const during=range(rows,crossing.start-.1,crossing.end+.42)
    crossing.minPeak=minimum(during,'peak')
    check('Unbroken music during '+crossing.name,during.length>=4&&crossing.minPeak>.0005)
  }
  const r=log.ride,f=log.fountain,a=log.apex
  check('Music remains in VI through the ride and ascent',controls.every(e=>e.mode==='VI')&&arc.every(e=>e.mode==='VI'))
  check('Wind and both facade falls active',log.waterfalls.length>=2&&r.windAndFalls>.002)
  check('Chute, pitch lift, braking and landing',r.duration>16&&r.duration<22&&r.fastRush>2*r.earlyRush&&r.highHz>2*r.lowHz&&r.surfaceHighHz>1.8*r.surfaceLowHz&&r.after<.0001&&r.landing>.01)
  check('Approach swells the jets and sings, E lifts jets again',f.near>2*f.distant&&f.approachNotes>.001&&f.jetsOnE>1.1*f.near&&f.notesOnE>.003)
  check('Five tuned mask replies within 16 cents of VI',log.notes.every(n=>n.cents!==null&&Math.abs(n.cents)<=16&&Math.max(n.left,n.right)>.001))
  check('Mask replies cross the listener',log.notes[0].left>log.notes[0].right&&log.notes[4].right>log.notes[4].left)
  check('Apex city hum and spark burst',a.hum>.0001&&a.burst>1.4*a.passive&&a.burst>.001)
  check('A-Frame to Disc with uninterrupted choral swell',arrival.weight>.94&&a.lowestSwell>.01)
  check('No invalid or silent music frames after startup',rows.length>500&&log.stream.maxSilence===0&&rows.every(r=>!r.bad&&r.peak>0))
  check('Stable audio context, master below full scale, no WebGL errors',!data.errors.length&&!data.gl&&log.stream.maxMaster<1)
})
