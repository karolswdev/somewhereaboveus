// Can the visitor walk through something solid-looking?
//   node analysis/overnight/walkthrough-audit.mjs [id ...]     (dev server on 5193)
// Flood-fills the walkable floor (as reach-audit does), then renders a
// top-down slice of the scene between knee and eye height (one slice per
// 0.2 m of floor height) and reports walkable cells that have opaque
// geometry in that band; positions are given at eye height. Pilgrims,
// glass, light and mist are hidden first. Clusters under 0.3 m² are ignored.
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
      const T=await import('/node_modules/.vite/deps/three.js')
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
      const [l,rt,b,f]=w.bounds,W=rt-l,D=f-b,res=Math.min(2048,Math.ceil(Math.max(W,D)/.05))
      const hidden=[]
      const actors=new Set();for(const a of w.actors)a.traverse(o=>actors.add(o))
      w.scene.traverse(o=>{const m=o.material
        if(o.visible&&(actors.has(o)||o.isPoints||o.isSprite||o.isLine||(m&&(m.transparent||m.isShaderMaterial||m.opacity<1)))&&(o.isMesh||o.isPoints||o.isSprite||o.isLine)){o.visible=false;hidden.push(o)}})
      const rt2=new T.WebGLRenderTarget(res,res),R=e.renderer
      const white=new T.MeshBasicMaterial({color:'#fff',side:T.DoubleSide})
      const bg=w.scene.background,fog=w.scene.fog;w.scene.background=new T.Color(0);w.scene.fog=null;w.scene.overrideMaterial=white
      const px=new Uint8Array(res*res*4),cells=[],bad=new Map()
      const inGate=(x,z)=>w.gates.some(g=>{const dx=x-g.x,dz=z-g.z,cs=Math.cos(g.yaw),sn=Math.sin(g.yaw);return Math.abs(dx*cs-dz*sn)<g.width*.75&&Math.abs(dx*sn+dz*cs)<3})
      for(const [k,list] of levels){
        const y=k*.2+.13
        const cam=new T.OrthographicCamera(-W/2,W/2,D/2,-D/2,0,1.2)
        cam.position.set((l+rt)/2,y,(b+f)/2);cam.up.set(0,0,-1);cam.lookAt((l+rt)/2,-99,(b+f)/2);cam.updateMatrixWorld(true)
        R.setRenderTarget(rt2);R.clear();R.render(w.scene,cam);R.readRenderTargetPixels(rt2,0,0,res,res,px)
        const hit=(x,z)=>{const u=Math.floor((x-l)/W*res),v=Math.floor((f-z)/D*res);return u>=0&&v>=0&&u<res&&v<res&&px[(v*res+u)*4]>128}
        for(const [i,j,ey] of list){const x=i*s,z=j*s;cells.push(1);if(hit(x,z)&&!inGate(x,z))bad.set(i+','+j+','+k,[i,j,ey])}
      }
      R.setRenderTarget(null);w.scene.overrideMaterial=null;w.scene.background=bg;w.scene.fog=fog;hidden.forEach(o=>o.visible=true);rt2.dispose()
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
