// In the running game (6203), with the approved effect.  node game.mjs <out dir> <what> [names...]
//   what: a room with an object (its views below, SHEET lays them out) | disc | over:<sanctum|valley|spires> | lamp      VIDEO=1: a pulse, with sound
import {mkdirSync} from 'node:fs'
import {execFileSync as run} from 'node:child_process'
process.env.SKY_URL??='http://localhost:6203'
const {open,go,face,shot,record}=await import('../../E/lib.mjs')
const [out,what,...names]=process.argv.slice(2),[W,H]=(process.env.SIZE||'1600x900').split('x').map(Number),{browser,page,errors,wait}=await open({width:W,height:H});mkdirSync(out,{recursive:true})
const files=[],snap=async n=>{await shot(page,`${out}/${n}.jpg`);files.push(`${out}/${n}.jpg`)},bare=()=>page.addStyleTag({content:'body>*:not(:has(canvas)):not(canvas){visibility:hidden!important}'})
const V=JSON.parse(process.env.VIEWS||'{}')
if(process.env.GLB){const [n,f]=process.env.GLB.split('=');await page.route(`**/${n}.glb`,r=>r.fulfill({path:f,contentType:'model/gltf-binary'}))}
if(what==='disc'||what.startsWith('over')){
  const answers=JSON.parse(process.env.ANSWERS||'{"next":1,"cold":2}'),hour=+(process.env.HOUR||21.5)
  await page.evaluate(([a,h,at])=>{Object.assign(audit.story.data,{at,answers:{...audit.story.data.answers,...a}});window.__cordHour=h},[answers,hour,what==='disc'?32:9])
  if(what==='disc'){
    await page.evaluate(()=>audit.travel('disc'));await page.waitForFunction(()=>audit.engine.world.id==='disc'&&!audit.target&&audit.story.under,null,{timeout:60000});await wait(1500);await bare()
    await page.evaluate(async k=>{const {vantage:v}=await import('/src/cord/disc.ts');clearInterval(window.h);window.h=setInterval(()=>{const e=audit.engine,p=e.camera.position,a=audit.story.under.aim;p.set(v[0]*k,e.world.floor(v[0]*k,v[2]*k)+1.67,v[2]*k);e.yaw=Math.atan2(p.x-a.x,p.z-a.z);e.pitch=Math.atan2(a.y-p.y,Math.hypot(a.x-p.x,a.z-p.z));e.velocity?.setScalar(0);const s=audit.story.listeners;for(const o of [s.small,s.tall])if(o)o.scale.setScalar(.001)},16)},+(process.env.EDGE||1.08))
    await wait(12000);console.log(await page.evaluate(()=>({shown:audit.story.under.shown,near:audit.story.under.near})));if(process.env.EVAL)console.log(JSON.stringify(await page.evaluate(process.env.EVAL)));await snap('edge')
    const f=await page.evaluate(()=>audit.engine.camera.fov)
    for(const [n,z] of [['closer',2.6],['close',5]]){await page.evaluate(k=>{const c=audit.engine.camera;c.__u??=c.updateProjectionMatrix.bind(c);c.updateProjectionMatrix=()=>{c.zoom=k;c.__u()};c.updateProjectionMatrix()},z);await wait(500);await snap(n)}
    if(process.env.PULSE){await page.keyboard.press('KeyE');await wait(2600);await snap('pulsed')}
  }else{
    const id=what.slice(5),eye={sanctum:[-9.6,9.26,23.9],valley:[5,15.4,-1.6],spires:[-5.5,42.2,10.4]}[id]
    await go(page,id);await bare();await page.evaluate(([x,y,z])=>{const e=audit.engine;if(!e.flight.active)e.flight.toggle(e.world);clearInterval(window.h);window.h=setInterval(()=>{e.camera.position.set(x,y,z);e.pitch=-1.55;e.yaw=0;const s=audit.story.listeners;for(const o of [s.small,s.tall])if(o)o.visible=false},16)},eye)
    await wait(11000);console.log(await page.evaluate(()=>({open:audit.story.over?.open})));await snap(id)
  }
}else if(what==='lamp'){
  await go(page,'apex');await bare();await page.evaluate(()=>{window.stand=(k,s_,up=0)=>{const {story:s,engine:e}=audit,t=s.elder.group.position,p=e.camera.position,a=s.listeners.tall.position;p.set(t.x+(t.x-a.x)*k+s_,e.world.floor(t.x,t.z)+1.67+up,t.z+(t.z-a.z)*k+1.6*k);e.yaw=Math.atan2(p.x-t.x,p.z-t.z);e.pitch=Math.atan2(t.y+.35-p.y,Math.hypot(p.x-t.x,p.z-t.z))};stand(1.42,.4)})
  await wait(1500);await page.keyboard.press('KeyE');await wait(3200);console.log(await page.evaluate(()=>{const e=audit.story.elder,l=audit.story.listeners.tall.position,p=audit.engine.camera.position;return JSON.stringify({ready:e.ghost.ready,t:e.t,level:audit.story.strip.level,known:audit.story.data.known,d:Math.hypot(p.x-l.x,p.z-l.z),lamp:e.group.position.toArray(),tall:l.toArray(),kids:e.group.children.map(c=>c.type+c.name)})}));await snap('far');await page.evaluate(()=>{clearInterval(window.h);window.h=setInterval(()=>stand(.7,.2,-.5),16)});await wait(900);await snap('near')
}else{
  await go(page,what);await wait(1200);await bare()
  console.log(await page.evaluate(()=>{const o=audit.story.object.group;let t=0,m=0;o.traverse(x=>{if(x.isMesh){m++;t+=(x.geometry.index?.count??x.geometry.attributes.position.count)/3}});return JSON.stringify({kids:o.children.map(c=>c.type+':'+c.name),t,m,at:o.position.toArray(),yaw:o.rotation.y,span:audit.story.object.span})}))
  const views={path:{far:1},near:{far:.62},...V},put=async v=>{if(v.eye)await page.evaluate(([e_,t])=>{const e=audit.engine,p=e.camera.position,g=audit.story.object.group,a=g.localToWorld(p.clone().set(...e_)),b=g.localToWorld(p.clone().set(...t));clearInterval(window.p);window.p=setInterval(()=>{p.copy(a);e.yaw=Math.atan2(a.x-b.x,a.z-b.z);e.pitch=Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z))},8)},[v.eye,v.to]);else{await page.evaluate(()=>clearInterval(window.p));await face(page,v)}}
  await page.evaluate(()=>{clearInterval(window.h);window.h=setInterval(()=>{if(window.held)audit.story.strip.hold(1);const s=audit.story.listeners;for(const o of [s.small,s.tall])if(o&&window.alone)o.visible=false},30);window.held=window.alone=true})
  for(const n of names.length?names:Object.keys(views)){await put(views[n]);await wait(1500);await snap(n)}
  if(process.env.VIDEO){await page.evaluate(()=>{window.held=false;audit.story.strip.hold(0)});await wait(2500);await put(views[process.env.VIDEO]??views.path);await wait(600);await record(page,`${out}/pulse.mp4`,7500,async()=>{await wait(900);await page.keyboard.press('KeyE')})}
}
if(process.env.SHEET)run('montage',['-font','/System/Library/Fonts/Supplemental/Arial.ttf',...files,'-tile',(process.env.COLS||2)+'x','-geometry','900x+3+3','-background','#111','-quality','90',process.env.SHEET])
if(errors.length)console.log('ERRORS',[...new Set(errors)].join('\n').slice(0,2000));await browser.close()
