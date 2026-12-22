// Focused checks of the effect. node checks.mjs [chairs] [again] [cost] [away] [dead] [fly] [lamp]
import {open,go,face,shot,here} from './lib.mjs'
const want=process.argv.slice(2),out=here+'/checks',on=k=>!want.length||want.includes(k),{browser,page,errors,wait}=await open()
const covered=()=>page.evaluate(()=>{const {story:s,engine:e}=audit,G=s.strip.ghosts,t=G.plate;if(!G.on||!t)return 0
  const b=new Uint16Array(t.width*t.height*4);e.renderer.readRenderTargetPixels(t,0,0,t.width,t.height,b);let n=0;for(let i=3;i<b.length;i+=4)if(b[i]>14336)n++;return +(100*n/(t.width*t.height)*G.u.tone.value).toFixed(2)})
if(on('chairs'))for(const pulse of [false,true])for(const n of [0,1]){
  await go(page,'terrace')
  await page.evaluate(n=>{const {story:s,engine:e}=audit,c=s.pull.seats[n],o=s.pull.seats[1-n],p=e.camera.position;p.set(c.x,e.world.floor(c.x,c.z)+1.67,c.z);e.yaw=Math.atan2(p.x-o.x,p.z-o.z);e.pitch=-.6;e.velocity.setScalar(0)},n)
  if(pulse){await wait(300);await page.keyboard.press('KeyE')}
  const rows=[];const t0=Date.now()
  while(Date.now()-t0<14000){await wait(500);rows.push([((Date.now()-t0)/1000).toFixed(1),await page.evaluate(()=>+audit.story.strip.level.toFixed(2)),await page.evaluate(()=>audit.story.pull.on)])}
  const cov=await covered();await shot(page,`${out}/chair-${n}-${pulse?'pulse':'nopulse'}.jpg`)
  const sat=rows.filter(r=>r[2]),least=Math.min(...sat.map(r=>r[1]))
  await page.keyboard.down('KeyS');await wait(700);await page.keyboard.up('KeyS');await wait(1900)
  console.log('chair',n,pulse?'pulse':'no pulse','| table up at',rows.find(r=>r[1]>=1)?.[0],'sat at',sat[0]?.[0],'| least level while sat',least,'| table covers',cov+'% of the picture at 14 s | after standing up',await page.evaluate(()=>audit.story.strip.level))
}
if(on('again')){
  // Pulses in a row, some while it is going: every channel may only move as fast as its own cue.
  await go(page,'masks');await face(page,{})
  await page.evaluate(()=>{const s=audit.story.strip,u=s.update.bind(s),r=window.__c=[];s.update=dt=>{u(dt);r.push([dt,s.at.contact,s.at.cast,s.at.tone,s.at.sharp,s.at.colour,s.ghosts.u.leaving.value])}})
  for(const ms of [300,900,1700,2900,3300,3700,600]){await page.keyboard.press('KeyE');await wait(ms)}
  await wait(4500)
  console.log('again',await page.evaluate(()=>{const r=window.__c,most=[0,0,0,0,0,0];for(let i=1;i<r.length;i++)for(let k=0;k<6;k++)most[k]=Math.max(most[k],Math.abs(r[i][k+1]-r[i-1][k+1])/r[i][0]);return {frames:r.length,fastest:most.map(v=>+v.toFixed(2)),end:r.at(-1).slice(1)}}))
}
if(on('cost'))for(const id of ['gallery','masks','citadel']){
  await go(page,id);await face(page,id==='gallery'?{at:[3.2,-3.2]}:{});await wait(1500)
  console.log('cost',id,await page.evaluate(async()=>{
    const e=audit.engine,s=audit.story.strip,ms=[],d=e.draw.bind(e);let phase='before',gaps={before:[],first:[],held:[]},last=0
    e.draw=(...a)=>{const t=performance.now();d(...a);const n=performance.now();gaps[phase].push([n-t,last?t-last:0]);last=t}
    const until=t=>new Promise(r=>setTimeout(r,t))
    await until(1500);phase='first';last=0;s.hold(1);await until(900);phase='held';last=0;await until(1500);s.hold(0);e.draw=d
    const f=(a,k)=>{const v=a.map(x=>x[k]).sort((p,q)=>p-q);return {mid:+v[v.length>>1].toFixed(2),most:+v.at(-1).toFixed(1)}}
    return Object.fromEntries(Object.entries(gaps).map(([k,a])=>[k,{cpu:f(a,0),between:f(a.slice(2),1)}]))
  }))
}
if(on('away')){await go(page,'masks');await face(page,{});await page.evaluate(()=>{audit.engine.yaw+=Math.PI});await wait(500);await page.keyboard.press('KeyE');await wait(140);await shot(page,out+'/away.jpg');console.log('away: hiss',await page.evaluate(()=>audit.engine.deck.film.u.hiss.value));await wait(3500)}
if(on('dead')){await go(page,'apex');await page.evaluate(()=>audit.story.strip.dead(1.9));await wait(500);await shot(page,out+'/dead.jpg')}
if(on('fly')){await go(page,'valley');await face(page,{far:2.2});await page.evaluate(()=>{const e=audit.engine;e.flight.toggle(e.world)});await page.keyboard.down('Space');await wait(2600);await page.keyboard.up('Space')
  await page.evaluate(()=>{const {story:s,engine:e}=audit,p=e.camera.position,q=s.object.pivot;e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=.05});await wait(400);await page.keyboard.press('KeyE');await wait(1700);await shot(page,out+'/fly.jpg');console.log('fly',await page.evaluate(()=>({alt:audit.engine.world.altitude,grown:audit.story.object.grown,scale:audit.story.object.group.scale.x})));await wait(4000)}
