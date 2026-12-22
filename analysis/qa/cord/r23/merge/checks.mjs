// Stream S, round 23: focused checks in the running game. Real keys for every pulse, rise and step.
// SKY_URL=http://localhost:5961 node analysis/qa/cord/r23/merge/S.mjs <part> ...
import {open,ticket,walkGold} from '../../r21/A/lib.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const parts=process.argv.slice(2),dir='analysis/qa/cord/r23/merge/S'
for(const p of parts)mkdirSync(dir+'/'+p,{recursive:true})
const {browser,page,errors,shot,wait}=await open(dir+'/'+parts[0],{width:1280,height:720})
const out={}
const hook=()=>page.evaluate(()=>{
  const s=audit.story,L=s.listeners,log=window.__s=[]
  const rec=(kind,text)=>{const e=audit.engine,p=e.camera.position,a=L.small?.position
    log.push({clock:+s.clock.toFixed(2),kind,text,room:e.world.id,...a?{gap:+Math.hypot(a.x-p.x,a.z-p.z).toFixed(2),dy:+(a.y-p.y+1.67).toFixed(2),framed:L.framed}:{}})}
  for(const k of ['say','ask']){const o=s.slate[k].bind(s.slate);s.slate[k]=(text,...r)=>{if(text)rec(k,text);return o(text,...r)}}
  const lk=s.below.play.bind(s.below);s.below.play=(sound,...r)=>{const h=lk(sound,...r);if(h||!window.__last||window.__last!==sound)rec(h?'heard':'not-yet',sound);window.__last=h?'':sound;return h}
  const sp=s.speech.play.bind(s.speech);s.speech.play=(...r)=>{rec('voice','');return sp(...r)}
  window.__mark=text=>rec('mark',text)
})
const events=()=>page.evaluate(()=>window.__s.splice(0))
const has=(kind,re)=>page.evaluate(([k,r])=>window.__s.some(x=>x.kind===k&&new RegExp(r).test(x.text)),[kind,re])
const face=(pitch=-.2)=>page.evaluate(pitch=>{const e=audit.engine,a=audit.story.listeners.small?.position,p=e.camera.position
  if(a){e.yaw=Math.atan2(p.x-a.x,p.z-a.z);e.pitch=pitch}},pitch)
