// r23 stream T: the same, with the stop case (F2-stop) at the end.
// r21 stream B: codex's acceptance test in the Skymall. Walk a curve, turn round, strafe 4 m and stop.
// The far cord must stay exactly where it was walked; the near part follows, breathes and settles.
//   node analysis/qa/cord/r24/T/B/accept.mjs     (Vite on 6013)
import {mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {open,drift} from './lib.mjs'
const dir='analysis/qa/cord/r24/T/'+(process.argv[2]||'accept');mkdirSync(dir,{recursive:true})
const o=await open(),{page,wait,look,back,tele,enter,far}=o
const log=[],walked=[]
const shot=async name=>{await page.screenshot({path:`${dir}/${name}.jpg`,quality:80});log.push({name,...await tele()})}
const pos=()=>page.evaluate(()=>{const p=audit.engine.camera.position;return [p.x,p.z]})
await enter('mall');await wait(2500)
await shot('00-arrive')
// Forward, then a long bend to the left, then on.
const y0=await page.evaluate(()=>audit.engine.yaw)
await page.keyboard.down('KeyW')
for(let i=0;i<70;i++){
  const t=i/70,yaw=y0+(t<.2?0:t<.75?(t-.2)/.55*1.7:1.7)
  await look(yaw,-.08);walked.push(await pos());await wait(60)
}
await page.keyboard.up('KeyW')
await wait(1500)
walked.push(await pos())
const snap0=await far(3)
// Looking back over the curve just walked.
const b=await back()
await look(b,-.32);await wait(500);await shot('01-curve-back')
await look(b+.5,-.25);await wait(300);await shot('02-curve-back-wide')
// Spin on the spot, twice round, looking at the floor near the feet and then along the cord.
const spin0=await far(.8)
for(let i=0;i<16;i++){await look(b+Math.PI*i/4,-.5);await wait(70);if(i%2===0)await shot(`03-spin-${String(i).padStart(2,'0')}`)}
await look(b,-.3);await wait(1200)
const spin1=await far(.8)
log.push({name:'F2-spin',...drift(spin0,spin1)})
await shot('04-after-spin')
// Strafe 4 m (facing back along the cord), and stop.
const s0=await far(3),at=await pos()
await page.keyboard.down('KeyA')
for(let i=0;i<40;i++){await wait(30);const p=await pos();walked.push(p);if(Math.hypot(p[0]-at[0],p[1]-at[1])>=4)break}
await page.keyboard.up('KeyA')
for(let i=0;i<8;i++){await wait(150);await shot(`05-strafe-stop-${String(i).padStart(2,'0')}`)}
const s1=await far(3)
log.push({name:'F2-strafe',strafed:+Math.hypot((await pos())[0]-at[0],(await pos())[1]-at[1]).toFixed(2),...drift(s0,s1)})
log.push({name:'F2-whole-walk-since-curve',...drift(snap0,await far(3))})
// F1: how far the laid cord lies from where the visitor actually walked.
const crumbs=await page.evaluate(()=>{const r=audit.story.thread.walk;return r.c.slice(0,r.n).map(k=>[k.x,k.z,k.kind])})
const floor=crumbs.filter(k=>k[2]!=='gate')
const seg=(p,a,b)=>{const ux=b[0]-a[0],uz=b[1]-a[1],l2=ux*ux+uz*uz||1e-9,t=Math.max(0,Math.min(1,((p[0]-a[0])*ux+(p[1]-a[1])*uz)/l2));return Math.hypot(a[0]+ux*t-p[0],a[1]+uz*t-p[1])}
const dev=walked.map(p=>{let m=Infinity;for(let i=1;i<floor.length;i++)m=Math.min(m,seg(p,floor[i-1],floor[i]));return m})
// The turns along each: heading change over every metre.
const turns=pts=>{let n=0,acc=0,run=0,h0=null;for(let i=1;i<pts.length;i++){const dx=pts[i][0]-pts[i-1][0],dz=pts[i][1]-pts[i-1][1],l=Math.hypot(dx,dz);if(l<.02)continue;const h=Math.atan2(dx,dz);if(h0!==null){let d=h-h0;d=Math.atan2(Math.sin(d),Math.cos(d));acc+=d}h0=h;run+=l}return +(acc*180/Math.PI).toFixed(1)}
const walkedTurn=turns(walked.slice(0,71))
const nearest=p=>{let b=0,m=Infinity;floor.forEach((k,i)=>{const d=Math.hypot(k[0]-p[0],k[1]-p[1]);if(d<m){m=d;b=i}});return b}
const cordCurve=floor.slice(nearest(walked[0]),nearest(walked[70])+1)
log.push({name:'F1',meanDeviationM:+(dev.reduce((a,b)=>a+b,0)/dev.length).toFixed(3),maxDeviationM:+Math.max(...dev).toFixed(3),
  walkedTurnDeg:walkedTurn,cordTurnDeg:turns(cordCurve),
  // (r22 T: the same, ending a little before the walked curve's last sample, where the strafe that follows it begins and a turn there may now be rounded.)
  walkedTurnTo64:turns(walked.slice(0,65)),cordTurnTo64:turns(floor.slice(nearest(walked[0]),nearest(walked[64])+1)),samples:walked.length,crumbs:crumbs.length})
// F2-stop (r22 review, 7): 6 m out, a turn back 0.43 m to one side, 2.8 m back, and stop. Carried along that line at 2 m/s
// (a frame at a time, no key: it has to be 0.43 m), then stood for 2.5 s. Nothing of the walk may be let go.
await enter('procession');await enter('mall');await wait(2500)
const stop=await page.evaluate(()=>new Promise(done=>{
  const e=audit.engine,c=e.camera.position,t=audit.story.thread,r=t.walk,y=e.yaw,f=[-Math.sin(y),-Math.cos(y)],s=[Math.cos(y),-Math.sin(y)],o=[c.x,c.z],pts=[[0,0],[6,0],[6,.43],[3.2,.43]]
  const at=(d)=>{for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<=l)return [a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l];d-=l}return null}
  const len=()=>+t.paid.toFixed(3),cuts=[],let0=r.let.bind(r);r.let=(i,j,q)=>{cuts.push([i,j]);return let0(i,j,q)}
  let last=performance.now(),d=0,still=0,moving
  const step=()=>{const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now
    const q=at(d+=2*dt)
    if(q){c.x=o[0]+f[0]*q[0]+s[0]*q[1];c.z=o[1]+f[1]*q[0]+s[1]*q[1]}
    else{if(!still){still=now;moving=len()}if(now-still>2500){delete r.let;return done({name:'F2-stop',paidOnStopping:moving,paidAfter2_5s:len(),letGo:cuts,
      tail:r.c.slice(Math.max(0,r.n-60),r.n).map(k=>[+k.x.toFixed(3),+k.z.toFixed(3),+k.rounded])})}}
    requestAnimationFrame(step)}
  step()}))
