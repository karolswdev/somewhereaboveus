// r23 stream T, item 7: the walk (route.ts) on its own, at 60 Hz, no game: codex's stop case and turns of 100 to 175
// degrees, walked at once at 2 and 3.4 m/s with the way back a little to one side, stopped 0.5, 1 and 2.5 m past the turn.
//   node analysis/qa/cord/r23/T/B/bench.mjs [path to another route.ts]      (plans: bench.py)
import {build} from 'esbuild'
import {mkdirSync,writeFileSync} from 'node:fs'
const src=process.argv[2]||'src/cord/route.ts',tag=process.argv[3]||'after'
const b=await build({entryPoints:[src],bundle:true,format:'esm',write:false,platform:'node'})
const {Route}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'))
const dt=1/60,dir='analysis/qa/cord/r23/T/bench';mkdirSync(dir,{recursive:true})
function walk(path,speed,rest=2,floor=()=>0){
  const r=new Route(),w=[];r.push(0,0,-.6,'gate',0,true);r.door=0;r.push(0,0,-.3,'floor',0,true)
  let [x,z]=path[0],cuts=0,most=0
  const step=(nx,nz)=>{const vx=(nx-x)/dt,vz=(nz-z)/dt;x=nx;z=nz;w.push([x,z]);const lv=floor(x,z),n0=r.n
    if(!r.retract(x,z,vx,vz,dt))r.record(x,lv,z,lv);if(r.cutLoop(x,lv,z,dt,()=>0,vx,vz))cuts++;most=Math.max(most,n0-r.n);r.smoothNewest(dt)}
  const len=()=>{let d=Math.hypot(x-r.last.x,z-r.last.z);for(let i=1;i<r.n;i++)d+=Math.hypot(r.c[i].x-r.c[i-1].x,r.c[i].z-r.c[i-1].z);return d}
  for(let i=1;i<path.length;i++){if(!path[i]){for(let t=0;t<2;t+=dt)step(x,z);continue}const [bx,bz]=path[i];for(;;){const d=Math.hypot(bx-x,bz-z),s=speed*dt;if(d<=s){step(bx,bz);break}step(x+(bx-x)*s/d,z+(bz-z)*s/d)}}
  const l0=len(),snap=[]
  for(let t=0;t<rest;t+=dt)step(x,z)
  return {r,w,cuts,most,before:l0,after:len(),x,z}
}
function measure({r,x,z}){
  const F=Float32Array,n=3000,R={x:new F(n),z:new F(n),lv:new F(n),yr:new F(n),kd:new Uint8Array(n),key:new F(n)}
  const c=r.sample(0,{x,z,y:0,s:r.last.s+Math.hypot(x-r.last.x,z-r.last.z),kind:'floor',level:0,age:0,locked:false,rounded:false},R,.05,n),p=[]
  for(let i=0;i<c;i++)if(!p.length||Math.hypot(R.x[i]-p.at(-1)[0],R.z[i]-p.at(-1)[1])>1e-3)p.push([R.x[i],R.z[i]])
  // The tightest bend: turning over a 0.12 m window, as a radius.
  let tight=Infinity,at
  const s=[0];for(let i=1;i<p.length;i++)s.push(s[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
  const h=[];for(let i=1;i<p.length;i++)h.push(Math.atan2(p[i][1]-p[i-1][1],p[i][0]-p[i-1][0]))
  for(let i=1;i<h.length;i++){let acc=0,j=i;for(;j<h.length&&s[j]-s[i]<.12;j++)acc+=Math.atan2(Math.sin(h[j]-h[j-1]),Math.cos(h[j]-h[j-1]));if(j>=h.length)break
    const rad=.12/Math.max(1e-6,Math.abs(acc));if(rad<tight){tight=rad;at=p[i]}}
  let mono=true;for(let i=1;i<r.n;i++)if(!(r.c[i].s>r.c[i-1].s))mono=false
  return {p,tight:+tight.toFixed(3),at:at?.map(v=>+v.toFixed(2)),mono}
}
const seg=(q,a,b)=>{const ux=b[0]-a[0],uz=b[1]-a[1],l=ux*ux+uz*uz||1e-9,t=Math.max(0,Math.min(1,((q[0]-a[0])*ux+(q[1]-a[1])*uz)/l));return Math.hypot(a[0]+ux*t-q[0],a[1]+uz*t-q[1])}
const rows=[],cells=[]
for(const [wide,back] of [[.43,2.2],[.43,2.8],[.44,3.4],[.5,2.8]]){const m=walk([[0,0],[0,6],[wide,6],[wide,6-back]],2);rows.push({case:`codex stop: ${wide} m hairpin, ${back} m back, stop`,before:+m.before.toFixed(2),after:+m.after.toFixed(2),cuts:m.cuts,...measure(m),p:undefined});cells.push([m,`stop ${wide} ${back}`])}
for(const speed of [2,3.4])for(const deg of [100,120,145,155,165,175])for(const past of [.5,1,2.5]){
  const a=deg*Math.PI/180,m=walk([[0,0],[0,4],[Math.sin(a)*past,4+Math.cos(a)*past]],speed),q=measure(m)
  let dev=0;for(const w of m.w){let d=9;for(let i=1;i<q.p.length;i++)d=Math.min(d,seg(w,q.p[i-1],q.p[i]));dev=Math.max(dev,d)}
  rows.push({case:`${speed} m/s, ${deg} deg, ${past} m past`,tight:q.tight,at:q.at,dev:+dev.toFixed(2),cuts:m.cuts,mono:q.mono,n:m.r.n});cells.push([m,`${speed} ${deg} ${past}`])
}
// codex's cases in the round-23 review of the diff: what is let go, what is still unlocked after 6 s, does it cross itself.
const crossings=p=>{let k=0;for(let i=0;i<p.length-3;i++)for(let j=i+2;j<p.length-1;j++){const [ax,az]=p[i],ux=p[i+1][0]-ax,uz=p[i+1][1]-az,[bx,bz]=p[j],vx=p[j+1][0]-bx,vz=p[j+1][1]-bz,d=ux*vz-uz*vx;if(Math.abs(d)<1e-12)continue;const t=((bx-ax)*vz-(bz-az)*vx)/d,q=((bx-ax)*uz-(bz-az)*ux)/d;if(t>=0&&t<=1&&q>=0&&q<=1)k++}return k}
const turned=(a,d,b)=>[[0,0],[0,a],[Math.sin(d*Math.PI/180)*b,a+Math.cos(d*Math.PI/180)*b]]
for(const [name,path,speed,step] of [['slant to the other leg',[[0,0],[0,6],[.6,6],[.6,5],[.29,4.85]],2],['step after a turn',[[0,0],[0,3],[2,3]],.8,.34],['step soon after a turn',[[0,0],[0,3],[4,3]],2,.2],
  ['165 deg, 1.5 m, stop',turned(4,165,1.5),2],['touch and turn back',[[0,0],[0,6],[.6,6],[.6,4],[0,4],[.6,4]],2],['interrupted retrace',[[0,0],[0,6],[.6,6],[.6,5.3],[.28,5.3],[.28,4.74],null,[.28,4.5]],2],['five legs',[[0,0],[1,0],[1,1],[0,1],[0,2],[1,2],[1,3]],3.4],['0.51 m aside, 155 deg back',[[0,0],[0,6],[.51,6],[.51+Math.sin(155*Math.PI/180)*2.5,6+Math.cos(155*Math.PI/180)*2.5]],2]]){
  const m=walk(path,speed,6,step===undefined?undefined:(x,z)=>z>2.9&&x>step?.32:0),q=measure(m)
  rows.push({case:name,cuts:m.cuts,most:m.most,open:m.r.c.slice(1,m.r.n).filter(k=>!k.locked).length,crossings:crossings(q.p),before:+m.before.toFixed(2),after:+m.after.toFixed(2),tight:q.tight,at:q.at,mono:q.mono});cells.push([m,name])
}
writeFileSync(`${dir}/${tag}-plans.json`,JSON.stringify(cells.map(([m,name])=>({name,w:m.w,p:measure(m).p,c:m.r.c.slice(0,m.r.n).map(k=>[k.x,k.z,+k.rounded])}))))
writeFileSync(`${dir}/${tag}.json`,JSON.stringify(rows,null,1))
console.log(rows.map(r=>JSON.stringify(r)).join('\n'))
