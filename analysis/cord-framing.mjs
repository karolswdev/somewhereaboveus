// Framing and pacing of Silver Cord, looked at the way a visitor would: is the small one whole in the picture when a
// room is entered and whenever it speaks; is every question asked before the way on is reached; what an Act I room
// gives a visitor to notice. Stills and framing-<part>-<view>.json go to analysis/qa/cord/framing/.
//   SKY_URL=http://localhost:5847 VIEW=wide|phone node analysis/cord-framing.mjs small|ask|invite|act1 [room ...]
// wide is 1440x900 with keys; phone is 390x844 with a finger. Looking is steered from here (a headless page has no
// pointer lock); every step and every pulse is a real key.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs'

const root=process.env.SKY_URL||'http://localhost:5847',view=process.env.VIEW||'wide',dir='analysis/qa/cord/framing'+(process.env.OUT?'/'+process.env.OUT:'')
const [part='small',...only]=process.argv.slice(2)
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const context=await browser.newContext(view==='phone'?{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}})
const page=await context.newPage()
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
const wait=ms=>page.waitForTimeout(ms)
const note=(...a)=>console.log(...a)
const shot=name=>page.screenshot({path:`${dir}/${name}-${view}.jpg`,quality:82}).then(()=>`${name}-${view}.jpg`)
let route=[],beats=[],beatOf={}
const everything=['pulse','rise','slow','cord','turn','strip','ride','notes']

