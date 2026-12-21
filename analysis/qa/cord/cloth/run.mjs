// The small one's cloth (src/cord/cloth.ts), checked without a picture: the real model's cloth is cut into its
// stand-in, then the body is driven through scripted motions the way small.ts poses it (glide then stop, a half turn
// in a second, a hood dip, idle in the wind with a gust, a hitch and a jump). Prints and writes report.md.
//   node analysis/qa/cord/cloth/run.mjs [model.glb]
import {build} from 'esbuild'
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const here=dirname(fileURLToPath(import.meta.url)),root=join(here,'../../../..')
const dir=mkdtempSync(join(tmpdir(),'cloth-'))
const res=await build({entryPoints:[join(root,'src/cord/cloth.ts')],bundle:true,format:'esm',platform:'node',write:false,outdir:dir,logLevel:'error',external:[]})
for(const f of res.outputFiles)writeFileSync(f.path,f.text)
const {rig,Cloth}=await import(join(dir,'cloth.js'))
const T=await import('three')
const {sin,PI,max,min,hypot}=Math
const smooth=(x,a,b)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}

// The model, read straight from the GLB (no textures, no loader): positions and indices per primitive, by node.
const file=process.argv[2]??join(root,'public/models/cord/small-one.glb'),b=readFileSync(file)
const jl=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+jl).toString()),bin=b.subarray(20+jl+8)
const read=(ai)=>{const a=j.accessors[ai],v=j.bufferViews[a.bufferView],n={VEC3:3,SCALAR:1}[a.type],off=(v.byteOffset??0)+(a.byteOffset??0)
  const C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType]
  return new C(bin.buffer.slice(bin.byteOffset+off,bin.byteOffset+off+a.count*n*C.BYTES_PER_ELEMENT))}
const parentOf={};j.nodes.forEach((nd,i)=>(nd.children??[]).forEach(c=>parentOf[c]=i))
const lineage=i=>{for(let p=i;p!==undefined;p=parentOf[p])if(['robe','shawl','brooch','hood'].includes(j.nodes[p].name))return j.nodes[p].name;return ''}
const neck=j.nodes.find(n=>n.name==='hood')?.translation?.[1]??.86,meshes=[]
j.nodes.forEach((nd,i)=>{if(nd.mesh===undefined)return;for(const pr of j.meshes[nd.mesh].primitives){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(read(pr.attributes.POSITION),3));g.setIndex(new T.BufferAttribute(read(pr.indices),1))
  // The same flow as small.ts prepare() (keep in step with it).
  const name=lineage(i),pos=g.getAttribute('position'),flow=new Float32Array(pos.count)
  for(let k=0;k<pos.count;k++){const y=pos.getY(k),z=pos.getZ(k);flow[k]=name==='shawl'?1.3*smooth(neck-.06-y,0,.75)**1.6:name==='robe'?smooth(neck-.05-y,0,neck-.08)**2:
    name==='hood'?.8*Math.max(smooth(.03-y,0,.17),smooth(-.1-z,0,.3))**1.4*(1-.9*smooth(z,.04,.14)*smooth(y,-.09,0)):0}
  g.setAttribute('flow',new T.BufferAttribute(flow,1))
  meshes.push({part:name==='brooch'?'':name,geometry:g,verts:pos.count})
}})
let t0=performance.now();const R=rig(meshes,neck);const rigMs=performance.now()-t0
const count=p=>{const [a,c]=R.span[p];let f=0;for(let i=a;i<c;i++)if(!R.held[i])f++;return [c-a,f]}
const lines=[]
const log=s=>{console.log(s);lines.push(s)}
log(`model ${file.split('/').pop()}, neck ${neck.toFixed(3)} m (${(b.length/1e6).toFixed(1)} MB): ${meshes.map(m=>m.verts).reduce((a,c)=>a+c)} render vertices; rig built in ${rigMs.toFixed(0)} ms`)
log(`points: ${['robe','shawl','hood'].map(p=>{const [n,f]=count(p);return `${p} ${n} (${f} free)`}).join(', ')}; ${R.n} total, ${R.len.length} links`)
let bound=0,total=0;for(const m of meshes){const w=m.geometry.getAttribute('clothW');for(let k=0;k<w.count;k++){total++;if(w.getX(k)+w.getY(k)+w.getZ(k)+w.getW(k)>.01)bound++}}
log(`render vertices that move with it: ${bound} of ${total}`)

