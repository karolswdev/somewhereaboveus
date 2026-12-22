// Stream S, round 22: focused checks in the running game for items 5 (teach-no staging), 10 (Vesper Falls first pulse,
// the World Disc's five seconds). Built on the round-21 stream-A lib (open, ticket). Real keys for every pulse.
// Run: SKY_URL=http://localhost:5941 node analysis/qa/cord/r23/T/hold-variant.mjs [procession] [citadel] [disc] [discpulse]
import {open,ticket} from '../../../r21/A/lib.mjs'
import {writeFileSync} from 'node:fs'
const parts=process.argv.slice(2)
const dir='analysis/qa/cord/r23/T/hold-variant'
const {browser,page,errors,shot,wait}=await open(dir,{width:1280,height:720})
const out={}
await page.click('#story');await wait(1500)
// In the page: every ask/say with where the small one is, how near the nearest resident stands to the line of sight
// (or to it), and whether it is framed; every mirror() (the yes-dip / no-turn) likewise; every leak sound.
await page.evaluate(()=>{
  const s=audit.story,L=s.listeners,t0=performance.now(),log=window.__s=[]
  const at=()=>{
    const e=audit.engine,p=e.camera.position,a=L.small?.position
    if(!a)return {}
    const lx=a.x-p.x,lz=a.z-p.z,ll=lx*lx+lz*lz
    let clear=99
    for(const b of e.world.actors){if(b===L.small||!b.visible)continue
      const q=b.position,u=Math.min(1,Math.max(.1,((q.x-p.x)*lx+(q.z-p.z)*lz)/ll));clear=Math.min(clear,Math.hypot(p.x+lx*u-q.x,p.z+lz*u-q.z))}
    return {gap:+Math.sqrt(ll).toFixed(2),clear:+clear.toFixed(2),framed:L.framed}
  }
  const rec=(kind,text)=>log.push({t:+((performance.now()-t0)/1000).toFixed(2),clock:+s.clock.toFixed(2),kind,text,room:audit.engine.world.id,...at()})
  for(const k of ['say','ask']){const o=s.slate[k].bind(s.slate);s.slate[k]=(text,...r)=>{if(text)rec(k,text);return o(text,...r)}}
  const m=L.mirror.bind(L);L.mirror=a=>{rec('mirror',String(a));return m(a)}
  const lk=s.below.leak.bind(s.below);s.below.leak=(sound,...r)=>{rec('leak',sound);return lk(sound,...r)}
  window.__mark=text=>rec('mark',text)
})
const events=()=>page.evaluate(()=>window.__s.splice(0))
const faceSmall=(pitch=-.2)=>page.evaluate(pitch=>{const s=audit.story,e=audit.engine,a=s.listeners.small?.position,p=e.camera.position
  if(a){e.yaw=Math.atan2(p.x-a.x,p.z-a.z);e.pitch=pitch}},pitch)
const pulse=async why=>{await page.evaluate(w=>window.__mark('pulse '+w),why);await page.keyboard.press('KeyE')}
const words=()=>page.evaluate(()=>[...document.querySelectorAll('#cord .line.on,#cord .ask.on')].map(n=>n.textContent))

if(parts.includes('procession')){
  // The Processional Way at its questions: the room's line and its after are past, the hood has been turned.
  await ticket(page,7,2)
  await page.evaluate(()=>{const s=audit.story;s.data.known=s.data.known.filter(k=>k!=='yes'&&k!=='no');s.save();audit.travel('procession')})
  await page.waitForFunction(()=>audit.engine.world.id==='procession'&&!audit.target,null,{timeout:30000})
  // (The room left behind may have stepped the stage on before it went: it is set again here.)
  await page.evaluate(()=>{const s=audit.story;s.data.stage=2;s.save()})
  await wait(2500)
  // A leak first (the teaching waits on one): one pulse, facing the room.
  await pulse('leak');await wait(4500)
  const row=out.procession={}
  // Stand and look about as a visitor would, glancing at the small one: it is not steered into place from here.
  let asked=null
  for(let i=0;i<200&&!asked;i++){await faceSmall();await wait(150);asked=(await words()).find(w=>w.includes('gold'))}
  row.teach=asked||'never'
  await wait(900);await shot('teach-can-you-see-the-gold')
  await pulse('yes');await wait(2600)
  let no=null
  for(let i=0;i<200&&!no;i++){await faceSmall();await wait(150);no=(await words()).find(w=>w.includes('raining'))}
  row.no=no||'never'
  await wait(900);await shot('teach-no-asked')
  // One pulse (a yes it cannot be): it answers it itself, twice turned away.
  await pulse('one-for-raining')
  const turns=[]
  for(let i=0;i<60;i++){
    await faceSmall();await wait(150)
    const ev=await page.evaluate(()=>window.__s.filter(x=>x.kind==='mirror').length)
    if(ev>turns.length){turns.push(ev);await wait(700);await shot('teach-no-turn-'+ev)}
    if(turns.length>=2)break
  }
  await wait(1500)
  row.known=await page.evaluate(()=>audit.story.data.known)
  row.events=await events()
  console.log('procession',JSON.stringify(row,null,1))
}