log.push(stop);await look(await page.evaluate(()=>audit.engine.yaw),-.75);await shot('06-stopped-beside-the-other-leg')
writeFileSync(`${dir}/log.json`,JSON.stringify(log,null,1))
// A plan of it: walked (orange) under the laid cord (white).
const all=[...walked,...floor.map(k=>[k[0],k[1]])],xs=all.map(p=>p[0]),zs=all.map(p=>p[1])
const x0=Math.min(...xs)-1,x1=Math.max(...xs)+1,z0=Math.min(...zs)-1,z1=Math.max(...zs)+1,S=600/Math.max(x1-x0,z1-z0)
const P=p=>`${((p[0]-x0)*S).toFixed(1)},${((p[1]-z0)*S).toFixed(1)}`
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${((x1-x0)*S).toFixed(0)}" height="${((z1-z0)*S).toFixed(0)}" style="background:#111">
<polyline points="${walked.map(P).join(' ')}" fill="none" fill-opacity="0" stroke="#f80" stroke-width="5" opacity=".6"/>
<polyline points="${floor.map(k=>P(k)).join(' ')}" fill="none" fill-opacity="0" stroke="#fff" stroke-width="1.5"/>
${floor.map(k=>`<circle cx="${P(k).split(',')[0]}" cy="${P(k).split(',')[1]}" r="1.6" fill="#8cf"/>`).join('')}
</svg>`
writeFileSync(`${dir}/plan.svg`,svg)
try{execFileSync('magick',[`${dir}/plan.svg`,`${dir}/plan.png`])}catch{}
console.log(JSON.stringify(log.filter(l=>l.name.startsWith('F')),null,1))
console.log(o.errors.length?'ERRORS '+o.errors.join(' | '):'no errors')
await o.browser.close()
