// Silver Cord played through: the first eight rooms on foot with real keys, then the ticket
// jumped to the World Disc and the Cypress Maze for both endings, a later day, and a new night.
// Run against Vite: SKY_URL=http://localhost:5391 node analysis/cord-run.mjs [walk|disc|home|stay]...
// Stills go to analysis/qa/cord/run/. Looking is steered from here (a headless page has no
// pointer lock); every step, pulse, rise, slowed hour and typed letter is a real key.
// `night` is the whole thing at walking pace from an empty ticket, all 34 rooms, the World Disc and the return: the
// teaching question, answers (one pulse yes once 1.2 s have passed, two within it no), the wonder rooms, the three
// overlooks (flown to), the look up under the City Above Clouds, sitting at the Terrace, the tall one's lamp;
// `after` is a second ticket that stays (the name, the cord let go, `let me hold it once.`), the three later days and
// a new night; `nopulse` never finds the pulse. Stills are lean (one or two a room); FULL=1 keeps every one.
// Those three are cord-night.mjs, and their stills go to analysis/qa/cord/night/:
//   SKY_URL=http://localhost:5391 node analysis/cord-run.mjs night after
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {night} from './cord-night.mjs'

const root=process.env.SKY_URL||'http://localhost:6021'
const folder='analysis/qa/cord/r24/playthrough/run'
const parts=process.argv.length>2?process.argv.slice(2):['walk','disc','home','stay']
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const context=await browser.newContext({viewport:{width:1280,height:720}})
const page=await context.newPage()
// Round 21 (stream C): every line, question and recall the story puts up is logged with whether the small one was in
// the picture and how far it was, at the moment it was put up.
await page.addInitScript(()=>{
  window.__said=[]
  const t=setInterval(()=>{
    const s=window.audit?.story
    if(!s?.slate)return
    clearInterval(t)
    const sl=s.slate
    // Round 24 (stream L): and at the moment the words come up, which is when they are read and heard.
    const voice=sl.voice;sl.voice=(text,near)=>{const L=s.listeners,a=L.small?.position,p=s.e.camera.position
      ;(window.__up??=[]).push({text,near,room:s.e.world.id,age:+s.age.toFixed(1),framed:a?L.framed:null,breast:!!L.breasted,facing:a?+Math.abs(Math.atan2(Math.sin(Math.atan2(p.x-a.x,p.z-a.z)-L.flight.yaw-L.flight.ahead),Math.cos(Math.atan2(p.x-a.x,p.z-a.z)-L.flight.yaw-L.flight.ahead))).toFixed(2):null,
        d3:a?+Math.hypot(a.x-p.x,a.y-(p.y+s.e.flight.seat-1.67),a.z-p.z).toFixed(2):null,speed:+L.speed.toFixed(2),doing:L.doing,phase:s.passage.phase,time:Date.now()});return voice(text,near)}
    for(const name of ['say','ask']){
      const f=sl[name].bind(sl)
      sl[name]=(text,...rest)=>{
        if(text){
          const L=s.listeners,a=L.small?.position,p=s.e.camera.position
          window.__said.push({k:name,text,room:s.e.world.id,at:s.data.at,stage:s.data.stage,age:+s.age.toFixed(1),framed:L.small?L.framed:null,
            shown:L.small?L.shown:null,d:a?+Math.hypot(a.x-p.x,a.z-p.z).toFixed(2):null,d3:a?+Math.hypot(a.x-p.x,a.y-(p.y-1.67),a.z-p.z).toFixed(2):null,dy:a?+(a.y-(p.y-1.67)).toFixed(2):null,breast:!!L.breasted,doing:L.doing,phase:s.passage.phase,time:Date.now()})
        }
        return f(text,...rest)
      }
    }
  },50)
})
// Round 21 merged: every frame, the small one is watched for a jump (over 0.3 m in one frame) and for being made
// visible while in the picture; and every take the small one's voice actually plays is logged.
await page.addInitScript(()=>{
  const m=window.__mon={jumps:[],pops:[],voice:[],frames:0}
  let prev=null,wired=false
  const loop=()=>{requestAnimationFrame(loop)
    const s=window.audit?.story;if(!s)return
    if(!wired&&s.speech){wired=true;const sp=s.speech,say=sp.say.bind(sp),play=sp.play.bind(sp);let last=''
      sp.say=(t,...r)=>{last=t;return say(t,...r)};sp.play=(b,...r)=>{m.voice.push({text:last,dur:+b.duration.toFixed(2),room:s.e.world.id,time:Date.now()});return play(b,...r)}}
    const L=s.listeners,a=L.small,e=s.e,c=e.camera;m.frames++
    if(!a){prev=null;return}
    const q=a.position.clone();q.y+=.55;const d=q.distanceTo(c.position);q.project(c)
    const inView=q.z<1&&Math.abs(q.x)<1&&Math.abs(q.y)<1,vis=a.visible,room=e.world.id,crossing=!!window.audit.target
    if(prev&&prev.room===room&&prev.a===a){
      const j=Math.hypot(a.position.x-prev.x,a.position.y-prev.y,a.position.z-prev.z)
      if(j>.3)m.jumps.push({room,j:+j.toFixed(2),inView,vis,crossing,doing:L.doing,d:+d.toFixed(1),time:Date.now()})
      if(vis&&!prev.vis&&inView)m.pops.push({room,d:+d.toFixed(1),doing:L.doing,crossing,gate:+Math.min(...e.world.gates.map(g=>Math.hypot(g.x-a.position.x,g.z-a.position.z))).toFixed(1),time:Date.now()})
    }
    prev={room,a,x:a.position.x,y:a.position.y,z:a.position.z,vis}
  }
  requestAnimationFrame(loop)
})
const errors=[],notes=[]
page.on('pageerror',err=>errors.push(err.message))
page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,300))})
const note=(...a)=>{notes.push(a.join(' '));console.log(...a)}
const shot=name=>page.screenshot({path:`${folder}/${name}.jpg`,quality:82})
const wait=ms=>page.waitForTimeout(ms)
const state=()=>page.evaluate(()=>{
  const {story:s,engine:e}=audit,p=e.camera.position
  return {room:e.world.id,at:s.data.at,stage:s.data.stage,known:s.data.known,answers:s.data.answers,leaks:s.data.leaks,met:s.data.met,recalls:s.data.recalls,
    word:s.data.word,ending:s.data.ending,level:+s.strip.level.toFixed(2),holding:s.holding,down:+s.down.toFixed(1),phase:s.passage.phase,
    pos:[p.x,p.y,p.z].map(v=>+v.toFixed(1)),hoods:e.world.actors.length,one:!!s.listeners.one,small:!!s.listeners.small,tall:!!s.listeners.tall,
    words:[...document.querySelectorAll('#cord .line.on,#cord .ask.on,#cord .hint.on')].map(n=>n.textContent),fade:s.fade,target:audit.target}
})
// Face a point on the floor (or in the air) from where the visitor stands.
const face=(x,y,z)=>page.evaluate(([x,y,z])=>{
  const e=audit.engine,p=e.camera.position,d=Math.hypot(x-p.x,z-p.z)
  e.yaw=Math.atan2(p.x-x,p.z-z)
  if(y!==null)e.pitch=Math.atan2(y-p.y,d)
},[x,y,z])
// Hold W and keep turning toward the gold a few steps ahead, until the room changes or time runs out.
async function follow(until,seconds,sprint=true){
  await page.keyboard.down('KeyW')
  if(sprint)await page.keyboard.down('ShiftLeft')
  const from=Date.now()
  let done=false
  while(!done&&Date.now()-from<seconds*1000){
    done=await page.evaluate(until=>{
      const {story:s,engine:e}=audit,p=e.camera.position,line=s.ways?.line
      if(audit.target)return false
      if(e.world.id===until)return true
      if(!line)return false
      let near=0,best=Infinity
      line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}})
      const gate=e.world.gates.find(g=>g.target===until),last=near>=line.length-3
      const q=last&&gate?gate:line[Math.min(line.length-1,near+2)]
      e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.08
      return false
    },until)
    await wait(90)
  }
  await page.keyboard.up('KeyW')
  if(sprint)await page.keyboard.up('ShiftLeft')
  return done
}
// Walk up to somebody along a line the floor allows.
async function approach([x,,z],within=2.2){
  await page.keyboard.down('KeyW')
  for(let i=0;i<400;i++){
    const d=await page.evaluate(([x,z])=>{
      const {story:s,engine:e}=audit,p=e.camera.position,way=s.ways.ground.path(p.x,p.z,x,z),q=way?.[Math.min(way.length-1,3)]??{x,z}
      e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.12
      return Math.hypot(p.x-x,p.z-z)
    },[x,z])
    if(d<within)break
    await wait(90)
  }
  await page.keyboard.up('KeyW')
}
const settle=async()=>{await page.waitForFunction(()=>!audit.target,null,{timeout:20000});await wait(700)}
const go=async id=>{await page.evaluate(id=>audit.travel(id),id);await wait(300);await settle()}

