// A phone-shaped picture: does a question come to somebody who comes in, walks a little and stops, and is it whole in the picture?
//   SKY_URL=http://localhost:6021 ROOMS=valley,villa PITCH=-.1,-.3 node analysis/qa/cord/r24/playthrough/phone.mjs
import {open as open0} from '../../r21/A/lib.mjs'
import {enter,rows,upTo} from './lib.mjs'
import {writeFileSync} from 'node:fs'
const dir='analysis/qa/cord/r24/playthrough/phone',[w,h]=(process.env.SIZE||'390x844').split('x').map(Number),out=[],g=await open0(dir,{width:w,height:h}),{page,errors,shot,wait}=g
for(const room of (process.env.ROOMS||'valley,villa').split(','))for(const pitch of (process.env.PITCH||'-.1,-.3').split(',').map(Number)){
  await enter(g,room,2)
  await page.keyboard.down('KeyW');const t0=Date.now();while(Date.now()-t0<+(process.env.WALK||1500)){await page.evaluate(()=>{const {story:s,engine:e}=audit,p=e.camera.position,L=s.ways?.line;if(!L)return;let n=0,b=1e9;L.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<b){b=d;n=i}});const q=L[Math.min(L.length-1,n+3)];e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.1});await wait(50)}await page.keyboard.up('KeyW')
  await page.evaluate(q=>{audit.engine.pitch=q},pitch);const t=Date.now(),ok=await upTo(page,wait,1,25),s=+((Date.now()-t)/1000).toFixed(1);await wait(900);await shot(`${room}-${pitch}`)
  const r=await rows(page),up=r.find(x=>x.UP);out.push({room,pitch,ok,s,up:up?.UP,d3:up?.d3,fr:up?.fr,face:up?.face,end:ok?undefined:r.at(-1)});console.log(JSON.stringify(out.at(-1)));writeFileSync(`${dir}/${room}-${pitch}.json`,JSON.stringify(r))
}
console.log('errors',errors.length);writeFileSync(dir+'/phone.json',JSON.stringify(out,null,1));await g.browser.close()
