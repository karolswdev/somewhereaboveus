// The ending of Silver Cord, played: the walk home and the rewind, the gold arch and what it costs, the days after
// staying, the night after somebody stayed, and the tall one in the observatory.
// Run against Vite: SKY_URL=http://localhost:5963 node analysis/cord-ending.mjs [home] [arch] [days] [night] [apex]
// FROM=24 starts the walk back with that many of its forty seconds done. Stills go to analysis/qa/cord/ending/.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'

const root=process.env.SKY_URL||'http://localhost:5963'
const folder=process.env.OUT||'analysis/qa/cord/ending'
const parts=process.argv.length>2?process.argv.slice(2):['home','arch','days','night','apex']
const from=+(process.env.FROM||0)
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const errors=[]
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const two=n=>String(n).padStart(2,'0')
const answers={window:2,cold:1,sky:1,laugh:0,face:1,eaten:2}

/** A page with a ticket on it, Story Mode begun, standing in `room`. `before` runs in the page ahead of the first frame. */
async function open(ticket,room,{before,day,name='Anna'}={}){
  const context=await browser.newContext({viewport:{width:1280,height:720}})
  const page=await context.newPage()
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,300))})
  if(day)await page.addInitScript(d=>{globalThis.__cordToday=d},day)
  if(before)await page.addInitScript(before)
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  await wait(800)
  if(ticket)await page.evaluate(([t,name])=>{
    const s=audit.story
    Object.assign(s.data,{known:['cord','pulse','rise','slow','strip','turn','ride','notes'],word:name,awayMs:97*60000},t)
    s.save()
  },[ticket,name])
  await page.click('#story')
  await wait(900)
  await page.waitForFunction(()=>!audit.target,null,{timeout:30000})
  if(room&&await page.evaluate(r=>audit.engine.world.id!==r,room)){await page.evaluate(r=>audit.travel(r),room);await wait(400)}
  await page.waitForFunction(r=>!audit.target&&(!r||audit.engine.world.id===r),room,{timeout:30000})
  await wait(2600)
  return page
}
const state=page=>page.evaluate(()=>{
  const {story:s,engine:e}=audit,u=e.deck.film.u,p=s.passage,c=e.camera.position,small=s.listeners.small,tall=s.listeners.tall
  const seen=o=>{if(!o||!o.visible)return null;const v=o.position.clone();v.y+=1.1*o.scale.y;v.project(e.camera);return v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1?[+v.x.toFixed(2),+v.y.toFixed(2)]:null}
  return {room:e.world.id,phase:p.phase,effort:+p.effort.toFixed(1),t:+(p.t||0).toFixed(2),rewind:+u.rewind.value.toFixed(2),expose:+u.expose.value.toFixed(2),gild:+u.gild.value.toFixed(2),
    at:[+c.x.toFixed(1),+c.z.toFixed(1)],small:small&&[+small.position.x.toFixed(1),+small.position.z.toFixed(1)],smallSeen:seen(small),tall:tall&&[+tall.position.x.toFixed(1),+tall.position.z.toFixed(1)],
    taut:s.thread.taut,ending:s.data.ending,fade:+s.fade.toFixed(2),tear:+u.torn.value.toFixed(2),hiss:+u.hiss.value.toFixed(2),level:+s.strip.level.toFixed(2),
    counter:[...document.querySelectorAll('#cord .counter.on')].map(n=>[getComputedStyle(n.querySelector('time')).visibility==='hidden'?'':n.querySelector('time').textContent,n.querySelector('span').textContent].join('|'))[0]??null,
    words:[...document.querySelectorAll('#cord .line.on,#cord .ask.on')].map(n=>n.textContent)}
})
/** Walk toward a place along the gold, a step of the harness at a time. */
const toward=(page,x,z,pitch=-.06)=>page.evaluate(([x,z,pitch])=>{
  const {story:s,engine:e}=audit,p=e.camera.position
  const way=s.ways?.ground.path(p.x,p.z,x,z),q=way?.[Math.min(way.length-1,3)]??{x,z}
  e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=pitch
  return Math.hypot(p.x-x,p.z-z)
},[x,z,pitch])
const look=(page,x,z,pitch)=>page.evaluate(([x,z,pitch])=>{const e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-x,p.z-z);e.pitch=pitch},[x,z,pitch])
// Turn to face the way the cord leaves.
const homeward=(page,pitch=-.2)=>page.evaluate(pitch=>{const s=audit.story,e=audit.engine,v=s.thread.home(new e.camera.position.constructor());if(s.passage.phase==='open'){e.yaw=Math.atan2(-v.x,-v.z);e.pitch=pitch}},pitch)
const maze={at:33,stage:0,answers}

