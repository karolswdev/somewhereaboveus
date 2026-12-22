// r23 stream T: a walk recorded in the game (seq/*.json, `dbg`) replayed through route.ts alone. What is rounded, and when.
//   node analysis/qa/cord/r24/T/B/replay.mjs <seq json> [from metres] 
import {build} from 'esbuild'
import {mkdirSync,writeFileSync} from 'node:fs'
const src='src/cord/route.ts'
const b=await build({entryPoints:[src],bundle:true,format:'esm',write:false,platform:'node'})
const {Route}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'))
import {readFileSync} from 'node:fs'
const j=JSON.parse(readFileSync(process.argv[2])),r=new Route(),t=j.dbg,[x0,z0]=t[0]
r.push(j.crumbs[0][0],0,j.crumbs[0][1],'gate',0,true);r.push(j.crumbs[1][0],0,j.crumbs[1][1],'gate',0,true);r.door=1
{const a=r.last,l=Math.hypot(x0-a.x,z0-a.z);for(let s=.3;s<l;s+=.2)r.push(a.x+(x0-a.x)*s/l,t[0][3],a.z+(z0-a.z)*s/l,'floor',t[0][3],s<l-1.5)}
let clock=0,[px,pz]=t[0]
for(const f of ['wheel','fillet']){const g=r[f].bind(r);r[f]=(i,q)=>{const k=[r.c[i].x.toFixed(2),r.c[i].z.toFixed(2)],l=r.c[i].locked,n=r.n,o=g(i,q);console.log(clock.toFixed(2),f,i,'of',n,'at',...k,l?'locked':'',q?.toFixed(2)??'',o,'now',px,pz);return o}}
let at=0
for(const [x,z,dt,level] of t){clock+=dt;const vx=(x-px)/dt,vz=(z-pz)/dt;if(Math.hypot(vx,vz)>.1&&clock-at>.12&&process.argv[3]){at=clock;console.log(clock.toFixed(2),'walk',x,z,'v',vx.toFixed(1),vz.toFixed(1),'n',r.n)}
  px=x;pz=z;const n=r.n;if(!r.retract(x,z,vx,vz))r.record(x,level,z,level);else if(r.n<n)console.log(clock.toFixed(2),'reeled',n,'->',r.n,'to',r.last.x.toFixed(2),r.last.z.toFixed(2));r.cutLoop(x,level,z,dt,()=>0,vx,vz)&&console.log(clock.toFixed(2),'cut');r.smoothNewest(dt)}
r.c.slice(0,r.n).forEach((k,i,c)=>{if(!i||i>r.n-2)return;const a=c[i-1],b=c[i+1],h=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x),d=h(k,b)-h(a,k),q=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))*180/Math.PI;if(q>22)console.log('ELBOW',i,k.x.toFixed(2),k.z.toFixed(2),q.toFixed(0))})
