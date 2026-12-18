// Independent full Auto pass in Chrome's OfflineAudioContext. The live
// AudioContext and selectors are covered separately by ../sound.mjs.
import {execFileSync} from 'node:child_process'
import {inspect} from '../browser.mjs'

await inspect('sound/cycle',5587,async({page,base,log,check})=>{
  const p=await page(570,320)
  await p.goto(base+'?scene=pool&audit')
  await p.waitForFunction(()=>window.audit)
  log.render=await p.evaluate(async()=>{
    const {Score}=await import('/src/audio/score.ts')
    const {Synth}=await import('/src/audio/synth.ts')
    const rate=24000,duration=598
    const c=new OfflineAudioContext(2,rate*duration,rate)
    const synth=new Synth(c)
    const score=new Score(synth,c.destination,'Auto')
    score.room(.49,3090,.92,.91,.86)
    const movements=[]
    const fill=()=>{
      score.schedule(c.currentTime+2.4)
      for(const row of score.queue){
        if(row.time<=movements.at(-1)?.time)continue
        if(movements.at(-1)?.movement===row.section+1)continue
        movements.push({time:row.time,movement:row.section+1})
      }
    }
    // Advance the clock normally. At the end of each second top up the
    // scheduler so there is no need to change any internal score state.
    fill()
    const stops=[]
    for(let second=1;second<duration;second++)stops.push(c.suspend(second))
    const result=c.startRendering()
    for(const stop of stops){
      await stop
      fill()
      await c.resume()
    }
    const audio=await result
    const L=audio.getChannelData(0),R=audio.getChannelData(1)
    let invalid=0,maxZero=0,zero=0,maxPeak=0,minRms=Infinity,sum=0
    for(let i=rate*.35;i<L.length;i++){
      const v=Math.max(Math.abs(L[i]),Math.abs(R[i]))
      if(!Number.isFinite(v))invalid++
      zero=v<1e-8?zero+1:0
      maxZero=Math.max(maxZero,zero)
      maxPeak=Math.max(v,maxPeak)
      sum+=(L[i]*L[i]+R[i]*R[i])/2
      if((i+1-rate*.35)%(rate/10)===0){
        minRms=Math.min(minRms,Math.sqrt(sum/(rate/10)))
        sum=0
      }
    }
    window.audioCapture=audio
    return {duration,rate,movements,maxZero,invalid,maxPeak,minRms}
  })
  console.log(log.render)
  check('Natural Auto cycle I II III IV V VI I',log.render.movements.map(x=>x.movement).join('')==='1234561')
  check('No nonfinite samples or exposure of a silent audio block',
    !log.render.invalid&&log.render.maxZero<128&&log.render.minRms>.00001)
  const {rate,movements}=log.render
  const begin=movements[5].time,end=movements[6].time
  check('VI preserves the pickup and four cycles',Math.abs(end-begin-51.64)<.001)
  const blocks=[]
  for(let t=begin;t<end;t+=8){
    const chunk=await p.evaluate(({from,to})=>{
      const L=audioCapture.getChannelData(0),R=audioCapture.getChannelData(1)
      const pcm=new Int16Array((to-from)*2)
      for(let j=from;j<to;j++){
        pcm[2*(j-from)]=Math.round(23500*L[j]);pcm[2*(j-from)+1]=Math.round(23500*R[j])
      }
      const bytes=new Uint8Array(pcm.buffer)
      let s=''
      for(let i=0;i<bytes.length;i+=16000)s+=String.fromCharCode(...bytes.subarray(i,i+16000))
      return btoa(s)
    },{from:Math.round(t*rate),to:Math.round(Math.min(end,t+8)*rate)})
    blocks.push(Buffer.from(chunk,'base64'))
  }
  execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar',String(rate),'-ac','2','-i','-','-b:a','128k','analysis/spires/sound/movement-VI.mp3'],{input:Buffer.concat(blocks)})
})
