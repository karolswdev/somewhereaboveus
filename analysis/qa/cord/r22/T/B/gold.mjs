// r22 stream T, item 6: the play-through's own steering, reproduced in one room. Walk the gold as cord-night.mjs does
// (yaw set at the gold line two points on, every 90 ms), and turn round and walk backward for a second as its
// cord-behind stills do, then on. Then the drawn cord's sharpest bends, the crumbs, and stills looking back along it.
//   ROOM=villa SKY_URL=http://localhost:5943 node analysis/qa/cord/r22/T/B/gold.mjs [tag]
import {mkdirSync,writeFileSync} from 'node:fs'
import {open} from './lib.mjs'
const room=process.env.ROOM||'villa',tag=(process.argv[2]||'after')+'-'+room
const dir=`analysis/qa/cord/r22/T/corners/gold-${tag}`;mkdirSync(dir,{recursive:true})
const o=await open(),{page,wait,enter,follow,back,look}=o
await enter(room);await wait(2500)
await follow(3)
await page.evaluate(()=>{audit.engine.yaw+=Math.PI;audit.engine.pitch=-.55});await page.keyboard.down('KeyS');await wait(1000);await page.keyboard.up('KeyS')
await page.evaluate(()=>{audit.engine.yaw-=Math.PI;audit.engine.pitch=-.1})
await follow(2.5)
await wait(1800)
const m=await page.evaluate(()=>{
  const t=audit.story.thread,r=t.walk,F=Float32Array,n=1500
  const R={x:new F(n),z:new F(n),lv:new F(n),yr:new F(n),kd:new Uint8Array(n),key:new F(n)}
  const c=r.sample(Math.max(0,r.door),undefined,R,.05,n)
  const h=[];for(let i=1;i<c;i++)h.push(Math.atan2(R.x[i]-R.x[i-1],R.z[i]-R.z[i-1]))
  const bends=[]
  for(let i=2;i<h.length;i++){const d=Math.abs(Math.atan2(Math.sin(h[i]-h[i-2]),Math.cos(h[i]-h[i-2])))*180/Math.PI;if(d>25)bends.push([+d.toFixed(1),+R.x[i].toFixed(2),+R.z[i].toFixed(2)])}
  return {bends,crumbs:r.c.slice(0,r.n).map(k=>[+k.x.toFixed(3),+k.z.toFixed(3),k.kind[0],+k.rounded,+k.locked]),pts:Array.from({length:c},(_,i)=>[+R.x[i].toFixed(3),+R.z[i].toFixed(3)])}
})
const ribbon=await page.evaluate(()=>{const S=audit.story.thread.drape.strand,n=S.cord.geometry.drawRange.count/6+1,o=[];for(let i=0;i<n;i++)o.push([S.line[i*6+6],S.line[i*6+7],S.line[i*6+8],S.mark[i*6+1]].map(v=>+v.toFixed(3)));return o})
const worst=m.bends.reduce((a,b)=>Math.max(a,b[0]),0)
const b=await back()
await look(b,-.5);await wait(500);await page.screenshot({path:`${dir}/01-back-near.jpg`,quality:82})
await look(b,-.2);await wait(300);await page.screenshot({path:`${dir}/02-back-far.jpg`,quality:82})
writeFileSync(`${dir}/result.json`,JSON.stringify({tag,worstDegPer10cm:worst,bendsOver25:m.bends,crumbs:m.crumbs,ribbon},null,0))
console.log(JSON.stringify({tag,worstDegPer10cm:worst,bendsOver25:m.bends.length,crumbs:m.crumbs.length,rounded:m.crumbs.filter(k=>k[3]).length,errors:o.errors}))
await o.browser.close()
