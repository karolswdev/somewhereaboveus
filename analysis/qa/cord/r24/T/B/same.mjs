// r24 stream T: the same walks through round 23's route.ts and this one: is the laid walk the same, crumb for crumb?
//   node .../same.mjs <old route.ts> <new route.ts>
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
const load=async src=>{const b=await build({entryPoints:[src],bundle:true,format:'esm',write:false,platform:'node'});return (await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'))).Route}
const [A,B]=[await load(process.argv[2]),await load(process.argv[3])]
const run=(Route,walk)=>{const r=new Route(),[x0,z0]=walk[0];r.push(x0,0,z0+.6,'gate',0,true);r.door=0;r.push(x0,0,z0+.3,'floor',0,true);let px=x0,pz=z0
  const locked=new Map();let moved=0
  for(const [x,z,dt,lv=0] of walk){const vx=(x-px)/dt,vz=(z-pz)/dt;px=x;pz=z;if(!r.retract(x,z,vx,vz,dt))r.record(x,lv,z,lv);r.cutLoop(x,lv,z,dt,()=>0,vx,vz);r.smoothNewest(dt)
    // F2: what has locked never moves again.
    for(let i=0;i<r.n;i++){const k=r.c[i];if(!k.locked)continue;const o=locked.get(k.s);if(o)moved=Math.max(moved,Math.hypot(o[0]-k.x,o[1]-k.z));else locked.set(k.s,[k.x,k.z])}}
  const c=r.c.slice(0,r.n).map(k=>[k.x,k.z]);let worst=0,sum=0,far=0;const seg=(p,a,b)=>{const ux=b[0]-a[0],uz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*ux+(p[1]-a[1])*uz)/(ux*ux+uz*uz||1e-9)));return Math.hypot(a[0]+ux*t-p[0],a[1]+uz*t-p[1])}
  for(const w of walk){let d=9;for(let i=1;i<c.length;i++)d=Math.min(d,seg(w,c[i-1],c[i]));d=Math.min(d,Math.hypot(w[0]-px,w[1]-pz));worst=Math.max(worst,d);sum+=d}
  return {c,worst,mean:sum/walk.length,moved}}
const dt=1/60,go=(yawAt,secs,v,w=[],x=0,z=0)=>{for(let t=0;t<secs;t+=dt){const y=yawAt(t/secs);x-=Math.sin(y)*v*dt;z-=Math.cos(y)*v*dt;w.push([x,z,dt])}for(let t=0;t<1.5;t+=dt)w.push([x,z,dt]);return w}
const curve=go(t=>t<.2?0:t<.75?(t-.2)/.55*1.7:1.7,4.2,3.55),end=curve.at(-1),strafe=go(()=>1.7+Math.PI*1.5,1.2,3.55,curve.slice(),end[0],end[1])
const cases={'F1 the curve':curve,'F2 the curve, then 4 m sideways':strafe}
for(const v of ['near-2','far-5'])cases['villa as recorded, '+v]=JSON.parse(readFileSync(`/Users/karol/dev/my-world/.claude/worktrees/silver-cord/analysis/qa/cord/r23/T/after/seq/27-villa-cord-behind-${v}.json`)).dbg
if(process.argv[4])for(const v of ["near-2"])cases["apex as recorded, "+v]=JSON.parse(readFileSync(process.argv[4])).dbg
for(const [name,w] of Object.entries(cases)){const a=run(A,w),b=run(B,w),same=a.c.length===b.c.length&&a.c.every((k,i)=>k[0]===b.c[i][0]&&k[1]===b.c[i][1])
  let far=0;for(const p of b.c){far=Math.max(far,Math.min(...a.c.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1]))))}
  console.log(name.padEnd(36),same?'IDENTICAL':'differs (at most '+far.toFixed(3)+' m)','| off the walk, mean/max',a.mean.toFixed(3)+'/'+a.worst.toFixed(3),'->',b.mean.toFixed(3)+'/'+b.worst.toFixed(3),'| locked crumbs moved',a.moved,b.moved)}