if(parts.includes('home')){
  const page=await open(maze,'maze')
  const shot=name=>page.screenshot({path:`${folder}/${name}.jpg`,quality:90})
  const gold=await page.evaluate(()=>{const w=audit.engine.world,g=w.gates.find(g=>g.target===w.next);return [g.x,g.z]})
  // Into the maze toward the gold arch, as far as a visitor has usually come before turning.
  await page.keyboard.down('KeyW')
  for(let i=0;i<+(process.env.INTO||9)*8;i++){await toward(page,...gold);await wait(125)}
  await page.keyboard.up('KeyW')
  await wait(500)
  await homeward(page);await wait(900);await shot('10-turned-round')
  console.log('turned',JSON.stringify(await state(page)))
  if(from)await page.evaluate(n=>{audit.story.passage.effort=n},from)
  await page.keyboard.down('KeyW')
  let n=11,spoke='',since=0,between=0
  for(let i=0;i<400;i++){
    await wait(250)
    await homeward(page,-.16)
    const s=await state(page)
    if(s.phase!=='open')break
    const word=s.words[0]??''
    if(word!==spoke){spoke=word;since=0}
    since+=250
    // Each answer, once it is fully up; and the walk between two of them.
    if(word&&since===1750){await shot(`${n++}-said-back-${two(Math.round(s.effort))}s`);console.log('said',JSON.stringify(s))}
    if(!word&&(between+=250)%5000===2500){await shot(`${n++}-walking-back-${two(Math.round(s.effort))}s`);console.log('back',JSON.stringify(s))}
  }
  await page.keyboard.up('KeyW')
  n=40
  for(let i=0;i<60;i++){
    const s=await state(page)
    if(s.phase==='woke')break
    await shot(`${n++}-home-${s.t.toFixed(1).padStart(4,'0')}s`)
    console.log('home',JSON.stringify(s))
    await wait(260)
  }
  await shot('70-black');console.log('woke',JSON.stringify(await state(page)),page.url())
  await wait(5000);await shot('71-black-the-time')
  await wait(12500);await shot('72-black-the-word')
  console.log(await page.evaluate(()=>[...document.querySelectorAll('#cord .wake>*')].map(n=>n.textContent).join(' / ')))
  await page.context().close()
}

if(parts.includes('arch')){
  for(const name of process.env.NAMELESS?[null]:['Anna',null]){
    const page=await open(maze,'maze',{name})
    const tag=name?'':'-no-name'
    const shot=label=>page.screenshot({path:`${folder}/${label}${tag}.jpg`,quality:90})
    const gold=await page.evaluate(()=>{const w=audit.engine.world,g=w.gates.find(g=>g.target===w.next);return [g.x,g.z]})
    // QUICK=1: most of the way there already, to look only at what happens at the arch and after it.
    if(process.env.QUICK)await page.evaluate(()=>{audit.engine.camera.position.set(0,1.67,-9)})
    await page.keyboard.down('KeyW')
    let named=false,stopped=false
    for(let i=0;i<400;i++){
      const d=await toward(page,...gold)
      await wait(125)
      const s=await state(page)
      if(i%16===0)console.log('toward',d.toFixed(1),JSON.stringify(s))
      if(!stopped&&d<9){stopped=true;await shot('80-the-arch-ahead')}
      if(!named&&s.words.length){
        // It has said it. Stand, and look back at who said it.
        named=true
        await page.keyboard.up('KeyW')
        await wait(1500);await shot('81-said-at-the-line')
        const small=s.small
        if(small){await look(page,small[0],small[1],-.2);await wait(1400);await shot('82-looked-back-at-it')
          console.log('line',JSON.stringify(await state(page)),'heart',await page.evaluate(()=>audit.story.below.weight??null))
          await look(page,small[0],small[1],-.42);await wait(900);await shot('83-the-cord-behind')}
        await page.keyboard.down('KeyW')
      }
      if(s.room!=='maze'||s.phase!=='open')break
    }
    await page.keyboard.up('KeyW')
    console.log('through',JSON.stringify(await state(page)))
    await page.waitForFunction(()=>!audit.target&&audit.engine.world.id==='mall',null,{timeout:20000})
    await wait(1800);await shot('84-inside')
    console.log('inside',JSON.stringify(await state(page)))
    if(name){
      await wait(2200);await shot('85-inside-the-tall-one')
      // Look back.
      const at=await page.evaluate(()=>{const p=audit.engine.camera.position;return [p.x,p.z]})
      await look(page,at[0],at[1]+10,.02);await wait(1500);await shot('86-looked-back-a-wall')
      await look(page,at[0]-6,at[1]+6,.02);await wait(1200);await shot('87-the-arches-beside-it')
      await look(page,at[0],at[1]+10,-.3);await wait(900);await shot('87b-the-foot-of-it')
      // Walk at it: nothing takes them anywhere.
      await look(page,at[0],at[1]+10,.02)
      await page.keyboard.down('KeyW');await wait(2500);await page.keyboard.up('KeyW')
      await shot('88-walked-into-it');console.log('wall',JSON.stringify(await state(page)))
      // Up to the tall one, and a pulse beside it.
      const tall=(await state(page)).tall
      await page.keyboard.down('KeyW')
      for(let i=0;i<60;i++){if(await toward(page,tall[0],tall[1],.12)<2.6)break;await wait(125)}
      await page.keyboard.up('KeyW')
      await look(page,tall[0],tall[1],.3);await wait(1200);await shot('89-beside-the-tall-one')
      await page.keyboard.press('KeyE');await wait(1500);await shot('90-a-pulse-beside-it')
      console.log('tall',JSON.stringify(await state(page)))
    }
    await page.context().close()
  }
}