if(parts.includes('citadel')){
  // Vesper Falls for someone who skipped every earlier teaching: never turned a hood, never let anything through.
  await ticket(page,16,0)
  await page.evaluate(()=>{const s=audit.story;s.data.known=['pulse','rise','slow','cord','ride','notes'];s.data.leaks=[];s.save();audit.travel('citadel')})
  await page.waitForFunction(()=>audit.engine.world.id==='citadel'&&!audit.target,null,{timeout:30000})
  await page.evaluate(()=>{const s=audit.story;s.data.stage=1;s.save()})
  await wait(3000)
  for(let i=0;i<30;i++){await faceSmall(-.15);await wait(150)}
  await pulse('first at the falls')
  const pulsedAt=Date.now()
  await wait(500);await shot('falls-first-pulse-bell-and-bicycle')
  let said=null
  // Waited for first; after 10 s it is walked up to, as the round-21 harness does (coming round by itself is item 2).
  let walking=false
  for(let i=0;i<160&&!said;i++){
    await faceSmall(-.15);await wait(150);said=(await words()).find(w=>w.includes('ring back'))
    const gap=await page.evaluate(()=>{const a=audit.story.listeners.small?.position,p=audit.engine.camera.position;return a?Math.hypot(a.x-p.x,a.z-p.z):0})
    if(Date.now()-pulsedAt>10000&&!walking&&gap>4.5){walking=true;await page.evaluate(()=>window.__mark('walked up'));await page.keyboard.down('KeyW')}
    if(walking&&gap<3.6){walking=false;await page.keyboard.up('KeyW')}
  }
  if(walking)await page.keyboard.up('KeyW')
  await wait(600);await shot('falls-someone-used-to-ring-back')
  const row=out.citadel={said:said||'never',events:await events(),state:await page.evaluate(()=>({leaks:audit.story.data.leaks,known:audit.story.data.known,object:!!audit.story.object}))}
  const p=row.events.find(e=>e.kind==='mark'&&e.text.startsWith('pulse')),l=row.events.find(e=>e.kind==='leak'),s=row.events.find(e=>e.kind==='say')
  row.leakAfterPulse=l&&p?+(l.clock-p.clock).toFixed(2):null;row.lineAfterLeak=s&&l?+(s.clock-l.clock).toFixed(2):null;row.leakSound=l?.text
  console.log('citadel',JSON.stringify(row,null,1))
}

