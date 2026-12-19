// Twenty simulated minutes of each realm (world updates only, 30 steps a
// second), watching every actor: a non-finite position, leaving the realm's
// bounds by more than 3 m, or ending far above or below where it started
// is reported.   [MINUTES=20] node analysis/overnight/long-run-actors.mjs [id ...]
import {chromium} from 'playwright'
import fs from 'node:fs'
const rest=process.argv.slice(2)
const ids=rest.length?rest:JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
let bad=0
try{
  const p=await browser.newPage({viewport:{width:320,height:180}})
  const errs=[];p.on('pageerror',e=>errs.push(String(e)))
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const r=await p.evaluate(({id,minutes})=>{
      shot(id);const w=e.world,[l,rt,b,f]=w.bounds
      const first=w.actors.map(a=>a.position.clone()),range=w.actors.map(()=>0),out=new Map()
      let t=8
      for(let i=0;i<minutes*60*30;i++){t+=1/30;w.update(t,1/30)
        if(i%15)continue
        w.actors.forEach((a,n)=>{const q=a.position
          if(![q.x,q.y,q.z].every(Number.isFinite)){out.set(n,'non-finite');return}
          range[n]=Math.max(range[n],q.distanceTo(first[n]))
          if(q.x<l-3||q.x>rt+3||q.z<b-3||q.z>f+3)out.set(n,'out of bounds at '+[q.x,q.y,q.z].map(v=>v.toFixed(1)))
          else if(Math.abs(q.y-first[n].y)>12)out.set(n,'height '+first[n].y.toFixed(1)+' → '+q.y.toFixed(1))})}
      const end=w.actors.map((a,n)=>a.position.distanceTo(first[n]))
      return {actors:w.actors.length,movers:range.filter(v=>v>.5).length,far:Math.max(0,...range).toFixed(1),drift:Math.max(0,...end).toFixed(1),out:[...out.values()].slice(0,4),cam:e.camera.position.toArray().every(Number.isFinite)}
    },{id,minutes:+(process.env.MINUTES||20)})
    bad+=r.out.length
    console.log(id.padEnd(11),String(r.actors).padStart(3),'actors',String(r.movers).padStart(3),'move; widest range',r.far.padStart(6),'m; furthest from start at the end',r.drift.padStart(6),'m',r.out.length?'  REPORT '+r.out.join(' | '):'')
  }
  console.log(bad,'reports;',errs.length,'page errors',errs.slice(0,2).join(' '))
}finally{await browser.close()}