if(parts.includes('days')){
  // The same ticket on the day of staying and on each of three later days: the same pulse in the same room.
  const day=n=>`2026-12-${two(21+n)}`
  for(let n=+(process.env.DAY||0);n<=3;n++){
    const visits=Array.from({length:n+1},(_,i)=>day(i))
    const page=await open({at:33,stage:0,answers,ending:'stayed',endedOn:day(0),visits},'mall',{day:day(n)})
    const shot=label=>page.screenshot({path:`${folder}/${label}.jpg`,quality:90})
    console.log('day',n,JSON.stringify(await state(page)))
    await shot(`9${n}a-day-${n}-arrived`)
    await page.screenshot({path:`${folder}/9${n}d-day-${n}-counter.jpg`,quality:92,clip:{x:0,y:60,width:420,height:110}})
    if(!n){
      // The wall of arches behind the door, as it is from then on.
      await look(page,5,34,.06);await wait(1300);await shot('90x-day-0-the-wall-of-arches')
      await look(page,0,-2,.1);await wait(600)
    }
    // Floats freely: up, and nothing draws them down.
    await page.keyboard.press('KeyL');await page.keyboard.down('Space');await wait(1600);await page.keyboard.up('Space')
    const rose=await page.evaluate(()=>audit.engine.camera.position.y)
    await wait(1500)
    console.log('  risen',rose.toFixed(2),'then',(await page.evaluate(()=>audit.engine.camera.position.y)).toFixed(2),'flight',await page.evaluate(()=>audit.engine.flight.active))
    await page.keyboard.press('KeyL');await wait(1800)
    const heard=await page.evaluate(()=>{const b=audit.story.below;audit.leaked=[];const leak=b.leak.bind(b);b.leak=(kind,seconds,gain,...rest)=>{audit.leaked.push([kind,+(gain??1).toFixed(3)]);return leak(kind,seconds,gain,...rest)};return true})
    await page.keyboard.press('KeyE')
    await wait(330);await shot(`9${n}b-day-${n}-pulse-the-tear`)
    const torn=await state(page)
    await wait(900);await shot(`9${n}c-day-${n}-pulse-through`)
    const through=await state(page)
    console.log('  pulse: tear',torn.tear,'level',through.level,'sound',JSON.stringify(await page.evaluate(()=>audit.leaked)),'counter',JSON.stringify(through.counter),'hoods turned',await page.evaluate(()=>audit.story.turned))
    await wait(600)
    await page.context().close()
  }
}

