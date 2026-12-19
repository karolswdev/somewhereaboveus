// Can a levitating eye end up inside a closed object? Above a 2 m grid of
// reachable spots, at every 1.25 m up to levitation's top, cast six rays
// against each sizeable mesh whose bounds contain the point; if five or
// more leave through that mesh's back faces, the eye is inside it.
//   node analysis/overnight/inside-audit.mjs [id ...]     (dev server on 5193)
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
    const r=await p.evaluate(async id=>{
      const T=await import('/node_modules/.vite/deps/three.js')
      shot(id);const w=e.world,g=.4,key=(i,j,y)=>i+','+j+','+Math.round(y/2)
      e.camera.position.set(...w.start)
      const first=[Math.round(w.start[0]/g),Math.round(w.start[2]/g),w.floor(w.start[0],w.start[2])+1.67]
      const seen=new Map([[key(...first),first]]),queue=[first]
      while(queue.length){const [i,j,y]=queue.pop()
        for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){e.camera.position.set(i*g,y,j*g)
          const nx=(i+di)*g,nz=(j+dj)*g,ny=w.floor(nx,nz)+1.67
          if(Math.abs(ny-y)>.9||w.blocked(nx,ny,nz))continue
          const k=key(i+di,j+dj,ny);if(seen.has(k))continue
          const c=[i+di,j+dj,ny];seen.set(k,c);queue.push(c)}}
      w.scene.updateMatrixWorld(true)
      const list=[],sides=new Map()
      w.scene.traverse(o=>{if(!o.isMesh||!o.visible)return
        const m=Array.isArray(o.material)?o.material[0]:o.material
        if(!m||m.blending===T.AdditiveBlending||m.depthWrite===false)return
        const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3())
        if(Math.min(s.x,s.y,s.z)<.5||Math.max(s.x,s.z)>40)return   // sheets, and shells the size of the room
        sides.set(m,m.side);list.push({o,b})})
      for(const m of sides.keys())m.side=T.DoubleSide
      const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(d=>new T.Vector3(...d))
      const ray=new T.Raycaster(),P=new T.Vector3(),N=new T.Vector3(),M=new T.Matrix3(),out=[];let n=0
      e.flight.active=true
      for(const [i,j,y0] of seen.values()){if(i%5||j%5)continue
        const x=i*g,z=j*g
        for(let y=y0;y<y0+26;y+=1.25){
          if(y>y0&&(w.blocked(x,y,z,true)||!e.flight.canGlide(w,x,y+.9,z)))break
          n++;P.set(x,y,z)
          for(const {o,b} of list){if(!b.containsPoint(P))continue
            let back=0
            for(const d of dirs){ray.set(P,d);ray.far=40;const h=ray.intersectObject(o,false)[0];if(!h||!h.face)continue
              N.copy(h.face.normal).applyMatrix3(M.getNormalMatrix(o.matrixWorld)).normalize();if(N.dot(d)>0)back++}
            if(back>=5)out.push({x:+x.toFixed(1),y:+y.toFixed(1),z:+z.toFixed(1),name:o.name||o.geometry.type})}}}
      e.flight.reset(w)
      for(const [m,s] of sides)m.side=s
      return {n,out}
    },id)
    total+=r.out.length
    const by={};for(const o of r.out)(by[o.name]??=[]).push(o)
    console.log(id.padEnd(11),String(r.n).padStart(5),'samples',r.out.length?r.out.length+' inside: '+Object.entries(by).map(([k,v])=>k+' ×'+v.length+' (e.g. '+v[0].x+','+v[0].y+','+v[0].z+')').join('; '):'ok')
  }
  console.log(total,'samples inside an object')
}finally{await browser.close()}