await page.goto(root+'/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
await wait(1200)
await shot('00-title')
note('title:',await page.evaluate(()=>[document.querySelector('#story span').textContent,document.getElementById('storyHint').textContent,document.querySelector('.eyebrow em').textContent].join(' | ')))

if(parts.includes('walk')){
  await page.click('#story')
  await wait(1500);await shot('01-black')
  await wait(3600);await shot('02-bloom')
  await wait(4200);await shot('03-skymall')
  note('mall',JSON.stringify(await state()))
  // Somebody is crossing the floor in the glass, and nobody is above to cast them.
  const glass=await page.evaluate(()=>{const a=audit.engine.world.actors.find(a=>!a.visible)?.position;return a?[a.x,a.y,a.z]:null})
  note('in the glass at',JSON.stringify(glass))
  if(glass){await face(glass[0],.4,glass[2]);await wait(700);await shot('03a-somebody-in-the-glass');await page.evaluate(()=>{audit.engine.yaw=0;audit.engine.pitch=-.1})}
  // The cord is found by turning round.
  await page.keyboard.down('KeyW');await wait(2600);await page.keyboard.up('KeyW')
  await page.evaluate(()=>{audit.engine.yaw+=Math.PI;audit.engine.pitch=-.35})
  await wait(1800);await shot('04-cord-behind')
  note('cord known:',(await state()).known.join(','))
  await page.evaluate(()=>{audit.engine.yaw+=Math.PI;audit.engine.pitch=-.1})
  // Act I: a pulse only dips the hoods.
  await page.keyboard.press('KeyE');await wait(450);await shot('05-act1-pulse')
  note('act I pulse level',(await state()).level)
  const rooms=['emerge','sanctum','arcade','lobby','suite','wardrobe','procession']
  for(const [i,id] of rooms.entries()){
    const ok=await follow(id,150)
    await settle()
    const s=await state()
    note(ok?'reached':'DID NOT REACH',id,JSON.stringify({at:s.at,pos:s.pos,hoods:s.hoods}))
    if(!ok){await shot(`1${i}-${id}-stuck`);await go(id)}
    await wait(2500);await shot(`1${i}-${id}`)
    if(id==='sanctum'){
      // Rising, in the Forest Sanctum.
      await page.keyboard.press('KeyL');await page.keyboard.down('Space');await wait(2600);await page.keyboard.up('Space')
      await page.evaluate(()=>{audit.engine.pitch=-.9});await wait(500);await shot('11-sanctum-risen')
      note('risen',JSON.stringify(await state()))
      await page.keyboard.press('KeyL');await wait(2500)
    }
    if(id==='suite'){
      // Slowing the hour, in the Solarium.
      await page.keyboard.press('KeyT');await wait(2500);await shot('14-suite-slow')
      note('slow',JSON.stringify((await state()).known))
      await page.keyboard.press('KeyT');await wait(800)
    }
    if(id==='wardrobe'){await wait(6500);await shot('15-wardrobe-still')}
  }
  // The Processional Way: the small one, its line, the first strip, the one who turns.
  await wait(5200);await shot('20-procession-line')
  note('procession',JSON.stringify(await state()))
  await page.evaluate(()=>{const a=audit.story.listeners.small.position,e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-a.x,p.z-a.z);e.pitch=-.3})
  await wait(900);await shot('21-small-one')
  await page.evaluate(()=>{audit.engine.yaw=0;audit.engine.pitch=-.05})
  await wait(1500)
  await page.keyboard.press('KeyE');await wait(1500);await shot('22-first-pulse-a-hood-turns')
  note('first pulse',JSON.stringify(await state()))
  await wait(4200);await shot('23-again')
  await page.keyboard.press('KeyE');await wait(700);await shot('24-second-pulse-strips')
  note('second pulse',JSON.stringify(await state()))
  await wait(3500)
  // Go and stand with the one who turned.
  const one=await page.evaluate(()=>{const a=audit.story.listeners.one?.position;return a?[a.x,a.y,a.z]:null})
  note('the one who turns at',JSON.stringify(one))
  if(one){
    await approach(one)
    await wait(900);await shot('25-walking-to-the-one')
    await wait(2600);await shot('26-standing-with-the-one')
    note('standing',JSON.stringify(await state()))
    await wait(4000);await shot('27-still-held')
    await page.keyboard.down('KeyS');await wait(1800);await page.keyboard.up('KeyS');await wait(1200)
    note('stepped away',JSON.stringify(await state()))
    await shot('28-released')
  }
  // On, to Star Drapes and its question: two pulses for no.
  const next=await follow('curtain',150);await settle()
  note(next?'reached':'DID NOT REACH','curtain')
  if(!next)await go('curtain')
  await wait(9000);await shot('30-curtain-question')
  note('curtain',JSON.stringify(await state()))
  await page.keyboard.press('KeyE');await wait(600);await page.keyboard.press('KeyE')
  await wait(3600);await shot('31-curtain-reply')
  note('answered',JSON.stringify((await state()).answers))
  // A reload keeps the night.
  await page.reload()
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  await wait(900);await shot('32-title-continue')
  note('title again:',await page.evaluate(()=>[document.querySelector('#story span').textContent,document.getElementById('storyHint').textContent].join(' | ')))
}

