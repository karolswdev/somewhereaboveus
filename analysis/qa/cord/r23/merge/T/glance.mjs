// r23 stream T, item 9 (the cord's half): in the Cypress Maze with no word on the ticket. Walked on to the line; what it
// says is read, and one bead goes home: where its head is along the cord, frame by frame, and stills looking back along
// it. Then W, facing home: when the walk home begins, when the tape is heard, how loud against the mix; let go of early;
// begun again too soon (silence) and later (heard). handoff.patch must be applied (director.ts, passage.ts).
//   SKY_URL=http://localhost:5963 node analysis/qa/cord/r23/merge/T/B/home.mjs
import {open,ticket} from '../../../r21/A/lib.mjs'
import {writeFileSync} from 'node:fs'
const dir='analysis/qa/cord/r23/merge/T/home',{browser,page,errors,shot,wait}=await open(dir,{width:1280,height:720}),out={}
await page.click('#story');await wait(1500)
await ticket(page,33,0)
await page.evaluate(()=>{const s=audit.story;s.data.word='';s.data.answers={window:1,cold:2,sky:2,laugh:1,off:0,next:0,hear:1,face:2,eaten:1};s.save();audit.travel('maze')})
await page.waitForFunction(()=>audit.engine.world.id==='maze'&&!audit.target,null,{timeout:30000})
await page.evaluate(()=>{const s=audit.story;s.data.stage=0;s.save()});await wait(2500)
await page.evaluate(()=>{
  const t=audit.story.thread,log=window.__h={bead:[],walk:[],sound:[],beckons:0,level:[]}
  const b=t.beckon.bind(t);t.beckon=()=>{log.beckons++;log.at=performance.now();return b()}
  const tape=t.tape()
  const A=tape.c.createAnalyser(),M=tape.c.createAnalyser();A.fftSize=M.fftSize=1024
  const tap=tape.c.createGain();tap.connect(tape.out);tap.connect(A);t.tape=()=>({c:tape.c,out:tap})
  // (The rest of the night, for how loud: everything on the tape's bed.)
  audit.audio.bed.connect(M);tape.out.connect(M)
  log.peak=0
  const rms=n=>{const d=new Float32Array(1024);n.getFloatTimeDomainData(d);if(n===A)for(const v of d)log.peak=Math.max(log.peak,Math.abs(v));return Math.sqrt(d.reduce((a,x)=>a+x*x,0)/1024)}
  const u=t.update.bind(t);t.update=(dt,w)=>{const o=u(dt,w),n=performance.now(),k=t.drape.strand.u
    if(log.at&&n-log.at<2600){const age=k.tm.value-k.kick.value.x;log.bead.push([+((n-log.at)/1000).toFixed(2),+(age*k.kick.value.y*.5).toFixed(2),+k.span.value.toFixed(2)])}
    log.walk.push([+n.toFixed(0),+(t.drag<0),+!!t.winds,+rms(A).toFixed(4),+rms(M).toFixed(4)]);return o}
})
await page.evaluate(()=>{const h=window.__h,L=audit.story.listeners,o=L.homeward.bind(L);h.glances=[];L.homeward=v=>{h.glances.push(performance.now()-h.at);return o(v)}});const steer=()=>page.evaluate(()=>{const {story:s,engine:e}=audit,w=e.world,p=e.camera.position,line=s.ways?.line,g=w.gates.find(g=>g.target===w.next)
  let q=g;if(line){let near=0,best=1e9;line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}});if(near<line.length-3)q=line[Math.min(line.length-1,near+2)]}
  if(q){e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.1}})
const back=(pitch=-.2)=>page.evaluate(pitch=>{const s=audit.story,e=audit.engine,v=s.thread.home(new e.camera.position.constructor());e.yaw=Math.atan2(-v.x,-v.z);e.pitch=pitch},pitch)
await page.keyboard.down('KeyW')
for(let i=0;i<900;i++){await steer();if(await page.evaluate(()=>audit.story.passage.halt>=0))break;await wait(80)}
await page.keyboard.up('KeyW');await back()
await page.waitForFunction(()=>window.__h.beckons>0,null,{timeout:20000})
for(let i=0;i<6;i++)await shot('bead-'+i)
await wait(1500)
const press=async(ms,name)=>{await back();const t=await page.evaluate(()=>{window.__h.walk.length=0;return performance.now()})
  await page.keyboard.down('KeyW');const n=Math.round(ms/50);for(let i=0;i<n;i++){await back();await wait(50)}await page.keyboard.up('KeyW');await wait(500)
  const w=await page.evaluate(()=>window.__h.walk.slice()),i=w.findIndex(q=>q[1]),j=w.findIndex(q=>q[2]),on=w.filter(q=>q[2]),k=w.findLastIndex(q=>q[2])
  out[name]={homeAfterKeyMs:i<0?null:w[i][0]-Math.round(t),heard:j>=0,heardAfterHomeMs:j<0||i<0?null:w[j][0]-w[i][0],heldMs:j<0?0:w[k][0]-w[j][0],peakRms:Math.max(0,...w.map(q=>q[3])),mixRmsBefore:+(w.slice(0,Math.max(1,i)).reduce((a,q)=>a+q[4],0)/Math.max(1,i)).toFixed(4),
    trace:w.filter((q,n)=>n>=(i<0?0:i)&&n<(i<0?0:i)+50).map(q=>[q[0]-w[Math.max(0,i)][0],q[3],q[4]])}}
await press(1600,'first');await press(700,'tooSoon');await wait(1800);await press(120,'letGoEarly');await wait(1900);await press(1000,'again')
out.beckons=await page.evaluate(()=>window.__h.beckons);out.bead=await page.evaluate(()=>window.__h.bead.filter((q,i)=>i%6===0))
out.peak=await page.evaluate(()=>window.__h.peak);out.errors=errors
writeFileSync(dir+'/home.json',JSON.stringify(out,null,1))
console.log(JSON.stringify({...out,first:{...out.first,trace:out.first.trace.filter((_,i)=>i%3===0)},tooSoon:{...out.tooSoon,trace:0},letGoEarly:{...out.letGoEarly,trace:0},again:{...out.again,trace:0}}))
console.log('GLANCE ms after the bead',JSON.stringify(await page.evaluate(()=>__h.glances)));await browser.close()
