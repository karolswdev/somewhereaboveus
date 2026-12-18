// Flood-fill the walkable floor of every realm from its start point and
// check that every gate can be walked into.   node analysis/overnight/reach-audit.mjs
// (dev server on 5193). Walking only: steps of 0.2 m at eye height, floors
// that rise more than 0.6 m per step count as walls.
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=process.argv.length>2?process.argv.slice(2):JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
let bad=0
try{
  const p=await browser.newPage({viewport:{width:320,height:180}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const r=await p.evaluate(id=>{
      shot(id);const w=e.world,c=e.camera,s=.2
      // Some floors depend on the walker's height (a gallery over a hall), so
      // the camera rides along and a cell is keyed by its level as well.
      const key=(i,j,y)=>i+','+j+','+Math.round(y/2)
      c.position.set(...w.start)
      const y0=w.floor(w.start[0],w.start[2])+1.67
      const first=[Math.round(w.start[0]/s),Math.round(w.start[2]/s),y0]
      const seen=new Map([[key(...first),first]]),queue=[first]
      while(queue.length){
        const [i,j,y]=queue.pop(),x=i*s,z=j*s
        for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
          c.position.set(x,y,z)
          const nx=x+di*s,nz=z+dj*s,ny=w.floor(nx,nz)+1.67
          if(Math.abs(ny-y)>.6)continue
          const k=key(i+di,j+dj,ny);if(seen.has(k))continue
          if(w.blocked(nx,ny,nz))continue
          const cell=[i+di,j+dj,ny];seen.set(k,cell);queue.push(cell)
        }
      }
      const gates=w.gates.map(g=>{
        let hit=false
        for(const [i,j,y] of seen.values()){
          c.position.set(i*s,y,j*s)
          if(e.nearby(.55)===g){hit=true;break}
        }
        return {x:+g.x.toFixed(1),y:+g.y.toFixed(1),z:+g.z.toFixed(1),hit}
      })
      return {cells:seen.size,gates}
    },id)
    const miss=r.gates.filter(g=>!g.hit);bad+=miss.length
    console.log(id.padEnd(11),String(Math.round(r.cells*.04)).padStart(5)+' m²','gates',r.gates.length,miss.length?'UNREACHABLE '+JSON.stringify(miss):'ok')
  }
}finally{await browser.close()}
console.log(bad?bad+' gate(s) cannot be walked to':'every gate can be walked to')