const jump=async(at,room)=>{
  // The ticket is jumped, not the story: everything from here is played. Inside a night the jump and the
  // crossing are one breath, so that the room being left never plays the new ticket's scene.
  const entered=await page.evaluate(()=>document.body.classList.contains('entered'))
  await page.evaluate(([at,room,entered])=>{
    const s=audit.story
    Object.assign(s.data,{at,stage:0,answers:{window:2,cold:1,sky:1,laugh:0,face:1},known:['cord','pulse','rise','slow','strip'],word:s.data.word})
    s.save()
    if(entered)audit.travel(room)
  },[at,room,entered])
  if(!entered)await page.click('#story')
  await wait(600);await settle()
  if((await state()).room!==room)await go(room)
}

if(parts.includes('rooms')){
  // A handful of rooms that each do one thing no other does.
  await page.click('#story');await wait(13000)
  await jump(10,'cathedral')
  await wait(7500);await shot('70-cathedral-recall')
  note('recall',JSON.stringify(await state()))
  await wait(9000)
  await jump(16,'citadel')
  await wait(3000);await shot('71-falls-running')
  await page.evaluate(()=>{const f=audit.engine.world.emitters.find(e=>e.kind==='falls'),e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-f.x,p.z-f.z);e.pitch=.1})
  await wait(7000);await shot('72-falls-stopping')
  await wait(6000);await shot('73-falls-dry')
  for(let i=0;i<40&&!(await state()).words.length;i++)await wait(400)
  await wait(900);await shot('74-falls-it-used-to-run')
  note('falls',JSON.stringify(await state()),'dry',await page.evaluate(()=>audit.story.stops.dry))
  await jump(20,'park')
  await wait(3000);await shot('75-park')
  await page.keyboard.press('KeyE');await wait(700);await shot('76-park-pulse-same-lights')
  note('park',JSON.stringify(await state()))
  await wait(3000)
  await jump(30,'apex')
  await wait(3000);await shot('77-apex')
  await page.keyboard.press('KeyE');await wait(700);await shot('78-apex-dead-channel')
  note('apex',JSON.stringify(await state()))
  await wait(3000)
  await jump(19,'desert')
  await wait(2500)
  await page.keyboard.press('KeyL');await page.keyboard.down('Space');await wait(3200);await page.keyboard.up('Space')
  await face(24,0,13.5);await wait(600);await shot('79a-basin-the-one-on-the-spiral')
  await page.keyboard.press('KeyE');await wait(1500);await shot('79b-basin-nothing-answers')
  note('basin',JSON.stringify(await state()),JSON.stringify(await page.evaluate(()=>audit.engine.world.actors.map(a=>[+a.position.x.toFixed(1),+a.position.z.toFixed(1),a.userData.walking?'w':'s']))))
  await page.keyboard.press('KeyL');await wait(2500)
  await jump(29,'masks')
  await wait(3000);await page.keyboard.press('KeyE');await wait(800);await shot('79c-masks-no-faces')
  note('masks',JSON.stringify(await state()))
  await wait(2500)
  await jump(11,'ritual')
  await wait(3000);await page.keyboard.press('KeyE');await wait(800);await shot('79d-anointing-shows-nothing')
  note('anointing',JSON.stringify(await state()))
  await jump(22,'pyramids')
  await wait(9400);await shot('79e-pyramids-held-still')
  note('pyramids, held still',JSON.stringify(await state()))
  await jump(13,'gallery')
  await wait(2500);await approach([4.6,0,-9.1],.6);await wait(2500);await shot('79f-pools-behind-the-water')
  note('behind the water',JSON.stringify(await state()),'veiled',await page.evaluate(()=>audit.story.veiled))
  await page.keyboard.down('KeyS');await wait(2600);await page.keyboard.up('KeyS');await wait(1500)
  note('out from behind it',JSON.stringify(await state()),'veiled',await page.evaluate(()=>audit.story.veiled))
  await jump(12,'pool')
  await wait(2500)
  await page.keyboard.press('KeyL');await page.keyboard.down('Space');await wait(2400);await page.keyboard.up('Space')
  await page.evaluate(()=>{audit.engine.pitch=-.7})
  await page.keyboard.press('KeyE');await wait(700);await shot('79-pool-from-the-air')
  note('pool from the air',JSON.stringify(await state()),'grown',await page.evaluate(()=>audit.story.object?.grown))
  await page.keyboard.press('KeyL');await wait(3000)
}