if(on('lamp')){await go(page,'apex');await page.evaluate(()=>{const {story:s,engine:e}=audit,t=s.elder.group.position,p=e.camera.position,a=s.listeners.tall.position;p.set(t.x+(t.x-a.x)*1.6+.4,e.world.floor(t.x,t.z)+1.67,t.z+(t.z-a.z)*1.6+1.6);e.yaw=Math.atan2(p.x-t.x,p.z-t.z);e.pitch=-.35});await wait(1500);await page.keyboard.press('KeyE');await wait(3000);await shot(page,out+'/lamp.jpg');console.log('lamp',await page.evaluate(()=>audit.story.strip.level))}
if(on('enter')){
  // The longest frames of the first six seconds in a room (the room being looked at from where the thing stands is in them), and what is kept from room to room.
  for(const id of ['masks','cloud','temple','masks','cloud','temple']){
    await page.evaluate(id=>{const e=audit.engine;window.__g=[];let last=0;window.__d??=e.draw.bind(e);e.draw=(...a)=>{const t=performance.now();if(!audit.target&&e.world.id===id){if(last)window.__g.push(t-last);last=t}window.__d(...a)};audit.travel(id)},id)
    await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,id);await wait(6000)
    await page.evaluate(()=>audit.story.strip.hold(1));await wait(1200);await page.evaluate(()=>audit.story.strip.hold(0));await wait(1400)
    console.log('enter',id,await page.evaluate(()=>({longest:window.__g.sort((a,b)=>b-a).slice(0,4).map(v=>+v.toFixed(1)),...audit.engine.renderer.info.memory,programs:audit.engine.renderer.info.programs.length,lit:!!audit.story.strip.ghosts.room})))
  }
}
if(on('turn')){
  // Turned to while it is going, and resized while it is there.
  await go(page,'masks');await face(page,{});await page.keyboard.press('KeyE');await wait(1500);await page.setViewportSize({width:390,height:844});await wait(500);await shot(page,out+'/portrait.jpg');await page.setViewportSize({width:1280,height:720});await wait(3000)
}
console.log('errors',[...new Set(errors)].join('\n')||'none')
await browser.close()
