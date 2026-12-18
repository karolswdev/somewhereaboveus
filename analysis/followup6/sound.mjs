// Run from the project root. Capture the score and actual lap panners on
// separate inputs. No recorded audio is injected or used in the scene.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {inspect} from './browser.mjs'

await inspect('sound',5463,async({root,base,page,log,check})=>{
  const p=await page(960,540)
  await p.goto(base+'?scene=pool&audit')
  await p.waitForFunction(()=>window.audit)
  await p.click('#enter')
  await p.waitForFunction(()=>audit.audio.ctx?.state==='running')
  const wait=ms=>p.waitForTimeout(ms)
  const key=name=>p.keyboard.press(name)
  const now=()=>p.evaluate(()=>audit.audio.ctx.currentTime)
  await p.evaluate(async()=>{
    const a=audit.audio,c=a.ctx,e=audit.engine
    e.camera.position.set(-1.41,e.world.floor(-1.41,6)+1.67,6)
    e.camera.rotation.set(0,0,0)
    e.align()
    const code=`class Measure extends AudioWorkletProcessor{
      constructor(){
        super()
        this.i=this.zero=this.longest=this.bad=this.peak=this.master=this.perc=0
        this.buffers=Array.from({length:4},()=>new Float32Array(sampleRate/10))
      }
      process([music,master,laps,percussion]){
        const [L,R,l,r]=this.buffers
        for(let i=0;i<128;i++){
          L[this.i]=music[0]?.[i]??0;R[this.i]=music[1]?.[i]??0
          l[this.i]=laps[0]?.[i]??0;r[this.i]=laps[1]?.[i]??0
          const v=Math.max(Math.abs(L[this.i]),Math.abs(R[this.i]))
          this.peak=Math.max(this.peak,v)
          this.master=Math.max(this.master,Math.abs(master[0]?.[i]??0),Math.abs(master[1]?.[i]??0))
          this.perc=Math.max(this.perc,Math.abs(percussion[0]?.[i]??0))
          this.zero=v<1e-8?this.zero+1:0
          this.longest=Math.max(this.longest,this.zero)
          if(!Number.isFinite(v+this.master+this.perc+l[this.i]+r[this.i]))this.bad++
          if(++this.i===L.length){
            this.port.postMessage({t:(currentFrame+i+1)/sampleRate,peak:this.peak,maxZero:this.longest,master:this.master,bad:this.bad,perc:this.perc,fx:this.buffers})
            this.i=this.longest=this.bad=this.peak=this.master=this.perc=0
          }
        }
        return true
      }
    };registerProcessor('measure',Measure)`
    const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
    await c.audioWorklet.addModule(url)
    URL.revokeObjectURL(url)
    const meter=new AudioWorkletNode(c,'measure',{numberOfInputs:4})
    window.windows=[];window.errors=[];window.events=[]
    meter.port.onmessage=e=>windows.push(e.data)
    meter.onprocessorerror=()=>errors.push('worklet failure')
    c.onstatechange=()=>errors.push('context '+c.state)
    a.music.connect(meter,0,0);a.master.connect(meter,0,1)
    a.score.percussion.connect(meter,0,3)
    meter.connect(c.destination)
    // Only the post-panner output of a lap requested by the scene enters
    // input 2. Compare the source position to the actual live bather mesh.
    const room=a.room,pan=room.pan.bind(room),play=room.play.bind(room)
    let lap=0
    room.play=(kind,pos,val)=>{
      lap=kind==='lap'?val:0
      play(kind,pos,val)
      lap=0
    }
    room.pan=(pos,range)=>{
      const node=pan(pos,range)
      if(lap){
        node.connect(meter,0,2)
        const x=node.positionX.value,y=node.positionY.value,z=node.positionZ.value
        const mesh=e.world.scene.children.filter(m=>/^Bather [1-4]$/.test(m.name))
          .map(m=>({name:m.name,delta:Math.hypot(m.position.x-x,m.position.z-z)})).sort((a,b)=>a.delta-b.delta)[0]
        events.push({t:c.currentTime,x,y,z,strength:lap,range,...mesh})
      }
      return node
    }
    window.modes=[]
    window.watch=setInterval(()=>{
      const k=a.activeMovement
      if(modes.at(-1)?.k!==k)modes.push({k,t:c.currentTime,root:a.score.pitch(0)})
    },10)
    window.pack=(start,end,pair,scale)=>windows.filter(w=>w.t>=start&&w.t<end).map(({fx})=>{
      const left=fx[pair],right=fx[pair+1]
      const pcm=new Int16Array(left.length*2)
      const sample=x=>Math.round(Math.max(-1,Math.min(1,x*scale))*32767)
      for(let i=0;i<left.length;i++){pcm[2*i]=sample(left[i]);pcm[2*i+1]=sample(right[i])}
      return btoa(String.fromCharCode(...new Uint8Array(pcm.buffer)))
    })
  })
  log.switches=[]
  const select=async(mode)=>{
    await key('f')
    const t=await now()
    await p.click('#movement [data-movement="'+mode+'"]')
    await key('Escape')
    await p.waitForFunction(mode=>audit.audio.movement===mode&&(mode==='Auto'||audit.audio.activeMovement===mode),mode)
    const snap=await p.evaluate(()=>({selection:audit.audio.movement,active:audit.audio.activeMovement,
      saved:JSON.parse(localStorage['skymall.deck.v1']).movement,end:audit.audio.ctx.currentTime}))
    log.switches.push({mode,t,...snap})
    check('Deck selection '+mode+' stored and sounding at '+t.toFixed(2),snap.saved===mode&&snap.end-t<1.6)
    await wait(1200)
  }
  await wait(550)
  for(const mode of ['I','II','III','IV','II','IV','Auto'])await select(mode)
  const start=log.switches.at(-2).end
  await wait(3700)
  log.laps=await p.evaluate(()=>{
    const rate=audit.audio.ctx.sampleRate
    return events.filter(e=>e.t+.4<windows.at(-1).t).map(e=>{
      let L=0,R=0,count=0
      for(const row of windows){
        if(row.t<e.t||row.t>e.t+.41)continue
        const [,,l,r]=row.fx
        for(let i=0;i<l.length;i++){
          const t=row.t-.1+i/rate
          if(t<e.t||t>e.t+.3)continue
          L+=l[i]**2;R+=r[i]**2;count++
        }
      }
      return {...e,left:Math.sqrt(L/count),right:Math.sqrt(R/count)}
    })
  })
  console.log(log.laps.slice(0,3))
  check('All four drifting bathers emit audible spatial laps at the waterline',
    new Set(log.laps.map(e=>e.name)).size===4&&log.laps.every(e=>Math.abs(e.y+.147)<.001&&e.delta<.001&&Math.max(e.left,e.right)>.0001))
  check('Stereo energy favors both left and right sources',
    log.laps.some(e=>e.left>e.right*1.6)&&log.laps.some(e=>e.right>e.left*1.6))
  log.journey=[]
  for(const id of ['gallery','organ','mall']){
    const begin=await now()
    await p.evaluate(id=>audit.travel(id),id)
    await p.waitForFunction(id=>!audit.target&&audit.audio.zone===id,id)
    log.journey.push({id,start:begin,end:await now()})
    if(id==='organ')await key('e')
    await wait(1300)
  }
  console.log('Waiting for the natural IV → I transition')
  await p.waitForFunction(()=>audit.audio.activeMovement==='I',null,{timeout:100000})
  await wait(3000)
  const data=await p.evaluate(()=>{
    clearInterval(watch)
    return {modes,errors,rows:windows.map(({fx,...row})=>row),rate:audit.audio.ctx.sampleRate,gl:audit.engine.renderer.getContext().getError()}
  })
  fs.writeFileSync(root+'continuity.csv','audioTime,musicPeak,consecutiveZeroSamples,masterPeak,percussionPeak,invalid\n'+data.rows.map(r=>[r.t,r.peak,r.maxZero,r.master,r.perc,r.bad].join(',')).join('\n'))
  const rows=data.rows.filter(r=>r.t>.35)
  log.stream={rate:data.rate,windows:rows.length,lowestPeak:Math.min(...rows.map(r=>r.peak)),maxMaster:Math.max(...rows.map(r=>r.master)),maxSilence:Math.max(...rows.map(r=>r.maxZero)),modes:data.modes,errors:data.errors,gl:data.gl}
  const iv=data.modes.at(-2),duration=data.modes.at(-1).t-iv.t
  log.IV={duration,root:iv.root,drumEntrance:rows.find(r=>r.t>start+1&&r.perc>.01)?.t-iv.t}
  console.log(log.stream,log.IV)
  check('IV runs at +31 cents on E and rolls into I after 32 bars',iv.k==='IV'&&Math.abs(duration-91.36)<.2&&Math.abs(iv.root-167.79)<.1)
  check('Late percussion enters with the 21st bar',Math.abs(log.IV.drumEntrance-57.1)<.25)
  for(const crossing of [...log.journey,...log.switches]){
    const during=rows.filter(r=>r.t>=(crossing.start??crossing.t)-.1&&r.t<=crossing.end+.42)
    crossing.minPeak=Math.min(...during.map(r=>r.peak))
    check('Unbroken music during transition to '+(crossing.id??crossing.mode),during.length>=4&&crossing.minPeak>.001)
  }
  check('No invalid or silent music frames after startup',rows.length>900&&log.stream.maxSilence===0&&rows.every(r=>!r.bad&&r.peak>0))
  check('Stable audio context, master below full scale, no WebGL errors',!data.errors.length&&!data.gl&&log.stream.maxMaster<1)
  const save=async(name,from,to,pair,scale)=>{
    const chunks=[]
    for(let i=from;i<to;i+=8){
      const blocks=await p.evaluate(args=>pack(...args),[i,Math.min(i+8,to),pair,scale])
      for(const block of blocks)chunks.push(Buffer.from(block,'base64'))
    }
    execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar',String(data.rate),'-ac','2','-i','-','-b:a','160k',root+name+'.mp3'],{input:Buffer.concat(chunks)})
  }
  await save('laps',0,log.journey[0].start,2,4)
  await save('movement-IV',iv.t-.85,iv.t+duration+2.5,0,.81)
})