async function open(){
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  ;({route,beats}=await page.evaluate(async()=>{const m=await import('/src/cord/script.ts');return {route:[...m.route],beats:m.beats}}))
  beatOf=Object.fromEntries(beats.map(b=>[b.room,b]))
}
const settle=async()=>{await page.waitForFunction(()=>!audit.target,null,{timeout:30000})}
/** The ticket is put at a room and the room is walked into, as it is from the title or through an arch. */
async function jump(id,{stage=0,known=everything,answers={}}={}){
  if(!await page.evaluate(()=>!!window.audit).catch(()=>false))await open()
  const entered=await page.evaluate(()=>document.body.classList.contains('entered'))
  await page.evaluate(([at,stage,known,answers,id,entered])=>{
    const s=audit.story
    Object.assign(s.data,{at,stage,known:[...known],answers:{...answers},leaks:[],met:[],recalls:[],ending:undefined})
    s.save()
    if(entered){if(audit.engine.world.id===id)audit.load(id==='mall'?'emerge':'mall');audit.travel(id)}
  },[route.indexOf(id),stage,known,answers,id,entered])
  if(!entered)await page.click('#story')
  await wait(500);await settle()
  if(await page.evaluate(()=>audit.engine.world.id)!==id){await page.evaluate(id=>audit.travel(id),id);await wait(500);await settle()}
}
/** Where somebody is in the picture: the box their robe fills, as fractions of the frame from its middle (-1..1). */
const sense=()=>page.evaluate(()=>{
  const {story:s,engine:e}=audit,w=e.world,c=e.camera,p=c.position,V=p.constructor,L=s.listeners
  c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert()
  const r2=v=>+v.toFixed(2),r1=v=>+v.toFixed(1)
  const frame=a=>{
    if(!a||!a.visible)return null
    // Its cloth as it is cut, not the box kept for culling (that one is padded for the wind): every third vertex.
    const robe=a.children[0],P=robe.geometry.attributes.position,k=a.scale.x,cy=Math.cos(a.rotation.y),sy=Math.sin(a.rotation.y),q=new V()
    let x0=9,y0=9,x1=-9,y1=-9,behind=false
    for(let i=0;i<P.count;i+=3){
      const lx=P.getX(i),ly=P.getY(i),lz=P.getZ(i)
      q.set(a.position.x+(lx*cy+lz*sy)*k,a.position.y+ly*k,a.position.z+(-lx*sy+lz*cy)*k).applyMatrix4(c.matrixWorldInverse)
      if(q.z>-.3){behind=true;continue}
      q.applyMatrix4(c.projectionMatrix)
      x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y)
    }
    const d=Math.hypot(a.position.x-p.x,a.position.z-p.z)
    // The hood is the top third of it: that is what must never be cut.
    const head=!behind&&y1<1&&y1-(y1-y0)*.34>-1&&x0>-1&&x1<1
    return {d:r1(d),box:[r2(x0),r2(y0),r2(x1),r2(y1)],tall:r2((y1-y0)/2),behind,whole:!behind&&x0>=-1&&x1<=1&&y0>=-1&&y1<=1,
      easy:!behind&&x0>=-.94&&x1<=.94&&y0>=-.9&&y1<=.9,head,pos:[r1(a.position.x),r1(a.position.y),r1(a.position.z)]}
  }
  const px=b=>b&&[(b.box[0]+1)/2*innerWidth,(1-b.box[3])/2*innerHeight,(b.box[2]+1)/2*innerWidth,(1-b.box[1])/2*innerHeight]
  const words=[...document.querySelectorAll('#cord .line.on,#cord .ask.on,#cord .hint.on')].map(n=>{const r=n.getBoundingClientRect();return {k:n.className.replace(/ ?on/,''),t:n.textContent,r:[r.left,r.top,r.right,r.bottom].map(Math.round)}})
  const small=frame(L.small),sp=px(small)
  // Do the words lie across its hood?
  const across=!!sp&&words.some(({r})=>r[0]<sp[2]&&sp[0]<r[2]&&r[1]<sp[1]+(sp[3]-sp[1])*.4&&sp[1]<r[3])
  return {room:w.id,stage:s.data.stage,age:r1(s.age),clock:r1(s.clock),pos:[r1(p.x),r1(p.y),r1(p.z)],pitch:r2(e.pitch),fov:r1(c.fov),small,one:frame(L.one),tall:frame(L.tall),
    words,across,faced:L.faced,speaking:L.speaking,asking:s.scene.asking,answers:{...s.data.answers},known:[...s.data.known],pulses:s.pulses,level:r2(s.strip.level),
    prints:s.ways?.gold?.count??0,line:s.ways?.line?.length??0}
})
const said=()=>page.evaluate(()=>[...document.querySelectorAll('#cord .line.on,#cord .ask.on,#cord .hint.on')].map(n=>n.className.replace(/ ?on/,'')+': '+n.textContent))
const trace=()=>page.evaluate(()=>{
  const {story:s,engine:e}=audit,L=s.listeners,a=L.small?.position,p=e.camera.position,r=v=>+v.toFixed(1)
  return JSON.stringify({age:r(s.age),still:r(s.still),due:r(s.scene.due&&s.clock-s.scene.due),speaking:L.speaking,coax:L.coax,faced:L.faced,speed:r(L.speed),stood:r(L.stood),
    spot:L.spot===null?'none':L.spot?[r(L.spot.x),r(L.spot.y)]:'unset',small:a&&[r(a.x),r(a.z)],me:[r(p.x),r(p.z)],pitch:+e.pitch.toFixed(2),shut:L.shut,step:r(L.step)})
})
const untilWords=async(seconds,kind='')=>{
  for(let i=0;i<seconds*5;i++){
    const w=await said();if(w.some(x=>!kind||x.startsWith(kind)))return w
    if(process.env.TRACE&&i%2===0)note('   ',await trace())
    await wait(200)
  }
  return []
}
const untilQuiet=async(seconds=14)=>{for(let i=0;i<seconds*4&&(await said()).some(x=>x.startsWith('line'));i++)await wait(250)}
// Along the gold, the way someone walking it looks.
const ahead=(pitch=-.1,steps=6)=>page.evaluate(([pitch,steps])=>{
  const {story:s,engine:e}=audit,p=e.camera.position,line=s.ways?.line
  if(!line)return false
  let near=0,best=1e9
  line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}})
  const q=line[Math.min(line.length-1,near+steps)]
  e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=pitch
  return true
},[pitch,steps])
/** Hold W along the gold for `seconds`, or until the room changes. Returns the room the visitor is in. */
async function walk(seconds,every){
  await page.keyboard.down('KeyW')
  const from=Date.now(),id=await page.evaluate(()=>audit.engine.world.id)
  let now=id
  while(Date.now()-from<seconds*1000&&now===id){
    now=await page.evaluate(()=>{
      const {story:s,engine:e}=audit,p=e.camera.position,line=s.ways?.line
      if(audit.target||!line)return e.world.id
      let near=0,best=Infinity
      line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}})
      const to=s.destination,gate=e.world.gates.find(g=>g.target===e.world.next),last=near>=line.length-3
      const q=last&&gate?gate:line[Math.min(line.length-1,near+2)]
      e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.1
      return e.world.id
    })
    if(every)await every((Date.now()-from)/1000)
    await wait(80)
  }
  await page.keyboard.up('KeyW')
  if(now!==id)await settle()
  return now
}
const pulse=()=>view==='phone'?page.evaluate(()=>audit.story.press()):page.keyboard.press('KeyE')
const log={}
const keep=()=>{
  const file=`${dir}/framing-${part}-${view}.json`,old=only.length&&existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{}
  writeFileSync(file,JSON.stringify({...old,...log},null,1))
}
const pad=id=>String(route.indexOf(id)+1).padStart(2,'0')+'-'+id
const flag=b=>!b?'none':b.easy?'whole':b.whole?'whole, tight':b.behind&&b.box[0]>b.box[2]||b.box[0]>=1||b.box[2]<=-1||b.box[1]>=1||b.box[3]<=-1?'out of the picture':b.head?'HEM CUT':'CUT '+JSON.stringify(b.box)