// The body, posed as small.ts poses it: group at (x,z) turned yaw; robe raised by its lift and breath, leaning and
// swaying; hood on the neck, nodding and turning.
const group=new T.Object3D(),robe=new T.Object3D(),head=new T.Object3D();group.add(robe);robe.add(head)
robe.rotation.order=head.rotation.order='YXZ';head.position.set(0,neck,0)
function pose(s,t){
  group.position.set(s.x,0,s.z);group.rotation.y=s.yaw
  const breath=s.calm?0:sin(t*1.05)
  robe.position.y=.1+.016*breath+(s.calm?0:.006*sin(t*.37))
  robe.rotation.set(.16*(s.nod??0)+(s.lean??0),.3*(s.turn??0)+(s.calm?0:.035*sin(t*.31)),s.calm?0:.022*sin(t*.55+.8))
  head.rotation.set(.84*(s.nod??0),s.ahead??0,0)
  group.updateMatrixWorld(true)
}
const dt=1/60
function run(name,frames,motion,{wind=1,calm=false}={}){
  const c=new Cloth();c.bind(R);c.wind=wind
  const rows=[];let deep={robe:0,shawl:0,hood:0},worst=0,nan=false,ms=[],fastest=0
  for(let f=0;f<=frames;f++){
    const t=f*dt,s={...motion(t),calm}
    pose(s,t)
    c.step(s.dt??dt,robe.matrixWorld,head.matrix,s.stir??0,t)
    ms.push(c.stats.ms)
    const m=c.measure();worst=max(worst,c.depth());for(const p in deep)deep[p]=max(deep[p],c.depth(p))
    for(const p of ['robe','shawl','hood']){const [a,e]=R.span[p],all=[];for(let i=a;i<e;i++){const w=c.data[(1024+i)*4+3];if(!Number.isFinite(w))nan=true;all.push(2*Math.acos(Math.min(1,Math.abs(w))))}all.sort((x,y)=>x-y);m[p].bend=all[all.length-1];m[p].bend95=all[Math.floor(all.length*.95)]}
    for(const p of ['robe','shawl','hood']){fastest=max(fastest,m[p].fast);if(!Number.isFinite(m[p].off+m[p].fast))nan=true}
    // Along and across its going, in its own frame: the mean offset of each piece's free points.
    const mean={}
    for(const p of ['robe','shawl','hood']){const [a,e]=R.span[p];let x=0,y=0,z=0,n=0;for(let i=a;i<e;i++)if(!R.held[i]){x+=c.x[i*3]-R.rest[i*3];y+=c.x[i*3+1]-R.rest[i*3+1];z+=c.x[i*3+2]-R.rest[i*3+2];n++}mean[p]=[x/n,y/n,z/n]}
    rows.push({t,m,mean,s})
  }
  ms.sort((a,b)=>a-b)
  return {name,rows,worst,deep,nan,fastest,ms:{mean:ms.reduce((a,b)=>a+b)/ms.length,p95:ms[Math.floor(ms.length*.95)],max:ms[ms.length-1]},resets:c.stats.resets}
}
// Settled: from `from`, the last moment a piece's mean offset or mean speed was above 10 % of its peak after `from`
// (and above a floor: 2 mm, 1 cm/s, below which nothing shows).
function settle(r,p,from){
  const after=r.rows.filter(x=>x.t>=from)
  const po=max(...after.map(x=>x.m[p].off)),ps=max(...after.map(x=>x.m[p].speed))
  let last=from
  for(const x of after)if(x.m[p].off>max(.1*po,.002)||x.m[p].speed>max(.1*ps,.01))last=x.t
  return {t:last-from,peakOff:po,peakSpeed:ps}
}
const at=(r,t)=>r.rows[Math.round(t/dt)]
const cm=v=>(v*100).toFixed(1)
const out=[]

