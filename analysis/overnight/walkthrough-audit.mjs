// Can the visitor walk through something solid-looking?
//   node analysis/overnight/walkthrough-audit.mjs [id ...]     (dev server on 5193)
// Flood-fills the walkable floor (as reach-audit does), then asks
// slice-lib.js, once per 0.2 m of floor height, where something solid
// stands between knee and eye, and reports walkable cells that have it;
// positions are given at eye height. Pilgrims, glass, light and mist are
// hidden first. Clusters under 0.3 m² are ignored.
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=process.argv.length>2?process.argv.slice(2):JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:320,height:180}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const r=await p.evaluate(async id=>{
      shot(id);const w=e.world,c=e.camera,s=.2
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
      // One slice per 0.2 m of floor height, so slopes and upper floors count.
      const levels=new Map()
      for(const v of seen.values()){const k=Math.round(v[2]/.2);(levels.get(k)||levels.set(k,[]).get(k)).push(v)}
      const {slicer}=await import('/analysis/overnight/slice-lib.js')
      const slice=slicer(e),cells=[],bad=new Map()
      const inGate=(x,z)=>w.gates.some(g=>{const dx=x-g.x,dz=z-g.z,cs=Math.cos(g.yaw),sn=Math.sin(g.yaw);return Math.abs(dx*cs-dz*sn)<g.width*.75&&Math.abs(dx*sn+dz*cs)<3})
      for(const [k,list] of levels){
        const hit=slice.level(k*.2-1.67)
        for(const [i,j,ey] of list){const x=i*s,z=j*s;cells.push(1);if(hit(x,z)&&!inGate(x,z))bad.set(i+','+j+','+k,[i,j,ey])}
      }
      slice.done()
      // cluster
      const flat=new Map();for(const v of bad.values())flat.set(v[0]+','+v[1],v)
      const clusters=[]
      while(flat.size){const [k0,v0]=flat.entries().next().value;flat.delete(k0);const q=[v0],cl=[v0]
        while(q.length){const [i,j]=q.pop();for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const k=(i+di)+','+(j+dj);if(flat.has(k)){const v=flat.get(k);flat.delete(k);q.push(v);cl.push(v)}}}
        if(cl.length>=8)clusters.push({area:+(cl.length*.04).toFixed(1),x:+(cl.reduce((a,v)=>a+v[0],0)/cl.length*s).toFixed(1),y:+(cl.reduce((a,v)=>a+v[2],0)/cl.length).toFixed(1),z:+(cl.reduce((a,v)=>a+v[1],0)/cl.length*s).toFixed(1)})}
      clusters.sort((a,b)=>b.area-a.area)
      return {cells:cells.length,clusters}
    },id)
    if(r.skip)console.log(id.padEnd(11),'skipped:',r.skip)
    else console.log(id.padEnd(11),r.clusters.length?r.clusters.slice(0,8).map(c=>`${c.area} m² at (${c.x}, ${c.y}, ${c.z})`).join('; '):'clear')
  }
}finally{await browser.close()}
