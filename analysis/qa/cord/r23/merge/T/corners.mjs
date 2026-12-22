// r22 stream T, item 6: the cord round a hard turn and a turn back. Uses stream B's round-21 lib (a Story Mode page and
// helpers). In the Skymall: walk 4 m, turn 90 degrees at once, walk 3.5 m, turn round 165 degrees at once (a little
// off the way it came), walk 2.5 m, stop. Then: the sharpest bend of the drawn cord (degrees per 5 cm reading), the
// corners found, how far the cord lies from the walk, and stills looking at each turn.
//   SKY_URL=http://localhost:5963 node analysis/qa/cord/r23/merge/T/B/corners.mjs [tag]
import {mkdirSync,writeFileSync} from 'node:fs'
import {open} from './lib.mjs'
const tag=(process.argv[2]||'after')+(process.env.ROOM?'-'+process.env.ROOM:'')
const dir=`analysis/qa/cord/r23/merge/T/corners/${tag}`;mkdirSync(dir,{recursive:true})
const o=await open(),{page,wait,look,enter}=o
const pos=()=>page.evaluate(()=>{const p=audit.engine.camera.position;return [p.x,p.z]})
await enter(process.env.ROOM||'mall');await wait(2500)
const walked=[]
// The cord's own CPU per frame, raw (thread.update timed each frame while walking).
await page.evaluate(()=>{const t=audit.story.thread,f=t.update.bind(t);window.__cost=[];t.update=(...a)=>{const t0=performance.now();const r=f(...a);window.__cost.push(performance.now()-t0);return r}})
const go=async(yaw,metres)=>{
  await look(yaw,-.08);const a=await pos()
  await page.keyboard.down('KeyW')
  for(let i=0;i<200;i++){await wait(30);const p=await pos();walked.push(p);if(Math.hypot(p[0]-a[0],p[1]-a[1])>=metres)break}
  await page.keyboard.up('KeyW')
}
const y0=await page.evaluate(()=>audit.engine.yaw)
await go(y0,4)
const corner1=await pos()
await go(y0+Math.PI/2,3.5)
const corner2=await pos()
await go(y0+Math.PI/2+Math.PI*165/180,2.5)
await wait(2000)
const m=await page.evaluate(()=>{
  const t=audit.story.thread,r=t.walk,F=Float32Array,n=1200
  const R={x:new F(n),z:new F(n),lv:new F(n),yr:new F(n),kd:new Uint8Array(n),key:new F(n)}
  const c=r.sample(Math.max(0,r.door),undefined,R,.05,n)
  let worst=0,at=-1;const h=[]
  for(let i=1;i<c;i++)h.push(Math.atan2(R.x[i]-R.x[i-1],R.z[i]-R.z[i-1]))
  // over each 10 cm (two readings) of the drawn cord
  for(let i=2;i<h.length;i++){let d=Math.abs(Math.atan2(Math.sin(h[i]-h[i-2]),Math.cos(h[i]-h[i-2])));if(d>worst){worst=d;at=i}}
  return {readings:c,worstDegPer10cm:+(worst*180/Math.PI).toFixed(1),at:[R.x[at],R.z[at]].map(v=>+v.toFixed(2)),
    crumbs:r.c.slice(0,r.n).map(k=>[+k.x.toFixed(3),+k.z.toFixed(3),k.kind,k.rounded,k.locked]),pts:Array.from({length:c},(_,i)=>[R.x[i],R.z[i]])}
})
const ribbon=await page.evaluate(()=>{const S=audit.story.thread.drape.strand,n=S.cord.geometry.drawRange.count/6+1,o=[];for(let i=0;i<n;i++)o.push([S.line[i*6+6],S.line[i*6+8],S.mark[i*6+1]].map(v=>+v.toFixed(3)));return o})
// The ribbon as drawn: the sharpest angle between two of its pieces, and the longest piece, within 6 m of the body.
let rb=0,rl=0
for(let i=1;i<ribbon.length-1;i++){if(ribbon[i][2]>6)break;const a=ribbon[i-1],b=ribbon[i],c=ribbon[i+1],h1=Math.atan2(b[0]-a[0],b[1]-a[1]),h2=Math.atan2(c[0]-b[0],c[1]-b[1]);rb=Math.max(rb,Math.abs(Math.atan2(Math.sin(h2-h1),Math.cos(h2-h1)))*180/Math.PI);rl=Math.max(rl,Math.hypot(c[0]-b[0],c[1]-b[1]))}
const seg=(p,a,b)=>{const ux=b[0]-a[0],uz=b[1]-a[1],l2=ux*ux+uz*uz||1e-9,t=Math.max(0,Math.min(1,((p[0]-a[0])*ux+(p[1]-a[1])*uz)/l2));return Math.hypot(a[0]+ux*t-p[0],a[1]+uz*t-p[1])}
const dev=walked.map(p=>{let d=Infinity;for(let i=1;i<m.pts.length;i++)d=Math.min(d,seg(p,m.pts[i-1],m.pts[i]));return d})
const cost=await page.evaluate(()=>{const c=window.__cost.slice().sort((a,b)=>a-b),q=p=>+c[Math.min(c.length-1,Math.floor(p*c.length))].toFixed(3);return {frames:c.length,p50:q(.5),p95:q(.95),max:+c[c.length-1].toFixed(3)}})
const res={tag,cost,ribbonSharpestJointDeg:+rb.toFixed(1),ribbonLongestPieceM:+rl.toFixed(2),worstDegPer10cm:m.worstDegPer10cm,worstAt:m.at,corner1,corner2,rounded:m.crumbs.filter(k=>k[3]).length,
  maxDeviationM:+Math.max(...dev).toFixed(3),meanDeviationM:+(dev.reduce((a,b)=>a+b,0)/dev.length).toFixed(3),errors:o.errors}
// Stills: from 2.5 m off each turn, looking down at it.
const at=async(c,name)=>{
  await page.evaluate(([x,z])=>{const e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-x,p.z-z);e.pitch=-Math.atan2(1.67,Math.hypot(p.x-x,p.z-z))},c)
  await wait(400);await page.screenshot({path:`${dir}/${name}.jpg`,quality:82})
}
await at(corner1,'01-the-right-angle');await at(corner2,'02-the-turn-back')
const all=[...walked,...m.pts],xs=all.map(p=>p[0]),zs=all.map(p=>p[1])
const x0=Math.min(...xs)-.5,x1=Math.max(...xs)+.5,z0=Math.min(...zs)-.5,z1=Math.max(...zs)+.5,S=700/Math.max(x1-x0,z1-z0)
const P=p=>`${((p[0]-x0)*S).toFixed(1)},${((p[1]-z0)*S).toFixed(1)}`
writeFileSync(`${dir}/plan.svg`,`<svg xmlns="http://www.w3.org/2000/svg" width="${((x1-x0)*S).toFixed(0)}" height="${((z1-z0)*S).toFixed(0)}" style="background:#111">
<polyline points="${walked.map(P).join(' ')}" fill="none" stroke="#f80" stroke-width="6" opacity=".55"/>
<polyline points="${m.pts.map(P).join(' ')}" fill="none" stroke="#fff" stroke-width="1.5"/>
${m.crumbs.map(k=>`<circle cx="${P(k).split(',')[0]}" cy="${P(k).split(',')[1]}" r="2.2" fill="${k[3]?'#4f4':'#8cf'}"/>`).join('')}</svg>`)
writeFileSync(`${dir}/result.json`,JSON.stringify({...res,ribbon,crumbs:m.crumbs},null,1))
console.log(JSON.stringify(res))
await o.browser.close()
