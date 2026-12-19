// Can Lucid Levitation carry the eye up through something overhead?
// From a 2 m grid of reachable spots in every realm: cast a ray straight
// up to the first opaque surface, then rise as far as levitation allows.
// Reports spots where the eye ends above that surface.
//   node analysis/overnight/rise-audit.mjs [id ...]     (dev server on 5193)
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
      const solid=[];w.scene.traverse(o=>{if(!o.isMesh||!o.visible)return
        const m=Array.isArray(o.material)?o.material[0]:o.material
        if(!m||m.transparent||m.blending===T.AdditiveBlending||m.depthWrite===false)return
        const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3())
        if(Math.max(s.x,s.z)<1.5)return           // lamps, leaves, small props
        solid.push(o)})
      const ray=new T.Raycaster(),up=new T.Vector3(0,1,0),out=[];let n=0
      e.flight.active=true
      for(const [i,j,y0] of seen.values()){if(i%5||j%5)continue;n++
        const x=i*g,z=j*g
        ray.set(new T.Vector3(x,y0,z),up);ray.far=60
        const h=ray.intersectObjects(solid,false)[0];if(!h)continue
        let y=y0;while(y<y0+45&&!w.blocked(x,y+.25,z,true)&&e.flight.canGlide(w,x,y+.25+.9,z))y+=.25
        if(y>h.point.y+.3)out.push({x:+x.toFixed(1),z:+z.toFixed(1),eye:+y0.toFixed(1),roof:+h.point.y.toFixed(1),top:+y.toFixed(1),name:h.object.name||h.object.geometry.type})}
      e.flight.reset(w)
      return {n,out}
    },id)
    total+=r.out.length
    const by={};for(const o of r.out){const k=o.name+' @'+o.roof.toFixed(0)+'m';(by[k]??=[]).push(o)}
    console.log(id.padEnd(11),String(r.n).padStart(4),'spots',r.out.length?r.out.length+' rise through: '+Object.entries(by).map(([k,v])=>k+' ×'+v.length+' (e.g. '+v[0].x+','+v[0].z+' to '+v[0].top+')').join('; '):'ok')
  }
  console.log(total,'spots where levitation passes through something overhead')
}finally{await browser.close()}
