import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 await p.goto('http://localhost:5187/analysis/check.html')
 const stats=await p.evaluate(async()=>{
  const {Synth}=await import('/src/audio/synth.ts'),{Score}=await import('/src/audio/score.ts')
  const c=new OfflineAudioContext(2,70*24000,24000)
  const synth=new Synth(c),score=new Score(synth,c.destination)
  score.room(.49,3090,.92,.91,.86)
  score.schedule(70)
  const audio=await c.startRendering()
  const a=audio.getChannelData(0),b=audio.getChannelData(1)
  let data=[]
  for(let i=590;i<700;i++){
   let peak=0
   for(let j=i*2400;j<(i+1)*2400;j++)peak=Math.max(peak,Math.abs(a[j]),Math.abs(b[j]))
   data.push({t:i/10,peak})
  }
  return data
 })
 fs.writeFileSync('analysis/followup2/'+(process.argv[2]||'after')+'-bridge.json',JSON.stringify(stats,null,2))
 console.log(Math.min(...stats.map(x=>x.peak)),stats.filter(s=>s.peak<=.005).map(s=>s.t))
}finally{await browser.close()}
