// Invisible walls: collision volumes with nothing to see inside them.
//   node analysis/overnight/phantom-audit.mjs [id ...]     (dev server on 5193)
// For every volume a walker can meet, slice-lib.js says how much of its
// footprint has something between knee and eye (glass, water and light
// included). A volume is reported when under 6% of it does. Thin things
// seen edge-on (rails, panes, gate jambs) are reported too: read the list
// for the big ones.
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=process.argv.length>2?process.argv.slice(2):JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
let total=0
try{
  const p=await browser.newPage()
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const r=await p.evaluate(async id=>{
      const {slicer}=await import('/analysis/overnight/slice-lib.js')
      shot(id);const w=e.world
      const slice=slicer(e,{solidOnly:false}),[l,rt,b,f]=w.bounds,out=[],levels=new Map()
      for(const v of w.walls){
        const [x,z,a,d,lo,hi]=v
        if(x<l||x>rt||z<b||z>f)continue
        e.camera.position.set(x,1.67,z)
        const y=w.floor(x,z)
        if(y+1.67<lo||y+1.67>hi)continue
        const k=Math.round(y/.2);(levels.get(k)||levels.set(k,[]).get(k)).push(v)
      }
      for(const [k,list] of levels){
        const hit=slice.level(k*.2)
        for(const [x,z,a,d,lo,hi,round] of list){
          let hits=0,n=0
          for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
            if(round&&Math.hypot(i,j)>3.2)continue
            n++;if(hit(x+a*i*.31,z+(round?a:d)*j*.31))hits++
          }
          if(hits<=n*.06)out.push(`${round?'round r'+a.toFixed(2):'box '+(a*2).toFixed(1)+'×'+(d*2).toFixed(1)} at (${x.toFixed(1)}, ${z.toFixed(1)}) ${hits}/${n}`)
        }
      }
      slice.done()
      return {n:w.walls.length,out}
    },id)
    total+=r.out.length
    if(r.out.length)console.log(id.padEnd(11),r.n+' volumes\n  '+r.out.join('\n  '))
  }
}finally{await browser.close()}
console.log(total+' volumes with nothing to see inside them')