if(parts.includes('stand')){
  await jump(7,'procession')
  await wait(6000)
  await page.keyboard.press('KeyE');await wait(3500);await page.keyboard.press('KeyE');await wait(3200)
  const one=await page.evaluate(()=>{const a=audit.story.listeners.one?.position;return a?[a.x,a.y,a.z]:null})
  note('the one who turns at',JSON.stringify(one),JSON.stringify(await state()))
  await page.evaluate(()=>{audit.engine.pitch=-.45});await wait(400);await shot('25-prints-to-the-one')
  await approach(one)
  await wait(900);await shot('25-walking-to-the-one')
  await wait(2600);await shot('26-standing-with-the-one')
  note('standing',JSON.stringify(await state()))
  await wait(4000);await shot('27-still-held')
  await page.keyboard.down('KeyS');await wait(2400);await page.keyboard.up('KeyS');await wait(1500)
  note('stepped away',JSON.stringify(await state()))
  await shot('28-released')
}

if(parts.includes('disc')){
  await jump(32,'disc')
  await wait(2500);await shot('40-disc-arrive')
  note('disc',JSON.stringify(await state()))
  const ok=await follow('never',26,false)
  void ok
  await shot('41-disc-at-the-edge')
  // Look down.
  await page.evaluate(()=>{const c=audit.story.under.group.position,e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-c.x,p.z-c.z);e.pitch=Math.atan2(c.y+1.2-p.y,Math.hypot(c.x-p.x,c.z-p.z))})
  await wait(2500);await shot('42-disc-the-room-below')
  note('looked down',JSON.stringify(await state()))
  await wait(7500)
  await page.evaluate(()=>{audit.engine.yaw+=Math.PI;audit.engine.pitch=-.1})
  await wait(800);await shot('43-disc-they-came-to-the-edge')
  await page.evaluate(()=>{const c=audit.story.under.group.position,e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-c.x,p.z-c.z);e.pitch=Math.atan2(c.y+1.2-p.y,Math.hypot(c.x-p.x,c.z-p.z))})
  await wait(3500);await shot('44-disc-who-is-down-there')
  note('asked',JSON.stringify(await state()))
  await page.keyboard.type('Anna',{delay:140});await wait(500);await shot('45-disc-the-word')
  await page.keyboard.press('Enter')
  await wait(4500);await shot('46-disc-keep-it')
  note('word',JSON.stringify(await state()))
}

