// Fly every Dream Drift at 60 Hz and report how hard the camera turns.
//   node analysis/overnight/drift-feel.mjs [id ...]     (dev server on 5193)
// Columns: seconds, peak turn rate (deg/s) and where, peak turn acceleration
// (deg/s^2), steepest look up / down (deg), peak vertical speed (m/s).
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=process.argv.length>2?process.argv.slice(2):JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:320,height:180}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const r=await p.evaluate(id=>{
      shot(id);const c=e.camera,dt=1/60
      const trace=[];let prev=c.quaternion.clone(),rate=0,peak=0,at=0,acc=0,up=0,down=0,vy=0,y=c.position.y,n=0,done=false
      const fwd=new c.position.constructor()
      while(!done&&n<60*400){
        done=e.fly(dt);n++
        const w=2*Math.acos(Math.min(1,Math.abs(prev.dot(c.quaternion))))/dt*180/Math.PI
        if(n>30){if(w>peak){peak=w;at=n*dt};acc=Math.max(acc,Math.abs(w-rate)/dt)}
        rate=w;prev.copy(c.quaternion);if(n%30===0)trace.push(Math.round(w))
        c.getWorldDirection(fwd);const pitch=Math.asin(fwd.y)*180/Math.PI
        up=Math.max(up,pitch);down=Math.min(down,pitch)
        vy=Math.max(vy,Math.abs(c.position.y-y)/dt);y=c.position.y
      }
      return {s:n*dt,peak,at,acc,up,down,vy,trace}
    },id)
    console.log(id.padEnd(11),r.s.toFixed(0).padStart(4)+'s','turn',r.peak.toFixed(0).padStart(3),'@'+r.at.toFixed(0).padStart(3)+'s','accel',r.acc.toFixed(0).padStart(4),'up',r.up.toFixed(0).padStart(3),'down',r.down.toFixed(0).padStart(4),'vy',r.vy.toFixed(2))
    if(process.env.TRACE)console.log('  deg/s each half second:',r.trace.join(' '))
  }
}finally{await browser.close()}
