// The pull to stay, played: the sky over the City Above Clouds, the table at the Ovoid Terrace, the arch, the
// hoods and the cord by act, and the pale one on a night after somebody stayed.
// Run against Vite: SKY_URL=http://localhost:5741 node analysis/cord-pull.mjs [sky] [sit] [arch] [acts] [pale]
// Stills go to analysis/qa/cord/r4-pull/.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'

const root=process.env.SKY_URL||'http://localhost:5741'
const folder='analysis/qa/cord/r4-pull'
const parts=process.argv.length>2?process.argv.slice(2):['sky','sit','arch','acts','pale']
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const errors=[]
const wait=ms=>new Promise(r=>setTimeout(r,ms))

async function open(ticket,room,{before,name='anna'}={}){
  const context=await browser.newContext({viewport:{width:1280,height:720}})
  const page=await context.newPage()
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,300))})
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
  const {story:s,engine:e}=audit,c=e.camera.position,small=s.listeners.small
  return {room:e.world.id,at:[+c.x.toFixed(2),+c.y.toFixed(2),+c.z.toFixed(2)],pitch:+e.pitch.toFixed(2),slow:s.slow,holds:s.pull.holds,seat:+e.flight.seat.toFixed(2),
    sky:+s.listeners.skyward.toFixed(2),ending:s.data.ending,phase:s.passage.phase,small:small&&[+small.position.x.toFixed(1),+small.position.z.toFixed(1)],
    fetched:s.listeners.fetched,gild:+e.deck.film.u.gild.value.toFixed(2),
    counter:(n=>n?[n.className,n.querySelector('time').textContent,getComputedStyle(n).opacity].join('|'):null)(document.querySelector('#cord .counter')),
    words:[...document.querySelectorAll('#cord .line.on,#cord .ask.on')].map(n=>n.textContent)}
})
const toward=(page,x,z,pitch=-.06)=>page.evaluate(([x,z,pitch])=>{
  const {story:s,engine:e}=audit,p=e.camera.position
  const way=s.ways?.ground.path(p.x,p.z,x,z),q=way?.[Math.min(way.length-1,3)]??{x,z}
  e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=pitch
  return Math.hypot(p.x-x,p.z-z)
},[x,z,pitch])
const walkTo=async(page,x,z,close=.5)=>{
  await page.keyboard.down('KeyW')
  for(let i=0;i<300;i++){if(await toward(page,x,z)<close)break;await wait(60)}
  await page.keyboard.up('KeyW');await wait(500)
}
const pitch=(page,v)=>page.evaluate(v=>{audit.engine.pitch=v},v)
const log=(tag,s)=>console.log(tag,JSON.stringify(s))

