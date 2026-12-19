// Z-fighting found by geometry rather than by eye: axis-aligned boxes of
// different materials whose faces lie in the same plane, face the same
// way and overlap. Such a pair flickers or hatches wherever it is seen.
// (A pair buried inside something else is reported too: look before fixing.)
//   node analysis/overnight/coplanar-audit.mjs [id ...]     (dev server on 5193)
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
    const found=await p.evaluate(async id=>{
      const T=await import('/node_modules/.vite/deps/three.js')
      // The scenes merge their boxes into batches, so record them as they are made.
      if(!e.world)shot(id)
      const proto=Object.getPrototypeOf(e.world)
      if(!proto.__box){proto.__box=proto.box;proto.box=function(...args){const o=proto.__box.apply(this,args);(window.__made||=[]).push(o);return o}}
      window.__made=[];shot(id);const w=e.world
      const boxes=[]
      for(const o of window.__made){
        const r=o.rotation,q=o.geometry.parameters,sc=o.scale
        const turned=[r.x,r.y,r.z].some(a=>Math.abs(Math.sin(2*a))>1e-6)
        if(turned||o.visible===false)continue
        // quarter turns swap the box's sides
        const mtx=new T.Matrix4().makeRotationFromEuler(r).elements,size=[0,0,0],dims=[q.width*sc.x,q.height*sc.y,q.depth*sc.z]
        for(let c=0;c<3;c++){const k=[mtx[c*4],mtx[c*4+1],mtx[c*4+2]].map(Math.abs);size[k.indexOf(Math.max(...k))]=dims[c]}
        const mat=o.material,v=o.position
        if(mat.visible===false||(mat.transparent&&mat.opacity<.05))continue
        boxes.push({lo:[v.x-size[0]/2,v.y-size[1]/2,v.z-size[2]/2],hi:[v.x+size[0]/2,v.y+size[1]/2,v.z+size[2]/2],mat:mat.uuid,tint:mat.color?.getHexString?.()||mat.type})
      }
      const faces=new Map(),out=[]
      boxes.forEach((b,i)=>{for(let a=0;a<3;a++)for(const s of [0,1]){
        const c=s?b.hi[a]:b.lo[a],k=a+':'+s+':'+Math.round(c*2000)
        for(const kk of [k,a+':'+s+':'+(Math.round(c*2000)+1)]){if(!faces.has(kk))faces.set(kk,[]);faces.get(kk).push(i)}}})
      const seen=new Set()
      for(const [k,list] of faces){if(list.length<2)continue
        const a=+k[0],s=+k[2],u=(a+1)%3,t=(a+2)%3
        for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
          const A=boxes[list[i]],B=boxes[list[j]];if(A===B||A.mat===B.mat)continue
          const ca=s?A.hi[a]:A.lo[a],cb=s?B.hi[a]:B.lo[a];if(Math.abs(ca-cb)>2e-4)continue
          const du=Math.min(A.hi[u],B.hi[u])-Math.max(A.lo[u],B.lo[u]),dt=Math.min(A.hi[t],B.hi[t])-Math.max(A.lo[t],B.lo[t])
          if(du<.012||dt<.012||du*dt<.004)continue
          const key=list[i]+'|'+list[j]+'|'+a+s;if(seen.has(key))continue;seen.add(key)
          const at=[0,0,0];at[a]=ca;at[u]=(Math.min(A.hi[u],B.hi[u])+Math.max(A.lo[u],B.lo[u]))/2;at[t]=(Math.min(A.hi[t],B.hi[t])+Math.max(A.lo[t],B.lo[t]))/2
          out.push({axis:'xyz'[a]+(s?'+':'-'),at:at.map(n=>+n.toFixed(2)),area:+(du*dt).toFixed(3),a:A.tint,b:B.tint})}}
      return {boxes:boxes.length,out}
    },id)
    total+=found.out.length
    const groups=new Map()
    for(const f of found.out){const k=f.axis+' '+[f.a,f.b].sort().join('/');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(f)}
    console.log(id.padEnd(11),String(found.boxes).padStart(5),'boxes',String(found.out.length).padStart(4),'coplanar pairs')
    for(const [k,g] of [...groups].sort((a,b)=>b[1].length-a[1].length).slice(0,+(process.env.TOP||6)))
      console.log('    ',k.padEnd(20),String(g.length).padStart(4),'×  e.g.',JSON.stringify(g[0].at),'area',g[0].area,process.env.ALL?'\n        '+g.map(f=>f.at.join(',')).join('  '):'')
  }
  console.log(total,'pairs in all')
}finally{await browser.close()}
