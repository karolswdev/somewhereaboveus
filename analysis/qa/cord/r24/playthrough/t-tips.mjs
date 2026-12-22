// r24 stream T, item 4. The cord beside a step, the same walk every time: a recorded walk (r23/T/after/seq/*.json, `dbg`:
// every place the visitor stood, frame by frame) is put through the real thread in the real room, and then the picture is
// taken from the place it was taken from. Then turns made at every tenth of a metre up the flight, at three angles, seen from
// the way on at 2, 4 and 7 m. What the room hides of the ribbon is measured by rays (see `hidden`).
//   SKY_URL=http://localhost:6021 node analysis/qa/cord/r24/playthrough/B/tips.mjs <out folder> [recorded] [sweep] [apex]
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
const dir='analysis/qa/cord/r24/playthrough/'+process.argv[2],parts=process.argv.slice(3),root=process.env.SKY_URL||'http://localhost:6021'
mkdirSync(dir,{recursive:true})
const rec=process.env.REC||'/Users/karol/dev/my-world/.claude/worktrees/silver-cord/analysis/qa/cord/r23/T/after/seq/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage(),errors=[]
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());else if(m.text().startsWith('sweep'))console.log(m.text())})
await page.goto(root+'/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:90000})
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
await page.evaluate(async()=>{
  const src=await (await fetch('/src/cord/thread.ts')).text();window.__T=await import(src.match(/import \* as T from "([^"]+)"/)[1])
  // Nothing of the story moves while a walk is put through: the thread is stepped from here alone.
  window.__put=(walk,small)=>{
    const {story:s,engine:e}=audit,t=s.thread,c=e.camera,L=s.listeners,V=__T.Vector3,w=e.world
    if(!window.__held){window.__held=true;t.update0=t.update.bind(t);t.update=(dt,k)=>{if(window.__free)return t.update0(dt,k)};L.update=()=>{};s.converse=()=>{}}
    e.velocity.set(0,0,0)
    for(const a of w.actors){a.userData.home=undefined}
    const others=w.actors.filter(a=>a!==L.small);others.forEach(a=>{a.userData.was??=a.visible;a.visible=false})
    if(L.small){if(small){L.small.visible=true;L.small.position.set(...small)}else L.small.visible=false}
    const [x,z,,lv]=walk[0];c.position.set(x,lv+1.67,z)
    // (Straight into the room from its arch, as `attach` lays it.)
    const g=w.gates.find(g=>g.target===w.prev)??w.gates[0]
    t.attach(w,{at:new V(g.x,g.y,g.z),gate:g})
    const began=performance.now();for(const [x,z,dt] of walk){const y=w.floor(x,z);c.position.set(x,y+1.67,z);t.update0(dt,.5)}
    window.__ms=(performance.now()-began)/walk.length;window.__at=c.position.clone()
  }
  // Stand the eye somewhere without the cord noticing.
  window.__eye=(x,y,z,yaw,pitch)=>{const e=audit.engine;window.__view=[x,y,z,yaw,pitch];if(!window.__viewing){window.__viewing=true;const r=e.renderer,f=r.render.bind(r);
    r.render=(sc,cam)=>{if(cam===e.camera&&window.__view){const [x,y,z,yaw,pitch]=window.__view;cam.position.set(x,y,z);e.yaw=yaw;e.pitch=pitch;cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld()}return f(sc,cam)}}
    e.camera.position.set(x,y,z);e.yaw=yaw;e.pitch=pitch;e.camera.rotation.set(pitch,yaw,0,'YXZ');e.camera.updateMatrixWorld()}
  // Runs of the drawn cord (3 cm at a time, within `most` m of the body) with the room in front of them.
  window.__hidden=(from=0,most=16)=>{
    const {story:s,engine:e}=audit,D0=i=>S.mark[i*6+1],S=s.thread.drape.strand,n=S.cord.geometry.drawRange.count/6+1,V=__T.Vector3,act=new Set(e.world.actors),solid=[]
    if(window.__solid?.w!==e.world){e.world.scene.traverseVisible(q=>{if(!q.isMesh||q.userData.plain)return;for(let a=q;a;a=a.parent)if(act.has(a)||a.userData.plain)return;if([q.material].flat().some(k=>k.transparent||!k.depthWrite))return;if(q.isInstancedMesh||(q.geometry.index?.count??q.geometry.attributes.position.count)>2400)return;q.geometry.boundingBox??q.geometry.computeBoundingBox();const b=q.geometry.boundingBox.clone().applyMatrix4(q.matrixWorld);if(b.max.y-b.min.y<.004&&b.max.y<-.2)return;solid.push(q)});window.__solid={w:e.world,solid}}
    const lo=new V(1e9,1e9,1e9),hi=lo.clone().negate(),q0=new V();for(let i=0;i<n&&D0(i)<most;i++){q0.set(S.line[i*6+6],S.line[i*6+7],S.line[i*6+8]);lo.min(q0);hi.max(q0)}lo.min(e.camera.position);hi.max(e.camera.position)
    const span=new __T.Box3(lo,hi),near=window.__solid.solid.filter(q=>new __T.Box3().copy(q.geometry.boundingBox).applyMatrix4(q.matrixWorld).intersectsBox(span))
    const ray=new __T.Raycaster(),out=[];let run;ray.layers.enableAll()
    const P=i=>new V(S.line[i*6+6],S.line[i*6+7],S.line[i*6+8]),D=i=>S.mark[i*6+1]
    let last
    for(let i=1;i<n&&D(i)<most;i++){const a=P(i-1),b=P(i),k=Math.max(1,Math.ceil(a.distanceTo(b)/.03))
      for(let j=0;j<k;j++){const u=j/k,p=a.clone().lerp(b,u),d=D(i-1)+(D(i)-D(i-1))*u,q=p.clone().project(e.camera),into=q.z<1&&Math.abs(q.x)<1&&Math.abs(q.y)<1,px=[(q.x+1)*640,(1-q.y)*360]
        if(!into||d<from){run=undefined;last=undefined;continue}
        const v=p.clone().sub(e.camera.position),l=v.length();ray.set(e.camera.position,v.normalize());ray.far=l-.015
        const h=ray.intersectObjects(near,false).length>0
        if(h){if(!run)run={from:d,a:last??px,seen:!!last};run.to=d}
        else{if(run&&run.seen){run.gap=Math.hypot(px[0]-run.a[0],px[1]-run.a[1]);out.push(run)}run=undefined;last=px}
      }}
    return out.filter(r=>r.gap>=4).map(r=>({from:+r.from.toFixed(2),to:+r.to.toFixed(2),gapPx:+r.gap.toFixed(0),at:r.a.map(v=>Math.round(v))}))
  }
})
const enter=async id=>{
  await page.evaluate(([at])=>{const s=audit.story;Object.assign(s.data,{at,stage:4,known:['pulse','rise','slow','cord','turn','strip','ride','notes'],answers:{},leaks:[],met:[],recalls:[],ending:undefined});s.save()},[route.indexOf(id)])
  if(await page.evaluate(()=>!audit.story.w))await page.click('#story');else await page.evaluate(id=>audit.travel(id),id)
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&audit.story.thread.w===audit.engine.world,id,{timeout:60000});await page.waitForTimeout(1500)
}
const out={}
if(parts.includes('recorded')){
  await enter('villa')
  for(const v of ['near-0','near-1','near-2','far-3','far-4','far-5']){
    const j=JSON.parse(readFileSync(rec+`27-villa-cord-behind-${v}.json`)),w=j.dbg.slice(0),end=w.at(-1)
    const r=await page.evaluate(([w,small,pitch,dir])=>{window.__view=null;__put(w,small);const p=__at;
      // Facing back along the way walked, as the harness had it.
      __eye(p.x,p.y,p.z,Math.PI,pitch)
      const t=audit.story.thread,R=t.drape.r,rd=[];for(let i=0;i<t.count;i++)rd.push([R.x[i],t.drape.y[i],R.z[i],t.drape.y[i]-t.drape.up[i]].map(v=>+v.toFixed(3)))
      return {hidden:__hidden(),readings:rd.slice(-330),crumbs:t.walk.n,msPerFrame:+window.__ms.toFixed(3)}},[w,j.small,v.startsWith('near')?-.55:-.14])
    await page.waitForTimeout(500);await page.screenshot({path:`${dir}/villa-${v}.jpg`,quality:85})
    // (And with nobody in the way.)
    await page.evaluate(()=>{audit.story.listeners.small.visible=false});await page.waitForTimeout(150);await page.screenshot({path:`${dir}/villa-${v}-alone.jpg`,quality:85})
    out['villa '+v]=r;r.solid=await page.evaluate(()=>window.__solid.solid.length);console.log('villa',v,'ms a frame',r.msPerFrame,'hidden runs',JSON.stringify(r.hidden))
  }
}
for(const room of ['villa','apex','temple','emerge','lobby'].filter(r=>parts.includes('sweep-'+r)||r==='villa'&&parts.includes('sweep'))){
  await enter(room)
  const res=await page.evaluate(([room])=>{
    const {engine:e}=audit,w=e.world,s0=w.start,rows=[],began=performance.now()
    // Up the villa's flight along x=2 to `tip`, back down at `deg` to the way up for 1.2 m, and then on up past it.
    const lines={villa:{x:2,from:-1,up:-1,tips:[-4.2,-7.6]},apex:{x:-5.5,from:6,up:1,tips:[8.4,13.4]}}[room]
    if(!lines)return rows
    const dt=1/60,v=2
    for(let tip=lines.tips[0];lines.up>0?tip<=lines.tips[1]:tip>=lines.tips[1];tip+=.15*lines.up)for(const deg of [152,170])for(const side of [1,-1]){
      const a=deg*Math.PI/180,u=lines.up,pts=[[lines.x,lines.from],[lines.x,tip],[lines.x+side*Math.sin(a)*1.4,tip+u*Math.cos(a)*1.4]],b=pts[2]
      pts.push([b[0]+side*.9,b[1]+u*.5],[b[0]+side*.9,tip+u*3])
      const walk=[];for(let i=1;i<pts.length;i++){const [x0,z0]=pts[i-1],[x1,z1]=pts[i],l=Math.hypot(x1-x0,z1-z0),n=Math.ceil(l/(v*dt));for(let k=0;k<n;k++)walk.push([x0+(x1-x0)*k/n,z0+(z1-z0)*k/n,dt,w.floor(x0+(x1-x0)*k/n,z0+(z1-z0)*k/n)])}
      window.__view=null;__put(walk,null)
      const t=audit.story.thread,row={tip:+tip.toFixed(2),deg,side,views:[]}
      // Seen from the way on, on foot there, looking at the turn.
      for(const [far,off] of [[1.6,0],[2.8,.5],[4.5,-.6],[7,.4]]){const x=lines.x+off,z=tip+u*far;if(w.blocked(x,w.floor(x,z)+1.67,z)){row.views.push(null);continue}
        const y=w.floor(x,z)+1.67,ty=w.floor(lines.x,tip);__eye(x,y,z,Math.atan2(x-lines.x,z-tip),Math.atan2(ty-y,far))
        row.views.push(__hidden(0,14))}
      rows.push(row);if(rows.length%20===0)console.log('sweep',rows.length,((performance.now()-began)/1000).toFixed(0)+' s')
    }
    return rows
  },[room])
  const all=res.flatMap(r=>r.views.filter(Boolean)),cut=all.filter(v=>v.length)
  out['sweep '+room]=res;console.log('sweep',room,'views',all.length,'with a loose end',cut.length,'worst gap px',Math.max(0,...cut.flat().map(r=>r.gapPx)),'by distance',[0,1,2,3].map(k=>res.filter(r=>r.views[k]?.length).length+'/'+res.filter(r=>r.views[k]).length).join(' '))
}
if(parts.includes('pops')){
  // Somebody walked by a turn beside the step, half a centimetre a frame, from every side: the most any reading's height
  // changes in one frame, against the most any moves on the plan.
  await enter('villa')
  const w=JSON.parse(readFileSync(rec+'27-villa-cord-behind-near-2.json')).dbg
  out.pops=await page.evaluate(w=>{window.__view=null;__put(w,[9,0,9]);const t=audit.story.thread,D=t.drape,a=audit.story.listeners.small,rows=[]
    const snap=()=>{const m=new Map();for(let i=0;i<t.count;i++)m.set(D.r.key[i].toFixed(3),[D.r.x[i],D.y[i],D.r.z[i],D.up[i]]);return m}
    for(let k=0;k<8;k++){const c=Math.cos(k*Math.PI/4),s=Math.sin(k*Math.PI/4);let p=null,dy=0,dp=0,ratio=0
      for(let d=-1.6;d<1.6;d+=.005){a.position.set(3.5+c*d-s*.1,.3,-4.95+s*d+c*.1);t.update0(1/60,.5);const n=snap();if(p)for(const [key,v] of n){const o=p.get(key);if(!o)continue;const y=Math.abs(v[1]-o[1]),h=Math.hypot(v[0]-o[0],v[2]-o[2]);if(y>dy)dy=y;if(h>dp)dp=h}p=n}
      rows.push({way:k*45,mostHeightMmAFrame:+(dy*1000).toFixed(1),mostAsideMmAFrame:+(dp*1000).toFixed(1)})}
    return rows},w)
  console.log('pops',JSON.stringify(out.pops))
  // The walk itself, as recorded: the most any part of it jumps in height in a frame, and where from the body.
  out.walkPops=await page.evaluate(w=>{const t=audit.story.thread,D=t.drape;let p=null,worst=[];const f=t.update0;t.update0=(dt,k)=>{f(dt,k);const n=new Map();for(let i=0;i<t.count;i++)n.set(D.r.key[i].toFixed(3),[D.y[i],D.s[t.count-1]-D.s[i],D.r.x[i],D.r.z[i]]);if(p)for(const [key,v] of n){const o=p.get(key);if(o&&Math.hypot(o[2]-v[2],o[3]-v[3])<.02&&Math.abs(v[0]-o[0])>.03)v[1]>2.4&&worst.push([+(v[0]-o[0]).toFixed(3),+v[1].toFixed(2),t.walk.n])}p=n};__put(w,[9,0,9]);t.update0=f;worst.sort((a,b)=>Math.abs(b[0])-Math.abs(a[0]));return {over3cm:worst.length,worst:worst.slice(0,5)}},w)
  console.log('walk pops',JSON.stringify(out.walkPops))
}
if(parts.includes('slopes'))for(const room of ['desert','apex','grove','mall','forest','valley']){
  if(!route.includes(room))continue
  await enter(room)
  const r=await page.evaluate(()=>{const w=audit.engine.world,D=audit.story.thread.drape,[l,rr,b,f]=w.bounds;let n=0,up=0,most=0;if(!D.step)return null
    for(let i=0;i<3000;i++){const x=l+(rr-l)*((i*.754877)%1),z=b+(f-b)*((i*.569840)%1),lv=w.floor(x,z);if(w.blocked(x,lv+1.67,z))continue;n++;const v=D.step(x,z,lv,D.ground(x,z,lv));if(v>.01)up++;most=Math.max(most,v)}return {places:n,besideAStep:up,most:+most.toFixed(3)}})
  out['steps '+room]=r;console.log('steps',room,JSON.stringify(r))
}
out.errors=errors;writeFileSync(`${dir}/tips.json`,JSON.stringify(out));console.log(errors.length?'ERRORS '+errors.join('|'):'no errors')
await browser.close()
