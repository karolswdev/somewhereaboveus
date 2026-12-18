// Walk every realm's Dream Drift spline and report where the camera would
// pass through collision volumes or under the floor.
//   node analysis/overnight/drift-audit.mjs   (dev server on 5193)
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:640,height:360}})
  await page.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await page.waitForFunction(()=>window.shot!==undefined)
  for(const id of process.argv.length>2?process.argv.slice(2):ids){
    const r=await page.evaluate(id=>{
      shot(id)
      const w=e.world,track=e.track,len=track.getLength(),n=Math.ceil(len/.15),bad=[]
      let run=null
      for(let i=0;i<=n;i++){
        const p=track.getPointAt(i/n)
        const low=p.y<w.floor(p.x,p.z)+.5
        const hit=w.blocked(p.x,p.y,p.z,true)||low
        if(hit){if(!run){run={from:i*len/n,at:[+p.x.toFixed(1),+p.y.toFixed(1),+p.z.toFixed(1)],low};bad.push(run)}run.to=i*len/n}
        else run=null
      }
      return {len:+len.toFixed(1),bad:bad.map(b=>`${b.from.toFixed(1)}–${b.to.toFixed(1)}m @${b.at}${b.low?' low':''}`)}
    },id)
    console.log(id.padEnd(11),String(r.len).padStart(6),r.bad.join('  '))
  }
}finally{await browser.close()}