for(const variant of ['disc','discpulse','discsettled','discsettledpulse'])if(parts.includes(variant)){
  // (…settled: everyone is taken to have come to the edge already, so that the 11 s floor and the five seconds of
  // looking are what is measured, not the hoods' walk.)
  if(variant.startsWith('discsettled'))await page.evaluate(()=>Object.defineProperty(audit.story.listeners,'settled',{get:()=>true,configurable:true}))
  // The World Disc: stood at the vantage, looking down at the room below, and kept looking.
  await ticket(page,32,0)
  await page.evaluate(()=>audit.travel('disc'))
  await page.waitForFunction(()=>audit.engine.world.id==='disc'&&!audit.target,null,{timeout:30000})
  await page.evaluate(()=>{const s=audit.story;s.data.stage=0;s.save()});await wait(3000)
  const {vantage}=await page.evaluate(async()=>({vantage:[...(await import('/src/cord/disc.ts')).vantage]}))
  await page.evaluate(v=>{const p=audit.engine.camera.position;p.x=v[0];p.z=v[2]},vantage)
  const aim=()=>page.evaluate(()=>{const c=audit.story.under.aim,e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-c.x,p.z-c.z);e.pitch=Math.atan2(c.y-p.y,Math.hypot(c.x-p.x,c.z-p.z))})
  const track=[];let askedAt=null,pulsed=null
  for(let i=0;i<180&&!askedAt;i++){
    await aim();await wait(200)
    const q=await page.evaluate(()=>{const s=audit.story,u=s.under;return {clock:+s.clock.toFixed(2),down:+s.down.toFixed(2),shown:+u.shown.toFixed(2),near:+u.near.toFixed(2),watched:+s.watched.toFixed(2),
      asking:!!document.querySelector('#cord .ask.on')?.textContent}})
    track.push(q)
    if(variant.endsWith('pulse')&&!pulsed&&q.watched>4){pulsed=q;await pulse('at the edge')}
    if(q.asking)askedAt=q
  }
  await wait(1200);await shot(variant+'-who-is-down-there')
  const nearAt=track.find(q=>q.near>=.95)
  out[variant]={askedAt,nearAt,pulsed,lookedAfterNear:askedAt&&nearAt?+(askedAt.clock-nearAt.clock).toFixed(2):null,afterPulse:askedAt&&pulsed?+(askedAt.clock-pulsed.clock).toFixed(2):null,track}
  console.log(variant,JSON.stringify({askedAt,nearAt,pulsed,lookedAfterNear:out[variant].lookedAfterNear,afterPulse:out[variant].afterPulse}))
  await page.keyboard.press('Escape');await wait(500)
}
if(parts.includes('stay')){
  // Item 4: the hold. The ticket carried to the maze with no word (so nothing typed is ever on screen), walked on along
  // the gold to the line, let go, a fresh step: staying. Then every 100 ms: how far the small one is, whether the
  // camera is on it, what is said, and when the cord is drained (thread.drain hooked) and held (thread.hold, if any).
  await ticket(page,33,0)
  await page.evaluate(()=>{const s=audit.story;s.data.word='';s.data.answers={window:1,cold:2,sky:2,laugh:1,off:0,next:0,hear:1,face:2,eaten:1};s.save();audit.travel('maze')})
  await page.waitForFunction(()=>audit.engine.world.id==='maze'&&!audit.target,null,{timeout:30000})
  await page.evaluate(()=>{const s=audit.story;s.data.stage=0;s.save()})
  await wait(2500)
  await page.evaluate(()=>{const t=audit.story.thread,d=t.drain.bind(t);t.drain=()=>{if(!window.__drained){window.__drained=performance.now();window.__mark('drain')}return d()}
    if(t.hold){const h=t.hold.bind(t);t.hold=on=>{window.__mark('hold '+on);return h(on)}}})
  const steer=()=>page.evaluate(()=>{const {story:s,engine:e}=audit,w=e.world,p=e.camera.position,line=s.ways?.line,g=w.gates.find(g=>g.target===w.next)
    let q=g
    if(line){let near=0,best=1e9;line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}});if(near<line.length-3)q=line[Math.min(line.length-1,near+2)]}
    if(q){e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.1}})
  const P=()=>page.evaluate(()=>{const P=audit.story.passage;return {halt:P.halt,read:P.read,clock:P.clock,ending:audit.story.data.ending??''}})
  await page.keyboard.down('KeyW')
  let q
  for(let i=0;i<900;i++){await steer();q=await P();if(q.halt>=0&&q.read>=0&&q.clock-q.read>1.1)break;await wait(80)}
  await page.keyboard.up('KeyW')
  for(let i=0;i<20;i++){await steer();await wait(80)}
  await page.keyboard.down('KeyW')
  for(let i=0;i<80;i++){await steer();q=await P();if(q.ending==='stayed')break;await wait(60)}
  await page.keyboard.up('KeyW')
  const t0=Date.now(),rows=[],shots={1.2:'hold-lit-said',3:'hold-still-lit',4.3:'hold-draining',5.7:'hold-dark-camera-still-on-it',6.9:'hold-turned-back-to-the-arch'}
  let spoke=null
  for(let i=0;i<220;i++){
    const r=await page.evaluate(()=>{const s=audit.story,e=audit.engine,c=e.camera,a=s.listeners.small?.position,p=c.position,f=c.getWorldDirection(new p.constructor())
      const d=a?Math.hypot(a.x-p.x,a.z-p.z):null,ang=a?Math.acos(Math.max(-1,Math.min(1,((a.x-p.x)*f.x+(a.z-p.z)*f.z)/(d*Math.hypot(f.x,f.z)))))*180/Math.PI:null
      return {room:e.world.id,small:d&&+d.toFixed(2),off:ang&&+ang.toFixed(1),line:[...document.querySelectorAll('#cord .line.on')].map(n=>n.textContent)[0]??'',
        drained:window.__drained?+((performance.now()-window.__drained)/1000).toFixed(2):null,fetched:s.listeners.fetched,cord:s.thread.drape?.strand?.cord?.visible}})
    r.t=+((Date.now()-t0)/1000).toFixed(2)
    if(!spoke&&r.line.startsWith('let me hold')){spoke=Date.now();await page.evaluate(()=>window.__mark('spoke'))}
    if(spoke){r.said=+((Date.now()-spoke)/1000).toFixed(2)
      for(const [k,name] of Object.entries(shots))if(r.said>=+k&&!rows.some(x=>x.shot===name)){r.shot=name;await shot(name)}}
    rows.push(r)
    if(r.room!=='maze')break
    await wait(100)
  }
  const ev=await events()
  const said=rows.filter(r=>r.said!=null)
  const first=said[0],drainAt=said.find(r=>r.drained!=null),turnAt=said.find(r=>r.off>25&&r.said>2)
  out.stay={atLine:first&&{small:first.small,off:first.off},drainAfterLine:drainAt?.said,turnedAwayAfterLine:turnAt?.said,smallRange:[Math.min(...said.filter(r=>r.small).map(r=>r.small)),Math.max(...said.filter(r=>r.small&&r.said<6).map(r=>r.small))],events:ev,rows}
  console.log('stay',JSON.stringify({atLine:out.stay.atLine,drainAfterLine:out.stay.drainAfterLine,turnedAwayAfterLine:out.stay.turnedAwayAfterLine,smallRange:out.stay.smallRange,events:ev.map(e=>e.kind+':'+e.text+'@'+e.t)}))
}
if(parts.includes('home')){
  // Item 10, the goodbye: walked home along the cord (steered by Thread.home, as the round-21 harness does) until the
  // cord takes over; then every 100 ms, whether the small one left at the sill is in the picture, and how much of the
  // first returning room is exposed over it.
  await ticket(page,33,0)
  await page.evaluate(()=>{const s=audit.story;s.data.word='';s.data.answers={window:1,cold:2,sky:2,laugh:1,off:0,next:0,hear:1,face:2,eaten:1};s.save();audit.travel('maze')})
  await page.waitForFunction(()=>audit.engine.world.id==='maze'&&!audit.target,null,{timeout:30000})
  await page.evaluate(()=>{const s=audit.story;s.data.stage=0;s.save()})
  await wait(2500)
  const back=()=>page.evaluate(()=>{const s=audit.story,e=audit.engine,v=s.thread.home(new e.camera.position.constructor());if(s.passage.phase==='open'){e.yaw=Math.atan2(-v.x,-v.z);e.pitch=-.2}return s.passage.phase})
  await back();await page.keyboard.down('KeyW')
  for(let i=0;i<700;i++){if(await back()==='home')break;await wait(100)}
  await page.keyboard.up('KeyW')
  const t0=Date.now(),rows=[],shots={1.5:'goodbye-turned-round',2.2:'goodbye-left-at-the-sill',2.8:'goodbye-last-clear-moment',3.4:'goodbye-first-room-comes-over'}
  for(let i=0;i<60;i++){
    const r=await page.evaluate(()=>{const s=audit.story,e=audit.engine,c=e.camera,a=s.listeners.small,u=e.deck.film.u
      let inView=false,d=null
      if(a){const q=a.position.clone();q.y+=.6;d=+q.distanceTo(c.position).toFixed(2);q.project(c);inView=a.visible&&q.z<1&&Math.abs(q.x)<.9&&Math.abs(q.y)<.9}
      return {phase:s.passage.phase,expose:+u.expose.value.toFixed(3),inView,d}})
    r.t=+((Date.now()-t0)/1000).toFixed(2)
    for(const [k,name] of Object.entries(shots))if(r.t>=+k&&!rows.some(x=>x.shot===name)){r.shot=name;await shot(name)}
    rows.push(r)
    await wait(100)
  }
  const clear=rows.filter(r=>r.inView&&r.expose<.02)
  out.home={firstExposed:rows.find(r=>r.expose>=.02)?.t,inViewClear:clear.length?[clear[0].t,clear[clear.length-1].t]:null,rows}
  console.log('home',JSON.stringify({firstExposed:out.home.firstExposed,inViewClear:out.home.inViewClear}))
}
writeFileSync(dir+'/checks-'+parts.join('-')+'.json',JSON.stringify({out,errors},null,1))
console.log('errors',errors.length,errors.slice(0,5))
await browser.close()
