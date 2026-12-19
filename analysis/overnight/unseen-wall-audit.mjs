// Invisible walls: where a walker is stopped inside the realm's bounds with
// nothing visible to stop them. From every reachable cell that borders a
// blocked one, rays are cast toward the blocked side at five heights
// (0.15–1.9 m); if none meets a mesh within REACH (default 1.6 m), and the
// floor ahead neither drops nor rises, the stop is unexplained.
//   node analysis/overnight/unseen-wall-audit.mjs [id ...]   (dev server on 5193)
import {chromium} from 'playwright'
import fs from 'node:fs'
const rest=process.argv.slice(2)
const ids=rest.length?rest:JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
let total=0
try{
  const p=await browser.newPage()
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const r=await p.evaluate(async({id,reach})=>{
      const T=await import('/node_modules/.vite/deps/three.js')
      shot(id);const w=e.world,c=e.camera,s=.25,key=(i,j,y)=>i+','+j+','+Math.round(y/2)
      c.position.set(...w.start)
      const first=[Math.round(w.start[0]/s),Math.round(w.start[2]/s),w.floor(w.start[0],w.start[2])+1.67]
      const seen=new Map([[key(...first),first]]),queue=[first],edge=[]
      const [l,rt,b,f]=w.bounds
      while(queue.length){const [i,j,y]=queue.pop()
        for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){c.position.set(i*s,y,j*s)
          const nx=(i+di)*s,nz=(j+dj)*s,ny=w.floor(nx,nz)+1.67
          if(Math.abs(ny-y)>.6)continue
          if(w.blocked(nx,ny,nz)){
            // the edge of the realm and its voids are their own matter
            if(nx>l+.3&&nx<rt-.3&&nz>b+.3&&nz<f-.3&&!w.voidAt?.(nx,nz))edge.push([i*s,y,j*s,di,dj])
            continue}
          const k=key(i+di,j+dj,ny);if(seen.has(k))continue
          const cell=[i+di,j+dj,ny];seen.set(k,cell);queue.push(cell)}}
      w.scene.updateMatrixWorld(true)
      const solid=[],sides=new Map()
      w.scene.traverse(o=>{if(!(o.isMesh||o.isInstancedMesh)||!o.visible)return
        const m=Array.isArray(o.material)?o.material[0]:o.material
        if(!m||m.opacity<.08)return
        sides.set(m,m.side);solid.push(o)})
      for(const m of sides.keys())m.side=T.DoubleSide
      const ray=new T.Raycaster(),P=new T.Vector3(),D=new T.Vector3(),out=[]
      for(const [x,y,z,di,dj] of edge){
        let hit=false
        for(const h of [.15,.6,1.05,1.5,1.9]){
          for(const side of [0,-.2,.2]){
            P.set(x-di*.3+dj*side,y-1.67+h,z-dj*.3+di*side);D.set(di,0,dj);ray.set(P,D);ray.far=reach+.3
            if(ray.intersectObjects(solid,false).length){hit=true;break}}
          if(hit)break}
        if(!hit)out.push([+x.toFixed(1),+(y-1.67).toFixed(1),+z.toFixed(1),di,dj])}
      for(const [m,sd] of sides)m.side=sd
      // gather neighbouring reports into clusters
      const groups=[]
      for(const o of out){const g=groups.find(g=>g.some(q=>Math.hypot(q[0]-o[0],q[2]-o[2])<1.2&&Math.abs(q[1]-o[1])<1));g?g.push(o):groups.push([o])}
      return {edge:edge.length,out:out.length,groups:groups.filter(g=>g.length>=3).map(g=>({n:g.length,at:g[g.length>>1]}))}
    },{id,reach:+(process.env.REACH||1.6)})
    total+=r.groups.length
    console.log(id.padEnd(11),String(r.edge).padStart(5),'edges',r.groups.length?r.groups.length+' unexplained: '+r.groups.sort((a,b)=>b.n-a.n).slice(0,8).map(g=>g.at.slice(0,3).join(',')+'>'+['','+x','-x'].at(g.at[3])+['','+z','-z'].at(g.at[4])+' ×'+g.n).join(' | '):'ok')
  }
  console.log(total,'unexplained stops')
}finally{await browser.close()}