// ------------------------------------------------------------------ the small one: on arrival, and when it speaks
async function small(){
  const rooms=only.length?only:route.slice(7,32)
  for(const id of rooms)await room(id,async()=>{
    const beat=beatOf[id],row=log[id]={}
    // As the night reaches it, with nothing pressed and nothing steered: whoever comes through the arch and looks.
    await jump(id)
    const seen=[]
    for(let k=0;k<12;k++){await wait(200);const s=await sense();seen.push(s.small)}
    row.arrive=await shot(pad(id)+'-arrive')
    const worst=seen.find(b=>b&&!b.easy)??seen.find(b=>!b)??seen[seen.length-1]
    row.arrival={first:seen.find(Boolean)??null,worst,missing:seen.filter(b=>!b).length}
    note(pad(id).padEnd(14),'arrive:',flag(row.arrival.worst),row.arrival.worst?`${row.arrival.worst.d} m`:'',row.arrival.missing?`(not there for ${row.arrival.missing*200} ms)`:'')
    // Whatever it has to say here. Where a room asks only after something a body does, the night is put past that.
    const says=beat.line||beat.ask
    if(!says)return keep()
    const kind=beat.line?'line':'ask',opts=!beat.line&&beat.verb?{stage:2}:{}
    // Three visitors. One stands where they came in and looks at the room. One walks a few steps in along the gold
    // at once, stops and looks the way they were going. One does the same and looks up at the room.
    // Each is judged in the moment the words come up: that is when it speaks.
    // (The Table is asked about from its floor, where the wading is, not from the head of the stair down to it.)
    const down=async()=>{if(id==='terrace'){await ahead();await walk(4.5)}}
    const cases=[['stands',down],['walks',async()=>{await ahead();await walk(1.6);await ahead(-.06)}],['looks-up',async()=>{await ahead();await walk(1.6);await ahead(.34)}]]
    for(const [name,act] of cases){
      await jump(id,opts)
      await act()
      const w=await untilWords(beat.stops?60:30,kind)
      await wait(350)
      const s=await sense()
      const file=await shot(pad(id)+'-speaks-'+name)
      row[name]={file,words:w,small:s.small,across:s.across,faced:s.faced,pitch:s.pitch,age:s.age}
      note(''.padEnd(14),(name+':').padEnd(10),w.join(' / ')||'NOTHING SAID',`| ${flag(s.small)}`,s.small?`${s.small.d} m, ${Math.round(s.small.tall*100)}% of the height,`:'',`at ${s.age} s`,s.across?'| WORDS ACROSS ITS HOOD':'')
    }
    keep()
  })
}