if(parts.includes('home')){
  await jump(33,'maze')
  await wait(2500);await shot('50-maze-arrive')
  note('maze',JSON.stringify(await state()))
  // Standing still is neutral.
  await wait(4000)
  note('stood still',JSON.stringify(await state()))
  // Turn round and walk back along the cord.
  await page.evaluate(()=>{const s=audit.story,e=audit.engine,v=s.thread.home(new e.camera.position.constructor());e.yaw=Math.atan2(-v.x,-v.z);e.pitch=-.2})
  await wait(600);await shot('51-maze-the-cord-behind')
  await page.keyboard.down('KeyW')
  for(const [i,s] of [8,10,10,9].entries()){
    await wait(s*1000)
    await page.evaluate(()=>{const s=audit.story,e=audit.engine,v=s.thread.home(new e.camera.position.constructor());if(s.passage.phase==='open')e.yaw=Math.atan2(-v.x,-v.z)})
    await shot(`52-maze-walking-back-${i}`)
    note('walking back',JSON.stringify(await state()))
  }
  for(let i=0;i<14;i++){
    await wait(1900)
    const s=await state()
    await shot(`53-home-${String(i).padStart(2,'0')}-${s.room}`)
    if(i%3===0||s.phase==='woke')note('home',JSON.stringify({room:s.room,phase:s.phase,level:s.level,words:s.words}))
    if(s.phase==='woke')break
  }
  await page.keyboard.up('KeyW')
  await wait(5000);await shot('54-black-the-time')
  await wait(6000);await shot('55-black-get-up')
  await wait(6500);await shot('56-black-the-word')
  note('woke',JSON.stringify(await state()),await page.evaluate(()=>[...document.querySelectorAll('#cord .wake>*')].map(n=>n.textContent).join(' / ')))
  await wait(2500)
  await Promise.all([page.waitForNavigation({timeout:15000}).catch(()=>note('NO RELOAD AFTER THE BLACK')),page.keyboard.press('Enter')])
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  await wait(1200);await shot('57-title-after-returning')
  note('title after returning:',await page.evaluate(()=>[document.querySelector('#story span').textContent,document.getElementById('storyHint').textContent,document.querySelector('.eyebrow em').textContent].join(' | ')))
  // A visit on a cord that holds: blue prints lead out.
  await page.click('#story');await wait(1500);await settle();await wait(3000)
  await page.keyboard.down('KeyW');await wait(2500);await page.keyboard.up('KeyW')
  await page.evaluate(()=>{audit.engine.pitch=-.42});await wait(1800);await shot('58-after-returning-blue-and-gold')
  note('after returning',JSON.stringify(await state()))
}

