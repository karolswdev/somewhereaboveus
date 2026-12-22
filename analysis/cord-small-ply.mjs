// The small one, as built in src/cord/small.ts, written out as PLY parts (metres, Z up) for a still in Blender.
// No browser, no WebGL: the geometry is plain arithmetic. node analysis/cord-small-ply.mjs <out dir> [bow]
import {build} from 'esbuild'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const dir=process.argv[2]??join(tmpdir(),'small-ply'),bow=Number(process.argv[3]??0)
mkdirSync(dir,{recursive:true})
const res=await build({entryPoints:['src/cord/small.ts','src/cord/glide.ts'],bundle:true,format:'esm',platform:'node',write:false,outdir:dir,splitting:true})
for(const f of res.outputFiles)writeFileSync(f.path,f.text)
const {Small}=await import(join(dir,'small.js')),{Glide}=await import(join(dir,'glide.js'))
const s=new Small(),g=new Glide()
for(let i=0;i<90;i++)s.pose(1/60,bow,0,0,g)
s.group.updateMatrixWorld(true)
const names=new Map(),parts=[]
s.group.traverse(o=>{
  if(!o.isMesh||o.material.type==='ShaderMaterial'&&o.material.uniforms.o)return
  const m=o.material,kind=m.type==='MeshPhysicalMaterial'?'cloth':m.type==='MeshBasicMaterial'?'lining':m.uniforms.power?'eye':'void'
  const n=(names.get(kind)??0)+1;names.set(kind,n)
  const geo=o.geometry.index?o.geometry:o.geometry,pos=geo.attributes.position,nor=geo.attributes.normal,col=geo.attributes.color
  const v=[],e=o.matrixWorld,nm=e.clone().invert().transpose()
  for(let i=0;i<pos.count;i++){
    const p=[pos.getX(i),pos.getY(i),pos.getZ(i)],q=[nor.getX(i),nor.getY(i),nor.getZ(i)],a=e.elements,b=nm.elements
    const x=a[0]*p[0]+a[4]*p[1]+a[8]*p[2]+a[12],y=a[1]*p[0]+a[5]*p[1]+a[9]*p[2]+a[13],z=a[2]*p[0]+a[6]*p[1]+a[10]*p[2]+a[14]
    let nx=b[0]*q[0]+b[4]*q[1]+b[8]*q[2],ny=b[1]*q[0]+b[5]*q[1]+b[9]*q[2],nz=b[2]*q[0]+b[6]*q[1]+b[10]*q[2];const l=Math.hypot(nx,ny,nz)||1
    const c=col?[col.getX(i),col.getY(i),col.getZ(i),col.itemSize>3?col.getW(i):1]:[1,1,1,1]
    // Linear to sRGB bytes, as Blender reads vertex colours.
    const srgb=c.slice(0,3).map(u=>Math.round(255*Math.min(1,u<=.0031308?u*12.92:1.055*u**(1/2.4)-.055)))
    v.push(`${x.toFixed(5)} ${(-z).toFixed(5)} ${y.toFixed(5)} ${(nx/l).toFixed(4)} ${(-nz/l).toFixed(4)} ${(ny/l).toFixed(4)} ${srgb.join(' ')} ${Math.round(c[3]*255)}`)
  }
  const idx=geo.index?Array.from(geo.index.array):Array.from({length:pos.count},(_,i)=>i),f=[]
  for(let i=0;i<idx.length;i+=3)f.push(`3 ${idx[i]} ${idx[i+1]} ${idx[i+2]}`)
  const head=['ply','format ascii 1.0',`element vertex ${pos.count}`,...['x','y','z','nx','ny','nz'].map(k=>`property float ${k}`),
    ...['red','green','blue','alpha'].map(k=>`property uchar ${k}`),`element face ${f.length}`,'property list uchar int vertex_indices','end_header']
  const name=`${kind}${n}.ply`;parts.push(name)
  writeFileSync(join(dir,name),[...head,...v,...f].join('\n')+'\n')
})
console.log(dir,parts.join(' '))