const pulse=async(why='')=>{await page.evaluate(w=>window.__mark('pulse '+w),why);await page.keyboard.press('KeyE')}
const until=async(kind,re,seconds,each=()=>face())=>{for(const t=Date.now();Date.now()-t<seconds*1000;){await each();await wait(100);if(await has(kind,re))return true}return false}
const go=async(id,at,stage,data={})=>{
  await ticket(page,at,stage)
  await page.evaluate(([id,data])=>{Object.assign(audit.story.data,data);audit.story.save();audit.travel(id)},[id,data])
  await wait(600)
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&audit.story.ways,id,{timeout:60000})
  await page.evaluate(([at,stage,data])=>{const s=audit.story;Object.assign(s.data,{at,stage},data);s.save()},[at,stage,data])
}
const start=async()=>{await ticket(page,16,4);await page.click('#story');await wait(1500);await hook()}
const run={
  async disc(){
    const rows=out.disc=[]
    for(const eye of [0,-.04,.04])for(const short of [0,.35,.55,.75,1]){
      await go('disc',32,0);await wait(1200)
      await page.evaluate(([short,eye,fast])=>{
        const s=audit.story,e=audit.engine,L=s.ways.line,p=e.camera.position
        let left=short,i=L.length-1,x=L[i].x,z=L[i].z
        for(;i>0&&left>0;i--){const a=L[i],b=L[i-1],n=Math.hypot(a.x-b.x,a.z-b.z),k=Math.min(1,left/n);x=a.x+(b.x-a.x)*k;z=a.z+(b.z-a.z)*k;left-=n*k}
        p.set(x,e.world.floor(x,z)+1.67+eye,z);e.velocity.setScalar(0);e.flight.seat=-eye
        // (…fast: those who come to the edge are taken to be there already; only the seeing is measured.)
        if(fast)Object.defineProperty(s.listeners,'settled',{get:()=>true,configurable:true});else delete s.listeners.settled
      },[short,eye,!!eye])
      const aim=()=>page.evaluate(()=>{const c=audit.story.under.aim,e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-c.x,p.z-c.z);e.pitch=Math.atan2(c.y-p.y,Math.hypot(c.x-p.x,c.z-p.z))})
      await aim();await wait(100)
      const row={short,eye,strictAtStop:await page.evaluate(()=>audit.story.under.seen(audit.engine.camera.position)),y:await page.evaluate(()=>+audit.engine.camera.position.y.toFixed(3)),lost:0}
      const t=Date.now()
      for(let was=false;Date.now()-t<50000;){
        await aim();await wait(120)
        const q=await page.evaluate(()=>{const s=audit.story;return {clock:s.clock,down:s.down,near:s.under.near,watched:s.watched,strict:s.under.seen(audit.engine.camera.position),ask:!!document.querySelector('#cord .ask.on')?.textContent}})
        if(q.down>=0&&!row.began)row.began=+q.clock.toFixed(2)
        if(was&&q.down<0)row.lost++
        was=q.down>=0
        if(q.near>=.95&&!row.near){row.near=+q.clock.toFixed(2);row.strictNow=q.strict}
        if(q.ask){row.asked=+q.clock.toFixed(2);row.watched=+q.watched.toFixed(2);break}
      }
      if(!eye){await wait(1300);await shot(`disc-${short}-short-asked`)}
      rows.push(row);console.log(JSON.stringify(row))
      await page.keyboard.press('Escape');await wait(900)
    }
  },
  async stair(){
    // From the door, down the stair and along the gold to 1.3 m short: looked at for 1.6 s from each metre.
    await go('disc',32,0);await wait(1200)
    out.stair=[]
    const n=await page.evaluate(()=>audit.story.ways.line.length)
    for(let i=0;i<n;i+=2){
      const r=await page.evaluate(i=>{const s=audit.story,L=s.ways.line,e=audit.engine,q=L[i],end=L.at(-1),far=Math.hypot(q.x-end.x,q.z-end.z);if(far<1.3)return null
        e.camera.position.set(q.x,e.world.floor(q.x,q.z)+1.67,q.z);e.velocity.setScalar(0);return {i,far:+far.toFixed(2),y:+(q.y).toFixed(2)}},i)
      if(!r)break
      for(let k=0;k<11;k++){await page.evaluate(()=>{const c=audit.story.under.aim,e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-c.x,p.z-c.z);e.pitch=Math.atan2(c.y-p.y,Math.hypot(c.x-p.x,c.z-p.z))});await wait(150)}
      r.down=await page.evaluate(()=>+audit.story.down.toFixed(2));out.stair.push(r)
      if(r.down>=0)break
    }
    console.log('stair',out.stair.length,'places; started from',JSON.stringify(out.stair.filter(r=>r.down>=0)))
  },
  async discwalk(){
    // Walked there along the gold and let go of the key a metre short.
    await go('disc',32,0);await wait(1200)
    await page.evaluate(()=>{const s=audit.story,e=audit.engine,L=s.ways.line,q=L[L.length-30];e.camera.position.set(q.x,e.world.floor(q.x,q.z)+1.67,q.z)})
    await page.keyboard.down('KeyW')
    for(let i=0;i<900;i++){const left=await page.evaluate(()=>{const {story:s,engine:e}=audit,p=e.camera.position,L=s.ways.line;let n=0,b=1e9;L.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<b){b=d;n=i}});const q=L[Math.min(L.length-1,n+3)],end=L.at(-1);e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.1;return Math.hypot(p.x-end.x,p.z-end.z)});if(left<1.2)break;await wait(16)}
    await page.keyboard.up('KeyW');await wait(700)
    out.discwalk=await page.evaluate(()=>{const e=audit.engine,p=e.camera.position,q=audit.story.ways.line.at(-1);return {left:+Math.hypot(p.x-q.x,p.z-q.z).toFixed(2),strict:audit.story.under.seen(p)}})
    out.discwalk.asked=await until('ask','down there',50,()=>page.evaluate(()=>{const c=audit.story.under.aim,e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-c.x,p.z-c.z);e.pitch=Math.atan2(c.y-p.y,Math.hypot(c.x-p.x,c.z-p.z))}))
    await wait(1300);await shot('walked-and-stopped-short');console.log(JSON.stringify(out.discwalk));await page.keyboard.press('Escape');await wait(600)
  },
  async pyramids(){
    for(const known of [['pulse','turn','strip'],[]]){
      await events()
      await go('pyramids',22,2,{known})
      const asked=await until('ask','next room',40);await wait(1200);if(known.length)await shot('pyramids-asked')
      const said=await until('say','^listen\\.$',45);await wait(900);await shot('pyramids-listen-'+(known.length?'pulsed-before':'never-pulsed'))
      const ev=await events(),a=ev.find(e=>e.kind==='ask'),b=ev.find(e=>e.kind==='say')
      const r={known:known.length>0,asked,said,wait:a&&b&&+(b.clock-a.clock).toFixed(2),a,b};(out.pyramids??=[]).push(r);console.log(JSON.stringify(r))
    }
  },
  async spores(){
    await go('spores',18,0);await wait(2500);await face();await shot('spores-before')
    await page.keyboard.press('KeyL');await page.evaluate(()=>window.__mark('rise'))
    out.spores={};const t=Date.now();let said=false
    while(Date.now()-t<30000&&!said){await face(-.35);await wait(120);said=await has('say','weigh')}
    out.spores.unaided=said
    out.spores.state=await page.evaluate(()=>({alt:audit.engine.world.altitude,due:audit.story.scene.due,doing:audit.story.listeners.doing}))
    if(said){await wait(1100);await shot('spores-you-dont-weigh-anything-here')}else await shot('spores-not-said')
    out.spores.events=await events();console.log(JSON.stringify(out.spores,null,1))
  },
  async landed(){
    // Risen with the small one out of the picture, and come down again before it is looked at: it still says it.
    await go('spores',18,0);await wait(2500)
    const away=()=>page.evaluate(()=>{const e=audit.engine,a=audit.story.listeners.small.position,p=e.camera.position;e.yaw=Math.atan2(p.x-a.x,p.z-a.z)+Math.PI;e.pitch=-.1})
    await away();await page.keyboard.press('KeyL')
    for(let i=0;i<80;i++){await away();await wait(80);if(await page.evaluate(()=>audit.engine.world.altitude>1.45))break}
    await page.keyboard.press('KeyL');for(let i=0;i<60;i++){await away();await wait(80);if(await page.evaluate(()=>!audit.engine.flight.active&&audit.engine.world.altitude<.05))break}
    const before=await has('say','weigh'),r=out.landed={saidBeforeLanding:before,said:await until('say','weigh',30)};await wait(1100);await shot('spores-landed');r.events=await events();console.log(JSON.stringify(r))
  },
  async terrace(){
    for(const [name,data,stage] of [['small-one-near',{answers:{eaten:1},recalls:['procession']},4],['nothing-else-to-say',{answers:{eaten:1},recalls:['procession']},4],['a-first-visit',{answers:{}},0]]){
      await events();await go('terrace',31,stage,data);await wait(2500)
      if(name==='small-one-near'){
        // Stood 2 m from the chair until it has come up beside them, as it will have for whoever walked here.
        await page.evaluate(()=>{const s=audit.story,e=audit.engine,q=s.pull.seats[0],t=s.pull.table,n=Math.hypot(q.x-t.x,q.z-t.z),x=q.x+(q.x-t.x)/n*2,z=q.z+(q.z-t.z)/n*2;e.camera.position.set(x,e.world.floor(x,z)+1.67,z)})
        await page.waitForFunction(()=>{const a=audit.story.listeners.small.position,p=audit.engine.camera.position;return Math.hypot(a.x-p.x,a.z-p.z)<4},null,{timeout:40000})
      }
      await page.evaluate(()=>{const s=audit.story,e=audit.engine,q=s.pull.seats[0],t=s.pull.table;e.camera.position.set(q.x,e.world.floor(q.x,q.z)+1.67,q.z);e.velocity.setScalar(0);e.yaw=Math.atan2(q.x-t.x,q.z-t.z);e.pitch=-.25;window.__mark('at the chair')})
      const r={name},t=Date.now()
      while(Date.now()-t<70000){
        const q=await page.evaluate(()=>{const s=audit.story;return {on:s.pull.on,seat:+s.pull.seat.toFixed(2),since:+s.pull.since.toFixed(2),due:s.scene.due,framed:s.listeners.framed,calling:s.pull.calling}})
        if(q.on&&!r.sat){r.sat=true;await page.evaluate(()=>window.__mark('sat'))}
        // A seated visitor looks about; a question is answered.
        if(r.sat&&Date.now()-t>6000)await face(-.15)
        if(await has('ask','eaten')&&!r.answered){r.answered=true;await wait(1500);await pulse('yes')}
        if(await has('say','stay this hour')){r.said=q;break}
        await wait(100)
      }
      await wait(1200);await shot('terrace-'+name)
      // Seated on: not said again.
      await wait(6000);r.events=await events();r.times=r.events.filter(e=>/stay this hour/.test(e.text)).length;(out.terrace??=[]).push(r);console.log(JSON.stringify(r))
    }
  },
  async gorge(){
    // Asked, then turned from and walked away from; the small one is never looked at again.
    await go('gorge',21,2);await until('ask','putting something off',40);await wait(900);await shot('gorge-asked')
    const away=await page.evaluate(()=>{const e=audit.engine,p=e.camera.position,s=audit.story,q=s.scene.q.at,L=s.ways.line,far=L.at(-1);window.__q=[q.x,q.z];return !!far})
    await page.keyboard.down('KeyW');const t=Date.now()
    while(Date.now()-t<30000&&!await has('say','still there')){
      await page.evaluate(()=>{const {story:s,engine:e}=audit,p=e.camera.position,L=s.ways.line;let n=0,b=1e9;L.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<b){b=d;n=i}});const q=L[Math.min(L.length-1,n+3)];e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.05});await wait(40)}
    const r=out.gorge={away,walked:await page.evaluate(()=>{const p=audit.engine.camera.position;return +Math.hypot(p.x-window.__q[0],p.z-window.__q[1]).toFixed(2)})}
    await wait(900);await shot('gorge-its-still-there-behind-them');await page.keyboard.up('KeyW');await wait(4000)
    r.events=await events();r.times=r.events.filter(e=>/still there/.test(e.text)).length;r.answer=await page.evaluate(()=>audit.story.data.answers);console.log(JSON.stringify(r,null,1))
  },
  async citadel(){
    // Opened straight into Vesper Falls, nothing cached: the bell's recording comes `slow` ms late, and the first pulse
    // is given the moment one is heard.
    for(const slow of [0,700,900,3000]){
      const ctx=await browser.newContext({viewport:{width:1280,height:720}}),P=await ctx.newPage();P.on('pageerror',e=>errors.push(e.message))
      const asked=[]
      await P.route('**/sound/story/*.ogg',async r=>{const n=r.request().url().split('/').pop();asked.push(n);if(n==='bell.ogg'&&slow)await new Promise(d=>setTimeout(d,slow));await r.continue().catch(()=>{})})
      await P.goto((process.env.SKY_URL)+'/?audit');await P.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
      await P.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:16,stage:1,known:['pulse','rise','slow','cord'],answers:{},leaks:[],met:[],recalls:[],ending:undefined});s.save()})
      await P.reload();await P.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled);asked.length=0
      await P.evaluate(()=>{const s=audit.story,log=window.__s=[],b=s.below,o=b.play.bind(b);let had=false
        b.play=(k,...r)=>{const h=o(k,...r);if(k==='bell'&&!had){had=h;log.push({at:performance.now(),clock:s.clock,kind:h?'bell heard':'bell not ready'})}return h}
        const y=s.slate.say.bind(s.slate);s.slate.say=(t,...r)=>{log.push({at:performance.now(),clock:s.clock,kind:'say',t});return y(t,...r)}})
      await P.click('#story')
      await P.waitForFunction(()=>audit.story.w?.id==='citadel'&&!audit.target&&audit.story.clock>.05,null,{timeout:60000,polling:16})
      const at=await P.evaluate(()=>({now:performance.now(),clock:audit.story.clock}));await P.keyboard.press('KeyE')
      await wait(700);await P.screenshot({path:`${dir}/citadel/first-pulse-${slow}.jpg`,quality:70,type:'jpeg'})
      for(let i=0;i<250;i++){await P.evaluate(()=>{const e=audit.engine,a=audit.story.listeners.small?.position,p=e.camera.position;if(a){e.yaw=Math.atan2(p.x-a.x,p.z-a.z);e.pitch=-.15}});await wait(100);if(await P.evaluate(()=>window.__s.some(x=>x.kind==='say')))break}
      const r=await P.evaluate(at=>{const l=window.__s,h=l.find(x=>x.kind==='bell heard'),y=l.find(x=>x.kind==='say'),n=l.filter(x=>x.kind==='bell not ready');return {leaked:+audit.story.leaked.toFixed(2),heardAfterPulse:h?+(h.clock-at.clock).toFixed(2):null,waitedFrames:n.length,line:y?.t,lineAfterLeaked:y?+(y.clock-audit.story.leaked).toFixed(2):null}},at)
      Object.assign(r,{slow,firstFetched:asked[0]});(out.citadel??=[]).push(r);console.log(JSON.stringify(r));await ctx.close()
    }
  },
  async bell(){
    // The two ways a first bell goes astray: let go of within the wait (an hour slowed and let run on), and a second
    // pulse after the first one's bell came too late. The bell's readiness is held shut by hand.
    for(const how of ['let go','late then heard']){
      await go('citadel',16,1);await wait(1500)
      const r=await page.evaluate(async how=>{const s=audit.story,b=s.below,o=b.play.bind(b);let shut=true;const heard=[]
        const c=b.chain.c,{loading}=await import('/src/cord/below/samples.ts');void loading
        b.play=(k,...a)=>{if(k!=='bell')return o(k,...a);if(shut)return false;heard.push(+s.clock.toFixed(2));return o(k,...a)}
        // (Known to be on its way, not missing.)
        const ring=b.ring.bind(b);b.ring=(k,sec,g,u,cb)=>{if(!shut)return ring(k,sec,g,u,cb);const now=performance.now(),by=b.due?.by??now+750;b.due=undefined;if(now>=by){cb(false);return}b.due={sound:k,seconds:sec,gain:g,under:u,rung:cb,by}}
        const w=ms=>new Promise(d=>setTimeout(d,ms));const t=s.clock
        if(how==='let go'){s.leak(40,1,true);await w(300);const was=s.leaked;b.hush();const r={leakedBefore:was,leakedAfter:+(s.leaked-t).toFixed(2)};delete b.play;delete b.ring;return r}
        s.leak(1.9);await w(1100);const first=+(s.leaked-t).toFixed(2);shut=false;s.leak(1.9);const r={fallbackAt:first,heardAt:+(heard[0]-t).toFixed(2),countedFrom:+(s.leaked-t).toFixed(2)};delete b.play;delete b.ring;return r},how)
      r.how=how;r.said=await until('say','ring back',25);const y=(await events()).find(e=>/ring back/.test(e.text));r.lineAfterCounted=y&&+(y.clock-await page.evaluate(()=>audit.story.leaked)).toFixed(2);(out.bell??=[]).push(r);console.log(JSON.stringify(r))
    }
  },
  async noes(){
    for(const [id,at,q,re] of [['gorge',21,'something off','put something off'],['villa',26,'hear from you','wait for the phone'],['masks',29,'face you','remember mine']]){
      await events();await go(id,at,2);const asked=await until('ask',q,45);await wait(700);await pulse('no 1');await wait(300);await pulse('no 2')
      const said=await until('say',re,20);await wait(1000);await shot(id+'-no');const ev=await events()
      const r={id,asked,said,line:ev.find(e=>e.kind==='say')};(out.noes??=[]).push(r);console.log(JSON.stringify(r))
    }
  },
  async home(){
    // Three questions really asked and answered, then the maze in the same sitting: what comes back, and over what.
    const answers={}
    for(const [id,at,q,ask,a] of [['valley',14,'sky today','sky',2],['villa',26,'hear from you','hear',1],['masks',29,'face you','face',1]]){
      await go(id,at,2,{answers:{...answers}});await until('ask',q,45);await wait(400);await pulse('1');if(a===2){await wait(300);await pulse('2')}
      await wait(3500);answers[ask]=a
    }
    out.home={moments:await page.evaluate(async()=>{const m=audit.story.album.moments,o={};for(const [k,u] of m){const b=await (await fetch(u)).blob(),i=await createImageBitmap(b);o[k]=[b.type,b.size,i.width,i.height]}return o})}
    for(const k of Object.keys(out.home.moments)){const d=await page.evaluate(async k=>{const b=await (await fetch(audit.story.album.moments.get(k))).blob();return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})},k);writeFileSync(`${dir}/home/moment-${k}.jpg`,Buffer.from(d.split(',')[1],'base64'))}
    await events();await go('maze',33,0,{answers,word:''});await wait(2500)
    const back=()=>page.evaluate(()=>{const s=audit.story,e=audit.engine,v=s.thread.home(new e.camera.position.constructor());if(s.passage.phase==='open'){e.yaw=Math.atan2(-v.x,-v.z);e.pitch=-.2}return s.passage.phase})
    await back();await page.keyboard.down('KeyW');let n=0
    for(let i=0;i<700;i++){if(await back()==='home')break;await wait(100)
      const said=await page.evaluate(()=>window.__s.filter(x=>x.kind==='say').length);if(said>n){n=said;await wait(1500);await back();await shot('home-said-back-'+n)}}
    await page.keyboard.up('KeyW')
    out.home.events=(await events()).filter(e=>e.kind==='say');console.log(JSON.stringify(out.home,null,1))
  },
  async selector(){
    out.selector=await page.evaluate(async()=>{const {saidBack,asks,plainNo}=await import('/src/cord/script.ts'),all=a=>Object.fromEntries(asks.map(q=>[q.id,a]))
      const t={'all yes':all(1),'all no':all(2),'all unanswered':all(0),'nothing asked':{},'one no, eight yes':{...all(1),cold:2},'act II noes and one late':{window:2,cold:2,laugh:2},'act II noes only':{window:2,cold:2},'one yes, eight no':{...all(2),window:1},mixed:{window:1,cold:2,sky:2,laugh:1,off:0,next:0,hear:1,face:2,eaten:1}}
      return {plainNo,cases:Object.fromEntries(Object.entries(t).map(([k,a])=>[k,saidBack(a).map(l=>`${l.id}=${a[l.id]} ${l.room} "${l.text}"`)]))}})
    console.log(JSON.stringify(out.selector,null,1))
  }
}
if(parts.some(p=>p!=='selector'))await start()
for(const p of parts)await run[p]()
writeFileSync(`${dir}/${parts[0]}/checks-${parts.join('-')}.json`,JSON.stringify({out,errors},null,1))
console.log('errors',errors.length,errors.slice(0,5));await browser.close()