if(parts.includes('stay')){
  if(await page.evaluate(()=>!document.body.classList.contains('entered'))){await page.click('#story');await wait(800);await settle()}
  if(!(await state()).ending)await jump(33,'maze')
  else await go('maze')
  await wait(2500);await shot('60-maze-again')
  note('maze again',JSON.stringify(await state()))
  const through=await follow('mall',120,false)
  await shot('61-through-the-arch')
  await settle();await wait(3000);await shot('62-stayed-skymall')
  note(through?'walked through the gold arch':'DID NOT REACH THE ARCH',JSON.stringify(await state()),
    'sink',await page.evaluate(()=>audit.engine.flight.sink),'silent',await page.evaluate(()=>audit.story.silent))
  await page.keyboard.press('KeyE');await wait(600);await shot('63-stayed-pulse-day-0')
  // Later days: the pulse does less each time the place is opened.
  for(const [day,date] of ['2031-01-02','2031-01-03','2031-01-04'].entries()){
    await page.evaluate(date=>{globalThis.__cordToday=date;audit.story.open()},date)
    await go('procession');await wait(1500)
    await page.keyboard.press('KeyE');await wait(650);await shot(`64-stayed-day-${day+1}-pulse`)
    note('day',day+1,JSON.stringify({fade:(await state()).fade,level:(await state()).level,object:await page.evaluate(()=>!!audit.story.object)}))
    await wait(2500)
  }
  // Start over: a new night, with one more hood in the Skymall.
  await page.evaluate(()=>document.getElementById('atlasButton').click());await wait(500)
  await page.click('#atlasTicket');await wait(600);await shot('65-ticket-panel')
  await page.click('#pages .actions button:nth-of-type(3)');await wait(300);await shot('66-ticket-start-over')
  await page.click('#pages .confirm button');await wait(9000);await settle()
  await shot('67-new-night')
  note('new night',JSON.stringify(await state()),'deaf hoods',await page.evaluate(()=>audit.engine.world.actors.filter(a=>a.userData.deaf).length))
  const at=await page.evaluate(()=>{const a=audit.engine.world.actors.find(a=>a.userData.deaf)?.position;return a?[a.x,a.y,a.z]:null})
  if(at){
    await page.evaluate(([x,y,z])=>{const e=audit.engine;e.camera.position.set(x+2.6,y+1.67,z+2.6);e.yaw=Math.atan2(2.6,2.6);e.pitch=-.1},at)
    await wait(900);await shot('68-the-one-who-stayed')
  }
}
if(parts.some(p=>['night','after','nopulse'].includes(p)))await night({page,root,note,errors,parts})
console.log('\nERRORS',errors.length,[...new Set(errors)].slice(0,12))
await browser.close()
