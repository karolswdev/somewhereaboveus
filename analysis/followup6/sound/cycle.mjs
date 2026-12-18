// Independent full Auto pass in Chrome's OfflineAudioContext. The live
// AudioContext and selectors are covered separately by ../sound.mjs.
import {inspect} from '../browser.mjs'

await inspect('sound/cycle',5463,async({page,base,log,check})=>{
  const p=await page(570,320)
  await p.goto(base+'?scene=pool&audit')
  await p.waitForFunction(()=>window.audit)
  log.render=await p.evaluate(async()=>{
    const {Score}=await import('/src/audio/score.ts')
    const {Synth}=await import('/src/audio/synth.ts')
    const rate=24000,duration=353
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
    return {duration,rate,movements,maxZero,invalid,maxPeak,minRms}
  })
  console.log(log.render)
  check('Natural Auto cycle I II III IV I',log.render.movements.map(x=>x.movement).join('')==='12341')
  check('No nonfinite samples or exposure of a silent audio block',
    !log.render.invalid&&log.render.maxZero<128&&log.render.minRms>.00001)
})
