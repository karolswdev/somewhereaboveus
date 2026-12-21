// r22 stream T, item 8: Act I discovery in the Skymall on an empty ticket. Uses stream B's round-21 lib.
//  passer  the figure in the glass: when it stops, where its reflection was in the picture, where it looks (the angle
//          between its head and thread.along(1.5)), how long it holds; stills while it looks.
//  wisp    the first steps in the room: the swing, and how far down the visitor must look for any of the swinging
//          stretch to be in the picture (projected); stills at three pitches.
//  bead    the first pulse while looking ahead (its bead unseen), then turned round: one more bead, and stills of it.
//   SKY_URL=http://localhost:5943 node analysis/qa/cord/r22/T/B/act1.mjs passer|wisp|bead
import {mkdirSync,writeFileSync} from 'node:fs'
import {open} from './lib.mjs'
const part=process.argv[2]||'passer'
const dir=`analysis/qa/cord/r22/T/act1/${part}${process.env.LOOKAWAY?'-lookaway':''}`;mkdirSync(dir,{recursive:true})
const o=await open(),{page,wait,look,enter,back}=o
const shot=name=>page.screenshot({path:`${dir}/${name}.jpg`,quality:82})
await enter('mall',[]);await wait(2500)
const out={part}
if(part==='passer'){
  // Find the one in the glass, and watch it each frame from the page.
  await page.evaluate(()=>{
    const w=audit.engine.world,e=audit.engine,a=w.actors.find(a=>Math.abs(a.position.z-10.5)<.05&&a.userData.walking)
    window.__p={a,log:[]}
    const V=e.camera.position.constructor,q=new V(),c=new V()
    const t0=performance.now()
    const tick=()=>{requestAnimationFrame(tick)
      const m=a.children[0]?.userData.motion,p=e.camera.position,th=audit.story.thread
      q.set(a.position.x,a.position.y-.9,a.position.z).project(e.camera)
      th.along(1.5,c)
      const want=Math.atan2(c.x-a.position.x,c.z-a.position.z),facing=a.rotation.y+(m?.y??0)
      const err=Math.abs(Math.atan2(Math.sin(want-facing),Math.cos(want-facing)))
      window.__p.log.push({t:+((performance.now()-t0)/1000).toFixed(2),x:+a.position.x.toFixed(3),ndc:[+q.x.toFixed(2),+q.y.toFixed(2),+q.z.toFixed(3)],head:+(m?.y??0).toFixed(2),bow:+(m?.x??0).toFixed(2),aimErrDeg:+(err*180/Math.PI).toFixed(1),moved:+Math.hypot(p.x-e.camera.position.x,0).toFixed(2),me:[+p.x.toFixed(2),+p.z.toFixed(2)]})
    }
    tick()
  })
  // Look out over the floor where it walks, standing still for 3 s (it must not stop: the visitor has not moved).
  const aimAt=()=>page.evaluate(()=>{const a=window.__p.a,e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-a.position.x,p.z-a.position.z);e.pitch=-Math.atan2(1.67+.9,Math.hypot(p.x-a.position.x,p.z-a.position.z))})
  await aimAt();await wait(3000)
  out.stillStanding=await page.evaluate(()=>{const l=window.__p.log;return {xMoved:+(Math.abs(l[l.length-1].x-l[0].x)).toFixed(2)}})
  // Walk 1 m toward it, keeping it in the middle of the picture; then stand and watch.
  // Walk toward it, keeping it in the middle of the picture, until it stops (or 8 s); then stand and watch.
  await page.keyboard.down('KeyW')
  for(let i=0;i<100;i++){await aimAt();await wait(60);if(i>12&&await page.evaluate(()=>{const l=window.__p.log;return l.length>12&&Math.abs(l[l.length-1].x-l[l.length-12].x)<.01}))break}
  await page.keyboard.up('KeyW')
  // (LOOKAWAY=1: 1.2 s into its look the visitor looks away for 1.2 s, then back.)
  if(process.env.LOOKAWAY){
    await wait(1200)
    await page.evaluate(()=>{audit.engine.yaw+=2.2});await wait(1200)
    for(let i=0;i<14;i++){await aimAt();await wait(250);if(i===3)await shot('03-looked-back-it-is-still-looking')}
  }else
  for(let i=0;i<16;i++){await aimAt();await wait(250);if(i===6)await shot('01-it-stops-and-looks-at-the-cord');if(i===9)await shot('02-still-looking')}
  const log=await page.evaluate(()=>window.__p.log)
  // When it stood (x unchanged over 0.3 s), and the aim while its head was fully round.
  const stood=log.filter((r,i)=>i>10&&Math.abs(r.x-log[i-10].x)<.002)
  const turned=log.filter(r=>Math.abs(r.head)>.05||r.bow>.3)
  // Fully round: its look on the cord (within 3 degrees) while it stands.
  const full=stood.filter(r=>r.aimErrDeg<3)
  out.passer={stoodFrom:stood[0]?.t,stoodTo:stood[stood.length-1]?.t,ndcWhenStopping:stood[0]?.ndc,fullLookSeconds:full.length?+(full[full.length-1].t-full[0].t).toFixed(2):0,
    aimErrDegWhileFull:full.length?{max:Math.max(...full.map(r=>r.aimErrDeg)),mean:+(full.reduce((s,r)=>s+r.aimErrDeg,0)/full.length).toFixed(1)}:null,turnedFrames:turned.length}
  writeFileSync(`${dir}/log.json`,JSON.stringify(log))
}
if(part==='wisp'){
  // The swinging stretch, projected each frame right after the cord is updated (with the camera as it is that frame):
  // how many of its 17 points are in the picture, and how near the edge the nearest is.
  await page.evaluate(()=>{
    const th=audit.story.thread,f=th.update.bind(th),e=audit.engine,V=e.camera.position.constructor,q=new V()
    window.__w=[]
    th.update=(...a)=>{const r=f(...a);const t=th.tether;e.camera.updateMatrixWorld();let inside=0,best=9
      for(let i=1;i<17;i++){q.set(t.x[i*3],t.x[i*3+1],t.x[i*3+2]).project(e.camera);const m=Math.max(Math.abs(q.x),Math.abs(q.y));if(q.z<1&&q.z>-1&&m<1)inside++;if(q.z<1&&q.z>-1)best=Math.min(best,m)}
      window.__w.push({swing:+t.swing.toFixed(2),inside,nearestEdge:+best.toFixed(2),wisp:+th.drape.strand.u.wisp.value.toFixed(2),pitch:+e.pitch.toFixed(2)});return r}
  })
  const probe=()=>page.evaluate(()=>{const w=window.__w.splice(0);return w.length?w.reduce((m,r)=>({swing:Math.max(m.swing,r.swing),inside:Math.max(m.inside,r.inside),nearestEdge:Math.min(m.nearestEdge,r.nearestEdge),wisp:Math.max(m.wisp,r.wisp)}),{swing:-1,inside:0,nearestEdge:9,wisp:0}):{swing:-1,inside:0,nearestEdge:9,wisp:0}})
  out.wisp=[]
  // The first steps in the room, looking ahead as a newcomer does.
  {
    const y=await page.evaluate(()=>audit.engine.yaw)
    await look(y,-.1);await page.keyboard.down('KeyW')
    const rows=[];let done=false
    for(let i=0;i<30;i++){await wait(50);const r=await probe();rows.push(r);if(!done&&r.swing>.3){done=true;await shot('swing-first-steps-pitch--0.1')}}
    await page.keyboard.up('KeyW')
    const sw=rows.filter(r=>r.swing>=0)
    out.wisp.push({when:'first steps',pitch:-.1,swingFrames:sw.length,anyInside:sw.some(r=>r.inside>0),nearestEdge:Math.min(9,...sw.map(r=>r.nearestEdge))})
  }
  // Then a sharp turn while walking (80 degrees at once), at each pitch: how far down must one look to glimpse it.
  for(const pitch of [-.1,-.35,-.6,-.85,-1.05]){
    await wait(3200)
    const y=await page.evaluate(()=>audit.engine.yaw)
    await look(y,pitch);await page.keyboard.down('KeyW');await wait(900)
    await look(y+1.4,pitch)
    const rows=[];let done=false
    for(let i=0;i<24;i++){await wait(50);const r=await probe();rows.push(r);if(!done&&r.swing>.3){done=true;await shot(`swing-turn-pitch-${pitch}`)}}
    await page.keyboard.up('KeyW')
    const sw=rows.filter(r=>r.swing>=0)
    out.wisp.push({when:'sharp turn',pitch,swingFrames:sw.length,anyInside:sw.some(r=>r.inside>0),maxInside:Math.max(0,...sw.map(r=>r.inside)),nearestEdge:Math.min(9,...sw.map(r=>r.nearestEdge))})
  }
}
if(part==='bead'){
  // Walk a few metres looking ahead, pulse once (the first pulse of the night), keep looking ahead.
  const y=await page.evaluate(()=>audit.engine.yaw)
  await look(y,-.1);await page.keyboard.down('KeyW');await wait(2500);await page.keyboard.up('KeyW')
  await page.evaluate(()=>audit.story.press());await wait(3000)
  out.afterFirst=await page.evaluate(()=>audit.story.thread.state)
  // Turned round to look back along the cord.
  const b=await back();await look(b,-.3)
  const rows=[]
  for(let i=0;i<30;i++){await wait(100);const s=await page.evaluate(()=>({...audit.story.thread.state,kick:audit.story.thread.drape.strand.u.kick.value.x,tm:audit.story.thread.drape.strand.u.tm.value}));rows.push(s);if(s.owedSent&&!out.sentAt){out.sentAt=i*.1;await wait(250);await shot('01-turned-round-one-more-bead');await wait(400);await shot('02-it-runs-on-to-the-arch')}}
  out.afterTurn=rows[rows.length-1]
}
out.errors=o.errors
writeFileSync(`${dir}/result.json`,JSON.stringify(out,null,1))
console.log(JSON.stringify(out))
await o.browser.close()
