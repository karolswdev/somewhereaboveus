// From repository root. This pass uses real Chrome wall time, actual UI and
// an independent worklet input for each bus. The score tap excludes foley.
import {inspect} from './browser.mjs'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
await inspect('sound',5486,async({root,page,check,base,log})=>{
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
        this.sums=[0,0,0,0]
        this.buffers=Array.from({length:4},()=>new Float32Array(sampleRate/10))
      }
      process(inputs){
        const [music,ascent,aura,late,master]=inputs
        const [L,R,l,r]=this.buffers
        for(let i=0;i<128;i++){
          L[this.i]=music[0]?.[i]??0;R[this.i]=music[1]?.[i]??0
          l[this.i]=ascent[0]?.[i]??0;r[this.i]=ascent[1]?.[i]??0
          const v=Math.max(Math.abs(L[this.i]),Math.abs(R[this.i]))
          this.peak=Math.max(this.peak,v)
          this.master=Math.max(this.master,Math.abs(master[0]?.[i]??0),Math.abs(master[1]?.[i]??0))
          this.zero=v<1e-8?this.zero+1:0
          this.longest=Math.max(this.longest,this.zero)
          for(let index=0;index<4;index++){
            const l=inputs[index][0]?.[i]??0,r=inputs[index][1]?.[i]??0
            this.sums[index]+=(l*l+r*r)/2
            if(!Number.isFinite(l+r+this.master))this.bad++
          }
          if(++this.i===L.length){
            const [rms,swelling,aura,tail]=this.sums.map(x=>Math.sqrt(x/this.i))
            this.port.postMessage({t:(currentFrame+i+1)/sampleRate,peak:this.peak,maxZero:this.longest,master:this.master,bad:this.bad,fx:this.buffers,rms,swelling,aura,tail})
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
    const meter=new AudioWorkletNode(c,'measure',{numberOfInputs:5})
    window.windows=[];window.errors=[];window.events=[]
    meter.port.onmessage=e=>windows.push(e.data)
    meter.onprocessorerror=()=>errors.push('worklet failure')
    c.onstatechange=()=>errors.push('context '+c.state)
    const taps=[audio.music,score.ascent,score.aura,score.late.depth,audio.master]
    taps.forEach((tap,i)=>tap.connect(meter,0,i))
    meter.connect(c.destination)
    const snapshot=()=>({
      t:c.currentTime,zone:audio.zone,selection:audio.movement,mode:audio.activeMovement,
      tonic:score.pitch(0),arc:engine.arc.active,elapsed:engine.arc.elapsed,
      attunement:engine.world.attunement,weight:engine.world.ascendancy,
      scale:engine.world.timeScale,aura:score.aura.gain.value,swelling:score.ascent.gain.value,
      echo:score.late.depth.gain.value,feedback:score.late.feedback.gain.value,
      shimmer:score.shimmer.gain.value,hall:score.space.gain.value
    })
    window.watch=setInterval(()=>events.push(snapshot()),80)
    window.pack=(start,end,pair,scale)=>windows.filter(w=>w.t>=start&&w.t<end).map(({fx})=>{
      const left=fx[pair],right=fx[pair+1]
      const pcm=new Int16Array(left.length*2)
      const sample=x=>Math.round(Math.max(-1,Math.min(1,x*scale))*32767)
      for(let i=0;i<left.length;i++){pcm[2*i]=sample(left[i]);pcm[2*i+1]=sample(right[i])}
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
    await wait(1080)
  }
  const travel=async id=>{
    const start=await now()
    await p.evaluate(id=>audit.travel(id),id)
    await p.waitForFunction(id=>!audit.target&&audit.audio.zone===id,id)
    log.crossings.push({name:'portal to '+id,start,end:await now()})
    await wait(500)
  }
  await wait(1450)
  for(const name of ['I','II','III','IV','V','Auto'])await select(name)
  const slow=await now()
  await press('t')
  await travel('ritual')
  await travel('disc')
  await press('t')
  log.crossings.push({name:'Dream Time',start:slow,end:await now()})
  await press('l')
  await p.keyboard.down('Space')
  await p.waitForFunction(()=>audit.engine.camera.position.y>12.2)
  await p.keyboard.up('Space')
  const ascend=async(cancel,place='Disc')=>{
    const start=await now()
    await press('e')
    await p.waitForFunction(()=>audit.engine.arc.active)
    if(cancel){
      await p.waitForFunction(()=>audit.engine.arc.elapsed>3.1)
      await press('Escape')
    }
    await p.waitForFunction(()=>!audit.engine.arc.active,null,{timeout:22000})
    const row={name:cancel?'release on Escape':place+' Ascendancy',start,end:await now()}
    log.crossings.push(row)
    await wait(1700)
    return row
  }
  const arc=await ascend(false)
  const released=await ascend(true)
  await travel('sanctum')
  await travel('emerge')
  await p.evaluate(()=>{
    const e=audit.engine
    e.camera.position.set(0,e.world.floor(0,0)+1.67,0)
    e.align()
  })
  await wait(1800)
  const ceremony=await ascend(false,'Hall')
  await travel('mall')
  await wait(2900)
  for(const name of ['I','V'])await select(name)
  await wait(1100)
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
  log.stream={rate:data.rate,windows:rows.length,lowestPeak:minimum(rows,'peak'),maxMaster:maximum(rows,'master'),maxSilence:maximum(rows,'maxZero'),errors:data.errors,gl:data.gl}
  const before=range(rows,arc.start-.7,arc.start)
  const peak=range(rows,arc.start+4.8,arc.start+6.6)
  const after=range(rows,arc.end+1,arc.end+1.6)
  const canceled=range(rows,released.end+1.1,released.end+1.6)
  const arcEvents=range(data.events,arc.start,arc.end)
  log.arc={duration:arc.end-arc.start,pre:maximum(before,'swelling'),peak:maximum(peak,'swelling'),
    minimumDuringHandoff:minimum(peak,'swelling'),post:maximum(after,'swelling'),
    afterEscape:maximum(canceled,'swelling'),maximumWeight:maximum(arcEvents,'weight'),deepestTimeScale:minimum(arcEvents,'scale')}
  const hall=range(data.events,ceremony.start-.6,ceremony.start).at(-1)
  const arrival=range(data.events,ceremony.start,ceremony.end).find(e=>e.zone==='disc')
  const handoff=range(rows,arrival.t-.52,arrival.t+.52)
  log.hall={hall,arrival,minimumChoralRms:minimum(handoff,'swelling'),minimumScoreRms:minimum(handoff,'rms')}
  const opening=data.events.find(r=>r.t>=1)
  const settled=data.events.at(-1)
  log.growth={opening,settled,lateAura:maximum(rows.slice(-22),'aura'),lateTail:maximum(rows.slice(-22),'tail')}
  console.log(log.stream,log.arc,log.growth)
  const save=async(name,from,to,pair,scale)=>{
    const chunks=[]
    for(let i=from;i<to;i+=8){
      const blocks=await p.evaluate(args=>pack(...args),[i,Math.min(i+8,to),pair,scale])
      for(const block of blocks)chunks.push(Buffer.from(block,'base64'))
    }
    execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar',String(data.rate),'-ac','2','-i','-','-b:a','160k',root+name+'.mp3'],{input:Buffer.concat(chunks)})
  }
  await save('swell',arc.start-.25,arc.end+.85,2,1.3)
  await save('hall-to-disc',ceremony.start-2,ceremony.end+1.6,0,.81)
  await save('live-score',0,rows.at(-1).t,0,.81)
  for(const crossing of log.crossings){
    const during=range(rows,crossing.start-.1,crossing.end+.42)
    crossing.minPeak=minimum(during,'peak')
    check('Unbroken music during '+crossing.name,during.length>=4&&crossing.minPeak>.0005)
  }
  check('Music remains in V through the entire arc',arcEvents.every(e=>e.mode==='V')&&arcEvents.length>70)
  check('The swell rises, lasts through the handoff and releases',
    log.arc.pre<1e-5&&log.arc.minimumDuringHandoff>.01&&log.arc.post<.0005&&log.arc.deepestTimeScale<.48)
  check('Escape releases the choral voices',log.arc.afterEscape<.0005&&maximum(range(rows,released.start,released.end),'swelling')>.01)
  check('The Hall anticipates the choir before the ascent',hall.zone==='emerge'&&hall.aura>hall.attunement+.24)
  check('Continuous choral swell through the Hall to Disc handoff',arrival.weight>.94&&log.hall.minimumChoralRms>.01&&log.hall.minimumScoreRms>.01)
  check('Attunement raises the choir, harmonics and late reflection level in the same room',
    opening.zone===settled.zone&&settled.attunement>opening.attunement+.1&&settled.aura>opening.aura+.1&&
    settled.echo>opening.echo+.01&&settled.feedback>opening.feedback+.01&&settled.shimmer>opening.shimmer+.015&&
    log.growth.lateAura>.0001&&log.growth.lateTail>.0001)
  check('No invalid or silent music frames after startup',rows.length>300&&log.stream.maxSilence===0&&rows.every(r=>!r.bad&&r.peak>0))
  check('Stable audio context, master below full scale, no WebGL errors',!data.errors.length&&!data.gl&&log.stream.maxMaster<1)
})
