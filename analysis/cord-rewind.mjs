// The last passage of Silver Cord (src/cord/passage.ts): walking back along the cord, the night rewinds.
// Run against Vite: SKY_URL=http://localhost:5877 node analysis/cord-rewind.mjs [walk] [home] [stay]
// FROM=30 starts the walk back with that many of its forty seconds already done. Stills go to analysis/qa/cord/rewind/.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'

const root=process.env.SKY_URL||'http://localhost:5877'
const folder=process.env.OUT||'analysis/qa/cord/rewind'
const parts=process.argv.length>2?process.argv.slice(2):['walk','home','stay']
const from=+(process.env.FROM||0)
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const errors=[]
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function open(into=0){
  const context=await browser.newContext({viewport:{width:1280,height:720}})
  const page=await context.newPage()
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,300))})
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  await wait(800)
  // A ticket that has reached the maze, with five of the questions answered and a name kept.
  await page.evaluate(()=>{
    const s=audit.story
    Object.assign(s.data,{at:33,stage:0,answers:{window:2,cold:1,sky:1,laugh:0,face:1,eaten:2},known:['cord','pulse','rise','slow','strip','turn'],word:'Anna',awayMs:97*60000})
    s.save()
  })
  await page.click('#story')
  await wait(900)
  await page.waitForFunction(()=>!audit.target&&audit.engine.world.id!=='maze'||audit.engine.world.id==='maze',null,{timeout:20000})
  if(await page.evaluate(()=>audit.engine.world.id!=='maze')){await page.evaluate(()=>audit.travel('maze'));await wait(400)}
  await page.waitForFunction(()=>!audit.target&&audit.engine.world.id==='maze',null,{timeout:20000})
  await wait(2500)
  // Into the maze toward the gold arch, as far as a visitor has usually come before turning.
  if(into){
    await page.keyboard.down('KeyW')
    for(let i=0;i<into*8;i++){
      await page.evaluate(()=>{
        const {story:s,engine:e}=audit,p=e.camera.position,w=e.world,g=w.gates.find(g=>g.target===w.next)
        const way=s.ways?.ground.path(p.x,p.z,g.x,g.z),q=way?.[Math.min(way.length-1,3)]??g
        e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.06
      })
      await wait(125)
    }
    await page.keyboard.up('KeyW')
    await wait(600)
  }
  return page
}
const state=page=>page.evaluate(()=>{
  const {story:s,engine:e}=audit,u=e.deck.film.u,p=s.passage
  return {room:e.world.id,phase:p.phase,effort:+p.effort.toFixed(1),leg:p.leg,rewind:+u.rewind.value.toFixed(2),expose:+u.expose.value.toFixed(2),gild:+u.gild.value.toFixed(2),
    paid:+s.thread.paid.toFixed(1),taut:s.thread.taut,ending:s.data.ending,target:audit.target,words:[...document.querySelectorAll('#cord .line.on,#cord .ask.on')].map(n=>n.textContent)}
})
// Turn to face the way the cord leaves.
const home=(page,pitch=-.2)=>page.evaluate(pitch=>{const s=audit.story,e=audit.engine,v=s.thread.home(new e.camera.position.constructor());if(s.passage.phase==='open'){e.yaw=Math.atan2(-v.x,-v.z);e.pitch=pitch}},pitch)

if(parts.includes('walk')||parts.includes('home')){
  const page=await open(+(process.env.INTO||9))
  const shot=name=>page.screenshot({path:`${folder}/${name}.jpg`,quality:90})
  const walk=parts.includes('walk')
  if(walk){
    await shot('00-the-last-passage')
    console.log('maze',JSON.stringify(await state(page)))
    await home(page);await wait(900);await shot('01-the-cord-behind')
    await home(page,-.5);await wait(600);await shot('02-the-cord-behind-looking-down')
    await home(page,-.2)
  }else await home(page)
  if(from)await page.evaluate(n=>{audit.story.passage.effort=n},from)
  await page.keyboard.down('KeyW')
  let n=3,stood=false
  for(let i=0;i<60;i++){
    await wait(walk?2300:1200)
    await home(page,-.16)
    const s=await state(page)
    if(s.phase!=='open')break
    if(walk){await shot(`${String(n++).padStart(2,'0')}-walking-back-${String(Math.round(s.effort)).padStart(2,'0')}s`);console.log('back',JSON.stringify(s))}
    if(walk&&!stood&&s.effort>15&&!from){
      // Standing still is neutral: the tape stops and the picture is the dream's.
      stood=true
      await page.keyboard.up('KeyW');await wait(3200)
      await shot(`${String(n++).padStart(2,'0')}-stood-still`);console.log('stood',JSON.stringify(await state(page)))
      await page.keyboard.down('KeyW')
    }
  }
  await page.keyboard.up('KeyW')
  if(parts.includes('home')){
    n=40
    for(let i=0;i<90;i++){
      const s=await state(page)
      await shot(`${n++}-home-${s.room}`)
      if(i%4===0||s.phase==='woke')console.log('home',JSON.stringify(s))
      if(s.phase==='woke')break
      await wait(330)
    }
    await wait(5000);await shot('95-black-the-time')
    await wait(6000);await shot('96-black-get-up')
    await wait(6500);await shot('97-black-the-word')
    console.log('woke',JSON.stringify(await state(page)),await page.evaluate(()=>[...document.querySelectorAll('#cord .wake>*')].map(n=>n.textContent).join(' / ')))
  }
  await page.context().close()
}
if(parts.includes('stay')){
  // The other way: through the gold arch, the gilding kept and no bar of noise anywhere.
  const page=await open()
  const shot=name=>page.screenshot({path:`${folder}/${name}.jpg`,quality:90})
  const gate=await page.evaluate(()=>{const w=audit.engine.world,g=w.gates.find(g=>g.target===w.next);return [g.x,g.y,g.z]})
  await page.keyboard.down('KeyW')
  for(let i=0;i<200;i++){
    const done=await page.evaluate(([x,,z])=>{
      const {story:s,engine:e}=audit,p=e.camera.position
      if(audit.target||e.world.id!=='maze')return true
      const way=s.ways?.ground.path(p.x,p.z,x,z),q=way?.[Math.min(way.length-1,3)]??{x,z}
      e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.06
      return false
    },gate)
    if(i===25)await shot('80-toward-the-gold-arch')
    if(i%20===0)console.log('stay',JSON.stringify(await state(page)))
    if(done)break
    await wait(120)
  }
  await page.keyboard.up('KeyW')
  await shot('81-through-the-arch')
  console.log('through',JSON.stringify(await state(page)))
  await page.waitForFunction(()=>!audit.target,null,{timeout:20000});await wait(2500)
  await shot('82-stayed')
  console.log('stayed',JSON.stringify(await state(page)))
  await page.context().close()
}
console.log('ERRORS',errors.length,[...new Set(errors)].slice(0,10))
await browser.close()
