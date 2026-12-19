// Stand at the edge of the walkable ground and look outward: where does the
// set end in view?  For each realm, the reachable spots nearest the four
// corners and four mid-sides of its bounds, each looking away from the centre.
//   node analysis/overnight/edges.mjs <folder> [id…]
import {chromium} from 'playwright'
import fs from 'node:fs'
const [folder='edges',...rest]=process.argv.slice(2)
const ids=rest.length?rest:JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const dir='analysis/qa/overnight/'+folder;fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:960,height:540}})
await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html');await p.waitForFunction(()=>window.shot)
for(const id of ids){
  const spots=await p.evaluate(id=>{
    shot(id,6.5);const w=e.world,[x0,x1,z0,z1]=w.bounds,cx=(x0+x1)/2,cz=(z0+z1)/2
    // flood from the start so only reachable ground counts
    const k=(x,z)=>Math.round(x*2)+','+Math.round(z*2),seen=new Set(),q=[[Math.round(w.start[0]*2)/2,Math.round(w.start[2]*2)/2]];seen.add(k(...q[0]));const cells=[]
    while(q.length){const [x,z]=q.pop();cells.push([x,z]);for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){const nx=x+dx,nz=z+dz;if(nx<x0||nx>x1||nz<z0||nz>z1||seen.has(k(nx,nz)))continue;const f=w.floor(nx,nz);if(w.blocked(nx,f+1.67,nz)||Math.abs(f-w.floor(x,z))>.6)continue;seen.add(k(nx,nz));q.push([nx,nz])}}
    const out=[]
    for(const [ax,az] of [[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]]){
      let best=null,score=-1e9
      for(const [x,z] of cells){const s=ax*(x-cx)/(x1-x0)+az*(z-cz)/(z1-z0);if(s>score){score=s;best=[x,z]}}
      if(best)out.push([best[0],w.floor(best[0],best[1])+1.67,best[1],ax,az])
    }
    return out
  },id)
  for(const [i,[x,y,z,ax,az]] of spots.entries()){
    await p.evaluate(({x,y,z,ax,az})=>{const c=e.camera;c.position.set(x,y,z);c.fov=70;c.updateProjectionMatrix();c.lookAt(x+ax*10,y-1.2,z+az*10);const w=e.world;e.draw(6.5,.016);e.draw(6.5,.016)},{x,y,z,ax,az})
    await p.waitForTimeout(30);await p.screenshot({path:`${dir}/${id}-${i}.jpg`,quality:80})
  }
}
await b.close()
