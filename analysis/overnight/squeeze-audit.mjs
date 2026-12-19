// How wide is the way to each gate? Flood-fill the walkable floor from the
// start, but only through cells with CLEAR metres free on every side
// (default 0.45), and report gates that can then no longer be walked into:
// they are reached only through a squeeze narrower than 2 × CLEAR.
//   [CLEAR=0.45] node analysis/overnight/squeeze-audit.mjs [id ...]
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
    const r=await p.evaluate(({id,clear})=>{
      shot(id);const w=e.world,c=e.camera,s=.2
      const ring=[0,1,2,3,4,5,6,7].map(k=>[Math.cos(k*Math.PI/4)*clear,Math.sin(k*Math.PI/4)*clear])
      const wide=(x,y,z)=>ring.every(([a,b])=>!w.blocked(x+a,y,z+b))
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
          // the last metre into a gate is its own jambs: do not ask for clearance there
          if(!wide(nx,ny,nz)&&!w.gates.some(g=>Math.hypot(g.x-nx,g.z-nz)<Math.max(1.6,g.width*.75)))continue
          const cell=[i+di,j+dj,ny];seen.set(k,cell);queue.push(cell)
        }
      }
      // Second fill, from everything the wide walker reached, through any
      // walkable cell: the cells it adds on the way to a missed gate are the squeeze.
      const all=new Map([...seen].map(([k,v])=>[k,{cell:v,from:null}])),q2=[...seen.values()]
      while(q2.length){
        const [i,j,y]=q2.shift(),x=i*s,z=j*s
        for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
          c.position.set(x,y,z)
          const nx=x+di*s,nz=z+dj*s,ny=w.floor(nx,nz)+1.67
          if(Math.abs(ny-y)>.6)continue
          const k=key(i+di,j+dj,ny);if(all.has(k))continue
          if(w.blocked(nx,ny,nz))continue
          const cell=[i+di,j+dj,ny];all.set(k,{cell,from:key(i,j,y)});q2.push(cell)
        }
      }
      const gates=w.gates.map(g=>{
        let hit=false
        for(const [i,j,y] of seen.values()){
          c.position.set(i*s,y,j*s)
          if(e.nearby(.55)===g){hit=true;break}
        }
        const out={x:+g.x.toFixed(1),y:+g.y.toFixed(1),z:+g.z.toFixed(1),hit}
        if(!hit)for(const [k,{cell:[i,j,y]}] of all){
          c.position.set(i*s,y,j*s)
          if(e.nearby(.55)!==g)continue
          const narrow=[];let at=k
          while(at&&all.get(at).from){const [a,b,h]=all.get(at).cell;if(!wide(a*s,h,b*s))narrow.push([a*s,b*s]);at=all.get(at).from}
          if(narrow.length){const far=narrow[narrow.length-1],near=narrow[0];out.squeeze='from '+far.map(n=>n.toFixed(1))+' to '+near.map(n=>n.toFixed(1))+' ('+(narrow.length*s).toFixed(1)+' m)'}
          break
        }
        return out
      })
      return {cells:seen.size,gates}
    },{id,clear:+(process.env.CLEAR||.45)})
    const miss=r.gates.filter(g=>!g.hit);bad+=miss.length
    console.log(id.padEnd(11),String(Math.round(r.cells*.04)).padStart(5)+' m²','gates',r.gates.length,miss.length?'SQUEEZE before '+JSON.stringify(miss):'ok')
  }
  console.log(bad,'gates reached only through a squeeze')
}finally{await browser.close()}
