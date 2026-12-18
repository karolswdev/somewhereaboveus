import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
const p=await browser.newPage({viewport:{width:720,height:405}})
const issues=[]
p.on('pageerror',err=>issues.push(err.message))
p.on('console',m=>{if(['warning','error'].includes(m.type()))issues.push(m.text())})
try{
 await p.goto('http://localhost:5187/?audit')
 await p.click('#enter')
 await p.waitForFunction(()=>audit.audio.ctx.state==='running')
 await p.waitForTimeout(1700)
 const data=await p.evaluate(async()=>{
  const {audio:a,engine}=audit,c=a.ctx,score=a.score
  const pause=ms=>new Promise(r=>setTimeout(r,ms))
  const states=[]
  c.addEventListener('statechange',()=>states.push(c.state))
  const resume=c.resume.bind(c)
  let calls=0
  c.resume=()=>{calls++;return resume()}
  await c.suspend()
  await pause(450)
  const stateChangeResume=c.state==='running'
  a.setLevels({muted:true})
  await c.suspend()
  const before=calls
  a.setZone('gallery',[])
  await pause(380)
  const mutedHeld=c.state==='suspended'&&calls===before
  a.setLevels({muted:false})
  a.setZone('mall',engine.world.emitters)
  const setZoneResume=calls>before
  await pause(400)
  const meter=c.createAnalyser(),buffer=new Float32Array(meter.fftSize)
  a.music.connect(meter)
  function peak(){
    meter.getFloatTimeDomainData(buffer)
    return Math.max(...buffer.map(Math.abs))
  }
  // Suppress scheduled fills longer than the lookahead, without changing
  // the audio clock. Observe the next automatic tick recovering the score.
  const real=score.schedule.bind(score)
  score.schedule=()=>{}
  await pause(2850)
  const debt=c.currentTime-score.time
  score.schedule=real
  await pause(510)
  const future=score.time-c.currentTime
  const recovered=peak()
  const cutoff=score.air.frequency
  const targets=['mall','valley','gallery','pyramids','cloud','villa']
  for(let i=0;i<48;i++)a.setZone(targets[i%targets.length],[])
  // Run the fallback against a real AudioParam with cancelAndHold shadowed.
  Object.defineProperty(cutoff,'cancelAndHoldAtTime',{value:undefined,configurable:true})
  a.setZone('gallery',[])
  delete cutoff.cancelAndHoldAtTime
  // Simulate a detached AudioParam during voice cleanup.
  const tape=a.synth.tape,off=tape.disconnect.bind(tape)
  let detached=0
  tape.disconnect=(...args)=>{
    off(...args)
    if(args[0] instanceof AudioParam){detached++;throw new DOMException('Already detached','InvalidAccessError')}
  }
  await pause(2500)
  tape.disconnect=off
  const result={stateChangeResume,mutedHeld,setZoneResume,states,debt,future,recovered,detached,finalCutoff:cutoff.value,
    finalMusicPeak:peak(),sizes:['#deckTitle','#opticsTitle','#optics label','#optics output'].map(s=>getComputedStyle(document.querySelector(s)).fontSize)}
  a.dispose()
  await pause(240)
  await a.start()
  await pause(500)
  return {...result,restarted:a.ctx!==c&&a.ctx.state==='running'}
 })
 console.log(data,issues)
 fs.writeFileSync('analysis/followup2/recovery.json',JSON.stringify({...data,issues},null,2))
 assert(!issues.length&&data.mutedHeld&&data.stateChangeResume&&data.setZoneResume&&data.future>2&&data.debt>0)
 assert(data.detached>0&&data.restarted&&data.recovered>.005&&Math.abs(data.finalCutoff-3760)<25&&data.finalMusicPeak>.005)
}finally{await browser.close()}
