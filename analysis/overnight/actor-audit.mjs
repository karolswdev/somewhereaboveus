// Where do the pilgrims stand? Flags any who are inside a collision volume,
// outside the walkable bounds, on the Dream Drift line, or in a doorway.
//   node analysis/overnight/actor-audit.mjs      (dev server on 5193)
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=process.argv.length>2?process.argv.slice(2):JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
let n=0,bad=0
try{
  const p=await browser.newPage({viewport:{width:320,height:180}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const r=await p.evaluate(id=>{
      shot(id);const w=e.world,out=[]
      for(let i=0;i<120;i++)w.update(6.5+i*.1,.1)
      const path=w.path
      const near=(x,z)=>{let d=9;for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1],dx=b[0]-a[0],dz=b[2]-a[2],L=dx*dx+dz*dz||1
        const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/L));d=Math.min(d,Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz))}return d}
      for(const a of w.actors){
        const {x,y,z}=a.position,why=[]
        const [l,r,b,f]=w.bounds
        if(x<l||x>r||z<b||z>f)why.push('outside bounds')
        else if(w.blocked(x,y+1,z))why.push('inside a solid')
        if(near(x,z)<.45)why.push('on the drift line ('+near(x,z).toFixed(2)+' m)')
        for(const g of w.gates){const dx=x-g.x,dz=z-g.z,c=Math.cos(g.yaw),s=Math.sin(g.yaw)
          if(Math.abs(dx*c-dz*s)<g.width*.5&&Math.abs(dx*s+dz*c)<.9&&Math.abs(y-g.y)<2)why.push('in a doorway')}
        if(why.length)out.push(`(${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}) `+why.join(', '))
      }
      return {count:w.actors.length,out}
    },id)
    n+=r.count;bad+=r.out.length
    if(r.out.length)console.log(id.padEnd(10),r.count+' pilgrims\n  '+r.out.join('\n  '))
  }
}finally{await browser.close()}
console.log(n+' pilgrims in '+ids.length+' realms, '+bad+' flagged')