if(parts.includes('sky')){
  const page=await open({at:27,stage:0},'cloud')
  const shot=n=>page.screenshot({path:`${folder}/${n}.jpg`,quality:88})
  await shot('sky-00-arrive');log('arrive',await state(page))
  const end=await page.evaluate(()=>{const v=audit.story.pull.end;return v&&[v.x,v.z]})
  log('end',end)
  await walkTo(page,...end,.6)
  await pitch(page,-.05);await wait(600);await shot('sky-01-gold-ends');log('at end',await state(page))
  await pitch(page,1.05)
  for(const ms of [1500,1700,1200,1500]){await wait(ms);log('up',await state(page))}
  await shot('sky-02-looking-up')
  // Half up, to see the hoods with their heads lifted.
  await pitch(page,.5);await wait(400);await shot('sky-03-heads-up');log('half',await state(page))
  await pitch(page,1.05);await wait(60000*+(process.env.MIN||0)+4000)
  await pitch(page,-.05);await wait(300);await shot('sky-04-looked-down');log('down',await state(page))
  await wait(1200);await shot('sky-05-counter-jumped');log('jumped',await state(page))
  await wait(2500);log('gold',await page.evaluate(()=>{const l=audit.story.ways?.line;return l&&[l.at(-1).x.toFixed(1),l.at(-1).z.toFixed(1)]}))
  await page.context().close()
}
if(parts.includes('sit')){
  const page=await open({at:31,stage:0},'terrace')
  const shot=n=>page.screenshot({path:`${folder}/${n}.jpg`,quality:88})
  const seats=await page.evaluate(()=>audit.story.pull.seats.map(v=>[v.x,v.z]))
  log('seats',seats)
  await walkTo(page,...seats[0],.35)
  await page.evaluate(([x,z])=>{const e=audit.engine;e.yaw=Math.atan2(e.camera.position.x-x,e.camera.position.z-z);e.pitch=-.12},seats[1])
  await wait(700);await shot('sit-01-at-the-chair');log('chair',await state(page))
  await wait(3600);await shot('sit-02-sitting');log('sat',await state(page))
  await wait(5000);await shot('sit-03-sat-a-while');log('while',await state(page))
  await page.keyboard.down('KeyS');await wait(400);await page.keyboard.up('KeyS')
  await wait(1100);await shot('sit-04-up-again');log('up',await state(page))
  await page.context().close()
}
if(parts.includes('arch')){
  const page=await open({at:33,stage:0,answers:{sky:1}},'maze')
  const shot=n=>page.screenshot({path:`${folder}/${n}.jpg`,quality:88})
  const gold=await page.evaluate(()=>{const w=audit.engine.world,g=w.gates.find(g=>g.target===w.next);return [g.x,g.z]})
  await page.keyboard.down('KeyW')
  for(let i=0;i<400;i++){
    const d=await toward(page,...gold);await wait(90)
    const s=await state(page)
    if(i%10===0)log('toward '+d.toFixed(1),s)
    if(s.ending==='stayed')break
  }
  await page.keyboard.up('KeyW')
  log('let go',await state(page))
  // Turned round in the light of the arch, to see what is behind.
  await page.evaluate(()=>{const s=audit.story,e=audit.engine,a=s.listeners.small.position,p=e.camera.position;e.yaw=Math.atan2(p.x-a.x,p.z-a.z);e.pitch=-.28})
  for(let i=0;i<6;i++){await wait(1000);await shot(`arch-0${i}-behind`);log('behind',await state(page))}
  await wait(3000);await shot('arch-06-dark');log('dark',await state(page))
  await page.context().close()
}
if(parts.includes('acts')){
  for(const [room,at] of [['lobby',4],['curtain',8],['forest',23],['masks',29]]){
    const page=await open({at,stage:0},room)
    await wait(9000)
    await page.screenshot({path:`${folder}/act-${at}-${room}.jpg`,quality:88})
    // In along the gold for a few seconds, then round to look back along the cord.
    const to=await page.evaluate(()=>{const l=audit.story.ways?.line;return l&&[l.at(-1).x,l.at(-1).z]})
    if(to){await page.keyboard.down('KeyW');for(let i=0;i<45;i++){await toward(page,...to);await wait(60)};await page.keyboard.up('KeyW');await wait(600)}
    await page.evaluate(()=>{const s=audit.story,e=audit.engine,v=s.thread.home(e.camera.position.clone());e.yaw=Math.atan2(-v.x,-v.z);e.pitch=-.22})
    await wait(1200)
    await page.screenshot({path:`${folder}/act-${at}-${room}-cord.jpg`,quality:88})
    await page.context().close()
  }
}
if(parts.includes('pale')){
  const page=await open(null,'mall',{before:()=>localStorage.setItem('skymall.silverCord.stayed','1')})
  await wait(1500)
  await page.screenshot({path:`${folder}/pale-01.jpg`,quality:88})
  await page.keyboard.down('KeyW');await wait(1200);await page.keyboard.up('KeyW');await wait(800)
  await page.screenshot({path:`${folder}/pale-02-nearer.jpg`,quality:88})
  await page.context().close()
}
console.log('errors',errors.slice(0,8))
await browser.close()