// 1. Glide forward (+z, its facing) to 0.6 m/s, hold, stop. Glide's own limits: it gathers at most 1 m/s², sheds 1.4.
{
  const v=t=>t<1?0:t<1.6?.6*smooth(t,1,1.6):t<4?.6:t<4.45?.6*(1-smooth(t,4,4.45)):0
  let z=0
  const r=run('glide',600,t=>{z+=v(t)*dt;return {x:0,z,yaw:0,lean:Math.min(.1,.03*v(t))}},{wind:0,calm:true})
  out.push(r)
  log(`\n## Glide 0.6 m/s, then stop (no wind, no breath)`)
  const g=at(r,3.9)
  for(const p of ['robe','shawl','hood'])log(`- ${p}: surface turns up to ${(max(...r.rows.map(x=>x.m[p].bend))*180/PI).toFixed(0)}° (its normals; 95th percentile of points, at worst ${(max(...r.rows.map(x=>x.m[p].bend95))*180/PI).toFixed(0)}°)`)
  for(const p of ['robe','shawl','hood'])log(`- ${p}: going, trails ${cm(-g.mean[p][2])} cm back and lifts ${cm(g.mean[p][1])} cm (mean of free points; farthest ${cm(g.m[p].far)} cm)`)
  for(const p of ['robe','shawl','hood']){
    const after=r.rows.filter(x=>x.t>=4),fwd=max(...after.map(x=>x.mean[p][2])),s=settle(r,p,4.45),trail=-g.mean[p][2]
    log(`- ${p}: after the stop swings ${cm(fwd)} cm past its drape (mean; ${(100*fwd/trail).toFixed(0)} % of its trail), settles in ${s.t.toFixed(2)} s (peak mean offset ${cm(s.peakOff)} cm)`)
  }
}
// 2. A half turn in one second (harder than Glide allows: 1.1 rad/s at most), then still.
{
  const r=run('turn',480,t=>({x:0,z:0,yaw:PI*smooth(t,1,2),ahead:.5*(smooth(t,.8,1.4)-smooth(t,1.6,2.2))}),{wind:0,calm:true})
  out.push(r)
  log(`\n## Half turn in 1 s, then still (no wind, no breath)`)
  for(const p of ['robe','shawl','hood']){
    const during=r.rows.filter(x=>x.t>=1&&x.t<=2.2),side=max(...during.map(x=>hypot(x.mean[p][0],x.mean[p][2]))),s=settle(r,p,2)
    log(`- ${p}: swings out ${cm(side)} cm (mean, sideways+back; farthest point ${cm(max(...during.map(x=>x.m[p].far)))} cm), fastest point ${max(...during.map(x=>x.m[p].fast)).toFixed(2)} m/s, settles ${s.t.toFixed(2)} s after the turn ends`)
  }
}
// 2b. A half turn as Glide would turn it (at most 1.1 rad/s, gathered at 2.2 rad/s²), the hood leading.
{
  let y=0,w=0,ah=0
  // The hood leads as Glide leads it: toward the way it is turning, at most 0.62 rad ahead, eased at 1.4 rad/s at most.
  const r=run('turn-glide',480,t=>{const want=t>1?PI:0,err=want-y;w+=Math.max(-2.2*dt,Math.min(2.2*dt,Math.max(-1.1,Math.min(1.1,err*1.7))-w));y+=w*dt
    const to=Math.max(-.62,Math.min(.62,err));ah+=Math.max(-1.4*dt,Math.min(1.4*dt,(to-ah)*(1-Math.exp(-dt*3.4))));return {x:0,z:0,yaw:y,ahead:ah}},{wind:0,calm:true})
  out.push(r)
  log(`\n## Half turn as Glide turns (1.1 rad/s at most), then still`)
  const end=r.rows.find(x=>x.t>1&&Math.abs(PI-x.s.yaw)<.05)?.t??4
  for(const p of ['robe','shawl','hood']){
    const during=r.rows.filter(x=>x.t>=1&&x.t<=end+.3),s=settle(r,p,end)
    log(`- ${p}: swings out ${cm(max(...during.map(x=>hypot(x.mean[p][0],x.mean[p][2]))))} cm (mean; farthest point ${cm(max(...during.map(x=>x.m[p].far)))} cm), settles ${s.t.toFixed(2)} s after the turn ends (${end.toFixed(2)} s)`)
  }
}
// 3. The hood dips (a nod of 0.5, as springy as small.ts's) and comes back up.
{
  let n=0,nv=0
  const r=run('dip',360,t=>{const to=t>1&&t<2.5?.5:0,w=6.5;nv+=((to-n)*w*w-2*.88*w*nv)*dt;n+=nv*dt;return {x:0,z:0,yaw:0,nod:n}},{wind:0,calm:true})
  out.push(r)
  log(`\n## Hood dip (bow 0.5 and back)`)
  const lagged=max(...r.rows.map(x=>x.m.hood.far)),s=settle(r,'hood',2.9)
  log(`- hood fringe: farthest from its drape ${cm(lagged)} cm, fastest ${max(...r.rows.map(x=>x.m.hood.fast)).toFixed(2)} m/s, settles ${s.t.toFixed(2)} s after the hood is back`)
  log(`- shawl, robe stirred by the bow of the body: ${cm(max(...r.rows.map(x=>x.m.shawl.far)))} / ${cm(max(...r.rows.map(x=>x.m.robe.far)))} cm at most`)
}
// 4. Idle 10 s: breathing, swaying, the wind; a gust (stir) at 5 s for 1.5 s.
{
  const r=run('idle',720,t=>({x:0,z:0,yaw:0,stir:t>5&&t<6.5?1:0}),{wind:1})
  out.push(r)
  log(`\n## Idle 10 s, breath and wind, a gust at 5–6.5 s`)
  for(const p of ['robe','shawl','hood']){
    const calm=r.rows.filter(x=>x.t>1.5&&x.t<5),gust=r.rows.filter(x=>x.t>=5&&x.t<7)
    log(`- ${p}: in the breath and wind moves ${cm(Math.min(...calm.map(x=>x.m[p].off)))}–${cm(max(...calm.map(x=>x.m[p].off)))} cm (mean), ${max(...calm.map(x=>x.m[p].speed)).toFixed(3)} m/s; in the gust up to ${cm(max(...gust.map(x=>x.m[p].far)))} cm, ${max(...gust.map(x=>x.m[p].fast)).toFixed(2)} m/s`)
  }
}
// 5. A hitch (0.5 s frame) and a jump (5 m): it must start again on its drape, nothing strange.
{
  const r=run('hitch',240,t=>({x:t>2?5:0,z:0,yaw:t>2?1:0,dt:Math.abs(t-1)<dt/2?.5:Math.abs(t-3)<dt/2?.15:dt}),{wind:1})
  out.push(r)
  log(`\n## Hitch (0.5 s, then 0.15 s frame) and a 5 m jump: resets ${r.resets}, largest offset after ${cm(max(...r.rows.filter(x=>x.t>1).map(x=>max(x.m.robe.far,x.m.shawl.far,x.m.hood.far))))} cm`)
}
log(`\n## Every run`)
log(`- NaN or non-finite: ${out.some(r=>r.nan)?'YES':'none'}; fastest point (frame to frame, in its body's frame) per run: ${out.map(r=>r.name+' '+r.fastest.toFixed(2)).join(', ')} m/s`)
log(`- deepest into the robe beyond what each point is allowed (after each frame): ${['robe','shawl','hood'].map(p=>p+' '+(max(...out.map(r=>r.deep[p]))*1000).toFixed(1)).join(', ')} mm; by run: ${out.map(r=>r.name+' '+(r.worst*1000).toFixed(1)).join(', ')}`)
// Timing: a tight loop, after warming up, at 60 fps steps (one frame = ${'2'} substeps).
{
  const c=new Cloth();c.bind(R);let tt=0
  for(let i=0;i<300;i++){pose({x:0,z:i*.01,yaw:i*.01},tt+=dt);c.step(dt,robe.matrixWorld,head.matrix,0,tt)}
  const n=3000,s=performance.now()
  let own=0
  for(let i=0;i<n;i++){pose({x:0,z:i*.01,yaw:sin(i*.02)},tt+=dt);c.step(dt,robe.matrixWorld,head.matrix,0,tt);own+=c.stats.ms}
  const per=(performance.now()-s)/n
  log(`- the step alone: ${(own/n).toFixed(3)} ms mean`)
  log(`- time per frame (node ${process.version}, this machine, 60 fps, one substep a frame): ${per.toFixed(3)} ms mean over ${n} frames (incl. posing); in the runs above mean ${(out.reduce((a,r)=>a+r.ms.mean,0)/out.length).toFixed(3)} ms, p95 ${max(...out.map(r=>r.ms.p95)).toFixed(3)} ms`)
}
writeFileSync(join(here,'numbers.txt'),lines.join('\n')+'\n')
