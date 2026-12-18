import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 const issues=[]
 p.on('pageerror',err=>issues.push(err.message))
 p.on('console',m=>{if(['warning','error'].includes(m.type()))issues.push(m.text())})
 await p.goto('http://localhost:5187/analysis/check.html')
 const stats=await p.evaluate(async()=>{
  const {Synth}=await import('/src/audio/synth.ts'),{Score}=await import('/src/audio/score.ts')
  const c=new OfflineAudioContext(2,270*24000,24000)
  const synth=new Synth(c),score=new Score(synth,c.destination)
  score.room(.24,2150,.75,.94,.72)
  score.schedule(270)
  const audio=await c.startRendering()
  const a=audio.getChannelData(0),b=audio.getChannelData(1)
  const lows=[]
  let zero=0,peakMin=Infinity,at=-1
  for(let i=20;i<2700;i++){
   let peak=0
   for(let j=i*2400;j<(i+1)*2400;j++)peak=Math.max(peak,Math.abs(a[j]),Math.abs(b[j]))
   if(peak===0)zero++
   if(peak<peakMin){peakMin=peak;at=i/10}
   if(peak<=.005)lows.push({t:i/10,peak})
  }
  return {zero,peakMin,at,lows}
 })
 fs.writeFileSync('analysis/followup2/long.json',JSON.stringify({...stats,issues},null,2))
 console.log(stats,issues)
 assert(!issues.length&&!stats.lows.length)
}finally{await browser.close()}
