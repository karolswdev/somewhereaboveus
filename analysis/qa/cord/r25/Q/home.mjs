// Stream H, round 24: questions really asked, then the walk home in the same sitting. What the stills hold with and
// without the small one, what taking it out costs, and where it is and faces at each line.
// Round 25, stream Q: the r24 script, writing here. SKY_URL=http://localhost:6111 OUT=home-phone W=390 H=844 ROOMS= ANSWERS='{...}' INTO=5 node …/home.mjs
import {open,ticket} from '../../r21/A/lib.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const dir='analysis/qa/cord/r25/Q/'+(process.env.OUT||'quick'),pitch=+(process.env.PITCH||-.2)
mkdirSync(dir,{recursive:true})
const {browser,page,errors,shot,wait}=await open(dir,{width:+(process.env.W||1280),height:+(process.env.H||720)})
const {route,beats}=await page.evaluate(async()=>{const m=await import('/src/cord/script.ts');return {route:[...m.route],beats:m.beats}})
const ask=Object.fromEntries(beats.filter(b=>b.ask).map(b=>[b.room,b.ask]))
const rooms=(process.env.ROOMS??'valley:2,villa:1,masks:1').split(',').filter(Boolean).map(r=>r.split(':'))
const save=async(name,url)=>{const d=await page.evaluate(async u=>{const b=await (await fetch(u)).blob();return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})},url);writeFileSync(`${dir}/${name}.jpg`,Buffer.from(d.split(',')[1],'base64'))}
const out={rooms:[],errors}
await ticket(page,16,4);await page.click('#story');await wait(1500)
await page.evaluate(n=>{window.__noraw=n},!process.env.RAW)
await page.evaluate(()=>{
  const A=audit.story.album,alone=A.alone.bind(A),pack=A.pack.bind(A);window.__raw=[];window.__cost=[]
  A.alone=still=>{const c=document.createElement('canvas');c.width=640;c.height=360;c.getContext('2d').drawImage(still,0,0);if(!window.__noraw)window.__raw.push(c.toDataURL('image/jpeg',.8));const t=performance.now();alone(still);window.__cost.push(+(performance.now()-t).toFixed(2))}
  A.pack=(...a)=>{const t=performance.now();pack(...a);window.__packed=+(performance.now()-t).toFixed(2)}
  window.__said=[];const sl=audit.story.slate,say=sl.say.bind(sl);sl.say=(t,...r)=>{window.__said.push(t);return say(t,...r)}
  window.__frames=[];let l=performance.now();const f=n=>{window.__frames.push(+(n-l).toFixed(1));if(window.__frames.length>600)window.__frames.shift();l=n;requestAnimationFrame(f)};requestAnimationFrame(f)
})
const go=async(id,answers)=>{
  const at=route.indexOf(id);await ticket(page,at,id==='maze'?0:2)
  await page.evaluate(([id,answers])=>{Object.assign(audit.story.data,{answers});audit.story.save();audit.travel(id)},[id,answers])
  await wait(600);await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&(id==='maze'||audit.story.ways),id,{timeout:60000})
  await page.evaluate(([at,answers,id])=>{const s=audit.story;Object.assign(s.data,{at,stage:id==='maze'?0:2,answers,...id==='maze'?{word:''}:{}});s.save()},[at,answers,id])
}
const answers={}
for(const [id,a] of rooms){
  await go(id,{...answers})
  let asked=false
  for(let k=0;k<450&&!asked;k++){await page.evaluate(()=>{const e=audit.engine,a=audit.story.listeners.small?.position,p=e.camera.position;if(a){e.yaw=Math.atan2(p.x-a.x,p.z-a.z)+.12;e.pitch=-.2}});await wait(100);asked=await page.evaluate(q=>document.querySelector('#cord .ask.on')?.textContent===q,ask[id].q)}
  await wait(500);await page.keyboard.press('KeyE');if(+a===2){await wait(300);await page.keyboard.press('KeyE')}
  await wait(2500);answers[ask[id].id]=+a
  const r=await page.evaluate(()=>({raw:window.__raw.pop(),cost:window.__cost.pop(),pack:window.__packed,frames:Math.max(...window.__frames.slice(-250))}))
  if(r.raw)writeFileSync(`${dir}/still-${id}-before.jpg`,Buffer.from(r.raw.split(',')[1],'base64'))
  const url=process.env.RAW&&await page.evaluate(k=>audit.story.album.moments.get(k)?.toDataURL('image/jpeg',.85),ask[id].id);if(url)await save(`still-${id}-after`,url)
  out.rooms.push({id,asked,cost:r.cost,pack:r.pack,longest:r.frames});console.log(JSON.stringify(out.rooms.at(-1)))
}
if(!process.env.NOHOME){
  Object.assign(answers,JSON.parse(process.env.ANSWERS||'{}'))
  await go('maze',answers);await wait(2500)
  if(process.env.INTO){await page.evaluate(()=>{const e=audit.engine,s=audit.story,v=s.thread.home(new e.camera.position.constructor());e.yaw=Math.atan2(v.x,v.z)});await page.keyboard.down('KeyW');await wait(+process.env.INTO*1000);await page.keyboard.up('KeyW')}
  const at=()=>page.evaluate(pitch=>{
    const s=audit.story,e=audit.engine,P=s.passage,c=e.camera,p=c.position,L=s.listeners,a=L.small?.position,v=s.thread.home(new p.constructor())
    if(P.phase==='open'&&pitch<9){e.yaw=Math.atan2(-v.x,-v.z)+(window.__turn||0);e.pitch=pitch}
    const g=L.flight,w=x=>Math.atan2(Math.sin(x),Math.cos(x)),q=h=>{const q=new p.constructor(a.x,a.y+h,a.z).project(c);return [+q.x.toFixed(2),+q.y.toFixed(2)]}
    return {phase:P.phase,effort:+P.effort.toFixed(2),hush:+P.hush.toFixed(2),late:+P.late.toFixed(2),said:P.said,line:document.querySelector('#cord .line.on')?.textContent??'',expose:+e.deck.film.u.expose.value.toFixed(2),
      d:+Math.hypot(a.x-p.x,a.z-p.z).toFixed(2),off:+w(Math.atan2(p.x-a.x,p.z-a.z)-g.yaw-g.ahead).toFixed(2),body:+w(Math.atan2(p.x-a.x,p.z-a.z)-g.yaw).toFixed(2),v:+g.speed.toFixed(2),me:+Math.hypot(e.velocity.x,e.velocity.z).toFixed(2),hood:q(1.33),hem:q(0),framed:L.framed,company:L.company}},pitch)
  // TURN: looks so far (rad) off the way home; KEY: walked with another key (KeyS, looking back at the gold arch).
  await page.evaluate(t=>{window.__turn=t},+(process.env.TURN||0));const key=process.env.KEY||'KeyW'
  await at();await page.keyboard.down(key)
  const log=out.home=[];let line='',since=0,took=0,n=0
  for(let i=0;i<900;i++){
    const r=await at();log.push(r);if(r.phase!=='open')break
    if(r.line&&r.line!==line){line=r.line;since=Date.now();took=0;n++;console.log('LINE',JSON.stringify(r))
      if(process.env.STOP){await page.keyboard.up(key);setTimeout(()=>page.keyboard.down(key),+process.env.STOP*1000)}}
    if(line&&took<3&&Date.now()-since>[250,1300,2900][took]){took++;await page.screenshot({path:`${dir}/line-${n}-${took}.jpg`,quality:82})}
    if(process.env.PEAK)(out.expose??=[]).push(r.expose)
    await wait(60)
  }
  // The goodbye: turned round, and it is seen left in the room, before the first room comes over at 2.95 s.
  for(const t of [1.5,2.2,2.8]){await page.waitForFunction(t=>audit.story.passage.t>=t||audit.story.passage.phase!=='home',t,{timeout:9000});console.log('GOODBYE',t,JSON.stringify(await at()));await page.screenshot({path:`${dir}/goodbye-${t}.jpg`,quality:82})}
  await page.keyboard.up(key)
  out.summary=[...new Set(log.filter(r=>r.hush>0).map(r=>r.said))].map(k=>{const h=log.filter(r=>r.said===k&&r.hush>0),pre=log.filter(r=>r.said===k-1&&r.hush===0).at(-1);return {k,atEffort:h[0].effort,waited:pre?.late,framed:h.filter(r=>r.framed).length+'/'+h.length,hoodIn:h.filter(r=>Math.abs(r.hood[0])<.95&&Math.abs(r.hood[1])<.95).length+'/'+h.length,worstOff:Math.max(...h.map(r=>Math.abs(r.off))),d:[Math.min(...h.map(r=>r.d)),Math.max(...h.map(r=>r.d))],expose:Math.max(...h.map(r=>r.expose)),hem:[Math.min(...h.map(r=>r.hem[1])),Math.max(...h.map(r=>r.hem[1]))]}})
  out.end=log.at(-1);console.log(JSON.stringify(out.summary,null,0),JSON.stringify(out.end))
}
out.said=await page.evaluate(()=>window.__said);console.log('errors',errors.length,errors.slice(0,3))
writeFileSync(dir+'/home.json',JSON.stringify(out))
await browser.close()
