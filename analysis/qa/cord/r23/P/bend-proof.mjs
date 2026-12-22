import {performance as p} from 'node:perf_hooks'
function bend0(ax,az,bx,bz,cx,cz,dx,dz,t,out){
  const k=(x,z,x2,z2)=>Math.max(1e-4,Math.sqrt(Math.hypot(x2-x,z2-z)))
  const t1=k(ax,az,bx,bz),t2=t1+k(bx,bz,cx,cz),t3=t2+k(cx,cz,dx,dz),u=t1+(t2-t1)*t
  const l=(p,q,u0,u1)=>(u1-u)/(u1-u0)*p+(u-u0)/(u1-u0)*q
  const a1x=l(ax,bx,0,t1),a1z=l(az,bz,0,t1),a2x=l(bx,cx,t1,t2),a2z=l(bz,cz,t1,t2),a3x=l(cx,dx,t2,t3),a3z=l(cz,dz,t2,t3)
  const b1x=l(a1x,a2x,0,t2),b1z=l(a1z,a2z,0,t2),b2x=l(a2x,a3x,t1,t3),b2z=l(a2z,a3z,t1,t3)
  out[0]=l(b1x,b2x,t1,t2);out[1]=l(b1z,b2z,t1,t2)
  return out
}
const knot=(x,z,x2,z2)=>Math.max(1e-4,Math.sqrt(Math.hypot(x2-x,z2-z)))
function bendAt(ax,az,bx,bz,cx,cz,dx,dz,t1,t2,t3,t,out){
  const u=t1+(t2-t1)*t
  const p1=(t1-u)/(t1-0),q1=(u-0)/(t1-0),p2=(t2-u)/(t2-t1),q2=(u-t1)/(t2-t1),p3=(t3-u)/(t3-t2),q3=(u-t2)/(t3-t2)
  const a1x=p1*ax+q1*bx,a1z=p1*az+q1*bz,a2x=p2*bx+q2*cx,a2z=p2*bz+q2*cz,a3x=p3*cx+q3*dx,a3z=p3*cz+q3*dz
  const p4=(t2-u)/(t2-0),q4=(u-0)/(t2-0),p5=(t3-u)/(t3-t1),q5=(u-t1)/(t3-t1)
  const b1x=p4*a1x+q4*a2x,b1z=p4*a1z+q4*a2z,b2x=p5*a2x+q5*a3x,b2z=p5*a2z+q5*a3z
  out[0]=p2*b1x+q2*b2x;out[1]=p2*b1z+q2*b2z
}
const N=20000,R=()=>Math.random()*60-30,segs=[]
for(let i=0;i<N;i++){const x=R(),z=R(),d=()=>(Math.random()-.5)*(i%7?.5:0);const b=[x,z],a=[x+d(),z+d()],c=[x+d(),z+d()],e=[c[0]+d(),c[1]+d()];segs.push([...a,...b,...c,...e])}
let bad=0;const o=[0,0],q=[0,0]
for(const s of segs)for(let j=0;j<4;j++){bend0(...s,j/4,o);const t1=knot(s[0],s[1],s[2],s[3]),t2=t1+knot(s[2],s[3],s[4],s[5]),t3=t2+knot(s[4],s[5],s[6],s[7]);bendAt(...s,t1,t2,t3,j/4,q);if(!Object.is(o[0],q[0])||!Object.is(o[1],q[1]))bad++}
console.log('readings',N*4,'not bit-identical',bad)
const time=f=>{const t=p.now();for(let r=0;r<20;r++)f();return (p.now()-t)/20}
const f0=()=>{for(const s of segs)for(let j=0;j<4;j++)bend0(s[0],s[1],s[2],s[3],s[4],s[5],s[6],s[7],j/4,o)}
const f1=()=>{for(const s of segs){const t1=knot(s[0],s[1],s[2],s[3]),t2=t1+knot(s[2],s[3],s[4],s[5]),t3=t2+knot(s[4],s[5],s[6],s[7]);for(let j=0;j<4;j++)bendAt(s[0],s[1],s[2],s[3],s[4],s[5],s[6],s[7],t1,t2,t3,j/4,q)}}
time(f0);time(f1);console.log('ns a reading: now',(time(f0)/N/4*1e6).toFixed(0),'then',(time(f1)/N/4*1e6).toFixed(0))
