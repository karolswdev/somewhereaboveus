// Shared planes among everything drawn, not just boxes: every triangle of
// every visible mesh is filed under its plane; triangles of different
// meshes and materials that face the same way, lie within GAP of one
// plane and overlap are reported, grouped by the two meshes involved.
// Vertex shaders that move geometry (water, cloth, banners) are not known
// to this audit, and a pair hidden behind something else is still listed:
// photograph before fixing.
//   [GAP=0.0003] [MIN=0.01] node analysis/overnight/plane-audit.mjs [id ...]     (dev server on 5193)
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=process.argv.length>2?process.argv.slice(2):JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:640,height:360}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  let total=0
  for(const id of ids){
    const found=await p.evaluate(async({id,GAP,MIN})=>{
      const T=await import('/node_modules/.vite/deps/three.js')
      shot(id);const w=e.world;w.scene.updateMatrixWorld(true)
      const tris=[],meshes=[],A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),N=new T.Vector3(),m4=new T.Matrix4()
      const file=(mi,matrix,g)=>{
        const pos=g.attributes.position,ix=g.index,n=ix?ix.count:pos.count
        for(let i=0;i+2<n;i+=3){
          A.fromBufferAttribute(pos,ix?ix.getX(i):i).applyMatrix4(matrix);B.fromBufferAttribute(pos,ix?ix.getX(i+1):i+1).applyMatrix4(matrix);C.fromBufferAttribute(pos,ix?ix.getX(i+2):i+2).applyMatrix4(matrix)
          N.subVectors(B,A).cross(C.clone().sub(A));const area=N.length()/2;if(area<.004)continue
          N.normalize();tris.push({mi,n:[N.x,N.y,N.z],d:N.dot(A),p:[A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z]})
        }
      }
      w.scene.traverse(o=>{
        if(!o.isMesh||!o.geometry?.attributes?.position||o.isSkinnedMesh)return
        let a=o;while(a){if(!a.visible)return;a=a.parent}
        const mat=Array.isArray(o.material)?o.material[0]:o.material
        if(!mat||mat.visible===false||mat.depthTest===false||mat.polygonOffset)return
        if(mat.side===T.BackSide||mat.blending===T.AdditiveBlending)return
        const g=o.geometry,count=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)
        if(count>400000)return
        const mi=meshes.length;meshes.push({name:o.name||g.type,mat:mat.uuid,tint:(mat.color?.getHexString?.()||mat.type)+(mat.transparent?'~':'')})
        if(o.isInstancedMesh)for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);m4.premultiply(o.matrixWorld);file(mi,m4,g)}
        else file(mi,o.matrixWorld,g)
      })
      const buckets=new Map()
      for(const t of tris){const k=Math.round(t.n[0]*200)+','+Math.round(t.n[1]*200)+','+Math.round(t.n[2]*200),q=Math.floor(t.d/.002)
        for(const kk of [k+':'+q,k+':'+(q+1)]){let b=buckets.get(kk);if(!b)buckets.set(kk,b=[]);b.push(t)}}
      // overlap area of two coplanar triangles, by clipping one against the other in the plane
      const overlap=(s,t)=>{
        const n=s.n,ax=Math.abs(n[0])>.6?[0,1,0]:[1,0,0]
        const u=[n[1]*ax[2]-n[2]*ax[1],n[2]*ax[0]-n[0]*ax[2],n[0]*ax[1]-n[1]*ax[0]],ul=Math.hypot(...u);u[0]/=ul;u[1]/=ul;u[2]/=ul
        const v=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]]
        const flat=q=>[0,3,6].map(i=>[q[i]*u[0]+q[i+1]*u[1]+q[i+2]*u[2],q[i]*v[0]+q[i+1]*v[1]+q[i+2]*v[2]])
        let poly=flat(s.p);const clip=flat(t.p)
        const sign=(clip[1][0]-clip[0][0])*(clip[2][1]-clip[0][1])-(clip[1][1]-clip[0][1])*(clip[2][0]-clip[0][0])>0?1:-1
        for(let i=0;i<3&&poly.length;i++){const a=clip[i],b=clip[(i+1)%3],out=[]
          const side=q=>sign*((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]))
          for(let j=0;j<poly.length;j++){const P=poly[j],Q=poly[(j+1)%poly.length],sp=side(P),sq=side(Q)
            if(sp>=0)out.push(P)
            if(sp*sq<0){const f=sp/(sp-sq);out.push([P[0]+(Q[0]-P[0])*f,P[1]+(Q[1]-P[1])*f])}}
          poly=out}
        let area=0,cx=0,cy=0;for(let j=0;j<poly.length;j++){const P=poly[j],Q=poly[(j+1)%poly.length];area+=P[0]*Q[1]-Q[0]*P[1];cx+=P[0];cy+=P[1]}
        area=Math.abs(area)/2;if(!poly.length)return null
        cx/=poly.length;cy/=poly.length
        return {area,at:[0,1,2].map(i=>cx*u[i]+cy*v[i]+n[i]*s.d)}
      }
      const pairs=new Map(),done=new Set();let tests=0
      for(const [key,b] of buckets){if(b.length<2||b.length>6000)continue
        for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){const s=b[i],t=b[j]
          if(s.mi===t.mi||meshes[s.mi].mat===meshes[t.mi].mat)continue
          if(Math.abs(s.d-t.d)>GAP||s.n[0]*t.n[0]+s.n[1]*t.n[1]+s.n[2]*t.n[2]<.99999)continue
          // quick reject on bounding boxes
          let apart=false;for(let c=0;c<3&&!apart;c++){const lo1=Math.min(s.p[c],s.p[c+3],s.p[c+6]),hi1=Math.max(s.p[c],s.p[c+3],s.p[c+6]),lo2=Math.min(t.p[c],t.p[c+3],t.p[c+6]),hi2=Math.max(t.p[c],t.p[c+3],t.p[c+6]);if(lo1>hi2+GAP||lo2>hi1+GAP)apart=true}
          if(apart||++tests>4e6)continue
          const tag=s.p[0]+','+s.p[4]+','+s.p[8]+'|'+t.p[0]+','+t.p[4]+','+t.p[8];if(done.has(tag))continue;done.add(tag)
          const o=overlap(s,t);if(!o||o.area<.0015)continue
          const k=[s.mi,t.mi].sort((a,b)=>a-b).join('|')+'|'+s.n.map(x=>Math.round(x)).join('');let g=pairs.get(k)
          if(!g)pairs.set(k,g={a:meshes[s.mi],b:meshes[t.mi],n:s.n.map(x=>+x.toFixed(2)),area:0,best:0,at:o.at,gap:Math.abs(s.d-t.d)})
          g.area+=o.area;if(o.area>g.best){g.best=o.area;g.at=o.at}
        }}
      return {tris:tris.length,meshes:meshes.length,tests,out:[...pairs.values()].filter(g=>g.area>=MIN).sort((a,b)=>b.area-a.area).slice(0,40)}
    },{id,GAP:+(process.env.GAP||.0003),MIN:+(process.env.MIN||.01)})
    total+=found.out.length
    console.log(id.padEnd(11),String(found.tris).padStart(7),'triangles',String(found.meshes).padStart(4),'meshes',String(found.out.length).padStart(3),'shared planes',found.tests>4e6?'(test budget reached)':'')
    for(const g of found.out.slice(0,+(process.env.TOP||8)))
      console.log('    ',('n '+g.n.join(',')).padEnd(16),(g.area.toFixed(3)+' m²').padStart(11),'at',g.at.map(v=>v.toFixed(2)).join(','),' ',g.a.name.slice(0,18)+' #'+g.a.tint,'×',g.b.name.slice(0,18)+' #'+g.b.tint,g.gap>1e-5?'gap '+(g.gap*1000).toFixed(2)+' mm':'')
  }
  console.log(total,'groups in all')
}finally{await browser.close()}