// ------------------------------------------------------------------ questions: asked before the way on is reached
// Whoever walks straight in along the gold and never stops. When is each room's question asked, how far short of
// the arch are they then, and is the small one whole in the picture in that moment. Then on through the arch with it
// unanswered: the next room must come, with nothing broken and the question written down as left alone.
async function ask(){
  const rooms=only.length?only:beats.filter(b=>b.ask&&!b.verb&&!b.line).map(b=>b.room)
  for(const id of rooms)await room(id,async()=>{
    const beat=beatOf[id],row=log[id]={}
    await jump(id,beat.verb||beat.line?{stage:2}:{})
    const gate=await page.evaluate(()=>{const {engine:e}=audit,g=e.world.gates.find(g=>g.target===e.world.next),[sx,,sz]=e.world.start;return g?+Math.hypot(g.x-sx,g.z-sz).toFixed(1):null})
    let asked=null
    await ahead()
    const now=await walk(40,async t=>{
      if(process.env.TRACE)note('   ',t.toFixed(1),await trace(),JSON.stringify((await sense()).small))
      if(asked)return
      const w=await said()
      if(!w.some(x=>x.startsWith('ask')))return
      const s=await sense(),left=await page.evaluate(()=>{const {engine:e}=audit,g=e.world.gates.find(g=>g.target===e.world.next),p=e.camera.position;return g?+Math.hypot(g.x-p.x,g.z-p.z).toFixed(1):null})
      asked={age:s.age,left,small:s.small,words:w,file:await shot(pad(id)+'-asked-walking')}
    })
    await wait(1200)
    const after=await page.evaluate(()=>({room:audit.engine.world.id,answers:{...audit.story.data.answers},at:audit.story.data.at,stage:audit.story.data.stage,asking:audit.story.scene.asking,words:[...document.querySelectorAll('#cord .ask.on')].map(n=>n.textContent)}))
    Object.assign(row,{gate,asked,walkedInto:now,after})
    note(pad(id).padEnd(14),`arch at ${gate} m |`,asked?`asked at ${asked.age} s, ${asked.left} m short of it, small one ${flag(asked.small)}`:'NOT ASKED before the arch',
      `| through to ${now}: answer ${JSON.stringify(after.answers[beat.ask.id])}, stage ${after.stage}${after.asking?', STILL ASKING':''}${after.words.length?', WORDS LEFT UP':''}`)
    keep()
  })
}
// ------------------------------------------------------------------ the pulse: invited without a word, then a letter
// Someone who has never pulsed, standing in the Processional Way. Stills of the small one asking for it, the time
// the letter comes up, and what a pulse given then does.
async function invite(){
  for(const id of only.length?only:['procession'])await room(id,async()=>{
    const row=log[id]={}
    await jump(id,{known:['rise','slow','cord','turn','strip','ride','notes']})
    let letter=null,first=null
    const seen=[]
    for(let t=0;t<34&&!letter;t+=.25){
      const st=await page.evaluate(()=>{
        const {story:s}=audit,L=s.listeners,h=L.hoods.find(h=>h.actor===L.small)
        return {age:+s.age.toFixed(1),coax:L.coax,plea:+L.plea.toFixed(1),pleading:L.pleading,yaw:+(h?.robe.userData.motion?.y??0).toFixed(2),bow:+(h?.robe.userData.motion?.x??0).toFixed(2),hint:[...document.querySelectorAll('#cord .hint.on')].map(n=>n.textContent)}
      })
      if(st.plea>0&&first===null)first=st.age
      if(st.hint.length)letter=st.age
      const u=st.plea%5.6,phase=st.plea<=0?null:u<1?'up':u<2.5?'chest':u<4.3?'hood':'back'
      if(phase&&!seen.includes(phase)&&(phase==='up'||u>(phase==='chest'?1.6:phase==='hood'?3.05:4.6))){seen.push(phase);const s=await sense();row[phase]={file:await shot(pad(id)+'-invite-'+phase),age:st.age,small:s.small,yaw:st.yaw,bow:st.bow}}
      await wait(250)
    }
    if(letter)row.letter={age:letter,file:await shot(pad(id)+'-invite-letter')}
    await pulse();await wait(900)
    const s=await sense()
    row.pulsed={file:await shot(pad(id)+'-invite-pulsed'),known:s.known,level:s.level}
    note(pad(id).padEnd(14),`it first asks at ${first} s | seen: ${seen.join(', ')} | letter at ${letter} s | after a pulse knows ${s.known.includes('pulse')?'pulse':'NOTHING'}`)
    keep()
  })
}
// ------------------------------------------------------------------ Act I: seven rooms and no words
// Each is walked as a first night walks it, nothing known. Stills: the door; the gold on its floor, looked down at;
// the one thing there is to notice; half way along. How long the gold takes at a walk says whether it drags.
const look=(x,y,z)=>page.evaluate(([x,y,z])=>{const e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-x,p.z-z);e.pitch=Math.atan2(y-p.y,Math.hypot(x-p.x,z-p.z))},[x,y,z])
async function act1(){
  const rooms=only.length?only:route.slice(0,7)
  for(const id of rooms)await room(id,async()=>{
    const row=log[id]={},name=pad(id)+'-act1-'
    await jump(id,{known:[]})
    await wait(1400)
    const first=await sense()
    row.arrive=await shot(name+'1-door')
    row.prints=first.prints;row.length=await page.evaluate(()=>{const l=audit.story.ways?.line??[];let d=0;for(let i=1;i<l.length;i++)d+=Math.hypot(l[i].x-l[i-1].x,l[i].z-l[i-1].z);return +d.toFixed(1)})
    row.tall=first.tall;row.hoods=await page.evaluate(()=>audit.story.listeners.hoods.length)
    // The gold, as somebody looking for it sees it.
    await ahead(-.3,5);await wait(500)
    row.gold=await shot(name+'2-gold')
    // The one thing.
    if(id==='mall'){
      // Somebody in the glass: wherever they are on their walk, from where the gold passes them.
      await ahead(-.1);await walk(1.4)
      const who=await page.evaluate(()=>{const a=audit.engine.world.actors.find(a=>Math.abs(a.position.z-10.5)<.05&&a.userData.walking);return a&&[a.position.x,a.position.z]})
      if(who){await look(who[0],-1.2,who[1]);await wait(400);row.thing=await shot(name+'3-in-the-glass');row.glass={at:who.map(v=>+v.toFixed(1))}}
      // And the cord, found by turning round.
      await ahead(-.1);await walk(2.2)
      await page.evaluate(()=>{audit.engine.yaw+=Math.PI;audit.engine.pitch=-.32})
      await wait(1500)
      row.cord=await shot(name+'3-cord-behind');row.knowsCord=(await sense()).known.includes('cord')
    }else if(id==='emerge'){
      // From the door, where the whole room of them is in the picture: before a pulse, and as their hoods go down to it.
      await jump(id,{known:[]});await wait(2200)
      row.before=await shot(name+'3-hoods-before')
      await pulse();await wait(480)
      row.thing=await shot(name+'3-hoods-dip')
      await wait(1500)
      row.after=await shot(name+'3-hoods-after')
      row.level=(await sense()).level
    }else if(id==='arcade'){
      // The tall one against the far arch. It has gone through before anyone is half way.
      const t=first.tall
      if(t){await look(t.pos[0],t.pos[1]+3,t.pos[2]);await wait(500);row.thing=await shot(name+'3-tall-one-far-arch')}
      await ahead(-.04);await walk(2.4);await wait(300)
      row.leaving=(await sense()).tall;row.left=await shot(name+'3-tall-one-leaving')
    }else if(id==='wardrobe'){
      const hook=await page.evaluate(()=>{const g=audit.engine.world.scene.children.find(o=>o.isMesh&&o.userData.motion&&!o.visible);return g&&[g.position.x,g.position.z]})
      row.hook=hook&&hook.map(v=>+v.toFixed(1))
      if(hook){
        // From the gold, a few steps short of it, the way a walker's eye falls on it; then from two steps off.
        await page.evaluate(([x,z])=>{const e=audit.engine;e.camera.position.x=.3;e.camera.position.z=z+3.4},hook)
        await look(hook[0],1.3,hook[1]);await wait(700)
        row.thing=await shot(name+'3-empty-hook-from-the-gold')
        await page.evaluate(([x,z])=>{const e=audit.engine;e.camera.position.x=x-Math.sign(x)*3.6;e.camera.position.z=z+1.6},hook)
        await look(hook[0],1.75,hook[1]);await wait(700)
        row.close=await shot(name+'3-empty-hook-close')
      }
      // The robes on their stands, from where the rails end: a child's first, the last one towering.
      await page.evaluate(()=>{const e=audit.engine;e.camera.position.x=0;e.camera.position.z=-.6})
      await look(0,1.5,-12);await wait(700)
      row.robes=await shot(name+'3-robes-child-to-towering')
      await page.evaluate(()=>{const e=audit.engine;e.camera.position.x=0;e.camera.position.z=-4.2})
      await look(2.4,1.2,-5.6);await wait(700)
      row.childs=await shot(name+'3-robes-beside-the-first')
    }
    // Half way, and the time the whole of it takes at a walk.
    await jump(id,{known:[]})
    const from=Date.now()
    let half=null
    await ahead(-.08)
    const next=await walk(60,async t=>{if(!half&&t>row.length/3.55/2){half=await shot(name+'4-half-way')}})
    row.half=half;row.seconds=+((Date.now()-from)/1000).toFixed(1);row.next=next
    note(pad(id).padEnd(14),`${row.prints} prints over ${row.length} m of gold | ${row.hoods} hoods | through to ${next} in ${row.seconds} s`,id==='arcade'?`| tall one ${first.tall?`at ${first.tall.d} m, ${flag(first.tall)}`:'NOT THERE'}; after 2.4 s of walking: ${row.leaving?row.leaving.d+' m':'gone'}`:'',id==='mall'?`| cord ${row.knowsCord?'found':'NOT FOUND'} by turning round`:'',id==='wardrobe'?`| empty hook at ${JSON.stringify(row.hook)}`:'')
    keep()
  })
}
const parts={small,ask,invite,act1}
/** One room of a part, started again from the title if the page is reloaded under it (somebody saved a file). */
async function room(id,run){
  for(let go=0;go<4;go++){
    try{return await run()}
    catch(err){
      if(go===3||!/audit is not defined|Execution context|navigation|Target closed/i.test(err.message))throw err
      note(`  (${id}: the page was reloaded; again)`)
      await wait(2500);await open()
    }
  }
}
await open()
try{
  await parts[part]()
}finally{
  keep()
  if(errors.length)note('page errors:',[...new Set(errors)].slice(0,6))
  await browser.close()
}