if(parts.includes('night')){
  // A new night, begun after somebody stayed.
  const page=await open(null,'mall',{before:()=>{try{localStorage.setItem('skymall.silverCord.stayed','1')}catch{}}})
  const shot=label=>page.screenshot({path:`${folder}/${label}.jpg`,quality:90})
  // The first night opens on black: let it open.
  await wait(9000)
  const pale=await page.evaluate(()=>{const a=audit.engine.world.actors.find(a=>a.userData.deaf);return a&&{x:a.position.x,z:a.position.z,yaw:a.rotation.y,off:audit.story.ways?.off(a.position.x,a.position.z)}})
  console.log('pale',JSON.stringify(pale),JSON.stringify(await state(page)))
  await shot('60-a-new-night-arrived')
  if(pale){
    await page.keyboard.down('KeyW');await wait(1500);await page.keyboard.up('KeyW')
    await look(page,pale.x,pale.z,-.08);await wait(1300);await shot('61-the-one-who-stayed')
    await page.keyboard.press('KeyE');await wait(700);await shot('62-a-pulse-and-it-does-not-turn')
    await wait(1200)
    console.log('after pulse',JSON.stringify(await page.evaluate(()=>{const a=audit.engine.world.actors.find(a=>a.userData.deaf),m=a.children[0].userData.motion;return {yaw:a.rotation.y,head:[+m.x.toFixed(2),+m.y.toFixed(2)]}})))
    // Past it, and look back: the head is down.
    await page.evaluate(({x,z,yaw})=>{const e=audit.engine;e.camera.position.set(x+Math.sin(yaw)*3.4+Math.cos(yaw)*1.2,1.67,z+Math.cos(yaw)*3.4-Math.sin(yaw)*1.2)},pale)
    await look(page,pale.x,pale.z,-.05);await wait(1500);await shot('63-from-in-front-head-down')
  }
  await page.context().close()
}

if(parts.includes('apex')){
  const page=await open({at:31,stage:0,answers},'apex')
  const shot=label=>page.screenshot({path:`${folder}/${label}.jpg`,quality:90})
  let s=await state(page)
  console.log('apex',JSON.stringify(s))
  await shot('50-observatory-arrived')
  const tall=s.tall
  if(tall){
    await look(page,tall[0],tall[1],-.28);await wait(1200);await shot('51-the-tall-one-from-the-door')
    await page.keyboard.down('KeyW')
    for(let i=0;i<240;i++){
      const d=await toward(page,tall[0],tall[1],-.12)
      if(i===40)await shot('52-coming-down-to-it')
      if(d<7&&d>6.6){await look(page,tall[0],tall[1],.12);await shot('52b-from-a-few-steps')}
      if(d<1.9)break
      await wait(125)
    }
    await page.keyboard.up('KeyW')
    await look(page,tall[0],tall[1],.5);await wait(1500);await shot('53-right-up-to-it')
    console.log('near',JSON.stringify(await state(page)),'visible',await page.evaluate(()=>audit.story.listeners.tall.visible))
    // Round to its side, to see what it is looking at.
    await page.evaluate(([x,z])=>{audit.engine.camera.position.set(x+2.9,1.67,z+1.6)},tall)
    await look(page,tall[0]-.6,tall[1]-2.2,.36);await wait(1500);await shot('54-beside-it-looking-up')
    await page.evaluate(()=>{const b=audit.story.below;audit.leaked=[];const leak=b.leak.bind(b);b.leak=(kind,...rest)=>{audit.leaked.push(kind);return leak(kind,...rest)}})
    const before=await page.evaluate(()=>{const a=audit.story.listeners.tall,m=a.children[0].userData.motion;return [a.rotation.y,m.x,m.y].map(v=>+v.toFixed(2))})
    await page.keyboard.press('KeyE')
    await wait(300);await shot('55-a-pulse-beside-it-the-tear');const torn=await state(page)
    await wait(500);await shot('56-a-pulse-beside-it-hiss');const hiss=await state(page)
    await wait(2200);await shot('57-and-it-has-not-noticed')
    const after=await page.evaluate(()=>{const a=audit.story.listeners.tall,m=a.children[0].userData.motion;return [a.rotation.y,m.x,m.y].map(v=>+v.toFixed(2))})
    console.log('pulse: tear',torn.tear,'hiss',hiss.hiss,'level',hiss.level,'sound',JSON.stringify(await page.evaluate(()=>audit.leaked)),'tall before',before,'after',after,'visible',await page.evaluate(()=>audit.story.listeners.tall.visible))
  }
  await page.context().close()
}
await browser.close()
console.log(errors.length?'errors:\n'+[...new Set(errors)].join('\n'):'no page errors')
